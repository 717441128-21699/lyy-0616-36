const { ParkingSpace, SensorData, ParkingRecord, Vehicle, Notification, ParkingSpaceUsage, ParkingLot } = require('../models');
const { generatePlateNumber } = require('../utils/parking');
const { OVERNIGHT_THRESHOLD_HOURS } = require('../config');
const moment = require('moment');

class SensorSimulationService {
  constructor(io, interval = 5000) {
    this.io = io;
    this.interval = interval;
    this.timer = null;
    this.running = false;
  }

  async start() {
    if (this.running) return;
    this.running = true;
    console.log('传感器模拟服务已启动');
    
    this.timer = setInterval(() => this.simulateUpdate(), this.interval);
    await this.simulateUpdate();
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('传感器模拟服务已停止');
  }

  async simulateUpdate() {
    try {
      const spaces = await ParkingSpace.findAll();
      if (spaces.length === 0) return;

      const updateCount = Math.max(1, Math.floor(spaces.length * 0.1));
      const shuffled = spaces.sort(() => Math.random() - 0.5);
      const toUpdate = shuffled.slice(0, updateCount);

      for (const space of toUpdate) {
        const newStatus = Math.random() > 0.5 ? 'occupied' : 'available';
        
        if (space.status === 'available' && newStatus === 'occupied') {
          await this.handleVehicleEntry(space);
        } else if (space.status === 'occupied' && newStatus === 'available') {
          await this.handleVehicleExit(space);
        }

        await SensorData.create({
          spaceId: space.id,
          status: newStatus,
          sensorType: space.sensorType,
          rawData: {
            sensorId: `SNS-${space.id}`,
            timestamp: new Date().toISOString(),
            signal: Math.random() > 0.5 ? 'high' : 'low'
          }
        });
      }

      const stats = await this.getParkingStats();
      this.io.emit('parking:update', stats);
    } catch (err) {
      console.error('传感器模拟出错:', err);
    }
  }

  async handleVehicleEntry(space) {
    const plateNumber = generatePlateNumber();
    const isMonthly = Math.random() > 0.8;

    if (isMonthly) {
      await Vehicle.findOrCreate({
        where: { plateNumber },
        defaults: {
          plateNumber,
          ownerName: '月租用戶',
          ownerPhone: `13${Math.floor(Math.random() * 900000000 + 100000000)}`
        }
      });
    }

    let parkingLotId = space.parkingLotId;
    if (!parkingLotId) {
      const lot = await ParkingLot.findOne();
      if (lot) parkingLotId = lot.id;
    }

    await ParkingSpace.update(
      { status: 'occupied', lastSensorUpdate: new Date() },
      { where: { id: space.id } }
    );

    await ParkingRecord.create({
      parkingLotId,
      spaceId: space.id,
      plateNumber,
      entryTime: new Date(),
      status: 'parking',
      isMonthly
    });

    this.io.emit('vehicle:entry', {
      plateNumber,
      spaceId: space.id,
      spaceNumber: space.spaceNumber,
      isMonthly,
      entryTime: new Date()
    });
  }

  async handleVehicleExit(space) {
    const record = await ParkingRecord.findOne({
      where: {
        spaceId: space.id,
        status: 'parking'
      },
      order: [['entryTime', 'DESC']]
    });

    if (record) {
      const exitTime = new Date();
      const duration = Math.floor((exitTime - new Date(record.entryTime)) / 60000);
      
      await ParkingRecord.update(
        {
          exitTime,
          duration,
          amount: record.isMonthly ? 0 : Math.ceil(duration / 60) * 5,
          paid: record.isMonthly,
          paymentMethod: record.isMonthly ? 'monthly' : null,
          status: record.isMonthly ? 'completed' : 'paid'
        },
        { where: { id: record.id } }
      );
    }

    await ParkingSpace.update(
      { status: 'available', lastSensorUpdate: new Date() },
      { where: { id: space.id } }
    );

    this.io.emit('vehicle:exit', {
      spaceId: space.id,
      spaceNumber: space.spaceNumber,
      exitTime: new Date()
    });
  }

  async getParkingStats() {
    const spaces = await ParkingSpace.findAll();
    const totalSpaces = spaces.length;
    const occupiedSpaces = spaces.filter(s => s.status === 'occupied').length;
    const availableSpaces = totalSpaces - occupiedSpaces;
    const isFull = availableSpaces === 0;

    const parkingRecords = await ParkingRecord.findAll({
      where: { status: 'parking' },
      order: [['entryTime', 'ASC']]
    });

    return {
      totalSpaces,
      occupiedSpaces,
      availableSpaces,
      occupancyRate: totalSpaces > 0 ? ((occupiedSpaces / totalSpaces) * 100).toFixed(1) : 0,
      isFull,
      displayMessage: isFull ? '已满' : `空闲 ${availableSpaces}`,
      spaces: spaces.map(s => ({
        id: s.id,
        spaceNumber: s.spaceNumber,
        status: s.status,
        floorId: s.floorId,
        positionX: s.positionX,
        positionY: s.positionY,
        type: s.type
      })),
      parkingCars: parkingRecords.map(r => ({
        plateNumber: r.plateNumber,
        entryTime: r.entryTime,
        spaceId: r.spaceId,
        isMonthly: r.isMonthly
      }))
    };
  }
}

class OvernightNotificationService {
  constructor(io, checkInterval = 60000) {
    this.io = io;
    this.checkInterval = checkInterval;
    this.timer = null;
    this.running = false;
  }

  async start() {
    if (this.running) return;
    this.running = true;
    console.log('过夜停车提醒服务已启动');
    
    this.timer = setInterval(() => this.checkOvernightVehicles(), this.checkInterval);
    await this.checkOvernightVehicles();
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('过夜停车提醒服务已停止');
  }

  async checkOvernightVehicles() {
    try {
      const threshold = moment().subtract(OVERNIGHT_THRESHOLD_HOURS, 'hours').toDate();
      
      const records = await ParkingRecord.findAll({
        where: {
          status: 'parking',
          entryTime: { $lte: threshold },
          overnightNotified: false,
          isMonthly: false
        }
      });

      for (const record of records) {
        const duration = moment().diff(moment(record.entryTime), 'hours');
        
        await Notification.create({
          plateNumber: record.plateNumber,
          type: 'overnight',
          title: '过夜停车提醒',
          content: `您的车辆 ${record.plateNumber} 已停车超过 ${duration} 小时，请注意及时续费或离场。当前费用已累计，感谢您的配合。`
        });

        await ParkingRecord.update(
          { overnightNotified: true },
          { where: { id: record.id } }
        );

        this.io.emit('notification:overnight', {
          plateNumber: record.plateNumber,
          duration,
          entryTime: record.entryTime,
          message: `车辆 ${record.plateNumber} 已停车 ${duration} 小时，已发送过夜提醒`
        });

        console.log(`过夜停车提醒: ${record.plateNumber} 已停车 ${duration} 小时`);
      }
    } catch (err) {
      console.error('过夜停车检查出错:', err);
    }
  }
}

class UsageStatisticsService {
  constructor() {
    this.timer = null;
    this.running = false;
  }

  async start() {
    if (this.running) return;
    this.running = true;
    console.log('使用统计服务已启动');
    
    this.timer = setInterval(() => this.collectHourlyStats(), 60000);
    await this.collectHourlyStats();
  }

  stop() {
    this.running = false;
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    console.log('使用统计服务已停止');
  }

  async collectHourlyStats() {
    try {
      const now = moment();
      const currentHour = now.hour();
      const currentDate = now.format('YYYY-MM-DD');

      const occupiedSpaces = await ParkingSpace.findAll({
        where: { status: 'occupied' }
      });

      for (const space of occupiedSpaces) {
        await ParkingSpaceUsage.findOrCreate({
          where: {
            spaceId: space.id,
            date: currentDate,
            hour: currentHour
          },
          defaults: {
            spaceId: space.id,
            date: currentDate,
            hour: currentHour,
            occupiedMinutes: 1
          }
        }).then(async ([usage, created]) => {
          if (!created) {
            await usage.increment('occupiedMinutes', { by: 1 });
          }
        });
      }
    } catch (err) {
      console.error('统计数据收集出错:', err);
    }
  }
}

module.exports = {
  SensorSimulationService,
  OvernightNotificationService,
  UsageStatisticsService
};
