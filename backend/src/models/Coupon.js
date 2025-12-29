import mongoose from 'mongoose';

const couponSchema = new mongoose.Schema({
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  forUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  emoji: {
    type: String,
    default: '🎟️'
  },
  singleUse: {
    type: Boolean,
    default: true
  },
  usedAt: {
    type: Date,
    default: null
  },
  expiresAt: {
    type: Date,
    default: null
  },
  category: {
    type: String,
    enum: ['favor', 'date', 'surprise', 'treat', 'other'],
    default: 'other'
  }
}, {
  timestamps: true
});

couponSchema.index({ forUser: 1, usedAt: 1 });
couponSchema.index({ createdBy: 1 });

export const Coupon = mongoose.model('Coupon', couponSchema);
