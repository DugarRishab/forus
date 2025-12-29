import mongoose from 'mongoose';

const todoSchema = new mongoose.Schema({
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
  assignedTo: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  completedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  completedAt: {
    type: Date,
    default: null
  },
  dueDate: {
    type: Date,
    default: null
  },
  priority: {
    type: Number,
    min: 1,
    max: 3,
    default: 1 // 1 = low, 2 = medium, 3 = high
  },
  category: {
    type: String,
    default: 'general'
  },
  order: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

todoSchema.index({ assignedTo: 1, completedAt: 1 });
todoSchema.index({ createdBy: 1 });
todoSchema.index({ order: 1 });

export const ToDo = mongoose.model('ToDo', todoSchema);
