import mongoose from 'mongoose';

const locationPinSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  label: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  lat: {
    type: Number,
    required: true
  },
  lng: {
    type: Number,
    required: true
  },
  address: {
    type: String,
    default: ''
  },
  category: {
    type: String,
    enum: ['date', 'restaurant', 'memory', 'wishlist', 'home', 'other'],
    default: 'other'
  },
  emoji: {
    type: String,
    default: '📍'
  },
  photos: [{
    url: String,
    key: String
  }],
  visitedAt: {
    type: Date,
    default: null
  }
}, {
  timestamps: true
});

locationPinSchema.index({ userId: 1 });
locationPinSchema.index({ lat: 1, lng: 1 });

export const LocationPin = mongoose.model('LocationPin', locationPinSchema);
