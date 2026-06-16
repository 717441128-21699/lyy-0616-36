const express = require('express');
const { ParkingRecord, ParkingSpace, Vehicle, MonthlySubscription, Booking } = require('../models');
const { calculateParkingFee } = require('../utils/parking');
const { adminAuthMiddleware } = require('../middleware/auth');

const router = express.Router();

router.post('/entry', async (req, res) => {
  try {
    const { plateNumber, parkingLotId, spaceId } = req.body;
    
    if (!plateNumber || !parkingLotId) {
      return res.status(400).json({ code: 400, message: '车牌号和停车场ID不能为空' });
    }

    const existing = await ParkingRecord.findOne({ 
      where: { plateNumber, status: 'parking' } 
    });
    
    if (existing) {
      return res.status(400).json({ code: 400, message: '该车辆已在场内' });
    }

    const monthlySub = await MonthlySubscription.findOne({
      where: {
        plateNumber,
        parkingLotId,
        status: 'active',
        startDate: { $lte: new Date() },
        endDate: { $gte: new Date() }
      }
    });

    let booking = null;
    if (spaceId) {
      booking = await Booking.findOne({
        where: {
          plateNumber,
          spaceId,
          status: 'pending',
          startTime: { $lte: new Date() },
          endTime: { $gte: new Date() }
        }
      });
    }

    const record = await ParkingRecord.create({
      parkingLotId,
      spaceId: spaceId || null,
      plateNumber,
      entryTime: new Date(),
      status: 'parking',
      isMonthly: !!monthlySub,
      bookingId: booking?.id
    });

    if (spaceId) {
      await ParkingSpace.update(
        { status: 'occupied', lastSensorUpdate: new Date() },
        { where: { id: spaceId } }
      );
    }

    if (booking) {
      await Booking.update({ status: 'checked_in' }, { where: { id: booking.id } });
    }

    res.json({
      code: 200,
      data: {
        id: record.id,
        plateNumber,
        entryTime: record.entryTime,
        isMonthly: !!monthlySub,
        message: monthlySub ? '月租车辆，自动放行' : '欢迎入场'
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/query-fee', async (req, res) => {
  try {
    const { plateNumber, parkingLotId } = req.body;
    
    const record = await ParkingRecord.findOne({
      where: { plateNumber, parkingLotId, status: 'parking' }
    });

    if (!record) {
      return res.status(404).json({ code: 404, message: '未找到停车记录' });
    }

    if (record.isMonthly) {
      return res.json({
        code: 200,
        data: {
          id: record.id,
          plateNumber,
          entryTime: record.entryTime,
          duration: 0,
          amount: 0,
          isMonthly: true,
          message: '月租车辆，免费出场'
        }
      });
    }

    const exitTime = new Date();
    const { duration, amount } = calculateParkingFee(record.entryTime, exitTime);

    res.json({
      code: 200,
      data: {
        id: record.id,
        plateNumber,
        entryTime: record.entryTime,
        exitTime,
        duration,
        amount,
        isMonthly: false
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/pay', async (req, res) => {
  try {
    const { recordId, paymentMethod } = req.body;
    
    const record = await ParkingRecord.findByPk(recordId);
    if (!record) {
      return res.status(404).json({ code: 404, message: '未找到停车记录' });
    }

    if (record.paid) {
      return res.json({ code: 200, data: record, message: '已支付' });
    }

    const exitTime = new Date();
    const { duration, amount } = calculateParkingFee(record.entryTime, exitTime);

    await ParkingRecord.update({
      exitTime,
      duration,
      amount,
      paid: true,
      paymentMethod: paymentMethod || 'online',
      paymentTime: new Date(),
      status: 'paid'
    }, { where: { id: recordId } });

    if (record.spaceId) {
      await ParkingSpace.update(
        { status: 'available', lastSensorUpdate: new Date() },
        { where: { id: record.spaceId } }
      );
    }

    res.json({
      code: 200,
      data: {
        id: recordId,
        amount,
        paid: true,
        gateOpen: true,
        message: '支付成功，闸机已开启'
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/exit', async (req, res) => {
  try {
    const { plateNumber, parkingLotId } = req.body;
    
    const record = await ParkingRecord.findOne({
      where: { plateNumber, parkingLotId, status: 'parking' }
    });

    if (!record) {
      return res.status(404).json({ code: 404, message: '未找到停车记录' });
    }

    if (record.isMonthly) {
      const exitTime = new Date();
      await ParkingRecord.update({
        exitTime,
        status: 'completed',
        duration: Math.floor((exitTime - record.entryTime) / 60000)
      }, { where: { id: record.id } });

      if (record.spaceId) {
        await ParkingSpace.update(
          { status: 'available', lastSensorUpdate: new Date() },
          { where: { id: record.spaceId } }
        );
      }

      return res.json({
        code: 200,
        data: { gateOpen: true, message: '月租车辆，闸机已开启' }
      });
    }

    if (!record.paid) {
      return res.status(400).json({ code: 400, message: '请先支付停车费用', needPay: true });
    }

    const paidTime = record.paymentTime ? new Date(record.paymentTime) : new Date();
    const now = new Date();
    const minutesSincePaid = Math.floor((now - paidTime) / 60000);

    if (minutesSincePaid > 15) {
      return res.status(400).json({ code: 400, message: '支付后超过15分钟未出场，请重新支付', needPay: true });
    }

    await ParkingRecord.update(
      { exitTime: new Date(), status: 'completed' },
      { where: { id: record.id } }
    );

    res.json({
      code: 200,
      data: { gateOpen: true, message: '一路顺风' }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/', adminAuthMiddleware, async (req, res) => {
  try {
    const { plateNumber, status, parkingLotId, page = 1, pageSize = 20 } = req.query;
    const where = {};
    if (plateNumber) where.plateNumber = plateNumber;
    if (status) where.status = status;
    if (parkingLotId) where.parkingLotId = parkingLotId;

    const { count, rows } = await ParkingRecord.findAndCountAll({
      where,
      order: [['entryTime', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      code: 200,
      data: {
        list: rows,
        total: count,
        page: parseInt(page),
        pageSize: parseInt(pageSize)
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const record = await ParkingRecord.findByPk(req.params.id);
    if (record) {
      res.json({ code: 200, data: record });
    } else {
      res.status(404).json({ code: 404, message: '记录不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
