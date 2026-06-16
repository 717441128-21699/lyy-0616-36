const express = require('express');
const { ParkingLot, Floor, ParkingSpace } = require('../models');
const { adminAuthMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/', adminAuthMiddleware, async (req, res) => {
  try {
    const lots = await ParkingLot.findAll();
    res.json({ code: 200, data: lots });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/', adminAuthMiddleware, async (req, res) => {
  try {
    const { name, address, totalSpaces, hourlyRate, maxDailyRate, overnightThreshold } = req.body;
    const lot = await ParkingLot.create({
      name, address, totalSpaces, hourlyRate, maxDailyRate, overnightThreshold
    });
    res.json({ code: 200, data: lot });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await ParkingLot.update(req.body, { where: { id } });
    if (updated) {
      const lot = await ParkingLot.findByPk(id);
      res.json({ code: 200, data: lot });
    } else {
      res.status(404).json({ code: 404, message: '停车场不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/:id/floors', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const floors = await Floor.findAll({ 
      where: { parkingLotId: id },
      include: [{ model: ParkingSpace, attributes: ['id', 'spaceNumber', 'status', 'type', 'positionX', 'positionY', 'width', 'height'] }]
    });
    res.json({ code: 200, data: floors });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/:id/floors', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, level, totalSpaces, floorPlan } = req.body;
    const floor = await Floor.create({
      parkingLotId: id, name, level, totalSpaces, floorPlan
    });
    res.json({ code: 200, data: floor });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/floors/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await Floor.update(req.body, { where: { id } });
    if (updated) {
      const floor = await Floor.findByPk(id);
      res.json({ code: 200, data: floor });
    } else {
      res.status(404).json({ code: 404, message: '楼层不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/:id/spaces', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { floorId, status } = req.query;
    const where = { parkingLotId: id };
    if (floorId) where.floorId = floorId;
    if (status) where.status = status;
    
    const spaces = await ParkingSpace.findAll({ where });
    res.json({ code: 200, data: spaces });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/spaces', adminAuthMiddleware, async (req, res) => {
  try {
    const { floorId, parkingLotId, spaceNumber, type, positionX, positionY, width, height, sensorType } = req.body;
    const space = await ParkingSpace.create({
      floorId, parkingLotId, spaceNumber, type, positionX, positionY, width, height, sensorType
    });
    res.json({ code: 200, data: space });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/spaces/batch', adminAuthMiddleware, async (req, res) => {
  try {
    const { spaces } = req.body;
    const created = await ParkingSpace.bulkCreate(spaces);
    res.json({ code: 200, data: created });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.put('/spaces/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await ParkingSpace.update(req.body, { where: { id } });
    if (updated) {
      const space = await ParkingSpace.findByPk(id);
      res.json({ code: 200, data: space });
    } else {
      res.status(404).json({ code: 404, message: '车位不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.delete('/spaces/:id', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await ParkingSpace.destroy({ where: { id } });
    if (deleted) {
      res.json({ code: 200, message: '删除成功' });
    } else {
      res.status(404).json({ code: 404, message: '车位不存在' });
    }
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
