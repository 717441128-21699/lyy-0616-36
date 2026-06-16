const bcrypt = require('bcryptjs');
const { sequelize, User, ParkingLot, Floor, ParkingSpace, MonthlySubscription, Vehicle } = require('./src/models');

async function initDatabase() {
  try {
    await sequelize.sync({ force: true });
    console.log('数据库同步完成');

    const adminCount = await User.count();
    if (adminCount === 0) {
      const hashedPassword = await bcrypt.hash('admin123', 10);
      await User.create({
        username: 'admin',
        password: hashedPassword,
        name: '系统管理员',
        role: 'admin'
      });
      console.log('默认管理员账号创建完成: admin / admin123');
    }

    const lotCount = await ParkingLot.count();
    if (lotCount === 0) {
      const lot = await ParkingLot.create({
        name: '万达广场停车场',
        address: '北京市朝阳区建国路88号万达广场',
        totalSpaces: 100,
        hourlyRate: 5.00,
        maxDailyRate: 50.00,
        overnightThreshold: 12,
        status: 'active'
      });

      const floors = [];
      for (let f = 1; f <= 3; f++) {
        const floor = await Floor.create({
          parkingLotId: lot.id,
          name: `B${f}层`,
          level: -f,
          totalSpaces: 30
        });
        floors.push(floor);
      }

      const spaceTypes = ['normal', 'disabled', 'vip', 'charging'];
      const spaces = [];
      
      for (const floor of floors) {
        for (let row = 0; row < 6; row++) {
          for (let col = 0; col < 5; col++) {
            const spaceIndex = row * 5 + col;
            const spaceType = spaceTypes[Math.floor(Math.random() * spaceTypes.length)];
            
            spaces.push({
              floorId: floor.id,
              parkingLotId: lot.id,
              spaceNumber: `${floor.name}-${String(spaceIndex + 1).padStart(3, '0')}`,
              type: spaceType,
              positionX: 50 + col * 120,
              positionY: 50 + row * 120,
              width: 100,
              height: 60,
              status: 'available',
              sensorType: Math.random() > 0.5 ? 'loop' : 'camera'
            });
          }
        }
      }

      await ParkingSpace.bulkCreate(spaces);
      console.log(`创建测试停车场完成，共 ${spaces.length} 个车位`);

      const testVehicles = [
        { plateNumber: '京A12345', ownerName: '张三', ownerPhone: '13800138001' },
        { plateNumber: '京B67890', ownerName: '李四', ownerPhone: '13800138002' },
        { plateNumber: '沪C54321', ownerName: '王五', ownerPhone: '13800138003' }
      ];

      for (const v of testVehicles) {
        const vehicle = await Vehicle.create(v);
        
        const startDate = new Date();
        const endDate = new Date();
        endDate.setMonth(endDate.getMonth() + 1);

        await MonthlySubscription.create({
          plateNumber: v.plateNumber,
          vehicleId: vehicle.id,
          parkingLotId: lot.id,
          startDate,
          endDate,
          amount: 300,
          paid: true,
          status: 'active'
        });
      }
      console.log('创建测试月租车辆完成');
    }

    console.log('数据库初始化完成');
  } catch (err) {
    console.error('数据库初始化失败:', err);
  }
}

module.exports = initDatabase;
