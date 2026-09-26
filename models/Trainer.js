const mongoose = require('mongoose');

const trainerSchema = new mongoose.Schema({
  name:            { type: String, required: true },
  spec:            { type: String, default: 'General Fitness' },
  phone:           { type: String, default: '' },
  salary:          { type: Number, default: 0 },
  salaryStatus:    { type: String, enum: ['Paid', 'Pending'], default: 'Pending' },
  salaryPaidDate:  { type: String, default: null },
  status:          { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
}, { timestamps: true });

module.exports = mongoose.model('Trainer', trainerSchema);
