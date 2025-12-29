import mongoose from 'mongoose';

const storySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  mediaUrl: {
    type: String,
    required: true
  },
  mediaKey: {
    type: String // For deletion from storage
  },
  thumbnailUrl: {
    type: String
  },
  mediaType: {
    type: String,
    enum: ['image', 'video'],
    required: true
  },
  caption: {
    type: String,
    default: ''
  },
  duration: {
    type: Number,
    default: 5 // Display duration in seconds for images
  },
  viewedBy: [{
    userId: mongoose.Schema.Types.ObjectId,
    viewedAt: Date
  }],
  reactions: [{
    userId: mongoose.Schema.Types.ObjectId,
    emoji: String,
    createdAt: { type: Date, default: Date.now }
  }],
  expireAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
  }
}, {
  timestamps: true
});

// TTL index to auto-delete expired stories
storySchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });
storySchema.index({ userId: 1, createdAt: -1 });

export const Story = mongoose.model('Story', storySchema);
