// backend/controllers/feeController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const FEE_FILE = 'fees';
const USER_FILE = 'users'; // To populate student details

// Helper function to determine fee status
const getFeeStatus = (amountDue, amountPaid, dueDate) => {
    if (amountPaid >= amountDue) {
        return 'paid';
    } else if (amountPaid > 0 && amountPaid < amountDue) {
        return 'partially-paid';
    } else if (new Date() > new Date(dueDate)) {
        return 'overdue';
    } else {
        return 'unpaid';
    }
};

// Helper function to populate student details (similar to Mongoose .populate())
const populateFeeRecord = (fee, users) => {
    const student = users.find(u => u._id === fee.student);

    return {
        ...fee,
        student: student ? { _id: student._id, name: student.name, email: student.email, studentId: student.studentId, class: student.class } : fee.student,
    };
};


// @desc    Get all fee records
// @route   GET /api/fees
// @access  Private (Admin/Teacher can view all; Student can view their own)
exports.getAllFeeRecords = asyncHandler(async (req, res) => {
    const allFeeRecords = await readData(FEE_FILE);
    const allUsers = await readData(USER_FILE);

    let feesToReturn = [];

    if (req.user.role === 'admin' || req.user.role === 'teacher') {
        // Admins/Teachers see all fee records
        feesToReturn = allFeeRecords;
    } else {
        // Students only see their own fee records
        feesToReturn = allFeeRecords.filter(fee => fee.student === req.user.id);
    }

    // Populate student details
    const populatedFees = feesToReturn.map(fee =>
        populateFeeRecord(fee, allUsers)
    );

    res.status(200).json(populatedFees);
});

// @desc    Get single fee record by ID
// @route   GET /api/fees/:id
// @access  Private
exports.getFeeRecordById = asyncHandler(async (req, res) => {
    const feeId = req.params.id;

    const allFeeRecords = await readData(FEE_FILE);
    const allUsers = await readData(USER_FILE);

    const fee = allFeeRecords.find(f => f._id === feeId);

    if (!fee) {
        res.status(404);
        throw new Error('Fee record not found');
    }

    // Ensure user is authorized to view this fee record
    // Admin/Teacher can view any, student can only view their own
    if (req.user.role === 'student' && fee.student !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to view this fee record');
    }

    const populatedFee = populateFeeRecord(fee, allUsers);
    res.status(200).json(populatedFee);
});

// @desc    Get fee records for a specific student
// @route   GET /api/fees/student/:studentId
// @access  Private (Admin/Teacher can view any student's records; Student can view their own)
exports.getStudentFeeRecords = asyncHandler(async (req, res) => {
    const studentId = req.params.studentId;

    // Authorization check: Admin/Teacher can view any student's records,
    // a student can only view their own.
    if (req.user.role === 'student' && req.user.id !== studentId) {
        res.status(403);
        throw new Error('Not authorized to view other students\' fee records');
    }

    const allFeeRecords = await readData(FEE_FILE);
    const allUsers = await readData(USER_FILE);

    const studentFees = allFeeRecords.filter(fee => fee.student === studentId);

    if (studentFees.length === 0) {
        // If no records found, return empty array rather than 404 for this route
        return res.status(200).json([]);
    }

    // Populate student details for each record
    const populatedStudentFees = studentFees.map(fee =>
        populateFeeRecord(fee, allUsers)
    );

    res.status(200).json(populatedStudentFees);
});

// @desc    Add a new fee record
// @route   POST /api/fees
// @access  Private (Admin only)
exports.addFeeRecord = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to add fee records');
    }

    const { student, amountDue, dueDate, feeType, transactionId, amountPaid } = req.body;

    if (!student || amountDue === undefined || !dueDate) {
        res.status(400);
        throw new Error('Please add all required fields: student, amountDue, dueDate');
    }

    const allFeeRecords = await readData(FEE_FILE);
    const allUsers = await readData(USER_FILE);

    // Validate student
    const studentUser = allUsers.find(u => u._id === student);
    if (!studentUser || studentUser.role !== 'student') {
        res.status(400);
        throw new Error('Invalid student ID provided or user is not a student');
    }

    // Check for unique transactionId if provided
    if (transactionId) {
        const transactionExists = allFeeRecords.some(f => f.transactionId === transactionId);
        if (transactionExists) {
            res.status(400);
            throw new Error('Transaction ID must be unique');
        }
    }

    const initialAmountPaid = amountPaid !== undefined ? Number(amountPaid) : 0;
    const currentStatus = getFeeStatus(Number(amountDue), initialAmountPaid, dueDate);
    const paymentDate = currentStatus === 'paid' ? new Date().toISOString() : null;

    const newFee = {
        _id: generateUniqueId(),
        student: student,
        amountDue: Number(amountDue),
        amountPaid: initialAmountPaid,
        dueDate: new Date(dueDate).toISOString(),
        paymentDate: paymentDate,
        status: currentStatus,
        feeType: feeType || 'Tuition Fee',
        transactionId: transactionId || null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allFeeRecords.push(newFee);
    await writeData(FEE_FILE, allFeeRecords);

    const populatedNewFee = populateFeeRecord(newFee, allUsers);
    res.status(201).json(populatedNewFee);
});

// @desc    Update a fee record
// @route   PUT /api/fees/:id
// @access  Private (Admin only)
exports.updateFeeRecord = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to update fee records');
    }

    const feeId = req.params.id;
    const { student, amountDue, amountPaid, dueDate, feeType, transactionId } = req.body;

    let allFeeRecords = await readData(FEE_FILE);
    const allUsers = await readData(USER_FILE);

    const feeIndex = allFeeRecords.findIndex(f => f._id === feeId);

    if (feeIndex === -1) {
        res.status(404);
        throw new Error('Fee record not found');
    }

    let feeToUpdate = allFeeRecords[feeIndex];

    // Validate student if provided for update
    if (student !== undefined) {
        const studentUser = allUsers.find(u => u._id === student);
        if (!studentUser || studentUser.role !== 'student') {
            res.status(400);
            throw new Error('Invalid student ID provided for update or user is not a student');
        }
    }

    // Check for unique transactionId if updated and not null
    if (transactionId !== undefined && transactionId !== null && transactionId !== '') {
        const transactionExists = allFeeRecords.some(f => f.transactionId === transactionId && f._id !== feeId);
        if (transactionExists) {
            res.status(400);
            throw new Error('Transaction ID must be unique');
        }
    }

    // Update fields
    feeToUpdate.student = student !== undefined ? student : feeToUpdate.student;
    feeToUpdate.amountDue = amountDue !== undefined ? Number(amountDue) : feeToUpdate.amountDue;
    feeToUpdate.amountPaid = amountPaid !== undefined ? Number(amountPaid) : feeToUpdate.amountPaid;
    feeToUpdate.dueDate = dueDate !== undefined ? new Date(dueDate).toISOString() : feeToUpdate.dueDate;
    feeToUpdate.feeType = feeType !== undefined ? feeType : feeToUpdate.feeType;
    feeToUpdate.transactionId = transactionId !== undefined ? (transactionId === '' ? null : transactionId) : feeToUpdate.transactionId; // Allow clearing transactionId

    // Recalculate status and paymentDate
    const newStatus = getFeeStatus(feeToUpdate.amountDue, feeToUpdate.amountPaid, feeToUpdate.dueDate);

    // If status changes to paid and was not paid before, set paymentDate
    if (newStatus === 'paid' && feeToUpdate.status !== 'paid') {
        feeToUpdate.paymentDate = new Date().toISOString();
    } else if (newStatus !== 'paid' && feeToUpdate.status === 'paid') {
        // If status changes from paid to unpaid/partially-paid, clear paymentDate
        feeToUpdate.paymentDate = null;
    } else if (newStatus === 'paid' && feeToUpdate.status === 'paid' && !feeToUpdate.paymentDate) {
        // If already paid but paymentDate was missing, set it now
        feeToUpdate.paymentDate = new Date().toISOString();
    }

    feeToUpdate.status = newStatus;
    feeToUpdate.updatedAt = new Date().toISOString();

    allFeeRecords[feeIndex] = feeToUpdate;
    await writeData(FEE_FILE, allFeeRecords);

    const populatedUpdatedFee = populateFeeRecord(feeToUpdate, allUsers);
    res.status(200).json(populatedUpdatedFee);
});

// @desc    Delete a fee record
// @route   DELETE /api/fees/:id
// @access  Private (Admin only)
exports.deleteFeeRecord = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to delete fee records');
    }

    const feeId = req.params.id;
    let allFeeRecords = await readData(FEE_FILE);

    const initialLength = allFeeRecords.length;
    allFeeRecords = allFeeRecords.filter(f => f._id !== feeId);

    if (allFeeRecords.length === initialLength) {
        res.status(404);
        throw new Error('Fee record not found');
    }

    await writeData(FEE_FILE, allFeeRecords);
    res.status(200).json({ message: `Fee record with ID ${feeId} removed successfully` });
});