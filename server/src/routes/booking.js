const express = require('express');
const { Booking, ParkingSpace, ParkingLot, Op } = require('../models');
const { generateBookingNo, calculateParkingFee } = require('../utils/parking');
const { authMiddleware, adminAuthMiddleware } = require('../middleware/auth');

const router = express.Router();

router.get('/admin', adminAuthMiddleware, async (req, res) => {
  try {
    const { status, keyword, page = 1, pageSize = 20 } = req.query;
    const where = {};
    if (status) where.status = status;
    if (keyword) {
      where[Op.or] = [
        { bookingNo: { [Op.like]: `%${keyword}%` } },
        { plateNumber: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const { count, rows } = await Booking.findAndCountAll({
      where,
      include: [
        { model: ParkingSpace, attributes: ['spaceNumber', 'status'] },
        { model: ParkingLot, attributes: ['name'] }
      ],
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

router.post('/:id/cancel', adminAuthMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findByPk(id);
    
    if (!booking) {
      return res.status(404).json({ code: 404, message: '预订不存在' });
    }

    if (booking.status === 'checked_in') {
      return res.status(400).json({ code: 400, message: '已入场的预订不能取消' });
    }

    await Booking.update(
      { status: 'cancelled' },
      { where: { id } }
    );

    res.json({ code: 200, message: '取消成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/', authMiddleware, async (req, res) => {
  try {
    const { openid, status, page = 1, pageSize = 20 } = req.query;
    const where = { openid: req.user.openid || openid };
    if (status) where.status = status;

    const { count, rows } = await Booking.findAndCountAll({
      where,
      include: [
        { model: ParkingSpace, attributes: ['spaceNumber', 'status'] },
        { model: ParkingLot, attributes: ['name'] }
      ],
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

router.post('/', authMiddleware, async (req, res) => {
  try {
    const { plateNumber, parkingLotId, spaceId, startTime, endTime } = req.body;
    const openid = req.user.openid || req.body.openid;

    if (!plateNumber || !parkingLotId || !spaceId || !startTime || !endTime) {
      return res.status(400).json({ code: 400, message: '参数不完整' });
    }

    const space = await ParkingSpace.findOne({ 
      where: { id: spaceId, parkingLotId } 
    });

    if (!space) {
      return res.status(404).json({ code: 404, message: '车位不存在' });
    }

    const conflict = await Booking.findOne({
      where: {
        spaceId,
        status: { $in: ['pending', 'paid', 'checked_in'] },
        startTime: { $lte: new Date(endTime) },
        endTime: { $gte: new Date(startTime) }
      }
    });

    if (conflict) {
      return res.status(400).json({ code: 400, message: '该时段车位已被预订' });
    }

    const lot = await ParkingLot.findByPk(parkingLotId);
    const { amount } = calculateParkingFee(startTime, endTime, lot?.hourlyRate);
    
    const bookingNo = generateBookingNo();
    const booking = await Booking.create({
      bookingNo,
      openid,
      plateNumber,
      parkingLotId,
      spaceId,
      startTime,
      endTime,
      amount,
      status: 'pending'
    });

    res.json({
      code: 200,
      data: {
        id: booking.id,
        bookingNo,
        amount,
        message: '预订成功，请在30分钟内支付'
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/:id/pay', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findByPk(id);
    
    if (!booking) {
      return res.status(404).json({ code: 404, message: '预订不存在' });
    }

    if (booking.status !== 'pending') {
      return res.status(400).json({ code: 400, message: '预订状态不允许支付' });
    }

    await Booking.update(
      { paid: true, status: 'paid' },
      { where: { id } }
    );

    res.json({
      code: 200,
      data: { paid: true, message: '支付成功，请在预订时间内入场' }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.post('/:id/cancel', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findByPk(id);
    
    if (!booking) {
      return res.status(404).json({ code: 404, message: '预订不存在' });
    }

    if (booking.status === 'checked_in') {
      return res.status(400).json({ code: 400, message: '已入场的预订不能取消' });
    }

    await Booking.update(
      { status: 'cancelled' },
      { where: { id } }
    );

    res.json({ code: 200, message: '取消成功' });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/available', async (req, res) => {
  try {
    const { parkingLotId, startTime, endTime, floorId } = req.query;
    
    if (!parkingLotId || !startTime || !endTime) {
      return res.status(400).json({ code: 400, message: '参数不完整' });
    }

    const spaceWhere = { parkingLotId, status: 'available' };
    if (floorId) spaceWhere.floorId = floorId;

    const availableSpaces = await ParkingSpace.findAll({
      where: spaceWhere,
      include: [{
        model: Booking,
        where: {
          status: { $in: ['pending', 'paid', 'checked_in'] },
          startTime: { $lte: new Date(endTime) },
          endTime: { $gte: new Date(startTime) }
        },
        required: false
      }]
    });

    const result = availableSpaces
      .filter(space => !space.Bookings || space.Bookings.length === 0)
      .map(space => ({
        id: space.id,
        spaceNumber: space.spaceNumber,
        type: space.type,
        floorId: space.floorId,
        positionX: space.positionX,
        positionY: space.positionY
      }));

    res.json({ code: 200, data: result });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
