import mongoose from 'mongoose';

const voiceNoteSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  url: {
    type: String,
    required: true
  },
  key: {
    type: String // For deletion
  },
  duration: {
    type: Number, // In seconds
    required: true
  },
  waveform: {
    type: [Number], // Array of amplitude values for visualization
    default: []
  },
  transcription: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

voiceNoteSchema.index({ userId: 1, createdAt: -1 });

export const VoiceNote = mongoose.model('VoiceNote', voiceNoteSchema);
