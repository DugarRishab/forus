import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { User, Message, Letter, Event, ToDo, Conversation } from '../models/index.js';
import { getSharedStreak, updateStreak, hasCheckedInToday } from '../services/streakService.js';

const router = express.Router();

// Get stats for the couple
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId).populate('partnerId', 'name avatar createdAt');
  
  if (!user.partnerId) {
    return res.json({
      hasPartner: false,
      streak: { current: 0, longest: 0 }
    });
  }
  
  const userIds = [req.userId, user.partnerId._id];
  
  // Get conversation
  const conversation = await Conversation.findOne({
    participants: { $all: userIds }
  });
  
  // Count messages
  const messageCount = conversation 
    ? await Message.countDocuments({ conversationId: conversation._id })
    : 0;
  
  // Count other items
  const [letterCount, eventCount, todoCount, completedTodoCount] = await Promise.all([
    Letter.countDocuments({ $or: [{ fromUserId: { $in: userIds } }, { toUserId: { $in: userIds } }] }),
    Event.countDocuments({ createdBy: { $in: userIds } }),
    ToDo.countDocuments({ $or: [{ createdBy: { $in: userIds } }, { assignedTo: { $in: userIds } }] }),
    ToDo.countDocuments({ 
      $or: [{ createdBy: { $in: userIds } }, { assignedTo: { $in: userIds } }],
      completedAt: { $ne: null }
    })
  ]);
  
  // Get streak info
  const streak = await getSharedStreak(req.userId);
  const checkedInToday = await hasCheckedInToday(req.userId);
  
  // Calculate days together
  const earliestDate = new Date(Math.min(
    new Date(user.createdAt).getTime(),
    new Date(user.partnerId.createdAt).getTime()
  ));
  const daysTogether = Math.floor((Date.now() - earliestDate.getTime()) / (1000 * 60 * 60 * 24));
  
  res.json({
    hasPartner: true,
    partner: {
      id: user.partnerId._id,
      name: user.partnerId.name,
      avatar: user.partnerId.avatar
    },
    stats: {
      daysTogether,
      messageCount,
      letterCount,
      eventCount,
      todoCount,
      completedTodoCount
    },
    streak,
    checkedInToday
  });
}));

// Check in (update streak)
router.post('/checkin', authenticate, asyncHandler(async (req, res) => {
  const streak = await updateStreak(req.userId);
  const sharedStreak = await getSharedStreak(req.userId);
  
  res.json({
    success: true,
    streak: sharedStreak
  });
}));

export default router;
