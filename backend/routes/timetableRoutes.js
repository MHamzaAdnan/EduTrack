// backend/routes/timetableRoutes.js
const express = require('express');
const router = express.Router();
const Timetable = require('../models/Timetable'); // Timetable model import kiya
const User = require('../models/User'); // User model ko import kiya teacher validation/population ke liye

// Note: Yahan authentication aur authorization middleware lagana bohot zaroori hai.
// Misaal ke taur par, sirf Admins ya Teachers hi timetable create/update kar saken ge.
// Students sirf apna timetable view kar saken ge.

// @route   GET /api/timetable
// @desc    Saari timetable entries fetch karein (Admin/Teacher view)
// @access  Private (Admin/Teacher only)
router.get('/', async (req, res) => {
  try {
    const timetables = await Timetable.find().populate('teacher', 'name email employeeId'); // Teacher ki details bhi fetch karein
    res.status(200).json(timetables);
  } catch (error) {
    console.error('Error fetching timetables:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   GET /api/timetable/class/:classId
// @desc    Ek specific class ka timetable fetch karein
// @access  Private (Student/Teacher/Admin)
router.get('/class/:classId', async (req, res) => {
  try {
    const classTimetable = await Timetable.find({ classId: req.params.classId })
      .populate('teacher', 'name email employeeId')
      .sort({ dayOfWeek: 1, timeSlot: 1 }); // Din aur time slot ke hisaab se sort karein
    if (!classTimetable || classTimetable.length === 0) {
      return res.status(404).json({ message: 'Is class ka timetable nahi mila.' });
    }
    res.status(200).json(classTimetable);
  } catch (error) {
    console.error('Error fetching class timetable:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   GET /api/timetable/teacher/:teacherId
// @desc    Ek specific teacher ka timetable fetch karein
// @access  Private (Teacher/Admin)
router.get('/teacher/:teacherId', async (req, res) => {
    try {
        const teacherTimetable = await Timetable.find({ teacher: req.params.teacherId })
            .populate('teacher', 'name email employeeId')
            .sort({ dayOfWeek: 1, timeSlot: 1 });
        if (!teacherTimetable || teacherTimetable.length === 0) {
            return res.status(404).json({ message: 'Is teacher ka timetable nahi mila.' });
        }
        res.status(200).json(teacherTimetable);
    } catch (error) {
        console.error('Error fetching teacher timetable:', error);
        res.status(500).json({ message: 'Server Error', details: error.message });
    }
});


// @route   POST /api/timetable
// @desc    Nayi timetable entry banayein (Admin only)
// @access  Private (Admin only)
router.post('/', async (req, res) => {
  const { classId, dayOfWeek, timeSlot, subject, teacher, roomNo } = req.body;

  if (!classId || !dayOfWeek || !timeSlot || !subject || !teacher) {
    return res.status(400).json({ message: 'Please all zaroori fields shamil karein: classId, dayOfWeek, timeSlot, subject, teacher.' });
  }

  try {
    const teacherExists = await User.findById(teacher);
    if (!teacherExists || teacherExists.role !== 'teacher') {
      return res.status(404).json({ message: 'Teacher nahi mila ya yeh user teacher nahi hai.' });
    }

    const newEntry = new Timetable({
      classId,
      dayOfWeek,
      timeSlot,
      subject,
      teacher,
      roomNo,
    });

    const savedEntry = await newEntry.save();
    res.status(201).json(savedEntry); // 201 Created status
  } catch (error) {
    console.error('Error creating timetable entry:', error);
    if (error.code === 11000) { // Duplicate key error
      return res.status(409).json({ message: 'Is class, din aur time slot ke liye pehle hi koi timetable entry maujood hai.' });
    }
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   PUT /api/timetable/:id
// @desc    Timetable entry ko update karein (Admin only)
// @access  Private (Admin only)
router.put('/:id', async (req, res) => {
  try {
    const updatedEntry = await Timetable.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true } // new: true updated document return karega, runValidators validation run karega
    ).populate('teacher', 'name email employeeId');

    if (!updatedEntry) {
      return res.status(404).json({ message: 'Timetable entry nahi mili' });
    }
    res.status(200).json(updatedEntry);
  } catch (error) {
    console.error('Error updating timetable entry:', error);
    if (error.code === 11000) {
        return res.status(409).json({ message: 'Is class, din aur time slot ke liye koi aur timetable entry pehle se maujood hai.' });
    }
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deletedEntry = await Timetable.findByIdAndDelete(req.params.id);
    if (!deletedEntry) {
      return res.status(404).json({ message: 'Timetable entry nahi mili' });
    }
    res.status(204).send(); // 204 No Content response for successful deletion
  } catch (error) {
    console.error('Error deleting timetable entry:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

module.exports = router;