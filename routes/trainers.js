const express = require('express');
const router  = express.Router();
const Trainer = require('../models/Trainer');
const auth    = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const trainers = await Trainer.find().sort({ createdAt: -1 });
    res.json({ success: true, data: trainers });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { name, spec, phone, salary } = req.body;
    if (!name) return res.status(400).json({ message: 'Name required.' });
    const trainer = await Trainer.create({ name, spec: spec || 'General Fitness', phone: phone || '', salary: parseInt(salary) || 0 });
    res.status(201).json({ success: true, data: trainer, message: `Trainer ${name} added!` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// Update trainer salary paid status
router.put('/:id/pay', auth, async (req, res) => {
  try {
    const { salaryPaidDate, salaryStatus } = req.body;
    const trainer = await Trainer.findByIdAndUpdate(
      req.params.id, 
      { salaryPaidDate: salaryPaidDate || new Date().toISOString().slice(0,10), salaryStatus: salaryStatus || 'Paid' },
      { new: true }
    );
    if (!trainer) return res.status(404).json({ message: 'Trainer not found.' });
    res.json({ success: true, data: trainer, message: `Salary paid to ${trainer.name}` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', auth, async (req, res) => {
  try {
    const trainer = await Trainer.findByIdAndDelete(req.params.id);
    if (!trainer) return res.status(404).json({ message: 'Trainer not found.' });
    res.json({ success: true, message: `${trainer.name} removed.` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
