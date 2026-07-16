const User    = require('./models/User');
const Member  = require('./models/Member');
const Trainer = require('./models/Trainer');

module.exports = async function seedData() {
  try {
    // Seed admin user
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      console.log('🌱 Seeding admin user...');
      await User.create({ username: 'admin', password: 'admin123', name: 'Gym Admin', role: 'admin' });
      console.log('✅ Admin user created.');
    }

    // Seed sample members
    const memberCount = await Member.countDocuments();
    if (memberCount === 0) {
      console.log('🌱 Seeding sample members...');
      await Member.insertMany([
        { name: 'Ali Hassan',    phone: '0301-1234567', cnic: '35201-1234567-1', tier: 'VIP',   trainer: 'Ahmed Khan',  joinDate: '2026-04-10', paymentType: 'Collected', lastPaymentDate: '2026-04-10', due: 0,    lastBMI: '22.5', lastBMIstatus: 'Normal'      },
        { name: 'Sara Malik',    phone: '0311-2345678', cnic: '35201-2345678-2', tier: 'Gold',  trainer: 'Sara Fitness',joinDate: '2026-04-15', paymentType: 'Pending',   lastPaymentDate: '2026-03-15', due: 3000, lastBMI: '27.1', lastBMIstatus: 'Overweight'  },
        { name: 'Usman Raza',    phone: '0321-3456789', cnic: '35201-3456789-3', tier: 'Basic', trainer: 'Unassigned',  joinDate: '2026-05-01', paymentType: 'Collected', lastPaymentDate: '2026-05-01', due: 0,    lastBMI: null,   lastBMIstatus: null          },
        { name: 'Fatima Noor',   phone: '0331-4567890', cnic: '35201-4567890-4', tier: 'Gold',  trainer: 'Ahmed Khan',  joinDate: '2026-03-20', paymentType: 'Collected', lastPaymentDate: '2026-04-20', due: 0,    lastBMI: '20.3', lastBMIstatus: 'Normal'      },
        { name: 'Bilal Ahmed',   phone: '0341-5678901', cnic: '35201-5678901-5', tier: 'VIP',   trainer: 'Sara Fitness',joinDate: '2026-02-10', paymentType: 'Pending',   lastPaymentDate: '2026-02-10', due: 5000, lastBMI: '30.5', lastBMIstatus: 'Obese'       },
      ]);
      console.log('✅ Sample members seeded.');
    }

    // Seed sample trainers
    const trainerCount = await Trainer.countDocuments();
    if (trainerCount === 0) {
      console.log('🌱 Seeding sample trainers...');
      await Trainer.insertMany([
        { name: 'Ahmed Khan',   spec: 'Strength Training', phone: '0300-1111111', salary: 35000, status: 'Active' },
        { name: 'Sara Fitness', spec: 'Cardio & Yoga',     phone: '0300-2222222', salary: 30000, status: 'Active' },
        { name: 'Rizwan Ali',   spec: 'CrossFit',          phone: '0300-3333333', salary: 28000, status: 'Active' },
      ]);
      console.log('✅ Sample trainers seeded.');
    }

    console.log('🎉 Database ready!');
  } catch (err) {
    console.error('❌ Seed error:', err.message);
  }
};
