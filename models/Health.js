const mongoose = require('mongoose');

const healthSchema = new mongoose.Schema({
  memberName:    { type: String, required: true },
  weight:        { type: Number, required: true },
  height:        { type: Number, required: true },
  bmi:           { type: String },
  bmiStatus:     { type: String },
  goal:          { type: String, default: 'Maintain' },
  progress:      { type: String, default: 'On track' },
  date:          { type: String, default: () => new Date().toISOString().slice(0, 10) },
}, { timestamps: true });

module.exports = mongoose.model('Health', healthSchema);
