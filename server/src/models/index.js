const { Sequelize, DataTypes, Model } = require('sequelize');
const path = require('path');

const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: path.join(__dirname, '../../data/parking.db'),
  logging: false,
  dialectOptions: {
    foreignKeys: 'OFF'
  }
});

class ParkingLot extends Model {}
ParkingLot.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING, allowNull: false },
  address: { type: DataTypes.STRING },
  totalSpaces: { type: DataTypes.INTEGER, defaultValue: 0 },
  hourlyRate: { type: DataTypes.DECIMAL(10, 2), defaultValue: 5.00 },
  maxDailyRate: { type: DataTypes.DECIMAL(10, 2), defaultValue: 50.00 },
  overnightThreshold: { type: DataTypes.INTEGER, defaultValue: 12 },
  status: { type: DataTypes.STRING, defaultValue: 'active' },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'ParkingLot' });

class Floor extends Model {}
Floor.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  parkingLotId: { type: DataTypes.INTEGER, allowNull: false },
  name: { type: DataTypes.STRING, allowNull: false },
  level: { type: DataTypes.INTEGER, allowNull: false },
  totalSpaces: { type: DataTypes.INTEGER, defaultValue: 0 },
  floorPlan: { type: DataTypes.JSON },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'Floor' });

class ParkingSpace extends Model {}
ParkingSpace.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  floorId: { type: DataTypes.INTEGER, allowNull: false },
  parkingLotId: { type: DataTypes.INTEGER, allowNull: false },
  spaceNumber: { type: DataTypes.STRING, allowNull: false },
  type: { type: DataTypes.STRING, defaultValue: 'normal' },
  positionX: { type: DataTypes.INTEGER, defaultValue: 0 },
  positionY: { type: DataTypes.INTEGER, defaultValue: 0 },
  width: { type: DataTypes.INTEGER, defaultValue: 60 },
  height: { type: DataTypes.INTEGER, defaultValue: 100 },
  status: { type: DataTypes.STRING, defaultValue: 'available' },
  sensorType: { type: DataTypes.STRING, defaultValue: 'loop' },
  lastSensorUpdate: { type: DataTypes.DATE },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'ParkingSpace' });

class Vehicle extends Model {}
Vehicle.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  plateNumber: { type: DataTypes.STRING, unique: true, allowNull: false },
  ownerName: { type: DataTypes.STRING },
  ownerPhone: { type: DataTypes.STRING },
  openid: { type: DataTypes.STRING },
  vehicleType: { type: DataTypes.STRING, defaultValue: 'car' },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'Vehicle' });

class ParkingRecord extends Model {}
ParkingRecord.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  parkingLotId: { type: DataTypes.INTEGER, allowNull: false },
  spaceId: { type: DataTypes.INTEGER },
  plateNumber: { type: DataTypes.STRING, allowNull: false },
  entryTime: { type: DataTypes.DATE },
  exitTime: { type: DataTypes.DATE },
  duration: { type: DataTypes.INTEGER },
  amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  paid: { type: DataTypes.BOOLEAN, defaultValue: false },
  paymentMethod: { type: DataTypes.STRING },
  paymentTime: { type: DataTypes.DATE },
  status: { type: DataTypes.STRING, defaultValue: 'parking' },
  isMonthly: { type: DataTypes.BOOLEAN, defaultValue: false },
  bookingId: { type: DataTypes.INTEGER },
  overnightNotified: { type: DataTypes.BOOLEAN, defaultValue: false },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
  updatedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'ParkingRecord' });

class MonthlySubscription extends Model {}
MonthlySubscription.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  plateNumber: { type: DataTypes.STRING, allowNull: false },
  vehicleId: { type: DataTypes.INTEGER },
  parkingLotId: { type: DataTypes.INTEGER, allowNull: false },
  startDate: { type: DataTypes.DATE, allowNull: false },
  endDate: { type: DataTypes.DATE, allowNull: false },
  amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 300.00 },
  paid: { type: DataTypes.BOOLEAN, defaultValue: true },
  status: { type: DataTypes.STRING, defaultValue: 'active' },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'MonthlySubscription' });

class Booking extends Model {}
Booking.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  bookingNo: { type: DataTypes.STRING, unique: true, allowNull: false },
  openid: { type: DataTypes.STRING, allowNull: false },
  plateNumber: { type: DataTypes.STRING, allowNull: false },
  parkingLotId: { type: DataTypes.INTEGER, allowNull: false },
  spaceId: { type: DataTypes.INTEGER, allowNull: false },
  startTime: { type: DataTypes.DATE, allowNull: false },
  endTime: { type: DataTypes.DATE, allowNull: false },
  status: { type: DataTypes.STRING, defaultValue: 'pending' },
  amount: { type: DataTypes.DECIMAL(10, 2), defaultValue: 0 },
  paid: { type: DataTypes.BOOLEAN, defaultValue: false },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'Booking' });

class User extends Model {}
User.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  username: { type: DataTypes.STRING, unique: true, allowNull: false },
  password: { type: DataTypes.STRING, allowNull: false },
  name: { type: DataTypes.STRING },
  role: { type: DataTypes.STRING, defaultValue: 'admin' },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'User' });

class SensorData extends Model {}
SensorData.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  spaceId: { type: DataTypes.INTEGER, allowNull: false },
  status: { type: DataTypes.STRING },
  sensorType: { type: DataTypes.STRING },
  rawData: { type: DataTypes.JSON },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'SensorData' });

class Notification extends Model {}
Notification.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  openid: { type: DataTypes.STRING },
  phone: { type: DataTypes.STRING },
  plateNumber: { type: DataTypes.STRING },
  type: { type: DataTypes.STRING },
  title: { type: DataTypes.STRING },
  content: { type: DataTypes.TEXT },
  read: { type: DataTypes.BOOLEAN, defaultValue: false },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'Notification' });

class ParkingSpaceUsage extends Model {}
ParkingSpaceUsage.init({
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  spaceId: { type: DataTypes.INTEGER, allowNull: false },
  date: { type: DataTypes.DATEONLY, allowNull: false },
  hour: { type: DataTypes.INTEGER, allowNull: false },
  occupiedMinutes: { type: DataTypes.INTEGER, defaultValue: 0 },
  createdAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW }
}, { sequelize, modelName: 'ParkingSpaceUsage', indexes: [{ unique: true, fields: ['spaceId', 'date', 'hour'] }] });

ParkingLot.hasMany(Floor, { foreignKey: 'parkingLotId' });
Floor.belongsTo(ParkingLot, { foreignKey: 'parkingLotId' });
ParkingLot.hasMany(ParkingSpace, { foreignKey: 'parkingLotId' });
Floor.hasMany(ParkingSpace, { foreignKey: 'floorId' });
ParkingSpace.belongsTo(Floor, { foreignKey: 'floorId' });
ParkingSpace.belongsTo(ParkingLot, { foreignKey: 'parkingLotId' });
ParkingRecord.belongsTo(ParkingSpace, { foreignKey: 'spaceId', constraints: false });
ParkingRecord.belongsTo(ParkingLot, { foreignKey: 'parkingLotId', constraints: false });
MonthlySubscription.belongsTo(Vehicle, { foreignKey: 'plateNumber', targetKey: 'plateNumber', constraints: false });
Booking.belongsTo(ParkingSpace, { foreignKey: 'spaceId', constraints: false });
Booking.belongsTo(ParkingLot, { foreignKey: 'parkingLotId', constraints: false });
ParkingSpace.hasMany(ParkingSpaceUsage, { foreignKey: 'spaceId' });

module.exports = {
  sequelize,
  ParkingLot,
  Floor,
  ParkingSpace,
  Vehicle,
  ParkingRecord,
  MonthlySubscription,
  Booking,
  User,
  SensorData,
  Notification,
  ParkingSpaceUsage
};
