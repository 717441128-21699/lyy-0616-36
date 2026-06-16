const moment = require('moment');
const { HOURLY_RATE, MAX_DAILY_RATE } = require('../config');

function calculateParkingFee(entryTime, exitTime, hourlyRate = HOURLY_RATE, maxDailyRate = MAX_DAILY_RATE) {
  const entry = moment(entryTime);
  const exit = moment(exitTime);
  
  const totalMinutes = exit.diff(entry, 'minutes');
  const totalHours = Math.ceil(totalMinutes / 60);
  
  if (totalMinutes <= 30) {
    return { duration: totalMinutes, amount: 0, free: true };
  }
  
  const days = Math.floor(totalMinutes / (24 * 60));
  const remainingMinutes = totalMinutes % (24 * 60);
  const remainingHours = Math.ceil(remainingMinutes / 60);
  
  let amount = days * maxDailyRate + remainingHours * hourlyRate;
  amount = Math.min(amount, days * maxDailyRate + maxDailyRate);
  
  return {
    duration: totalMinutes,
    amount: Math.max(0, parseFloat(amount.toFixed(2))),
    free: false
  };
}

function generatePlateNumber() {
  const provinces = ['京', '津', '冀', '晋', '蒙', '辽', '吉', '黑', '沪', '苏', '浙', '皖', '闽', '赣', '鲁', '豫', '鄂', '湘', '粤', '桂', '琼', '渝', '川', '贵', '云', '藏', '陕', '甘', '青', '宁', '新'];
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const numbers = '0123456789';
  
  let plate = provinces[Math.floor(Math.random() * provinces.length)];
  plate += letters[Math.floor(Math.random() * letters.length)];
  for (let i = 0; i < 5; i++) {
    plate += Math.random() > 0.5 ? numbers[Math.floor(Math.random() * numbers.length)] : letters[Math.floor(Math.random() * letters.length)];
  }
  return plate;
}

function generateBookingNo() {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `BK${timestamp}${random}`;
}

function formatDate(date, format = 'YYYY-MM-DD HH:mm:ss') {
  return moment(date).format(format);
}

module.exports = {
  calculateParkingFee,
  generatePlateNumber,
  generateBookingNo,
  formatDate
};
