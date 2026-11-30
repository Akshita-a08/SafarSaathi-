const mongoose = require('mongoose');

const tripSuggestionSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'GroupRoom', required: true, index: true },
  kind: { type: String, enum: ['destination', 'activity'], required: true },
  category: { type: String, default: 'Tourist attractions' }, // Restaurants, Shopping, Adventure, Entertainment, Local experiences
  title: { type: String, required: true, trim: true, maxlength: 100 },
  description: { type: String, trim: true, maxlength: 400 },
  suggestedDay: { type: Number, min: 1, max: 15, default: 1 },
  estimatedCost: { type: Number, min: 0, default: 0 },
  location: { type: String, trim: true, maxlength: 100 },
  imageUrl: { type: String, trim: true, default: '' },
  contributorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  contributorName: { type: String, default: 'TripBot' },
  upvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  downvotes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' }
}, { timestamps: true });

module.exports = mongoose.model('TripSuggestion', tripSuggestionSchema);