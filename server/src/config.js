module.exports = {
  PORT: process.env.PORT || 3000,
  JWT_SECRET: process.env.JWT_SECRET || 'parking-secret-key-2024',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h',
  
  PARKING_RATE: {
    FREE_MINUTES: 30,
    RATE_PER_HOUR: 5,
    DAILY_CAP: 50
  },
  
  OVERNIGHT_THRESHOLD_HOURS: 12,
  
  SIMULATION: {
    ENABLED: true,
    UPDATE_INTERVAL: 5000,
    OCCUPANCY_RATIO: 0.6
  }
};
