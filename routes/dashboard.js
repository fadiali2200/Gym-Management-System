const express    = require('express');
const router     = express.Router();
const Member     = require('../models/Member');
const Trainer    = require('../models/Trainer');
const Attendance = require('../models/Attendance');
const Payment    = require('../models/Payment');
const auth       = require('../middleware/auth');

const tierRates = { Basic: 1500, Gold: 3000, VIP: 5000 };

function getMemberStatus(member) {
  const refDate = member.lastPaymentDate || member.joinDate || new Date().toISOString().slice(0, 10);
  const daysSince = Math.floor((new Date() - new Date(refDate)) / (1000 * 60 * 60 * 24));
  const expired = daysSince > 30;
  if (member.paymentType === 'Collected') return expired ? 'Expired' : 'Active';
  return expired ? 'Expired' : 'Pending';
}

router.get('/stats', auth, async (req, res) => {
  try {
    const members    = await Member.find();
    const trainerCnt = await Trainer.countDocuments();
    const today      = new Date().toISOString().slice(0, 10);
    const todayAtt   = await Attendance.find({ date: today });
    const payments   = await Payment.find({ type: 'Collected' });

    const totalCollected = payments.reduce((s, p) => s + p.amount, 0);
    const activeCount    = members.filter(m => getMemberStatus(m) === 'Active').length;
    const expiredCount   = members.filter(m => getMemberStatus(m) === 'Expired').length;
    const vipCount       = members.filter(m => m.tier === 'VIP').length;
    const goldCount      = members.filter(m => m.tier === 'Gold').length;
    const basicCount     = members.filter(m => m.tier === 'Basic').length;
    const presentToday   = todayAtt.filter(a => a.status === 'Present').length;

    res.json({
      success: true,
      data: {
        totalMembers:    members.length,
        activeMembers:   activeCount,
        expiredMembers:  expiredCount,
        totalTrainers:   trainerCnt,
        presentToday,
        totalAttToday:   todayAtt.length,
        monthlyRevenue:  totalCollected,
        vipCount, goldCount, basicCount,
      }
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
