const mongoose = require('mongoose');

const trustedContactSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  phone: { type: String, required: true, trim: true, maxlength: 20 },
  relation: { type: String, trim: true, maxlength: 40, default: 'Family/Friend' }
}, { _id: false });

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  trustedContacts: {
    type: [trustedContactSchema],
    validate: [arr => arr.length <= 3, 'Maximum 3 trusted contacts allowed']
  },
  bookings: [{
    ref: String,
    title: String,
    tier: String,
    t: String,
    p: Number,
    ts: Number
  }]
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);