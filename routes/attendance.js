const express    = require('express');
const router     = express.Router();
const Attendance = require('../models/Attendance');
const auth       = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const { date, memberType } = req.query;
    const query = {};
    if (date) query.date = date;
    if (memberType) query.memberType = memberType;
    const records = await Attendance.find(query).sort({ createdAt: -1 }).limit(200);
    res.json({ success: true, data: records });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { memberName, status, memberType } = req.body;
    if (!memberName) return res.status(400).json({ message: 'Name required.' });
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const date = new Date().toISOString().slice(0, 10);
    const record = await Attendance.create({ 
      memberName, 
      status: status || 'Present', 
      memberType: memberType || 'Member',
      time, 
      date 
    });
    res.status(201).json({ success: true, data: record, message: `${memberName} marked ${status || 'Present'}` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
