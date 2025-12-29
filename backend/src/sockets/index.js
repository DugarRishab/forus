import jwt from 'jsonwebtoken';
import { Session, User, Conversation, Message } from '../models/index.js';

// Map of userId to socket ids
const userSockets = new Map();

// Socket.io authentication middleware
export const socketAuthMiddleware = async (socket, next) => {
  try {
    // Get cookies from handshake
    const cookies = socket.handshake.headers.cookie || '';
    const authCookie = cookies.split(';')
      .find(c => c.trim().startsWith('auth_token='));
    
    if (!authCookie) {
      return next(new Error('Authentication required'));
    }
    
    const token = authCookie.split('=')[1];
    
    // Verify JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Check session
    const session = await Session.findOne({ jti: decoded.jti });
    if (!session || !session.isValid()) {
      return next(new Error('Session expired'));
    }
    
    // Get user
    const user = await User.findById(decoded.userId);
    if (!user) {
      return next(new Error('User not found'));
    }
    
    // Attach user to socket
    socket.userId = user._id;
    socket.user = user;
    
    next();
  } catch (error) {
    console.error('Socket auth error:', error.message);
    next(new Error('Authentication failed'));
  }
};

// Setup socket event handlers
export const setupSocketHandlers = (io) => {
  io.on('connection', async (socket) => {
    const userId = socket.userId.toString();
    console.log(`🔌 User connected: ${userId}`);
    
    // Join user's room
    socket.join(`user:${userId}`);
    
    // Track socket
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);
    
    // Notify partner of online status
    const user = socket.user;
    if (user.partnerId) {
      io.to(`user:${user.partnerId}`).emit('presence:change', {
        userId,
        status: 'online',
        timestamp: Date.now()
      });
    }
    
    // Handle message send
    socket.on('message:send', async (data, callback) => {
      try {
        const { conversationId, type, body, attachments, oneTimeView, replyTo } = data;
        
        // Verify participation
        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: socket.userId
        });
        
        if (!conversation) {
          return callback?.({ error: 'Conversation not found' });
        }
        
        // Create message
        const message = await Message.create({
          conversationId,
          senderId: socket.userId,
          type: type || 'text',
          body,
          attachments: attachments || [],
          oneTimeView: oneTimeView || false,
          replyTo
        });
        
        // Update conversation
        const otherParticipant = conversation.participants.find(
          p => p.toString() !== socket.userId.toString()
        );
        
        await conversation.updateOne({
          lastMessage: {
            body: type === 'text' ? body : `[${type}]`,
            senderId: socket.userId,
            createdAt: new Date()
          },
          $inc: { [`unreadCount.${otherParticipant}`]: 1 }
        });
        
        // Populate sender info
        const populatedMessage = await message.populate('senderId', 'name avatar');
        
        const messageData = {
          id: populatedMessage._id,
          conversationId,
          sender: {
            id: populatedMessage.senderId._id,
            name: populatedMessage.senderId.name,
            avatar: populatedMessage.senderId.avatar
          },
          type: populatedMessage.type,
          body: populatedMessage.body,
          attachments: populatedMessage.attachments,
          oneTimeView: populatedMessage.oneTimeView,
          createdAt: populatedMessage.createdAt
        };
        
        // Emit to recipient
        io.to(`user:${otherParticipant}`).emit('message:new', messageData);
        
        // Acknowledge to sender
        callback?.({ success: true, message: messageData });
        
      } catch (error) {
        console.error('Socket message:send error:', error);
        callback?.({ error: 'Failed to send message' });
      }
    });
    
    // Handle message viewed
    socket.on('message:viewed', async (data) => {
      const { messageId } = data;
      
      try {
        const message = await Message.findById(messageId);
        if (!message) return;
        
        // Notify sender
        io.to(`user:${message.senderId}`).emit('message:viewed', {
          messageId,
          viewedAt: new Date()
        });
      } catch (error) {
        console.error('Socket message:viewed error:', error);
      }
    });
    
    // Handle typing indicators
    socket.on('typing:start', async (data) => {
      const { conversationId } = data;
      
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;
        
        const otherParticipant = conversation.participants.find(
          p => p.toString() !== socket.userId.toString()
        );
        
        io.to(`user:${otherParticipant}`).emit('typing', {
          conversationId,
          userId: socket.userId,
          isTyping: true
        });
      } catch (error) {
        console.error('Socket typing:start error:', error);
      }
    });
    
    socket.on('typing:stop', async (data) => {
      const { conversationId } = data;
      
      try {
        const conversation = await Conversation.findById(conversationId);
        if (!conversation) return;
        
        const otherParticipant = conversation.participants.find(
          p => p.toString() !== socket.userId.toString()
        );
        
        io.to(`user:${otherParticipant}`).emit('typing', {
          conversationId,
          userId: socket.userId,
          isTyping: false
        });
      } catch (error) {
        console.error('Socket typing:stop error:', error);
      }
    });
    
    // Handle presence updates
    socket.on('presence:update', (data) => {
      const { status } = data;
      
      if (user.partnerId) {
        io.to(`user:${user.partnerId}`).emit('presence:change', {
          userId,
          status,
          timestamp: Date.now()
        });
      }
    });
    
    // Handle disconnect
    socket.on('disconnect', () => {
      console.log(`🔌 User disconnected: ${userId}`);
      
      // Remove from tracking
      const sockets = userSockets.get(userId);
      if (sockets) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          userSockets.delete(userId);
          
          // Notify partner of offline status
          if (user.partnerId) {
            io.to(`user:${user.partnerId}`).emit('presence:change', {
              userId,
              status: 'offline',
              timestamp: Date.now()
            });
          }
        }
      }
    });
  });
};

// Helper to check if user is online
export const isUserOnline = (userId) => {
  return userSockets.has(userId.toString()) && userSockets.get(userId.toString()).size > 0;
};

// Helper to emit to user
export const emitToUser = (io, userId, event, data) => {
  io.to(`user:${userId}`).emit(event, data);
};
