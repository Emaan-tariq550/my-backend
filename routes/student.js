const express = require('express');
const router = express.Router();
const Student = require('../models/Student');
const Attendance = require('../models/Attendance');
const { protect, authorize } = require('../middleware/auth');

// @GET /api/student/all — Admin & Teacher can get all students
router.get('/all', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { search, classId, page = 1, limit = 10 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }
    if (classId) query.class = classId;

    const total = await Student.countDocuments(query);
    const students = await Student.find(query)
      .populate('class', 'className section')
      .populate('createdBy', 'name email')
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      data: students,
      pagination: { total, page: parseInt(page), pages: Math.ceil(total / limit), limit: parseInt(limit) }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/student — Create student (admin/teacher)
router.post('/', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { name, email, rollNumber, class: classId, age, phone, address } = req.body;

    const exists = await Student.findOne({ rollNumber });
    if (exists) return res.status(400).json({ success: false, message: 'Roll number already exists' });

    const student = await Student.create({
      name, email, rollNumber, class: classId, age, phone, address,
      createdBy: req.user._id
    });

    res.status(201).json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/student/:id — Get single student
router.get('/:id', protect, async (req, res) => {
  try {
    const student = await Student.findById(req.params.id)
      .populate('class', 'className section subjects')
      .populate('createdBy', 'name');

    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    // Students can only view their own record
    if (req.user.role === 'student' && student.userId?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @PUT /api/student/:id — Update student
router.put('/:id', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @DELETE /api/student/:id — Delete student
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    res.json({ success: true, message: 'Student deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/student/:id/marks — Add marks
router.post('/:id/marks', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    student.marks.push({ ...req.body, addedBy: req.user._id });
    await student.save();

    res.json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/student/me/profile — Student views own profile
router.get('/me/profile', protect, authorize('student'), async (req, res) => {
  try {
    const student = await Student.findOne({ userId: req.user._id })
      .populate('class', 'className section subjects');
    
    if (!student) return res.status(404).json({ success: false, message: 'Student profile not found' });
    res.json({ success: true, data: student });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;