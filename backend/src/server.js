import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';

import { connectDB } from './config/db.js';
import { configureWebPush } from './config/webpush.js';
import { socketAuthMiddleware, setupSocketHandlers } from './sockets/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { startReminderScheduler } from './services/reminderService.js';

// Routes
import authRoutes from './routes/auth.js';
import pushRoutes from './routes/push.js';
import conversationRoutes from './routes/conversations.js';
import messageRoutes from './routes/messages.js';
import letterRoutes from './routes/letters.js';
import betRoutes from './routes/bets.js';
import eventRoutes from './routes/events.js';
import couponRoutes from './routes/coupons.js';
import storyRoutes from './routes/stories.js';
import todoRoutes from './routes/todos.js';
import locationRoutes from './routes/locations.js';
import voiceRoutes from './routes/voice.js';
import uploadRoutes from './routes/uploads.js';
import statsRoutes from './routes/stats.js';

const app = express();
const httpServer = createServer(app);

// Trust proxy for express-rate-limit behind Nginx
app.set('trust proxy', 1);

// Socket.io setup with CORS
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }
});

// Connect to MongoDB
connectDB();

// Configure Web Push
configureWebPush();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: { error: 'Too many requests, please try again later' }
});
app.use('/api/', limiter);

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/push', pushRoutes);
app.use('/api/v1/conversations', conversationRoutes);
app.use('/api/v1/messages', messageRoutes);
app.use('/api/v1/letters', letterRoutes);
app.use('/api/v1/bets', betRoutes);
app.use('/api/v1/events', eventRoutes);
app.use('/api/v1/coupons', couponRoutes);
app.use('/api/v1/stories', storyRoutes);
app.use('/api/v1/todos', todoRoutes);
app.use('/api/v1/locations', locationRoutes);
app.use('/api/v1/voice', voiceRoutes);
app.use('/api/v1/uploads', uploadRoutes);
app.use('/api/v1/stats', statsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Socket.io authentication and handlers
io.use(socketAuthMiddleware);
setupSocketHandlers(io);

// Make io accessible to routes
app.set('io', io);

// Error handler
app.use(errorHandler);

// Start reminder scheduler
startReminderScheduler();

const PORT = process.env.PORT || 5000;

httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📡 Socket.io ready for connections`);
});

export { app, io };
