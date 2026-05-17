const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance');
const Student = require('../models/Student');
const { protect, authorize } = require('../middleware/auth');

// @POST /api/attendance — Take attendance for a class
router.post('/', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const { classId, subject, date, records } = req.body;

    // Check if attendance already taken for this class/subject/date
    const existingDate = new Date(date);
    existingDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(existingDate);
    nextDay.setDate(nextDay.getDate() + 1);

    const existing = await Attendance.findOne({
      class: classId,
      subject,
      date: { $gte: existingDate, $lt: nextDay }
    });

    if (existing) {
      return res.status(400).json({ success: false, message: 'Attendance already taken for this class/subject/date' });
    }

    const attendance = await Attendance.create({
      class: classId,
      subject,
      date: date || new Date(),
      records,
      takenBy: req.user._id
    });

    res.status(201).json({ success: true, data: attendance });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/attendance/class/:classId — Get attendance for a class
router.get('/class/:classId', protect, authorize('admin', 'teacher'), async (req, res) => {
  try {
    const records = await Attendance.find({ class: req.params.classId })
      .populate('records.student', 'name rollNumber')
      .populate('takenBy', 'name')
      .sort({ date: -1 });
    res.json({ success: true, data: records });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// @GET /api/attendance/student/:studentId — Get a student's attendance
router.get('/student/:studentId', protect, async (req, res) => {
  try {
    const allAttendance = await Attendance.find({
      'records.student': req.params.studentId
    }).sort({ date: -1 });

    const studentAttendance = allAttendance.map(record => ({
      date: record.date,
      subject: record.subject,
      status: record.records.find(r => r.student.toString() === req.params.studentId)?.status
    }));

    const total = studentAttendance.length;
    const present = studentAttendance.filter(r => r.status === 'present').length;
    const absent = studentAttendance.filter(r => r.status === 'absent').length;
    const late = studentAttendance.filter(r => r.status === 'late').length;
    const percentage = total ? Math.round((present / total) * 100) : 0;

    res.json({
      success: true,
      data: studentAttendance,
      stats: { total, present, absent, late, percentage }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;