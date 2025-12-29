import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Conversation, Message, User } from '../models/index.js';

const router = express.Router();

// Get all conversations for user
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({
    participants: req.userId
  })
  .populate('participants', 'name email avatar')
  .sort({ updatedAt: -1 });
  
  res.json(conversations.map(conv => ({
    id: conv._id,
    participants: conv.participants.map(p => ({
      id: p._id,
      name: p.name,
      email: p.email,
      avatar: p.avatar
    })),
    lastMessage: conv.lastMessage,
    unreadCount: conv.unreadCount?.get(req.userId.toString()) || 0,
    updatedAt: conv.updatedAt
  })));
}));

// Get or create conversation with partner
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  
  if (!user.partnerId) {
    return res.status(400).json({ error: 'No partner linked' });
  }
  
  // Find existing conversation
  let conversation = await Conversation.findOne({
    participants: { $all: [req.userId, user.partnerId] }
  }).populate('participants', 'name email avatar');
  
  // Create if doesn't exist
  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.userId, user.partnerId],
      unreadCount: new Map()
    });
    conversation = await conversation.populate('participants', 'name email avatar');
  }
  
  res.json({
    id: conversation._id,
    participants: conversation.participants.map(p => ({
      id: p._id,
      name: p.name,
      email: p.email,
      avatar: p.avatar
    })),
    lastMessage: conversation.lastMessage,
    unreadCount: conversation.unreadCount?.get(req.userId.toString()) || 0
  });
}));

// Get conversation by ID
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.userId
  }).populate('participants', 'name email avatar');
  
  if (!conversation) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  
  res.json({
    id: conversation._id,
    participants: conversation.participants.map(p => ({
      id: p._id,
      name: p.name,
      email: p.email,
      avatar: p.avatar
    })),
    lastMessage: conversation.lastMessage,
    unreadCount: conversation.unreadCount?.get(req.userId.toString()) || 0
  });
}));

// Get messages in conversation
router.get('/:id/messages', authenticate, asyncHandler(async (req, res) => {
  const { limit = 50, before } = req.query;
  
  // Verify user is participant
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.userId
  });
  
  if (!conversation) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  
  const query = { 
    conversationId: req.params.id,
    deleted: { $ne: true }
  };
  
  if (before) {
    query.createdAt = { $lt: new Date(before) };
  }
  
  const messages = await Message.find(query)
    .sort({ createdAt: -1 })
    .limit(parseInt(limit))
    .populate('senderId', 'name avatar')
    .populate({
      path: 'replyTo',
      select: 'body senderId type',
      populate: { path: 'senderId', select: 'name' }
    });
  
  // Mark as read
  await conversation.updateOne({
    $set: { [`unreadCount.${req.userId}`]: 0 }
  });
  
  res.json(messages.map(msg => ({
    id: msg._id,
    conversationId: msg.conversationId,
    sender: {
      id: msg.senderId._id,
      name: msg.senderId.name,
      avatar: msg.senderId.avatar
    },
    type: msg.type,
    body: msg.body,
    attachments: msg.oneTimeView && msg.viewedAt ? [] : msg.attachments,
    oneTimeView: msg.oneTimeView,
    viewed: msg.viewedAt ? true : false,
    reactions: msg.reactions,
    replyTo: msg.replyTo ? {
      id: msg.replyTo._id,
      body: msg.replyTo.body,
      sender: msg.replyTo.senderId?.name || 'Unknown',
      type: msg.replyTo.type
    } : null,
    createdAt: msg.createdAt
  })));
}));

// Send message in conversation
router.post('/:id/messages', authenticate, asyncHandler(async (req, res) => {
  const { type = 'text', body, attachments = [], oneTimeView = false, replyTo } = req.body;
  
  // Verify user is participant
  const conversation = await Conversation.findOne({
    _id: req.params.id,
    participants: req.userId
  });
  
  if (!conversation) {
    return res.status(404).json({ error: 'Conversation not found' });
  }
  
  // Create message
  const message = await Message.create({
    conversationId: conversation._id,
    senderId: req.userId,
    type,
    body,
    attachments,
    oneTimeView,
    replyTo
  });
  
  // Update conversation
  const otherParticipant = conversation.participants.find(
    p => p.toString() !== req.userId.toString()
  );
  
  await conversation.updateOne({
    lastMessage: {
      body: type === 'text' ? body : `[${type}]`,
      senderId: req.userId,
      createdAt: new Date()
    },
    $inc: { [`unreadCount.${otherParticipant}`]: 1 }
  });
  
  // Emit socket event
  const io = req.app.get('io');
  if (io) {
    const populatedMessage = await message.populate('senderId', 'name avatar');
    io.to(`user:${otherParticipant}`).emit('message:new', {
      id: populatedMessage._id,
      conversationId: populatedMessage.conversationId,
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
    });
  }
  
  res.status(201).json({
    id: message._id,
    conversationId: message.conversationId,
    type: message.type,
    body: message.body,
    attachments: message.attachments,
    oneTimeView: message.oneTimeView,
    createdAt: message.createdAt
  });
}));

export default router;
