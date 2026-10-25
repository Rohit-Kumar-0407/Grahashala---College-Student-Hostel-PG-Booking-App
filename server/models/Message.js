const mongoose = require('mongoose');

const MessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true },
    topic: {
      type: String,
      enum: ['General', 'Wrong price or spec', 'Partnership', 'Listing help', 'Feedback'],
      default: 'General',
    },
    message: { type: String, required: true, maxlength: 2000 },
    productLink: { type: String, default: '' },
    status: {
      type: String,
      enum: ['new', 'in_progress', 'resolved'],
      default: 'new',
      index: true,
    },
    reply: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.models.Message || mongoose.model('Message', MessageSchema);
