// backend/routes/complaintRoutes.js
const express = require('express');
const router = express.Router();
const Complaint = require('../models/Complaint');
const User = require('../models/User'); // User model for validation/population

// @route   GET /api/complaints
// @desc    Get all complaints (Admin view)
// @access  Private (Admin only)
router.get('/', async (req, res) => {
  try {
    const complaints = await Complaint.find()
      .populate('user', 'name email role studentId employeeId') // Complaining user details
      .populate('resolvedBy', 'name email role'); // Resolver details
    res.status(200).json(complaints);
  } catch (error) {
    console.error('Error fetching complaints:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   GET /api/complaints/user/:id
// @desc    Get complaints made by a specific user
// @access  Private (User can see their own, Admin/Teacher can see any)
router.get('/user/:id', async (req, res) => {
    try {
        const userComplaints = await Complaint.find({ user: req.params.id })
            .populate('resolvedBy', 'name email role')
            .sort({ createdAt: -1 });
        res.status(200).json(userComplaints);
    } catch (err) {
        console.error('Error fetching user complaints:', err);
        res.status(500).json({ message: err.message });
    }
});

// @route   POST /api/complaints
// @desc    Add a new complaint (Student/Teacher can make complaints)
// @access  Private (Authenticated users)
router.post('/', async (req, res) => {
  const { user, subject, description, priority } = req.body; // 'user' yahan complain karne wale ki ID hogi

  if (!user || !subject || !description) {
    return res.status(400).json({ message: 'Please include all required fields: user, subject, description.' });
  }

  try {
    const existingUser = await User.findById(user);
    if (!existingUser) {
      return res.status(404).json({ message: `User with ID ${user} not found.` });
    }

    const newComplaint = new Complaint({
      user,
      subject,
      description,
      priority: priority || 'Medium',
      status: 'Pending', // Default status
    });

    const savedComplaint = await newComplaint.save();
    res.status(201).json(savedComplaint);
  } catch (error) {
    console.error('Error adding complaint:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   PUT /api/complaints/:id
// @desc    Update complaint status/details (Admin only)
// @access  Private (Admin only)
router.put('/:id', async (req, res) => {
  try {
    const { status, priority, resolvedBy } = req.body;
    const updateFields = { status, priority };

    if (status === 'Resolved' && resolvedBy && !req.body.resolvedAt) {
      updateFields.resolvedAt = Date.now(); // Agar status resolved ho aur resolvedBy ho to time bhi set karein
      updateFields.resolvedBy = resolvedBy;
    } else if (status !== 'Resolved') { // Agar status resolved na ho to resolvedBy aur resolvedAt clear karein
        updateFields.resolvedBy = null;
        updateFields.resolvedAt = null;
    }
    // Agar resolvedBy diya gaya hai to usay bhi updateFields mein shamil karein
    if (resolvedBy) {
      const resolverExists = await User.findById(resolvedBy);
      if (!resolverExists) {
        return res.status(404).json({ message: `Resolver user with ID ${resolvedBy} not found.` });
      }
      updateFields.resolvedBy = resolvedBy;
    }


    const updatedComplaint = await Complaint.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).populate('user', 'name email').populate('resolvedBy', 'name');

    if (!updatedComplaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    res.status(200).json(updatedComplaint);
  } catch (error) {
    console.error('Error updating complaint:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

// @route   DELETE /api/complaints/:id
// @desc    Delete a complaint record (Admin only)
// @access  Private (Admin only)
router.delete('/:id', async (req, res) => {
  try {
    const deletedComplaint = await Complaint.findByIdAndDelete(req.params.id);
    if (!deletedComplaint) {
      return res.status(404).json({ message: 'Complaint not found' });
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting complaint:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

module.exports = router;