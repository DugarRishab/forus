import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { Attachment } from '../models/index.js';
import fs from 'fs';
import path from 'path';

// Upload file to storage
export const uploadFile = async (file, options = {}) => {
  const { folder = 'uploads', resourceType = 'auto' } = options;
  
  if (isCloudinaryConfigured()) {
    // Upload to Cloudinary
    return uploadToCloudinary(file, { folder, resourceType });
  } else {
    // Local storage fallback
    return uploadToLocal(file, folder);
  }
};

// Upload to Cloudinary with 1080p max resize and thumbnail generation
const uploadToCloudinary = async (file, options) => {
  const { folder, resourceType } = options;
  const isImage = file.mimetype?.startsWith('image');
  const isVideo = file.mimetype?.startsWith('video');
  
  try {
    // Determine resource type
    const detectedResourceType = isVideo ? 'video' : (isImage ? 'image' : 'auto');
    
    // Build transformation for 1080p max resize
    const transformation = [];
    if (isImage) {
      transformation.push(
        { width: 1920, height: 1080, crop: 'limit' }, // Max 1080p
        { quality: 'auto', fetch_format: 'auto' }
      );
    } else if (isVideo) {
      transformation.push(
        { width: 1920, height: 1080, crop: 'limit' }, // Max 1080p
        { quality: 'auto' }
      );
    }
    
    const result = await cloudinary.uploader.upload(file.path, {
      folder: `forus/${folder}`,
      resource_type: detectedResourceType,
      transformation: transformation.length > 0 ? transformation : undefined
    });
    
    // Delete local file after upload
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    
    // Generate thumbnail URL for previews
    let thumbnailUrl = null;
    if (result.resource_type === 'video') {
      // Video thumbnail: first frame at 300px width
      thumbnailUrl = cloudinary.url(result.public_id, {
        resource_type: 'video',
        format: 'jpg',
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'auto' },
          { quality: 'auto' }
        ]
      });
    } else if (result.resource_type === 'image') {
      // Image thumbnail: 400px width
      thumbnailUrl = cloudinary.url(result.public_id, {
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'auto' },
          { quality: 'auto', fetch_format: 'auto' }
        ]
      });
    }
    
    return {
      url: result.secure_url,
      key: result.public_id,
      thumbnailUrl: thumbnailUrl || result.secure_url,
      mime: file.mimetype,
      size: file.size,
      width: result.width,
      height: result.height,
      duration: result.duration
    };
  } catch (error) {
    // Clean up local file on error
    if (file.path && fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    throw error;
  }
};

// Upload to local storage
const uploadToLocal = async (file, folder) => {
  const uploadDir = path.join(process.cwd(), 'uploads', folder);
  
  if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
  }
  
  const filename = path.basename(file.path);
  const newPath = path.join(uploadDir, filename);
  
  // Move file if needed
  if (file.path !== newPath) {
    fs.renameSync(file.path, newPath);
  }
  
  return {
    url: `/uploads/${folder}/${filename}`,
    key: `${folder}/${filename}`,
    mime: file.mimetype,
    size: file.size
  };
};

// Delete file from storage
export const deleteFile = async (key) => {
  if (!key) return;
  
  if (isCloudinaryConfigured()) {
    try {
      await cloudinary.uploader.destroy(key);
    } catch (error) {
      console.error('Cloudinary delete error:', error);
    }
  } else {
    // Delete local file
    const filePath = path.join(process.cwd(), 'uploads', key);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
};

// Create attachment record
export const createAttachment = async (uploadResult, userId) => {
  return Attachment.create({
    ...uploadResult,
    uploadedBy: userId,
    refCount: 1
  });
};

// Increment attachment reference
export const incrementAttachmentRef = async (attachmentId) => {
  await Attachment.findByIdAndUpdate(attachmentId, { $inc: { refCount: 1 } });
};

// Decrement attachment reference and delete if zero
export const decrementAttachmentRef = async (attachmentId) => {
  const attachment = await Attachment.findByIdAndUpdate(
    attachmentId,
    { $inc: { refCount: -1 } },
    { new: true }
  );
  
  if (attachment && attachment.refCount <= 0) {
    await deleteFile(attachment.key);
    await Attachment.findByIdAndDelete(attachmentId);
  }
};

// Virus scan placeholder
export const scanFile = async (file) => {
  // Placeholder for virus scanning integration
  // In production, integrate with ClamAV or a cloud virus scanning service
  console.log(`🔍 Virus scan placeholder for: ${file.originalname}`);
  return { safe: true };
};
