import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Letter, User } from '../models/index.js';
import { notifyPartner } from '../services/pushService.js';

const router = express.Router();

// Get all letters for user
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const letters = await Letter.find({
    $or: [
      { fromUserId: req.userId },
      { toUserId: req.userId }
    ]
  })
  .populate('fromUserId', 'name avatar')
  .populate('toUserId', 'name avatar')
  .sort({ createdAt: -1 });
  
  res.json(letters.map(letter => ({
    id: letter._id,
    from: {
      id: letter.fromUserId._id,
      name: letter.fromUserId.name,
      avatar: letter.fromUserId.avatar
    },
    to: {
      id: letter.toUserId._id,
      name: letter.toUserId.name,
      avatar: letter.toUserId.avatar
    },
    title: letter.title,
    content: letter.content,
    attachments: letter.attachments,
    mood: letter.mood,
    isRead: letter.isRead,
    isMine: letter.fromUserId._id.toString() === req.userId.toString(),
    createdAt: letter.createdAt
  })));
}));

// Get single letter
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const letter = await Letter.findOne({
    _id: req.params.id,
    $or: [
      { fromUserId: req.userId },
      { toUserId: req.userId }
    ]
  })
  .populate('fromUserId', 'name avatar')
  .populate('toUserId', 'name avatar');
  
  if (!letter) {
    return res.status(404).json({ error: 'Letter not found' });
  }
  
  // Mark as read if recipient is viewing
  if (letter.toUserId._id.toString() === req.userId.toString() && !letter.isRead) {
    letter.isRead = true;
    letter.readAt = new Date();
    await letter.save();
  }
  
  res.json({
    id: letter._id,
    from: {
      id: letter.fromUserId._id,
      name: letter.fromUserId.name,
      avatar: letter.fromUserId.avatar
    },
    to: {
      id: letter.toUserId._id,
      name: letter.toUserId.name,
      avatar: letter.toUserId.avatar
    },
    title: letter.title,
    content: letter.content,
    attachments: letter.attachments,
    mood: letter.mood,
    isRead: letter.isRead,
    readAt: letter.readAt,
    createdAt: letter.createdAt
  });
}));

// Create letter
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { title, content, attachments, mood } = req.body;
  
  if (!content) {
    return res.status(400).json({ error: 'Content is required' });
  }
  
  const user = await User.findById(req.userId);
  
  if (!user.partnerId) {
    return res.status(400).json({ error: 'No partner linked' });
  }
  
  const letter = await Letter.create({
    fromUserId: req.userId,
    toUserId: user.partnerId,
    title,
    content,
    attachments: attachments || [],
    mood: mood || 'love'
  });
  
  // Notify partner
  await notifyPartner(req.userId, {
    title: '💌 New Letter',
    body: title || 'You received a new letter!',
    url: `/letters/${letter._id}`,
    data: { type: 'letter', letterId: letter._id.toString() }
  });
  
  res.status(201).json({
    id: letter._id,
    title: letter.title,
    content: letter.content,
    mood: letter.mood,
    createdAt: letter.createdAt
  });
}));

// Delete letter
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const letter = await Letter.findOneAndDelete({
    _id: req.params.id,
    fromUserId: req.userId
  });
  
  if (!letter) {
    return res.status(404).json({ error: 'Letter not found' });
  }
  
  res.json({ success: true });
}));

export default router;
