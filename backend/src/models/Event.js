import mongoose from 'mongoose';

const eventSchema = new mongoose.Schema({
  createdBy: {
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
  date: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    default: null
  },
  allDay: {
    type: Boolean,
    default: false
  },
  remindAt: {
    type: Date,
    default: null
  },
  reminderSent: {
    type: Boolean,
    default: false
  },
  recurring: {
    type: String,
    enum: ['none', 'daily', 'weekly', 'monthly', 'yearly'],
    default: 'none'
  },
  category: {
    type: String,
    enum: ['date', 'anniversary', 'birthday', 'reminder', 'other'],
    default: 'other'
  },
  emoji: {
    type: String,
    default: '📅'
  },
  color: {
    type: String,
    default: '#d64080' // Primary rose color
  }
}, {
  timestamps: true
});

// Indexes for reminder queries
eventSchema.index({ remindAt: 1, reminderSent: 1 });
eventSchema.index({ createdBy: 1, date: 1 });
eventSchema.index({ date: 1 });

export const Event = mongoose.model('Event', eventSchema);
