import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Coupon, User } from '../models/index.js';
import { notifyPartner, sendNotification } from '../services/pushService.js';

const router = express.Router();

// Get all coupons for user
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { type } = req.query; // 'received' or 'given'
  
  let query;
  if (type === 'given') {
    query = { createdBy: req.userId };
  } else if (type === 'received') {
    query = { forUser: req.userId };
  } else {
    query = { $or: [{ createdBy: req.userId }, { forUser: req.userId }] };
  }
  
  const coupons = await Coupon.find(query)
    .populate('createdBy', 'name avatar')
    .populate('forUser', 'name avatar')
    .sort({ createdAt: -1 });
  
  res.json(coupons.map(coupon => ({
    id: coupon._id,
    title: coupon.title,
    description: coupon.description,
    emoji: coupon.emoji,
    category: coupon.category,
    singleUse: coupon.singleUse,
    isUsed: !!coupon.usedAt,
    usedAt: coupon.usedAt,
    expiresAt: coupon.expiresAt,
    isExpired: coupon.expiresAt && new Date(coupon.expiresAt) < new Date(),
    createdBy: {
      id: coupon.createdBy._id,
      name: coupon.createdBy.name
    },
    forUser: {
      id: coupon.forUser._id,
      name: coupon.forUser.name
    },
    isMine: coupon.forUser._id.toString() === req.userId.toString(),
    createdAt: coupon.createdAt
  })));
}));

// Create coupon
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { title, description, emoji, category, singleUse, expiresAt } = req.body;
  
  if (!title) {
    return res.status(400).json({ error: 'Title required' });
  }
  
  const user = await User.findById(req.userId);
  
  if (!user.partnerId) {
    return res.status(400).json({ error: 'No partner linked' });
  }
  
  const coupon = await Coupon.create({
    createdBy: req.userId,
    forUser: user.partnerId,
    title,
    description,
    emoji: emoji || '🎟️',
    category: category || 'other',
    singleUse: singleUse !== false,
    expiresAt: expiresAt ? new Date(expiresAt) : null
  });
  
  // Notify partner
  await notifyPartner(req.userId, {
    title: `${coupon.emoji} New Coupon!`,
    body: title,
    url: `/coupons/${coupon._id}`,
    data: { type: 'coupon', couponId: coupon._id.toString() }
  });
  
  res.status(201).json({
    id: coupon._id,
    title: coupon.title,
    emoji: coupon.emoji,
    createdAt: coupon.createdAt
  });
}));

// Redeem coupon
router.post('/:id/redeem', authenticate, asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOne({
    _id: req.params.id,
    forUser: req.userId,
    usedAt: null
  });
  
  if (!coupon) {
    return res.status(404).json({ error: 'Coupon not found or already used' });
  }
  
  // Check expiry
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return res.status(400).json({ error: 'Coupon has expired' });
  }
  
  coupon.usedAt = new Date();
  await coupon.save();
  
  // Notify creator
  await sendNotification(coupon.createdBy, {
    title: '🎉 Coupon Redeemed!',
    body: `Your coupon "${coupon.title}" was redeemed!`,
    url: `/coupons/${coupon._id}`,
    data: { type: 'coupon_redeemed', couponId: coupon._id.toString() }
  });
  
  res.json({ 
    success: true, 
    coupon: {
      id: coupon._id,
      title: coupon.title,
      usedAt: coupon.usedAt
    }
  });
}));

// Delete coupon
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const coupon = await Coupon.findOneAndDelete({
    _id: req.params.id,
    createdBy: req.userId
  });
  
  if (!coupon) {
    return res.status(404).json({ error: 'Coupon not found' });
  }
  
  res.json({ success: true });
}));

export default router;
