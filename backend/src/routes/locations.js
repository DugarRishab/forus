import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { LocationPin, User } from '../models/index.js';

const router = express.Router();

// Get all location pins
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { category } = req.query;
  
  const user = await User.findById(req.userId);
  const userIds = user.partnerId ? [req.userId, user.partnerId] : [req.userId];
  
  const query = { userId: { $in: userIds } };
  if (category) query.category = category;
  
  const locations = await LocationPin.find(query)
    .populate('userId', 'name avatar')
    .sort({ createdAt: -1 });
  
  res.json(locations.map(loc => ({
    id: loc._id,
    label: loc.label,
    description: loc.description,
    lat: loc.lat,
    lng: loc.lng,
    address: loc.address,
    category: loc.category,
    emoji: loc.emoji,
    photos: loc.photos,
    visitedAt: loc.visitedAt,
    createdBy: {
      id: loc.userId._id,
      name: loc.userId.name
    },
    createdAt: loc.createdAt
  })));
}));

// Create location pin
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { label, description, lat, lng, address, category, emoji, photos, visitedAt } = req.body;
  
  if (!label || lat === undefined || lng === undefined) {
    return res.status(400).json({ error: 'Label, lat, and lng required' });
  }
  
  const location = await LocationPin.create({
    userId: req.userId,
    label,
    description,
    lat,
    lng,
    address,
    category: category || 'other',
    emoji: emoji || '📍',
    photos: photos || [],
    visitedAt: visitedAt ? new Date(visitedAt) : null
  });
  
  res.status(201).json({
    id: location._id,
    label: location.label,
    lat: location.lat,
    lng: location.lng,
    category: location.category,
    createdAt: location.createdAt
  });
}));

// Update location pin
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const { label, description, lat, lng, address, category, emoji, photos, visitedAt } = req.body;
  
  const location = await LocationPin.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId },
    {
      label,
      description,
      lat,
      lng,
      address,
      category,
      emoji,
      photos,
      visitedAt: visitedAt ? new Date(visitedAt) : null
    },
    { new: true }
  );
  
  if (!location) {
    return res.status(404).json({ error: 'Location not found' });
  }
  
  res.json({
    id: location._id,
    label: location.label,
    lat: location.lat,
    lng: location.lng
  });
}));

// Delete location pin
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const location = await LocationPin.findOneAndDelete({
    _id: req.params.id,
    userId: req.userId
  });
  
  if (!location) {
    return res.status(404).json({ error: 'Location not found' });
  }
  
  res.json({ success: true });
}));

export default router;
