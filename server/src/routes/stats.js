const express = require('express');
const { Op, fn, col, literal } = require('sequelize');
const { ParkingRecord, ParkingSpace, ParkingSpaceUsage, ParkingLot, Booking } = require('../models');
const { adminAuthMiddleware } = require('../middleware/auth');
const moment = require('moment');

const router = express.Router();

router.get('/overview', adminAuthMiddleware, async (req, res) => {
  try {
    const { parkingLotId } = req.query;
    const where = parkingLotId ? { parkingLotId } : {};

    const [totalSpaces, occupiedSpaces, todayRecords, monthlyRecords, revenue] = await Promise.all([
      ParkingSpace.count({ where }),
      ParkingSpace.count({ where: { ...where, status: 'occupied' } }),
      ParkingRecord.count({
        where: {
          ...where,
          entryTime: { [Op.gte]: moment().startOf('day').toDate() }
        }
      }),
      ParkingRecord.count({
        where: {
          ...where,
          entryTime: { [Op.gte]: moment().startOf('month').toDate() }
        }
      }),
      ParkingRecord.sum('amount', {
        where: {
          ...where,
          paid: true,
          paymentTime: { [Op.gte]: moment().startOf('month').toDate() }
        }
      })
    ]);

    res.json({
      code: 200,
      data: {
        totalSpaces,
        occupiedSpaces,
        availableSpaces: totalSpaces - occupiedSpaces,
        occupancyRate: totalSpaces > 0 ? (occupiedSpaces / totalSpaces * 100).toFixed(1) : 0,
        isFull: totalSpaces > 0 && occupiedSpaces >= totalSpaces,
        todayRecords,
        monthlyRecords,
        monthlyRevenue: revenue || 0,
        avgDailyRecords: moment().date() > 0 ? Math.round(monthlyRecords / moment().date()) : 0
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/revenue', adminAuthMiddleware, async (req, res) => {
  try {
    const { parkingLotId, startDate, endDate, type = 'day' } = req.query;
    const where = { paid: true };
    if (parkingLotId) where.parkingLotId = parkingLotId;
    
    const start = startDate ? moment(startDate) : moment().subtract(30, 'days');
    const end = endDate ? moment(endDate) : moment();
    
    where.paymentTime = { [Op.between]: [start.toDate(), end.toDate()] };

    const groupFormat = type === 'month' ? '%Y-%m' : type === 'hour' ? '%Y-%m-%d %H:00' : '%Y-%m-%d';
    
    const records = await ParkingRecord.findAll({
      where,
      attributes: [
        [fn('DATE_FORMAT', col('paymentTime'), groupFormat), 'date'],
        [fn('COUNT', '*'), 'count'],
        [fn('SUM', col('amount')), 'revenue']
      ],
      group: [fn('DATE_FORMAT', col('paymentTime'), groupFormat)],
      order: [[fn('DATE_FORMAT', col('paymentTime'), groupFormat), 'ASC']]
    });

    res.json({
      code: 200,
      data: records.map(r => ({
        date: r.dataValues.date,
        count: parseInt(r.dataValues.count),
        revenue: parseFloat(r.dataValues.revenue) || 0
      }))
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/heatmap', adminAuthMiddleware, async (req, res) => {
  try {
    const { parkingLotId, date, floorId } = req.query;
    
    const usageWhere = {};
    if (date) {
      usageWhere.date = date;
    } else {
      usageWhere.date = { [Op.between]: [
        moment().subtract(7, 'days').format('YYYY-MM-DD'),
        moment().format('YYYY-MM-DD')
      ]};
    }

    const spaceWhere = {};
    if (parkingLotId) spaceWhere.parkingLotId = parkingLotId;
    if (floorId) spaceWhere.floorId = floorId;

    const spaces = await ParkingSpace.findAll({
      where: spaceWhere,
      include: [{
        model: ParkingSpaceUsage,
        where: usageWhere,
        required: false
      }]
    });

    const heatmapData = spaces.map(space => {
      const usages = space.ParkingSpaceUsages || [];
      const totalOccupiedMinutes = usages.reduce((sum, u) => sum + u.occupiedMinutes, 0);
      const totalPossibleMinutes = usages.length * 60;
      const usageRate = totalPossibleMinutes > 0 ? (totalOccupiedMinutes / totalPossibleMinutes * 100).toFixed(1) : 0;

      return {
        spaceId: space.id,
        spaceNumber: space.spaceNumber,
        floorId: space.floorId,
        positionX: space.positionX,
        positionY: space.positionY,
        width: space.width,
        height: space.height,
        usageRate: parseFloat(usageRate),
        totalOccupiedMinutes,
        hourData: usages.map(u => ({
          hour: u.hour,
          occupiedMinutes: u.occupiedMinutes,
          rate: (u.occupiedMinutes / 60 * 100).toFixed(1)
        }))
      };
    });

    const hourlyData = Array.from({ length: 24 }, (_, h) => {
      const hourUsages = heatmapData.flatMap(d => 
        d.hourData.filter(h2 => h2.hour === h)
      );
      const avgRate = hourUsages.length > 0
        ? (hourUsages.reduce((sum, h2) => sum + parseFloat(h2.rate), 0) / hourUsages.length).toFixed(1)
        : 0;
      return {
        hour: h,
        avgUsageRate: parseFloat(avgRate),
        count: hourUsages.length
      };
    });

    res.json({
      code: 200,
      data: {
        spaces: heatmapData,
        hourlyDistribution: hourlyData
      }
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/daily-report', adminAuthMiddleware, async (req, res) => {
  try {
    const { parkingLotId, startDate, endDate } = req.query;
    
    const start = startDate ? moment(startDate) : moment().subtract(7, 'days');
    const end = endDate ? moment(endDate) : moment();

    const records = await ParkingRecord.findAll({
      where: {
        ...(parkingLotId && { parkingLotId }),
        entryTime: { [Op.between]: [start.toDate(), end.toDate()] }
      },
      attributes: [
        [fn('DATE', col('entryTime')), 'date'],
        [fn('COUNT', '*'), 'totalEntries'],
        [fn('SUM', literal('CASE WHEN status = "completed" THEN 1 ELSE 0 END')), 'completed'],
        [fn('SUM', literal('CASE WHEN isMonthly = 1 THEN 1 ELSE 0 END')), 'monthlyCount'],
        [fn('SUM', col('amount')), 'revenue'],
        [fn('AVG', col('duration')), 'avgDuration']
      ],
      group: [fn('DATE', col('entryTime'))],
      order: [[fn('DATE', col('entryTime')), 'ASC']]
    });

    res.json({
      code: 200,
      data: records.map(r => ({
        date: r.dataValues.date,
        totalEntries: parseInt(r.dataValues.totalEntries),
        completed: parseInt(r.dataValues.completed),
        monthlyCount: parseInt(r.dataValues.monthlyCount),
        revenue: parseFloat(r.dataValues.revenue) || 0,
        avgDuration: r.dataValues.avgDuration ? Math.round(parseFloat(r.dataValues.avgDuration)) : 0
      }))
    });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

router.get('/space-usage', adminAuthMiddleware, async (req, res) => {
  try {
    const { parkingLotId, floorId } = req.query;
    const where = {};
    if (parkingLotId) where.parkingLotId = parkingLotId;
    if (floorId) where.floorId = floorId;

    const spaces = await ParkingSpace.findAll({
      where,
      include: [{
        model: ParkingSpaceUsage,
        where: { date: moment().format('YYYY-MM-DD') },
        required: false
      }]
    });

    const data = spaces.map(space => {
      const usages = space.ParkingSpaceUsages || [];
      const totalMinutes = usages.reduce((sum, u) => sum + u.occupiedMinutes, 0);
      return {
        spaceId: space.id,
        spaceNumber: space.spaceNumber,
        floorId: space.floorId,
        occupiedMinutes: totalMinutes,
        usageRate: ((totalMinutes / (24 * 60)) * 100).toFixed(1)
      };
    });

    data.sort((a, b) => parseFloat(b.usageRate) - parseFloat(a.usageRate));

    res.json({ code: 200, data });
  } catch (err) {
    res.status(500).json({ code: 500, message: err.message });
  }
});

module.exports = router;
