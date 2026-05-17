const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const Student = require('../models/Student');
const { protect, authorize } = require('../middleware/auth');

// @GET /api/classes
router.get('/', protect, async (req, res) => {
  try {
    const classes = await Class.find()
      .populate('teacherAssigned', 'name email')
      .populate('students', 'name rollNumber')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/classes
router.post('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { className, section, subjects, teacherAssigned } = req.body;
    const cls = await Class.create({ className, section, subjects, teacherAssigned, createdBy: req.user._id });
    res.status(201).json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @PUT /api/classes/:id
router.put('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @DELETE /api/classes/:id
router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await Class.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: 'Class deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/classes/:id/add-student
router.post('/:id/add-student', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { studentId } = req.body;
    const cls = await Class.findById(req.params.id);
    if (!cls) return res.status(404).json({ success: false, message: 'Class not found' });

    if (!cls.students.includes(studentId)) {
      cls.students.push(studentId);
      await cls.save();
      await Student.findByIdAndUpdate(studentId, { class: cls._id });
    }

    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @POST /api/classes/:id/remove-student
router.post('/:id/remove-student', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { studentId } = req.body;
    const cls = await Class.findById(req.params.id);
    cls.students = cls.students.filter(s => s.toString() !== studentId);
    await cls.save();
    res.json({ success: true, data: cls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;