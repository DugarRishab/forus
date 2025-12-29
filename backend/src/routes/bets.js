import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Bet, User } from '../models/index.js';
import { notifyPartner } from '../services/pushService.js';

const router = express.Router();

// Get all bets
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { status } = req.query;
  
  const query = { participants: req.userId };
  if (status) query.status = status;
  
  const bets = await Bet.find(query)
    .populate('createdBy', 'name avatar')
    .populate('participants', 'name avatar')
    .populate('winner', 'name avatar')
    .sort({ createdAt: -1 });
  
  res.json(bets.map(bet => ({
    id: bet._id,
    createdBy: {
      id: bet.createdBy._id,
      name: bet.createdBy.name,
      avatar: bet.createdBy.avatar
    },
    participants: bet.participants.map(p => ({
      id: p._id,
      name: p.name,
      avatar: p.avatar
    })),
    description: bet.description,
    stakes: bet.stakes,
    deadline: bet.deadline,
    status: bet.status,
    winner: bet.winner ? {
      id: bet.winner._id,
      name: bet.winner.name
    } : null,
    createdAt: bet.createdAt
  })));
}));

// Create bet
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { description, stakes, deadline } = req.body;
  
  if (!description || !stakes) {
    return res.status(400).json({ error: 'Description and stakes required' });
  }
  
  const user = await User.findById(req.userId);
  
  if (!user.partnerId) {
    return res.status(400).json({ error: 'No partner linked' });
  }
  
  const bet = await Bet.create({
    createdBy: req.userId,
    participants: [req.userId, user.partnerId],
    description,
    stakes,
    deadline: deadline ? new Date(deadline) : null
  });
  
  // Notify partner
  await notifyPartner(req.userId, {
    title: '🎲 New Bet!',
    body: `${description} - Stakes: ${stakes}`,
    url: `/bets/${bet._id}`,
    data: { type: 'bet', betId: bet._id.toString() }
  });
  
  res.status(201).json({
    id: bet._id,
    description: bet.description,
    stakes: bet.stakes,
    status: bet.status,
    createdAt: bet.createdAt
  });
}));

// Resolve bet
router.post('/:id/resolve', authenticate, asyncHandler(async (req, res) => {
  const { winnerId } = req.body;
  
  const bet = await Bet.findOne({
    _id: req.params.id,
    participants: req.userId,
    status: 'active'
  });
  
  if (!bet) {
    return res.status(404).json({ error: 'Bet not found' });
  }
  
  if (!winnerId || !bet.participants.some(p => p.toString() === winnerId)) {
    return res.status(400).json({ error: 'Invalid winner' });
  }
  
  bet.status = 'resolved';
  bet.winner = winnerId;
  bet.resolvedBy = req.userId;
  bet.resolvedAt = new Date();
  await bet.save();
  
  // Notify
  const winner = await User.findById(winnerId);
  await notifyPartner(req.userId, {
    title: '🏆 Bet Resolved!',
    body: `${winner.name} won: ${bet.stakes}`,
    url: `/bets/${bet._id}`,
    data: { type: 'bet_resolved', betId: bet._id.toString() }
  });
  
  res.json({ success: true, bet });
}));

// Cancel bet
router.post('/:id/cancel', authenticate, asyncHandler(async (req, res) => {
  const bet = await Bet.findOneAndUpdate(
    {
      _id: req.params.id,
      participants: req.userId,
      status: 'active'
    },
    { status: 'cancelled' },
    { new: true }
  );
  
  if (!bet) {
    return res.status(404).json({ error: 'Bet not found' });
  }
  
  res.json({ success: true });
}));

// Delete bet
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const bet = await Bet.findOneAndDelete({
    _id: req.params.id,
    createdBy: req.userId
  });
  
  if (!bet) {
    return res.status(404).json({ error: 'Bet not found' });
  }
  
  res.json({ success: true });
}));

export default router;
