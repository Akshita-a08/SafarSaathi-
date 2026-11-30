const mongoose = require('mongoose');

const groupRoomSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, length: 6 },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['lobby', 'planning', 'itinerary', 'closed'], default: 'lobby' },
  budgetMode: { type: String, enum: ['lowest', 'median'], default: 'lowest' },
  selectedDestination: { type: String, default: null },
  selectedDates: { type: String, default: null },
  itineraryLocked: { type: Boolean, default: false },
  expiresAt: { type: Date, default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
}, { timestamps: true });

module.exports = mongoose.model('GroupRoom', groupRoomSchema);