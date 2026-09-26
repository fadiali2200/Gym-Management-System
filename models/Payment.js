const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  memberName: { type: String, required: true },
  amount:     { type: Number, required: true },
  type:       { type: String, enum: ['Collected', 'Pending'], default: 'Collected' },
  date:       { type: String, default: () => new Date().toISOString().slice(0, 10) },
  method:     { type: String, default: 'Cash' },
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
