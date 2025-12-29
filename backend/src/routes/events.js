import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Event, User } from '../models/index.js';
import { notifyPartner } from '../services/pushService.js';

const router = express.Router();

// Get all events
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { start, end, category } = req.query;
  
  const user = await User.findById(req.userId);
  const userIds = user.partnerId ? [req.userId, user.partnerId] : [req.userId];
  
  const query = { createdBy: { $in: userIds } };
  
  if (start || end) {
    query.date = {};
    if (start) query.date.$gte = new Date(start);
    if (end) query.date.$lte = new Date(end);
  }
  
  if (category) query.category = category;
  
  const events = await Event.find(query)
    .populate('createdBy', 'name avatar')
    .sort({ date: 1 });
  
  res.json(events.map(event => ({
    id: event._id,
    title: event.title,
    description: event.description,
    date: event.date,
    endDate: event.endDate,
    allDay: event.allDay,
    remindAt: event.remindAt,
    recurring: event.recurring,
    category: event.category,
    emoji: event.emoji,
    color: event.color,
    createdBy: {
      id: event.createdBy._id,
      name: event.createdBy.name
    },
    createdAt: event.createdAt
  })));
}));

// Get single event
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const event = await Event.findById(req.params.id)
    .populate('createdBy', 'name avatar');
  
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  
  res.json({
    id: event._id,
    title: event.title,
    description: event.description,
    date: event.date,
    endDate: event.endDate,
    allDay: event.allDay,
    remindAt: event.remindAt,
    recurring: event.recurring,
    category: event.category,
    emoji: event.emoji,
    color: event.color,
    createdBy: {
      id: event.createdBy._id,
      name: event.createdBy.name
    }
  });
}));

// Create event
router.post('/', authenticate, asyncHandler(async (req, res) => {
  const { title, description, date, endDate, allDay, remindAt, recurring, category, emoji, color } = req.body;
  
  if (!title || !date) {
    return res.status(400).json({ error: 'Title and date required' });
  }
  
  const event = await Event.create({
    createdBy: req.userId,
    title,
    description,
    date: new Date(date),
    endDate: endDate ? new Date(endDate) : null,
    allDay: allDay || false,
    remindAt: remindAt ? new Date(remindAt) : null,
    recurring: recurring || 'none',
    category: category || 'other',
    emoji: emoji || '📅',
    color: color || '#d64080'
  });
  
  // Notify partner
  await notifyPartner(req.userId, {
    title: `${event.emoji} New Event`,
    body: `${title} on ${new Date(date).toLocaleDateString()}`,
    url: `/calendar/${event._id}`,
    data: { type: 'event', eventId: event._id.toString() }
  });
  
  res.status(201).json({
    id: event._id,
    title: event.title,
    date: event.date,
    category: event.category,
    createdAt: event.createdAt
  });
}));

// Update event
router.put('/:id', authenticate, asyncHandler(async (req, res) => {
  const { title, description, date, endDate, allDay, remindAt, recurring, category, emoji, color } = req.body;
  
  const event = await Event.findOneAndUpdate(
    { _id: req.params.id, createdBy: req.userId },
    {
      title,
      description,
      date: date ? new Date(date) : undefined,
      endDate: endDate ? new Date(endDate) : null,
      allDay,
      remindAt: remindAt ? new Date(remindAt) : null,
      reminderSent: remindAt ? false : undefined, // Reset if reminder changed
      recurring,
      category,
      emoji,
      color
    },
    { new: true }
  );
  
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  
  res.json({
    id: event._id,
    title: event.title,
    date: event.date,
    remindAt: event.remindAt,
    category: event.category
  });
}));

// Delete event
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const event = await Event.findOneAndDelete({
    _id: req.params.id,
    createdBy: req.userId
  });
  
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  
  res.json({ success: true });
}));

export default router;
