// backend/middleware/authMiddleware.js

const jwt = require('jsonwebtoken');
const asyncHandler = require('express-async-handler');
const { readData } = require('../utils/fileOperations'); // fileOperations se readData import kiya

const USER_FILE = 'users'; // User data file ka naam

const protect = asyncHandler(async (req, res, next) => {
    let token;

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
        try {
            // Get token from header
            token = req.headers.authorization.split(' ')[1];

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from the token (ab file se read karenge)
            const allUsers = await readData(USER_FILE);
            // Password ko exclude karne ki zaroorat nahi kyunki hum data read kar rahe hain
            // aur password hased hai aur front-end par nahi bheja jata
            req.user = allUsers.find(user => user._id === decoded.id);

            if (!req.user) {
                res.status(401);
                throw new Error('Not authorized, user not found');
            }

            // Password field ko req.user object se hata dein security ke liye
            // Although it's hashed, it's good practice not to pass it further in req.user
            const { password, ...userWithoutPassword } = req.user;
            req.user = userWithoutPassword;


            next(); // Proceed to the next middleware or route handler
        } catch (error) {
            console.error('Auth Middleware Error:', error);
            res.status(401);
            throw new Error('Not authorized, token failed');
        }
    }

    if (!token) {
        res.status(401);
        throw new Error('Not authorized, no token');
    }
});

const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            res.status(403); // Forbidden
            throw new Error(`User role ${req.user ? req.user.role : 'unauthenticated'} is not authorized to access this route.`);
        }
        next();
    };
};

module.exports = {
    protect,
    authorizeRoles,
};