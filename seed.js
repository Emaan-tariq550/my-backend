const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

// Direct schema — model ka pre-save hook use karega
const User = require('./models/User');

const seedAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected');

    // Pehla admin delete karo
    await User.deleteMany({ role: 'admin' });
    console.log('🗑️  Old admin deleted');

    // Naya banao — model khud hash karega
    await User.create({
      name: 'Super Admin',
      email: 'admin@university.edu',
      password: 'Admin@1234',
      role: 'admin'
    });

    console.log('✅ Admin created!');
    console.log('📧 Email: admin@university.edu');
    console.log('🔑 Password: Admin@1234');
    process.exit(0);
  } catch (err) {
    console.error('❌ Error:', err.message);
    process.exit(1);
  }
};

seedAdmin();