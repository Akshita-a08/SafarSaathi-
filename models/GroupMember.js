const mongoose = require('mongoose');

const preferencesSchema = new mongoose.Schema({
  submitted: { type: Boolean, default: false },
  availableDates: [{ type: String }], // ISO YYYY-MM-DD strings
  preferredDestinations: [{ type: String }],
  budgetPerPerson: { type: Number, min: 500, max: 500000 },
  minDays: { type: Number, min: 1, max: 30, default: 2 },
  maxDays: { type: Number, min: 1, max: 30, default: 4 },
  interests: [{ type: String }],
  pace: { type: String, enum: ['Relaxed', 'Packed'], default: 'Relaxed' },
  avoid: [{ type: String }] // e.g., 'crowds', 'excessive heat', 'long journeys'
}, { _id: false });

const groupMemberSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'GroupRoom', required: true, index: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name: { type: String, required: true },
  email: { type: String, required: true },
  role: { type: String, enum: ['host', 'member'], default: 'member' },
  online: { type: Boolean, default: false },
  preferences: { type: preferencesSchema, default: () => ({}) }
}, { timestamps: true });

groupMemberSchema.index({ roomId: 1, userId: 1 }, { unique: true });

module.exports = mongoose.model('GroupMember', groupMemberSchema);