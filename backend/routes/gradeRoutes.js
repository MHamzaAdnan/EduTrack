// backend/routes/gradeRoutes.js
const express = require('express');
const router = express.Router();
const Grade = require('../models/Grade');
const User = require('../models/User'); // User model for validation/population

// @route   GET /api/grades
// @desc    Get all grades (Admin/Teacher view)
// @access  Private (Admin/Teacher only)
router.get('/', async (req, res) => {
  try {
    const grades = await Grade.find()
      .populate('student', 'name email role studentId class')
      .populate('gradedBy', 'name email role employeeId');
    res.status(200).json(grades);
  } catch (error) {
    console.error('Error fetching grades:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   POST /api/grades
// @desc    Add a new grade (Teacher only)
// @access  Private (Teacher only)
router.post('/', async (req, res) => {
  const { student, subject, assignmentName, score, totalMarks, gradedBy } = req.body;

  if (!student || !subject || !assignmentName || score === undefined || !totalMarks || !gradedBy) {
    return res.status(400).json({ message: 'Please include all required fields.' });
  }

  try {
    const studentExists = await User.findById(student);
    const gradedByExists = await User.findById(gradedBy);

    if (!studentExists) {
      return res.status(404).json({ message: `Student with ID ${student} not found.` });
    }
    if (!gradedByExists) {
      return res.status(404).json({ message: `User (gradedBy) with ID ${gradedBy} not found.` });
    }

    const newGrade = new Grade({
      student,
      subject,
      assignmentName,
      score,
      totalMarks,
      gradedBy,
    });

    const savedGrade = await newGrade.save();
    res.status(201).json(savedGrade);
  } catch (error) {
    console.error('Error adding grade:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   GET /api/grades/student/:id
// @desc    Get grades for a specific student
// @access  Private (Student can see their own, Admin/Teacher can see any)
router.get('/student/:id', async (req, res) => {
    try {
        const studentGrades = await Grade.find({ student: req.params.id })
            .populate('gradedBy', 'name email role')
            .sort({ dateGraded: -1 });
        res.status(200).json(studentGrades);
    } catch (err) {
        console.error('Error fetching student grades:', err);
        res.status(500).json({ message: err.message });
    }
});

// @route   PUT /api/grades/:id
// @desc    Update a grade record (Teacher/Admin)
// @access  Private (Teacher/Admin only)
router.put('/:id', async (req, res) => {
  try {
    const updatedGrade = await Grade.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('student', 'name email').populate('gradedBy', 'name');

    if (!updatedGrade) {
      return res.status(404).json({ message: 'Grade record not found' });
    }
    res.status(200).json(updatedGrade);
  } catch (error) {
    console.error('Error updating grade record:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   DELETE /api/grades/:id
// @desc    Delete a grade record (Admin only)
// @access  Private (Admin only)
router.delete('/:id', async (req, res) => {
  try {
    const deletedGrade = await Grade.findByIdAndDelete(req.params.id);
    if (!deletedGrade) {
      return res.status(404).json({ message: 'Grade record not found' });
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting grade record:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

module.exports = router;