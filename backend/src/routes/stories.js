import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { Story, User } from '../models/index.js';
import { uploadSingle } from '../middleware/upload.js';
import { uploadFile, deleteFile } from '../services/uploadService.js';
import { notifyPartner } from '../services/pushService.js';

const router = express.Router();

// Get active stories (not expired)
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  const userIds = user.partnerId ? [req.userId, user.partnerId] : [req.userId];
  
  const stories = await Story.find({
    userId: { $in: userIds },
    expireAt: { $gt: new Date() }
  })
  .populate('userId', 'name avatar')
  .sort({ createdAt: -1 });
  
  res.json(stories.map(story => ({
    id: story._id,
    user: {
      id: story.userId._id,
      name: story.userId.name,
      avatar: story.userId.avatar
    },
    mediaUrl: story.mediaUrl,
    thumbnailUrl: story.thumbnailUrl,
    mediaType: story.mediaType,
    caption: story.caption,
    duration: story.duration,
    viewed: story.viewedBy.some(v => v.userId.toString() === req.userId.toString()),
    reactions: story.reactions,
    expireAt: story.expireAt,
    createdAt: story.createdAt
  })));
}));

// Create story
router.post('/', authenticate, uploadSingle, asyncHandler(async (req, res) => {
  const { caption, duration, mediaType } = req.body;
  
  if (!req.file) {
    return res.status(400).json({ error: 'Media file required' });
  }
  
  // Upload to storage
  const uploadResult = await uploadFile(req.file, { 
    folder: 'stories',
    resourceType: mediaType || 'auto'
  });
  
  const story = await Story.create({
    userId: req.userId,
    mediaUrl: uploadResult.url,
    mediaKey: uploadResult.key,
    thumbnailUrl: uploadResult.thumbnailUrl,
    mediaType: mediaType || (req.file.mimetype.startsWith('video') ? 'video' : 'image'),
    caption: caption || '',
    duration: duration || 5,
    expireAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
  });
  
  // Notify partner
  await notifyPartner(req.userId, {
    title: '📖 New Story!',
    body: caption || 'New story posted',
    url: '/stories',
    data: { type: 'story', storyId: story._id.toString() }
  });
  
  res.status(201).json({
    id: story._id,
    mediaUrl: story.mediaUrl,
    mediaType: story.mediaType,
    expireAt: story.expireAt,
    createdAt: story.createdAt
  });
}));

// Mark story as viewed
router.post('/:id/view', authenticate, asyncHandler(async (req, res) => {
  const story = await Story.findById(req.params.id);
  
  if (!story) {
    return res.status(404).json({ error: 'Story not found' });
  }
  
  // Check if already viewed
  const alreadyViewed = story.viewedBy.some(
    v => v.userId.toString() === req.userId.toString()
  );
  
  if (!alreadyViewed) {
    story.viewedBy.push({
      userId: req.userId,
      viewedAt: new Date()
    });
    await story.save();
  }
  
  res.json({ success: true });
}));

// React to story
router.post('/:id/react', authenticate, asyncHandler(async (req, res) => {
  const { emoji } = req.body;
  
  if (!emoji) {
    return res.status(400).json({ error: 'Emoji required' });
  }
  
  const story = await Story.findById(req.params.id);
  
  if (!story) {
    return res.status(404).json({ error: 'Story not found' });
  }
  
  // Remove existing reaction and add new one
  story.reactions = story.reactions.filter(
    r => r.userId.toString() !== req.userId.toString()
  );
  
  story.reactions.push({
    userId: req.userId,
    emoji,
    createdAt: new Date()
  });
  
  await story.save();
  
  res.json({ success: true, reactions: story.reactions });
}));

// Delete story
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const story = await Story.findOne({
    _id: req.params.id,
    userId: req.userId
  });
  
  if (!story) {
    return res.status(404).json({ error: 'Story not found' });
  }
  
  // Delete media from storage
  if (story.mediaKey) {
    await deleteFile(story.mediaKey);
  }
  
  await story.deleteOne();
  
  res.json({ success: true });
}));

export default router;
