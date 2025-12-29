import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  jti: {
    type: String,
    required: true,
    unique: true
  },
  expiresAt: {
    type: Date,
    required: true
  },
  revokedAt: {
    type: Date,
    default: null
  },
  userAgent: {
    type: String,
    default: ''
  },
  ip: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

// Index for quick session lookup and cleanup
sessionSchema.index({ userId: 1 });
// Redundant index removed as jti has unique: true
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index

// Check if session is valid
sessionSchema.methods.isValid = function() {
  return !this.revokedAt && this.expiresAt > new Date();
};

export const Session = mongoose.model('Session', sessionSchema);
