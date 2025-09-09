// backend/routes/userRoutes.js

const express = require('express');
const router = express.Router();
const User = require('../models/User'); // User model ko import karein

// IMPORTANT: In a real application, you'd add authentication/authorization middleware here.
// For example: router.use(authMiddleware); or specific to routes.
// (We can add this later once your basic auth is fully set up)

// Get all users
router.get('/', async (req, res) => {
  try {
    const users = await User.find({});
    res.json(users);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Failed to fetch users', error: err.message });
  }
});

// Add a new user
router.post('/', async (req, res) => {
  try {
    const { name, email, password, role, studentId, class: studentClass, employeeId, specialization } = req.body;

    // Basic validation
    if (!name || !email || !password || !role) {
      return res.status(400).json({ message: 'Missing required fields' });
    }

    // In a real application, you would hash the password here before saving!
    // However, in our current setup, the hashing happens in authController.js for registration,
    // and for adding users via admin panel, you might want to call a similar hashing logic here
    // or ensure the User model's pre-save hook handles it if creating a user directly.
    // For simplicity, for now, we'll assume the password sent to this endpoint might be handled by the model's pre-save hook IF it's directly saved.
    // BUT for consistency and security, it's better to ensure it's hashed before saving.
    // Let's assume for now, the `User.create` or `new User().save()` will trigger the pre('save') hook from models/User.js

    const newUser = new User({
      name,
      email,
      password, // The pre-save hook in User.js should hash this
      role,
      studentId: role === 'student' ? studentId : undefined,
      class: role === 'student' ? studentClass : undefined,
      employeeId: role === 'teacher' ? employeeId : undefined,
      specialization: role === 'teacher' ? specialization : undefined,
    });

    const savedUser = await newUser.save();
    res.status(201).json(savedUser);
  } catch (err) {
    console.error('Error adding user:', err);
    if (err.code === 11000) { // Duplicate key error
      return res.status(409).json({ message: 'Email or ID already exists.' });
    }
    res.status(500).json({ message: 'Failed to add user', error: err.message });
  }
});

// Update a user by ID
router.put('/:id', async (req, res) => {
  try {
    const userId = req.params.id; // Mongoose IDs are strings
    const updatedUserData = req.body;

    // Prevent direct password update via this route unless specifically handled (e.g., separate password change route)
    delete updatedUserData.password;

    const updatedUser = await User.findByIdAndUpdate(userId, updatedUserData, { new: true }); // { new: true } returns the updated document
    if (!updatedUser) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(updatedUser);
  } catch (err) {
    console.error('Error updating user:', err);
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Email or ID already exists.' });
    }
    res.status(500).json({ message: 'Failed to update user', error: err.message });
  }
});

// Delete a user by ID
router.delete('/:id', async (req, res) => {
  try {
    const userId = req.params.id;
    const result = await User.findByIdAndDelete(userId);
    if (!result) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.status(204).send(); // 204 No Content for successful deletion
  } catch (err) {
    console.error('Error deleting user:', err);
    res.status(500).json({ message: 'Failed to delete user', error: err.message });
  }
});

module.exports = router;