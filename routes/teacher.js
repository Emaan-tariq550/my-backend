const express = require('express');
const router = express.Router();
const Class = require('../models/Class');
const Student = require('../models/Student');
const { protect, authorize } = require('../middleware/auth');

// @GET /api/teacher/my-classes — Teacher sees their assigned classes
router.get('/my-classes', protect, authorize('teacher'), async (req, res) => {
  try {
    const classes = await Class.find({ teacherAssigned: req.user._id })
      .populate('students', 'name rollNumber email');
    res.json({ success: true, data: classes });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/teacher/dashboard
router.get('/dashboard', protect, authorize('teacher'), async (req, res) => {
  try {
    const myClasses = await Class.find({ teacherAssigned: req.user._id });
    const classIds = myClasses.map(c => c._id);
    const totalStudents = myClasses.reduce((sum, c) => sum + c.students.length, 0);

    res.json({
      success: true,
      data: {
        totalClasses: myClasses.length,
        totalStudents,
        classes: myClasses
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;