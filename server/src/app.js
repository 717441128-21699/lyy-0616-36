const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const { PORT } = require('./config');
const initDatabase = require('../init');
const { SensorSimulationService, OvernightNotificationService, UsageStatisticsService } = require('./services/simulation');

const authRoutes = require('./routes/auth');
const parkingRoutes = require('./routes/parking');
const recordsRoutes = require('./routes/records');
const bookingRoutes = require('./routes/booking');
const monthlyRoutes = require('./routes/monthly');
const statsRoutes = require('./routes/stats');
const miniprogramRoutes = require('./routes/miniprogram');

const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const app = express();
const server = http.createServer(app);
const io = require('socket.io')(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/parking', parkingRoutes);
app.use('/api/records', recordsRoutes);
app.use('/api/booking', bookingRoutes);
app.use('/api/monthly', monthlyRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/miniprogram', miniprogramRoutes);

app.get('/api/health', (req, res) => {
  res.json({ code: 200, data: { status: 'ok', timestamp: new Date().toISOString() } });
});

app.use(express.static(path.join(__dirname, '../admin/dist')));

app.get('*', (req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ code: 404, message: 'API not found' });
  }
  res.sendFile(path.join(__dirname, '../../admin/dist/index.html'));
});

io.on('connection', (socket) => {
  console.log('客户端已连接:', socket.id);
  
  socket.emit('connection:established', {
    message: '已连接到停车场管理系统',
    timestamp: new Date().toISOString()
  });

  socket.on('parking:request-update', async () => {
    try {
      const sensorService = require('./src/services/simulation');
    } catch (e) {}
  });

  socket.on('disconnect', () => {
    console.log('客户端已断开:', socket.id);
  });
});

async function startServer() {
  await initDatabase();

  const sensorService = new SensorSimulationService(io, 5000);
  const overnightService = new OvernightNotificationService(io, 60000);
  const statsService = new UsageStatisticsService();

  await sensorService.start();
  await overnightService.start();
  await statsService.start();

  server.listen(PORT, () => {
    console.log('========================================');
    console.log('🚗 停车场智能管理系统已启动');
    console.log(`📍 服务地址: http://localhost:${PORT}`);
    console.log(`🔌 WebSocket: ws://localhost:${PORT}`);
    console.log(`📊 管理后台: http://localhost:${PORT}`);
    console.log('👤 默认账号: admin / admin123');
    console.log('========================================');
  });
}

startServer().catch(err => {
  console.error('启动失败:', err);
  process.exit(1);
});
