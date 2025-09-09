// backend/routes/attendanceRoutes.js
const express = require('express');
const router = express.Router();
const Attendance = require('../models/Attendance'); // Attendance model import karein
const User = require('../models/User'); // User model for validation/population (agar zaroorat ho)

// Note: Real application mein yahan authentication aur authorization middleware lagega
// taake sirf authorized users hi ye actions perform kar saken.

// @route   GET /api/attendance
// @desc    Get all attendance records (Admin/Teacher view)
// @access  Private (Admin/Teacher only)
router.get('/', async (req, res) => {
  try {
    const attendanceRecords = await Attendance.find()
      .populate('student', 'name email role studentId class') // student details populate karein
      .populate('markedBy', 'name email role employeeId'); // markedBy details populate karein
    res.status(200).json(attendanceRecords);
  } catch (error) {
    console.error('Error fetching attendance records:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   POST /api/attendance
// @desc    Add a new attendance record (Teacher/Admin can mark attendance)
// @access  Private (Teacher/Admin only)
router.post('/', async (req, res) => {
  const { student, date, status, markedBy, class: studentClass, subject } = req.body;

  // Basic validation
  if (!student || !date || !status || !markedBy || !studentClass) {
    return res.status(400).json({ message: 'Please include all required fields: student, date, status, markedBy, class.' });
  }

  try {
    // Optional: Validate if student and markedBy IDs are valid users (agar zaroorat ho)
    const studentExists = await User.findById(student);
    const markedByExists = await User.findById(markedBy);

    if (!studentExists) {
      return res.status(404).json({ message: `Student with ID ${student} not found.` });
    }
    if (!markedByExists) {
      return res.status(404).json({ message: `User (markedBy) with ID ${markedBy} not found.` });
    }

    const newAttendance = new Attendance({
      student,
      date,
      status,
      markedBy,
      class: studentClass,
      subject,
    });

    const savedAttendance = await newAttendance.save();
    res.status(201).json(savedAttendance);
  } catch (error) {
    console.error('Error adding attendance record:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   GET /api/attendance/student/:id
// @desc    Get attendance records for a specific student
// @access  Private (Student can see their own, Admin/Teacher can see any)
router.get('/student/:id', async (req, res) => {
    try {
        const studentAttendance = await Attendance.find({ student: req.params.id })
            .populate('markedBy', 'name email role')
            .sort({ date: -1 }); // Latest attendance pehle dikhegi
        res.status(200).json(studentAttendance);
    } catch (err) {
        console.error('Error fetching student attendance:', err);
        res.status(500).json({ message: err.message });
    }
});

// @route   PUT /api/attendance/:id
// @desc    Update an attendance record (Teacher/Admin)
// @access  Private (Teacher/Admin only)
router.put('/:id', async (req, res) => {
  try {
    const updatedAttendance = await Attendance.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true } // new: true updated document return karega, runValidators validation run karega
    ).populate('student', 'name email').populate('markedBy', 'name');

    if (!updatedAttendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }
    res.status(200).json(updatedAttendance);
  } catch (error) {
    console.error('Error updating attendance record:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   DELETE /api/attendance/:id
// @desc    Delete an attendance record (Admin only)
// @access  Private (Admin only)
router.delete('/:id', async (req, res) => {
  try {
    const deletedAttendance = await Attendance.findByIdAndDelete(req.params.id);
    if (!deletedAttendance) {
      return res.status(404).json({ message: 'Attendance record not found' });
    }
    res.status(204).send(); // No Content response for successful deletion
  } catch (error) {
    console.error('Error deleting attendance record:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

module.exports = router;