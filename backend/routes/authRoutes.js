// backend/routes/authRoutes.js

const express = require('express');
// Auth controllers ko import karein. Path ka khayal rakhein (../controllers/authController)
const { registerUser, loginUser } = require('../controllers/authController');

const router = express.Router(); // Express router banaya

// Register user route (POST request handle karega /api/auth/register par)
router.post('/register', registerUser);

// Login user route (POST request handle karega /api/auth/login par)
router.post('/login', loginUser);

module.exports = router;