// backend/controllers/userController.js

const asyncHandler = require('express-async-handler');
const bcrypt = require('bcryptjs');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const USER_FILE = 'users'; // Users data will be stored in 'users.json'
const SALT_ROUNDS = 10; // For bcrypt hashing

// Helper to get user data for response (excluding sensitive info)
const getUserResponseData = (user) => {
    const { password, ...userData } = user; // Exclude password
    return userData;
};

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin only)
exports.getAllUsers = asyncHandler(async (req, res) => {
    // Auth middleware already checks for admin role via authorizeRoles in userRoutes
    const users = await readData(USER_FILE);
    // Return users without their hashed passwords
    res.status(200).json(users.map(getUserResponseData));
});

// @desc    Add a new user (by Admin)
// @route   POST /api/users
// @access  Private (Admin only)
exports.addUser = asyncHandler(async (req, res) => {
    const { name, email, password, role, studentId, employeeId, department, class: studentClass, specialization } = req.body;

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

    // Conditional checks for specific roles
    if (role === 'student' && !studentId) {
        res.status(400);
        throw new Error('Student ID is required for student role');
    }
    if ((role === 'teacher' || role === 'admin') && !employeeId) {
        res.status(400);
        throw new Error('Employee ID is required for teacher/admin role');
    }

    // Hash password
    const salt = await bcrypt.genSalt(SALT_ROUNDS);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = {
        _id: generateUniqueId(),
        name,
        email,
        password: hashedPassword,
        role,
        status: 'active', // Default status for new users added by admin
        department: (role === 'teacher' || role === 'admin') ? department : undefined,
        studentId: role === 'student' ? studentId : undefined,
        class: role === 'student' ? studentClass : undefined,
        employeeId: (role === 'teacher' || role === 'admin') ? employeeId : undefined,
        specialization: role === 'teacher' ? specialization : undefined,
        joinDate: new Date().toISOString().split('T')[0],
        lastLogin: 'Never',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    users.push(newUser);
    await writeData(USER_FILE, users);

    res.status(201).json({
        message: 'User added successfully',
        user: getUserResponseData(newUser),
    });
});

// @desc    Update a user
// @route   PUT /api/users/:id
// @access  Private (Admin only)
exports.updateUser = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const updateData = req.body;

    let users = await readData(USER_FILE);
    const userIndex = users.findIndex(u => u._id === id);

    if (userIndex === -1) {
        res.status(404);
        throw new Error('User not found');
    }

    let userToUpdate = users[userIndex];

    // Handle password update if provided
    if (updateData.password) {
        const salt = await bcrypt.genSalt(SALT_ROUNDS);
        updateData.password = await bcrypt.hash(updateData.password, salt);
    }

    // Update fields dynamically, ensuring _id, createdAt are not changed
    const updatedUser = {
        ...userToUpdate,
        ...updateData,
        _id: userToUpdate._id, // Ensure ID remains unchanged
        createdAt: userToUpdate.createdAt, // Ensure creation date remains unchanged
        updatedAt: new Date().toISOString(), // Update modified timestamp
    };

    // Also, handle conditional fields correctly if role is changed or relevant fields are passed
    if (updatedUser.role === 'student') {
        // Clear employee specific fields if role changes to student
        updatedUser.employeeId = undefined;
        updatedUser.department = undefined;
        updatedUser.specialization = undefined;
        if (!updatedUser.studentId) {
            res.status(400);
            throw new Error('Student ID is required for student role');
        }
    } else if (updatedUser.role === 'teacher' || updatedUser.role === 'admin') {
        // Clear student specific fields if role changes to teacher/admin
        updatedUser.studentId = undefined;
        updatedUser.class = undefined;
        if (!updatedUser.employeeId) {
            res.status(400);
            throw new Error('Employee ID is required for teacher/admin role');
        }
    }

    users[userIndex] = updatedUser;
    await writeData(USER_FILE, users);

    res.status(200).json({
        message: 'User updated successfully',
        user: getUserResponseData(updatedUser),
    });
});

// @desc    Delete a user
// @route   DELETE /api/users/:id
// @access  Private (Admin only)
exports.deleteUser = asyncHandler(async (req, res) => {
    const { id } = req.params;

    let users = await readData(USER_FILE);
    const initialLength = users.length;
    users = users.filter(u => u._id !== id);

    if (users.length === initialLength) {
        res.status(404);
        throw new Error('User not found');
    }

    await writeData(USER_FILE, users);
    res.status(200).json({ message: `User with ID ${id} removed successfully` });
});