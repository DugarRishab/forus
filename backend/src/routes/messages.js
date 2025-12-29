import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Message, Conversation } from '../models/index.js';
import { deleteFile } from '../services/uploadService.js';

const router = express.Router();

// View one-time message (marks as viewed and returns temporary access)
router.post('/:id/view', authenticate, asyncHandler(async (req, res) => {
  const message = await Message.findById(req.params.id);
  
  if (!message) {
    return res.status(404).json({ error: 'Message not found' });
  }
  
  // Verify user is recipient (not sender)
  const conversation = await Conversation.findOne({
    _id: message.conversationId,
    participants: req.userId
  });
  
  if (!conversation) {
    return res.status(404).json({ error: 'Message not found' });
  }
  
  // Can't view own one-time messages or already viewed
  if (message.senderId.toString() === req.userId.toString()) {
    return res.status(400).json({ error: 'Cannot view your own one-time message' });
  }
  
  if (!message.oneTimeView) {
    // Not a one-time view message, just return it
    return res.json({
      id: message._id,
      attachments: message.attachments,
      body: message.body
    });
  }
  
  if (message.viewedAt) {
    return res.status(410).json({ error: 'Message already viewed and deleted' });
  }
  
  // Mark as viewed
  message.viewedAt = new Date();
  await message.save();
  
  // Return content with temporary access (content will be deleted after)
  const response = {
    id: message._id,
    body: message.body,
    attachments: message.attachments,
    expiresIn: 30 // seconds
  };
  
  // Schedule deletion of attachments
  setTimeout(async () => {
    try {
      // Delete attachments from storage
      for (const attachment of message.attachments) {
        if (attachment.key) {
          await deleteFile(attachment.key);
        }
      }
      
      // Clear attachment data from message
      message.attachments = [];
      message.body = '[Message viewed]';
      await message.save();
    } catch (error) {
      console.error('Error cleaning up one-time message:', error);
    }
  }, 30000); // 30 seconds
  
  // Notify sender that message was viewed
  const io = req.app.get('io');
  if (io) {
    io.to(`user:${message.senderId}`).emit('message:viewed', {
      messageId: message._id,
      viewedAt: message.viewedAt
    });
  }
  
  res.json(response);
}));

// Add reaction to message
router.post('/:id/react', authenticate, asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  
  if (!emoji) {
    return res.status(400).json({ error: 'Emoji required' });
  }
  
  const message = await Message.findById(req.params.id);
  
  if (!message) {
    return res.status(404).json({ error: 'Message not found' });
  }
  
  // Verify user is participant
  const conversation = await Conversation.findOne({
    _id: message.conversationId,
    participants: req.userId
  });
  
  if (!conversation) {
    return res.status(404).json({ error: 'Message not found' });
  }
  
  // Remove existing reaction from this user
  message.reactions = message.reactions.filter(
    r => r.userId.toString() !== req.userId.toString()
  );
  
  // Add new reaction
  message.reactions.push({
    userId: req.userId,
    emoji,
    createdAt: new Date()
  });
  
  await message.save();
  
  // Notify via socket
  const io = req.app.get('io');
  if (io) {
    const otherParticipant = conversation.participants.find(
      p => p.toString() !== req.userId.toString()
    );
    io.to(`user:${otherParticipant}`).emit('message:reaction', {
      messageId: message._id,
      reactions: message.reactions
    });
  }
  
  res.json({ success: true, reactions: message.reactions });
}));

// Delete message
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const message = await Message.findOne({
    _id: req.params.id,
    senderId: req.userId
  });
  
  if (!message) {
    return res.status(404).json({ error: 'Message not found' });
  }
  
  message.deleted = true;
  message.body = '[Message deleted]';
  await message.save();
  
  res.json({ success: true });
}));

export default router;
