const mongoose = require('mongoose');

const itineraryItemSchema = new mongoose.Schema({
  day: Number,
  timeSlot: String, // e.g., "09:00 AM – 11:30 AM"
  title: String,
  category: String,
  location: String,
  estimatedCost: Number,
  travelNote: String,
  contributorName: String
}, { _id: false });

const sharedItinerarySchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'GroupRoom', required: true, unique: true },
  destination: String,
  dates: String,
  totalEstimatedPerPerson: Number,
  items: [itineraryItemSchema],
  editHistory: [{
    by: String,
    action: String,
    at: { type: Date, default: Date.now }
  }]
}, { timestamps: true });

module.exports = mongoose.model('SharedItinerary', sharedItinerarySchema);