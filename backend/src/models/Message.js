import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema({
  url: { type: String, required: true },
  key: { type: String }, // Storage key for deletion
  thumbnailUrl: { type: String },
  mime: { type: String, required: true },
  size: { type: Number },
  width: { type: Number },
  height: { type: Number },
  duration: { type: Number } // For audio/video
});

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true
  },
  senderId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['text', 'image', 'video', 'audio', 'file', 'voice'],
    default: 'text'
  },
  body: {
    type: String,
    default: ''
  },
  attachments: [attachmentSchema],
  oneTimeView: {
    type: Boolean,
    default: false
  },
  viewedAt: {
    type: Date,
    default: null
  },
  reactions: [{
    userId: mongoose.Schema.Types.ObjectId,
    emoji: String,
    createdAt: { type: Date, default: Date.now }
  }],
  replyTo: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Message',
    default: null
  },
  deleted: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Indexes for efficient queries
messageSchema.index({ conversationId: 1, createdAt: -1 });
messageSchema.index({ senderId: 1 });
messageSchema.index({ oneTimeView: 1, viewedAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
