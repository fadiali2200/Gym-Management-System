const express = require('express');
const router  = express.Router();
const Health  = require('../models/Health');
const Member  = require('../models/Member');
const auth    = require('../middleware/auth');

function getBMICategory(bmi) {
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25)   return 'Normal';
  if (bmi < 30)   return 'Overweight';
  return 'Obese';
}

router.get('/', auth, async (req, res) => {
  try {
    const { memberName } = req.query;
    const query = memberName ? { memberName } : {};
    const records = await Health.find(query).sort({ createdAt: -1 });
    res.json({ success: true, data: records });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', auth, async (req, res) => {
  try {
    const { memberName, weight, height } = req.body;
    if (!memberName || !weight || !height) return res.status(400).json({ message: 'Member, weight and height required.' });

    const h   = parseFloat(height) / 100;
    const bmi = (parseFloat(weight) / (h * h)).toFixed(1);
    const bmiStatus = getBMICategory(parseFloat(bmi));
    const goal = bmiStatus === 'Underweight' ? 'Gain weight' : bmiStatus === 'Normal' ? 'Maintain' : 'Lose weight';
    const progress = parseFloat(bmi) < 25 ? 'On track' : 'Needs attention';

    const record = await Health.create({ memberName, weight: parseFloat(weight), height: parseFloat(height), bmi, bmiStatus, goal, progress });

    // Update member BMI
    await Member.findOneAndUpdate({ name: memberName }, { lastBMI: bmi, lastBMIstatus: bmiStatus });

    res.status(201).json({ success: true, data: record, bmi, bmiStatus, message: `BMI calculated: ${bmi} (${bmiStatus})` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
