const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  roomId: { type: mongoose.Schema.Types.ObjectId, ref: 'GroupRoom', required: true, index: true },
  senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  senderName: { type: String, required: true },
  type: { type: String, enum: ['user', 'system', 'tripbot', 'emergency'], default: 'user' },
  text: { type: String, required: true, maxlength: 2000 }
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);