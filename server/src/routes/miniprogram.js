const express = require('express');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config');
const { Vehicle, ParkingRecord, Notification, ParkingLot, ParkingSpace } = require('../models');
const { calculateParkingFee } = require('../utils/parking');

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { code, openid, phone, nickname } = req.body;
    
    const mockOpenid = openid || `wx_${Math.random().toString(36).substring(2, 15)}`;
    
    const token = jwt.sign(
      { openid: mockOpenid, role: 'user', phone, nickname },
      JWT_SECRET,
      { expiresIn: '30d' }
    );

    res.json({
      code: 200,
      data: {
        token,
        openid: mockOpenid,
        message: '登录成功'
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/vehicles', async (req, res) => {
  try {
    const { openid } = req.query;
    const vehicles = await Vehicle.findAll({ where: { openid } });
    res.json({ code: 200, data: vehicles });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/vehicles', async (req, res) => {
  try {
    const { openid, plateNumber, ownerName, vehicleType } = req.body;
    
    const [vehicle, created] = await Vehicle.findOrCreate({
      where: { plateNumber },
      defaults: { openid, plateNumber, ownerName, vehicleType }
    });

    if (!created && openid) {
      await vehicle.update({ openid });
    }

    res.json({ code: 200, data: vehicle });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/vehicles/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { openid } = req.body;
    
    const vehicle = await Vehicle.findOne({ where: { id, openid } });
    if (!vehicle) {
      return res.status(404).json({ code: 404, message: '车辆不存在' });
    }

    await vehicle.destroy();
    res.json({ code: 200, message: '删除成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/parking/current', async (req, res) => {
  try {
    const { plateNumber, openid } = req.query;
    
    const where = { status: 'parking' };
    if (plateNumber) where.plateNumber = plateNumber;

    const record = await ParkingRecord.findOne({
      where,
      include: [
        { model: ParkingSpace, attributes: ['spaceNumber', 'floorId'] },
        { model: ParkingLot, attributes: ['name', 'address', 'hourlyRate'] }
      ],
      order: [['entryTime', 'DESC']]
    });

    if (!record) {
      return res.json({ code: 200, data: null });
    }

    const now = new Date();
    const { duration, amount } = calculateParkingFee(record.entryTime, now, record.ParkingLot?.hourlyRate);

    res.json({
      code: 200,
      data: {
        id: record.id,
        plateNumber: record.plateNumber,
        entryTime: record.entryTime,
        parkingLot: record.ParkingLot,
        parkingSpace: record.ParkingSpace,
        isMonthly: record.isMonthly,
        currentDuration: duration,
        currentAmount: record.isMonthly ? 0 : amount
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/parking/history', async (req, res) => {
  try {
    const { plateNumber, openid, page = 1, pageSize = 20 } = req.query;
    
    const where = { plateNumber, status: { $ne: 'parking' } };

    const { count, rows } = await ParkingRecord.findAndCountAll({
      where,
      include: [
        { model: ParkingSpace, attributes: ['spaceNumber'] },
        { model: ParkingLot, attributes: ['name'] }
      ],
      order: [['entryTime', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      code: 200,
      data: { list: rows, total: count }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/notifications', async (req, res) => {
  try {
    const { openid, plateNumber, unreadOnly, page = 1, pageSize = 20 } = req.query;
    
    const where = {};
    if (openid) where.openid = openid;
    if (plateNumber) where.plateNumber = plateNumber;
    if (unreadOnly === 'true') where.read = false;

    const { count, rows } = await Notification.findAndCountAll({
      where,
      order: [['createdAt', 'DESC']],
      limit: parseInt(pageSize),
      offset: (parseInt(page) - 1) * parseInt(pageSize)
    });

    res.json({
      code: 200,
      data: { list: rows, total: count }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/notifications/:id/read', async (req, res) => {
  try {
    const { id } = req.params;
    await Notification.update({ read: true }, { where: { id } });
    res.json({ code: 200, message: '已标记为已读' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/parking-lots', async (req, res) => {
  try {
    const lots = await ParkingLot.findAll({
      where: { status: 'active' },
      include: [{
        model: ParkingSpace,
        attributes: ['status']
      }]
    });

    const result = lots.map(lot => {
      const totalSpaces = lot.ParkingSpaces.length;
      const occupied = lot.ParkingSpaces.filter(s => s.status === 'occupied').length;
      return {
        id: lot.id,
        name: lot.name,
        address: lot.address,
        totalSpaces,
        availableSpaces: totalSpaces - occupied,
        isFull: totalSpaces > 0 && occupied >= totalSpaces,
        hourlyRate: lot.hourlyRate,
        maxDailyRate: lot.maxDailyRate
      };
    });

    res.json({ code: 200, data: result });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
