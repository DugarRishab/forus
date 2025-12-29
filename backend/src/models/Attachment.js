import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema({
  url: {
    type: String,
    required: true
  },
  key: {
    type: String,
    required: true
  },
  thumbnailUrl: {
    type: String
  },
  mime: {
    type: String,
    required: true
  },
  size: {
    type: Number,
    required: true
  },
  width: {
    type: Number
  },
  height: {
    type: Number
  },
  duration: {
    type: Number // For audio/video
  },
  refCount: {
    type: Number,
    default: 1
  },
  uploadedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true
});

attachmentSchema.index({ key: 1 });
attachmentSchema.index({ refCount: 1 });

export const Attachment = mongoose.model('Attachment', attachmentSchema);
