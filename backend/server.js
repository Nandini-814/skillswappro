const express    = require('express');
const mongoose   = require('mongoose');
const cors       = require('cors');
const dotenv     = require('dotenv');
const http       = require('http');
const socketIo   = require('socket.io');
const path       = require('path');
const bcrypt     = require('bcryptjs');
const User       = require('./models/User');

// Import routes and controllers
const authRoutes         = require('./routes/authRoutes');
const userRoutes         = require('./routes/userRoutes');
const matchRoutes        = require('./routes/matchRoutes');
const sessionRoutes      = require('./routes/sessionRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const adminRoutes        = require('./routes/adminRoutes');
const reportRoutes       = require('./routes/reportRoutes');
const { setSocketIO: setSessionSocketIO }        = require('./controllers/sessionController');
const { setSocket: setNotificationSocketIO }     = require('./controllers/notificationController');

dotenv.config();

const app    = express();
const server = http.createServer(app);

// ─── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = [
  process.env.CLIENT_URL,
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
].filter(Boolean);

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (mobile apps, curl, Postman)
    if (!origin) return callback(null, true);
    if (allowedOrigins.some(o => origin.startsWith(o))) return callback(null, true);
    return callback(new Error(`CORS blocked: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'x-auth-token', 'Authorization'],
  credentials: true,
}));

// ─── Socket.IO ────────────────────────────────────────────────────────────────
const io = socketIo(server, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'x-auth-token'],
    credentials: true,
  },
});

const sessionSocket      = io.of('/sessions');
const notificationSocket = io.of('/notifications');

setSessionSocketIO(sessionSocket);
setNotificationSocketIO(notificationSocket);

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve static files (uploads)
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads/profile-pictures', express.static(path.join(__dirname, 'uploads', 'profile-pictures')));
app.use('/uploads/message-uploads', express.static(path.join(__dirname, 'uploads', 'message-uploads')));
app.use('/uploads/report-images', express.static(path.join(__dirname, 'uploads', 'report-images')));

// ─── MongoDB connection ───────────────────────────────────────────────────────
mongoose
  .connect(process.env.MONGO_URI)
  .then(async () => {
    console.log('✅ Connected to MongoDB');

    const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
    if (ADMIN_EMAIL && ADMIN_PASSWORD) {
      let admin = await User.findOne({ email: ADMIN_EMAIL });
      if (!admin) {
        const salt = await bcrypt.genSalt(10);
        const hash = await bcrypt.hash(ADMIN_PASSWORD, salt);
        admin = new User({
          name:     ADMIN_NAME || 'Administrator',
          email:    ADMIN_EMAIL,
          password: hash,
          role:     'admin',
        });
        await admin.save();
        console.log('🚀 Admin user seeded:', ADMIN_EMAIL);
      }
    }
  })
  .catch(err => console.error('❌ MongoDB connection error:', err));

// ─── Routes ──────────────────────────────────────────────────────────────────
app.use('/api/auth',          authRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/matches',       matchRoutes);
app.use('/api/sessions',      sessionRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin',         adminRoutes);
app.use('/api/reports',       reportRoutes);

// ─── Socket handlers ─────────────────────────────────────────────────────────
sessionSocket.on('connection', (socket) => {
  console.log('User connected to session socket:', socket.id);
  socket.on('disconnect', () => {
    console.log('User disconnected from session socket:', socket.id);
  });
});

notificationSocket.on('connection', (socket) => {
  console.log('User connected to notification socket:', socket.id);
  socket.on('join', (userId) => {
    socket.join(`user_${userId}`);
    console.log(`User ${userId} joined notification room`);
  });
  socket.on('disconnect', () => {
    console.log('User disconnected from notification socket:', socket.id);
  });
});

// ─── Default route ────────────────────────────────────────────────────────────
app.get('/', (_req, res) => res.send('SkillSwap API is running ✅'));

// ─── Start server ─────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
