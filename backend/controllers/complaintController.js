// backend/controllers/complaintController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const COMPLAINT_FILE = 'complaints';
const USER_FILE = 'users';

// Helper function to populate user details (similar to Mongoose .populate())
const populateComplaintRecord = (record, users) => {
    const user = users.find(u => u._id === record.user);
    const resolvedBy = record.resolvedBy ? users.find(u => u._id === record.resolvedBy) : null;

    return {
        ...record,
        user: user ? { _id: user._id, name: user.name, email: user.email, role: user.role } : record.user,
        resolvedBy: resolvedBy ? { _id: resolvedBy._id, name: resolvedBy.name } : null,
    };
};

// @desc    Get all complaints
// @route   GET /api/complaints
// @access  Private (Admin/Teacher can get all, Students get their own)
exports.getAllComplaints = asyncHandler(async (req, res) => {
    const allComplaints = await readData(COMPLAINT_FILE);
    const allUsers = await readData(USER_FILE);

    let complaintsToReturn = [];

    if (req.user.role === 'admin' || req.user.role === 'teacher') {
        // Admins/Teachers see all complaints
        complaintsToReturn = allComplaints;
    } else {
        // Students only see their own complaints
        complaintsToReturn = allComplaints.filter(complaint => complaint.user === req.user.id);
    }

    // Populate user and resolvedBy details
    const populatedComplaints = complaintsToReturn.map(complaint =>
        populateComplaintRecord(complaint, allUsers)
    );

    res.status(200).json(populatedComplaints);
});

// @desc    Get single complaint by ID
// @route   GET /api/complaints/:id
// @access  Private
exports.getComplaintById = asyncHandler(async (req, res) => {
    const complaintId = req.params.id;

    const allComplaints = await readData(COMPLAINT_FILE);
    const allUsers = await readData(USER_FILE);

    const complaint = allComplaints.find(c => c._id === complaintId);

    if (!complaint) {
        res.status(404);
        throw new Error('Complaint not found');
    }

    // Ensure user is authorized to view this complaint
    // Admin/Teacher can view any, student can only view their own
    if (req.user.role === 'student' && complaint.user !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to view this complaint');
    }

    const populatedComplaint = populateComplaintRecord(complaint, allUsers);
    res.status(200).json(populatedComplaint);
});

// @desc    Add a new complaint
// @route   POST /api/complaints
// @access  Private (All authenticated users can make complaints)
exports.addComplaint = asyncHandler(async (req, res) => {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
        res.status(400);
        throw new Error('Please add a title and description for the complaint');
    }

    const allComplaints = await readData(COMPLAINT_FILE);
    const allUsers = await readData(USER_FILE);

    // Validate if the user (req.user.id) exists
    const userExists = allUsers.some(user => user._id === req.user.id);
    if (!userExists) {
        res.status(400);
        throw new Error('Submitting user not found. Please log in again.');
    }

    const newComplaint = {
        _id: generateUniqueId(),
        user: req.user.id, // User who made the complaint
        title,
        description,
        category: category || 'academic', // Default to 'academic'
        status: 'pending', // New complaints are always pending
        priority: priority || 'low', // Default to 'low'
        resolutionNotes: '',
        resolvedBy: null,
        resolvedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allComplaints.push(newComplaint);
    await writeData(COMPLAINT_FILE, allComplaints);

    const populatedNewComplaint = populateComplaintRecord(newComplaint, allUsers);
    res.status(201).json(populatedNewComplaint);
});

// @desc    Update a complaint
// @route   PUT /api/complaints/:id
// @access  Private (Admin/Teacher can update status/notes; User can update their own if pending)
exports.updateComplaint = asyncHandler(async (req, res) => {
    const complaintId = req.params.id;
    const { title, description, category, status, priority, resolutionNotes } = req.body;

    let allComplaints = await readData(COMPLAINT_FILE);
    const allUsers = await readData(USER_FILE);

    const complaintIndex = allComplaints.findIndex(c => c._id === complaintId);

    if (complaintIndex === -1) {
        res.status(404);
        throw new Error('Complaint not found');
    }

    let complaintToUpdate = allComplaints[complaintIndex];

    // Authorization checks
    const isAdminOrTeacher = req.user.role === 'admin' || req.user.role === 'teacher';
    const isOwnerAndPending = complaintToUpdate.user === req.user.id && complaintToUpdate.status === 'pending';

    if (!isAdminOrTeacher && !isOwnerAndPending) {
        res.status(403);
        throw new Error('Not authorized to update this complaint, or complaint is no longer pending');
    }

    // Update fields based on role
    if (isAdminOrTeacher) {
        // Admin/Teacher can update all fields including status and resolution notes
        complaintToUpdate.title = title !== undefined ? title : complaintToUpdate.title;
        complaintToUpdate.description = description !== undefined ? description : complaintToUpdate.description;
        complaintToUpdate.category = category !== undefined ? category : complaintToUpdate.category;
        complaintToUpdate.priority = priority !== undefined ? priority : complaintToUpdate.priority;
        complaintToUpdate.resolutionNotes = resolutionNotes !== undefined ? resolutionNotes : complaintToUpdate.resolutionNotes;

        // Handle status change and resolvedBy/resolvedAt
        if (status && complaintToUpdate.status !== status) {
            complaintToUpdate.status = status;
            if (status === 'resolved' || status === 'rejected') {
                complaintToUpdate.resolvedBy = req.user.id;
                complaintToUpdate.resolvedAt = new Date().toISOString();
            } else {
                complaintToUpdate.resolvedBy = null; // Clear if status changes back from resolved/rejected
                complaintToUpdate.resolvedAt = null;
            }
        }
    } else if (isOwnerAndPending) {
        // Owner can only update title, description, category, priority if complaint is pending
        complaintToUpdate.title = title !== undefined ? title : complaintToUpdate.title;
        complaintToUpdate.description = description !== undefined ? description : complaintToUpdate.description;
        complaintToUpdate.category = category !== undefined ? category : complaintToUpdate.category;
        complaintToUpdate.priority = priority !== undefined ? priority : complaintToUpdate.priority;
        // Status and resolutionNotes cannot be updated by the owner
    }


    complaintToUpdate.updatedAt = new Date().toISOString();

    allComplaints[complaintIndex] = complaintToUpdate;
    await writeData(COMPLAINT_FILE, allComplaints);

    const populatedUpdatedComplaint = populateComplaintRecord(complaintToUpdate, allUsers);
    res.status(200).json(populatedUpdatedComplaint);
});

// @desc    Delete a complaint
// @route   DELETE /api/complaints/:id
// @access  Private (Admin only, or user if it's their own and pending)
exports.deleteComplaint = asyncHandler(async (req, res) => {
    const complaintId = req.params.id;

    let allComplaints = await readData(COMPLAINT_FILE);
    const initialLength = allComplaints.length;

    const complaintToDelete = allComplaints.find(c => c._id === complaintId);

    if (!complaintToDelete) {
        res.status(404);
        throw new Error('Complaint not found');
    }

    // Authorization check
    // Only admin can delete any complaint
    // OR the user who made it if it's still pending
    if (req.user.role === 'admin' || (complaintToDelete.user === req.user.id && complaintToDelete.status === 'pending')) {
        allComplaints = allComplaints.filter(c => c._id !== complaintId);
        if (allComplaints.length === initialLength) {
            // Should not happen if recordToDelete was found
            res.status(500);
            throw new Error('Failed to delete complaint');
        }
        await writeData(COMPLAINT_FILE, allComplaints);
        res.status(200).json({ message: `Complaint with ID ${complaintId} removed successfully` });
    } else {
        res.status(403);
        throw new Error('Not authorized to delete this complaint');
    }
});