import express from 'express';
import { asyncHandler } from '../middleware/errorHandler.js';
import { authenticate } from '../middleware/auth.js';
import { upload, uploadMultiple } from '../middleware/upload.js';
import { uploadFile, scanFile } from '../services/uploadService.js';
import { Attachment } from '../models/index.js';

const router = express.Router();

// Upload single or multiple files
router.post('/', authenticate, upload.any(), asyncHandler(async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ success: false, error: 'No files uploaded' });
  }
  
  const folder = req.body.folder || 'attachments';
  const results = [];
  
  for (const file of req.files) {
    // Virus scan placeholder
    const scanResult = await scanFile(file);
    if (!scanResult.safe) {
      continue; // Skip unsafe files
    }
    
    // Upload to storage (Cloudinary or local)
    const uploadResult = await uploadFile(file, { folder });
    
    // Save to Attachment model in DB
    const attachment = await Attachment.create({
      url: uploadResult.url,
      key: uploadResult.key,
      thumbnailUrl: uploadResult.thumbnailUrl,
      mime: uploadResult.mime,
      size: uploadResult.size,
      width: uploadResult.width,
      height: uploadResult.height,
      duration: uploadResult.duration,
      uploadedBy: req.userId,
      refCount: 1
    });
    
    results.push({
      id: attachment._id,
      url: attachment.url,
      key: attachment.key,
      thumbnailUrl: attachment.thumbnailUrl,
      mime: attachment.mime,
      size: attachment.size,
      width: attachment.width,
      height: attachment.height,
      duration: attachment.duration
    });
  }
  
  if (results.length === 0) {
    return res.status(400).json({ success: false, error: 'No files processed successfully' });
  }
  
  res.json({ 
    success: true,
    data: results
  });
}));

// Get all attachments (Gallery)
router.get('/', authenticate, asyncHandler(async (req, res) => {
  const { type, limit = 50, offset = 0 } = req.query;
  
  const query = {};
  if (type) {
    query.mime = { $regex: type, $options: 'i' };
  }
  
  const attachments = await Attachment.find(query)
    .populate('uploadedBy', 'name avatar')
    .sort({ createdAt: -1 })
    .skip(parseInt(offset))
    .limit(parseInt(limit));
    
  res.json({
    success: true,
    data: attachments
  });
}));

export default router;
