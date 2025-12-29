import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { VoiceNote, User } from '../models/index.js';
import { uploadSingle } from '../middleware/upload.js';
import { uploadFile, deleteFile } from '../services/uploadService.js';

const router = express.Router();

// Get all voice notes
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findById(req.userId);
  const userIds = user.partnerId ? [req.userId, user.partnerId] : [req.userId];
  
  const voiceNotes = await VoiceNote.find({
    userId: { $in: userIds }
  })
  .populate('userId', 'name avatar')
  .sort({ createdAt: -1 });
  
  res.json(voiceNotes.map(note => ({
    id: note._id,
    url: note.url,
    duration: note.duration,
    waveform: note.waveform,
    createdBy: {
      id: note.userId._id,
      name: note.userId.name,
      avatar: note.userId.avatar
    },
    createdAt: note.createdAt
  })));
}));

// Get single voice note
router.get('/:id', authenticate, asyncHandler(async (req, res) => {
  const voiceNote = await VoiceNote.findById(req.params.id)
    .populate('userId', 'name avatar');
  
  if (!voiceNote) {
    return res.status(404).json({ error: 'Voice note not found' });
  }
  
  res.json({
    id: voiceNote._id,
    url: voiceNote.url,
    duration: voiceNote.duration,
    waveform: voiceNote.waveform,
    createdBy: {
      id: voiceNote.userId._id,
      name: voiceNote.userId.name
    },
    createdAt: voiceNote.createdAt
  });
}));

// Create voice note
router.post('/', authenticate, uploadSingle, asyncHandler(async (req, res) => {
  const { duration, waveform } = req.body;
  
  if (!req.file) {
    return res.status(400).json({ error: 'Audio file required' });
  }
  
  // Upload to storage
  const uploadResult = await uploadFile(req.file, { 
    folder: 'voice',
    resourceType: 'video' // Cloudinary uses video for audio
  });
  
  const voiceNote = await VoiceNote.create({
    userId: req.userId,
    url: uploadResult.url,
    key: uploadResult.key,
    duration: parseFloat(duration) || uploadResult.duration || 0,
    waveform: waveform ? JSON.parse(waveform) : []
  });
  
  res.status(201).json({
    id: voiceNote._id,
    url: voiceNote.url,
    duration: voiceNote.duration,
    createdAt: voiceNote.createdAt
  });
}));

// Delete voice note
router.delete('/:id', authenticate, asyncHandler(async (req, res) => {
  const voiceNote = await VoiceNote.findOne({
    _id: req.params.id,
    userId: req.userId
  });
  
  if (!voiceNote) {
    return res.status(404).json({ error: 'Voice note not found' });
  }
  
  // Delete from storage
  if (voiceNote.key) {
    await deleteFile(voiceNote.key);
  }
  
  await voiceNote.deleteOne();
  
  res.json({ success: true });
}));

export default router;
