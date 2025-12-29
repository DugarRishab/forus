import mongoose from 'mongoose';

const letterSchema = new mongoose.Schema({
  fromUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  toUserId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    default: ''
  },
  content: {
    type: String,
    required: true
  },
  attachments: [{
    url: String,
    key: String,
    mime: String,
    size: Number
  }],
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date,
    default: null
  },
  mood: {
    type: String,
    enum: ['love', 'grateful', 'missing', 'excited', 'thoughtful', 'playful'],
    default: 'love'
  }
}, {
  timestamps: true
});

letterSchema.index({ toUserId: 1, createdAt: -1 });
letterSchema.index({ fromUserId: 1, createdAt: -1 });

export const Letter = mongoose.model('Letter', letterSchema);
