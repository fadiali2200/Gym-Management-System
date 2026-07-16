const express = require('express');
const router  = express.Router();
const Member  = require('../models/Member');
const auth    = require('../middleware/auth');

const tierRates = { Basic: 1500, Gold: 3000, VIP: 5000 };

// GET /api/members
router.get('/', auth, async (req, res) => {
  try {
    const { search } = req.query;
    let query = {};
    if (search) query = { $or: [{ name: { $regex: search, $options: 'i' } }, { phone: { $regex: search, $options: 'i' } }, { cnic: { $regex: search, $options: 'i' } }] };
    const members = await Member.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: members });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/members
router.post('/', auth, async (req, res) => {
  try {
    const { name, phone, cnic, tier, trainer, joinDate } = req.body;
    if (!name) return res.status(400).json({ message: 'Name is required.' });
    const member = await Member.create({
      name, phone: phone || '', cnic: cnic || '',
      tier: tier || 'Basic', trainer: trainer || 'Unassigned',
      joinDate: joinDate || new Date().toISOString().slice(0, 10),
      paymentType: 'Pending', due: tierRates[tier] || 1500
    });
    res.status(201).json({ success: true, data: member, message: `${name} registered!` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/members/:id
router.put('/:id', auth, async (req, res) => {
  try {
    const member = await Member.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!member) return res.status(404).json({ message: 'Member not found.' });
    res.json({ success: true, data: member, message: 'Member updated.' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/members/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const member = await Member.findByIdAndDelete(req.params.id);
    if (!member) return res.status(404).json({ message: 'Member not found.' });
    res.json({ success: true, message: `${member.name} removed.` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
