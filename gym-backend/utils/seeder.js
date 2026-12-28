const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const path = require('path');

const User = require('../models/User');

dotenv.config({ path: path.join(__dirname, '../.env') });

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected...');

    // Optional CLI args: node utils/seeder.js [email] [password] [name]
    const email = (process.argv[2] || process.env.ADMIN_EMAIL || 'admin@ironforge.com').trim().toLowerCase();
    const password = process.argv[3] || process.env.ADMIN_PASSWORD || 'admin123';
    const name = process.argv[4] || 'Gym Admin';

    const existingUser = await User.findOne({ email });

    if (existingUser) {
      existingUser.role = 'admin';
      existingUser.status = 'Active';
      await existingUser.save();
      console.log(`✅ Existing user promoted to admin: ${email}`);
      console.log('   Use your existing password to sign in at /login');
    } else {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      const startDate = new Date();
      const endDate = new Date(startDate);
      endDate.setFullYear(endDate.getFullYear() + 1);

      await User.create({
        name,
        email,
        password: hashedPassword,
        role: 'admin',
        membershipPlan: 'Platinum',
        status: 'Active',
        subscription: {
          plan: 'Platinum',
          status: 'active',
          price: 7999,
          currency: 'INR',
          paymentMethod: 'cash',
          startDate,
          endDate,
        },
      });

      console.log('✅ Admin account created!');
      console.log(`   Email:    ${email}`);
      console.log(`   Password: ${password}`);
      console.log('   Sign in at http://localhost:5173/login (redirects to /admin)');
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('❌ Admin seed failed:', error.message);
    process.exit(1);
  }
};

seedAdmin();
