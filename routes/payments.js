const express = require('express');
const router  = express.Router();
const Payment = require('../models/Payment');
const Member  = require('../models/Member');
const auth    = require('../middleware/auth');

const tierRates = { Basic: 1500, Gold: 3000, VIP: 5000 };

router.get('/', auth, async (req, res) => {
  try {
    const payments = await Payment.find().sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: payments });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { memberName, amount, type, date, method } = req.body;
    if (!memberName || !amount) return res.status(400).json({ message: 'Member and amount required.' });

    const payment = await Payment.create({
      memberName, amount: parseInt(amount),
      type: type || 'Collected',
      date: date || new Date().toISOString().slice(0, 10),
      method: method || 'Cash'
    });

    // Update member payment status
    const member = await Member.findOne({ name: memberName });
    if (member && type === 'Collected') {
      member.paymentType = 'Collected';
      member.lastPaymentDate = date || new Date().toISOString().slice(0, 10);
      member.due = 0;
      await member.save();
    }

    res.status(201).json({ success: true, data: payment, message: `Payment of Rs ${amount} recorded for ${memberName}` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/payments/summary
router.get('/summary', auth, async (req, res) => {
  try {
    const payments  = await Payment.find({ type: 'Collected' });
    const members   = await Member.find();
    const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
    const totalExpected  = members.reduce((s, m) => s + (tierRates[m.tier] || 0), 0);
    const pendingDues    = Math.max(0, totalExpected - totalCollected);
    const collectionRate = totalExpected ? Math.round((totalCollected / totalExpected) * 100) : 0;
    res.json({ success: true, data: { totalCollected, totalExpected, pendingDues, collectionRate } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
