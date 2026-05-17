const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Student = require('../models/Student');
const Class = require('../models/Class');
const Attendance = require('../models/Attendance');
const { protect, authorize } = require('../middleware/auth');
const { validateInstitutionalEmail, validatePasswordStrength } = require('../utils/emailValidator');
const bcrypt = require('bcryptjs');

// All routes require admin
router.use(protect, authorize('admin'));

// @GET /api/admin/dashboard
router.get('/dashboard', async (req, res) => {
  try {
    const [totalStudents, totalTeachers, totalClasses, totalAdmins] = await Promise.all([
      Student.countDocuments(),
      User.countDocuments({ role: 'teacher' }),
      Class.countDocuments(),
      User.countDocuments({ role: 'admin' })
    ]);

    // Attendance stats
    const attendanceRecords = await Attendance.find().populate('records.student');
    let totalPresent = 0, totalAbsent = 0, totalLate = 0;
    attendanceRecords.forEach(rec => {
      rec.records.forEach(r => {
        if (r.status === 'present') totalPresent++;
        else if (r.status === 'absent') totalAbsent++;
        else if (r.status === 'late') totalLate++;
      });
    });

    // Recent students
    const recentStudents = await Student.find()
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('class', 'className section');

    res.json({
      success: true,
      data: {
        totalStudents,
        totalTeachers,
        totalClasses,
        totalAdmins,
        attendance: { present: totalPresent, absent: totalAbsent, late: totalLate },
        recentStudents
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/admin/teachers — List all teachers
router.get('/teachers', async (req, res) => {
  try {
    const teachers = await User.find({ role: 'teacher' }).sort({ createdAt: -1 });
    res.json({ success: true, data: teachers });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/admin/create-user — Admin creates teacher/student/admin
router.post('/create-user', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;

    const emailCheck = validateInstitutionalEmail(email);
    if (!emailCheck.valid) {
      return res.status(400).json({ success: false, message: emailCheck.message });
    }

    const passwordCheck = validatePasswordStrength(password);
    if (!passwordCheck.valid) {
      return res.status(400).json({ success: false, message: 'Password too weak', errors: passwordCheck.errors });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ success: false, message: 'Email already exists' });
    }

    const user = await User.create({ name, email, password, role });
    res.status(201).json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @DELETE /api/admin/user/:id — Admin deletes user (but not other admins)
router.delete('/user/:id', async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admins cannot delete other admin accounts' });
    }

    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/admin/users — All users
router.get('/users', async (req, res) => {
  try {
    const users = await User.find().sort({ createdAt: -1 });
    res.json({ success: true, data: users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;