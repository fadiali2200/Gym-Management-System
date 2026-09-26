const mongoose = require('mongoose');

const memberSchema = new mongoose.Schema({
  name:            { type: String, required: true },
  phone:           { type: String, default: '' },
  cnic:            { type: String, default: '' },
  tier:            { type: String, enum: ['Basic', 'Gold', 'VIP'], default: 'Basic' },
  trainer:         { type: String, default: 'Unassigned' },
  joinDate:        { type: String, default: () => new Date().toISOString().slice(0, 10) },
  paymentType:     { type: String, enum: ['Collected', 'Pending'], default: 'Pending' },
  lastPaymentDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  due:             { type: Number, default: 1500 },
  lastBMI:         { type: String, default: null },
  lastBMIstatus:   { type: String, default: null },
}, { timestamps: true });

module.exports = mongoose.model('Member', memberSchema);
