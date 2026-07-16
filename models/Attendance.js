const mongoose = require('mongoose');

const attendanceSchema = new mongoose.Schema({
  memberName: { type: String, required: true },
  memberType: { type: String, enum: ['Member', 'Trainer'], default: 'Member' },
  status:     { type: String, enum: ['Present', 'Absent', 'Late'], default: 'Present' },
  time:       { type: String, default: () => new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' }) },
  date:       { type: String, default: () => new Date().toISOString().slice(0, 10) },
}, { timestamps: true });

module.exports = mongoose.model('Attendance', attendanceSchema);
