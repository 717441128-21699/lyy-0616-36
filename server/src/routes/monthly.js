const express = require('express');
const { MonthlySubscription, Vehicle } = require('../models');
const { adminAuthMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/', adminAuthMiddleware, async (req, res) => {
  try {
    const { plateNumber, status, page = 1, pageSize = 20 } = req.query;
    const where = {};
    if (plateNumber) where.plateNumber = plateNumber;
    if (status) where.status = status;

    const { count, rows } = await MonthlySubscription.findAndCountAll({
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

router.post('/', adminAuthMiddleware, async (req, res) => {
  try {
    const { plateNumber, vehicleId, parkingLotId, startDate, endDate, amount, ownerName, ownerPhone } = req.body;
    
    if (!plateNumber || !parkingLotId || !startDate || !endDate) {
      return res.status(400).json({ code: 400, message: '参数不完整' });
    }

    const [vehicle, created] = await Vehicle.findOrCreate({
      where: { plateNumber },
      defaults: { plateNumber, ownerName, ownerPhone }
    });

    const sub = await MonthlySubscription.create({
      plateNumber,
      vehicleId: vehicle.id,
      parkingLotId,
      startDate,
      endDate,
      amount: amount || 300,
      paid: true,
      status: 'active'
    });

    res.json({ code: 200, data: sub });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await MonthlySubscription.update(req.body, { where: { id } });
    if (updated) {
      const sub = await MonthlySubscription.findByPk(id);
      res.json({ code: 200, data: sub });
    } else {
      res.status(404).json({ code: 404, message: '订阅不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await MonthlySubscription.destroy({ where: { id } });
    if (deleted) {
      res.json({ code: 200, message: '删除成功' });
    } else {
      res.status(404).json({ code: 404, message: '订阅不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/:id/renew', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, amount } = req.body;
    
    const existing = await MonthlySubscription.findByPk(id);
    if (!existing) {
      return res.status(404).json({ code: 404, message: '订阅不存在' });
    }

    const sub = await MonthlySubscription.create({
      plateNumber: existing.plateNumber,
      vehicleId: existing.vehicleId,
      parkingLotId: existing.parkingLotId,
      startDate,
      endDate,
      amount: amount || 300,
      paid: true,
      status: 'active'
    });

    res.json({ code: 200, data: sub });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/check/:plateNumber', async (req, res) => {
  try {
    const { plateNumber } = req.params;
    const { parkingLotId } = req.query;
    
    const where = {
      plateNumber,
      status: 'active',
      startDate: { $lte: new Date() },
      endDate: { $gte: new Date() }
    };
    if (parkingLotId) where.parkingLotId = parkingLotId;

    const sub = await MonthlySubscription.findOne({ where });
    
    res.json({
      code: 200,
      data: {
        isMonthly: !!sub,
        subscription: sub
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
