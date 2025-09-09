// backend/controllers/authController.js (Updated)

const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

// User data will be stored in 'users.json'
const USER_FILE = 'users';

const generateToken = (id, role) => {
    return jwt.sign({ id, role }, process.env.JWT_SECRET, {
        expiresIn: '1h',
    });
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
exports.registerUser = asyncHandler(async (req, res) => {
    const { name, email, password, role, studentId, employeeId } = req.body;

    // Basic validation
    if (!name || !email || !password || !role) {
        res.status(400);
        throw new Error('Please add all required fields: name, email, password, role');
    }

    const users = await readData(USER_FILE);

    // Check if user already exists
    const userExists = users.find(user => user.email === email);
    if (userExists) {
        res.status(400);
        throw new Error('User already exists with that email');
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = {
        _id: generateUniqueId(), // Generate a unique ID for the new user
        name,
        email,
        password: hashedPassword,
        role: role || 'student',
        status: 'active',
        studentId: role === 'student' ? studentId : undefined,
        employeeId: (role === 'teacher' || role === 'admin') ? employeeId : undefined,
        joinDate: new Date().toISOString().split('T')[0],
        lastLogin: 'Never',
        // Add other fields from your User model as needed
    };

    users.push(newUser);
    await writeData(USER_FILE, users);

    const token = generateToken(newUser._id, newUser.role);

    res.status(201).json({
        message: 'User registered successfully',
        token,
        user: {
            id: newUser._id,
            name: newUser.name,
            email: newUser.email,
            role: newUser.role,
        },
    });
});

// @desc    Authenticate user & get token
// @route   POST /api/auth/login
// @access  Public
exports.loginUser = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    const users = await readData(USER_FILE);
    const user = users.find(u => u.email === email);

    if (!user) {
        res.status(400);
        throw new Error('Invalid Credentials');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        res.status(400);
        throw new Error('Invalid Credentials');
    }

    // Update last login (optional, if you track it)
    user.lastLogin = new Date().toISOString(); // Update to ISO string
    await writeData(USER_FILE, users); // Save updated users array back to file

    const token = generateToken(user._id, user.role);

    res.status(200).json({
        token,
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
        },
    });
});

// @desc    Get user data
// @route   GET /api/auth/me
// @access  Private
exports.getMe = asyncHandler(async (req, res) => {
    // req.user is set by the protect middleware
    const users = await readData(USER_FILE);
    const user = users.find(u => u._id === req.user.id);

    if (!user) {
        res.status(404);
        throw new Error('User not found');
    }

    res.status(200).json({
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
        employeeId: user.employeeId,
        // ... add other relevant user fields
    });
});