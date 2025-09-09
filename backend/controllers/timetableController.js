// backend/controllers/timetableController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const TIMETABLE_FILE = 'timetables';
const COURSE_FILE = 'courses';
const USER_FILE = 'users';

// Helper function to populate related details (course, teacher)
const populateTimetableEntry = (entry, courses, users) => {
    const course = courses.find(c => c._id === entry.course);
    const teacher = users.find(u => u._id === entry.teacher);

    return {
        ...entry,
        course: course ? { _id: course._id, name: course.name, code: course.code } : entry.course,
        teacher: teacher ? { _id: teacher._id, name: teacher.name, email: teacher.email } : entry.teacher,
    };
};

// @desc    Get all timetable entries
// @route   GET /api/timetable
// @access  Public (or Private, depending on app logic)
exports.getAllTimetableEntries = asyncHandler(async (req, res) => {
    let allTimetableEntries = await readData(TIMETABLE_FILE);
    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    let filteredEntries = [];

    if (req.user.role === 'student') {
        const studentUser = allUsers.find(u => u._id === req.user.id);
        if (!studentUser || !studentUser.class) {
            res.status(404);
            throw new Error('Student class not found or not assigned.');
        }
        filteredEntries = allTimetableEntries.filter(entry => entry.class === studentUser.class);
    } else if (req.user.role === 'teacher') {
        filteredEntries = allTimetableEntries.filter(entry => entry.teacher === req.user.id);
    } else { // Admin or other roles see all
        filteredEntries = allTimetableEntries;
    }

    const populatedEntries = filteredEntries.map(entry =>
        populateTimetableEntry(entry, allCourses, allUsers)
    );

    res.status(200).json(populatedEntries);
});

// @desc    Get single timetable entry by ID
// @route   GET /api/timetable/:id
// @access  Public (or Private)
exports.getTimetableEntryById = asyncHandler(async (req, res) => {
    const entryId = req.params.id;

    const allTimetableEntries = await readData(TIMETABLE_FILE);
    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    const entry = allTimetableEntries.find(e => e._id === entryId);

    if (!entry) {
        res.status(404);
        throw new Error('Timetable entry not found');
    }

    // Authorization check (similar to getAll, to ensure a user can only see what they are allowed)
    if (req.user.role === 'student') {
        const studentUser = allUsers.find(u => u._id === req.user.id);
        if (!studentUser || studentUser.class !== entry.class) {
            res.status(403);
            throw new Error('Not authorized to view this timetable entry');
        }
    } else if (req.user.role === 'teacher') {
        if (entry.teacher !== req.user.id) {
            res.status(403);
            throw new Error('Not authorized to view this timetable entry');
        }
    }

    const populatedEntry = populateTimetableEntry(entry, allCourses, allUsers);
    res.status(200).json(populatedEntry);
});

// @desc    Create a new timetable entry
// @route   POST /api/timetable
// @access  Private (Admin only)
exports.createTimetableEntry = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to create timetable entries');
    }

    const { course, teacher, room, dayOfWeek, startTime, endTime, class: assignedClass } = req.body;

    if (!course || !teacher || !room || !dayOfWeek || !startTime || !endTime || !assignedClass) {
        res.status(400);
        throw new Error('Please add all required fields: course, teacher, room, dayOfWeek, startTime, endTime, class');
    }

    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);
    let allTimetableEntries = await readData(TIMETABLE_FILE);

    const courseExists = allCourses.some(c => c._id === course);
    if (!courseExists) {
        res.status(400);
        throw new Error('Invalid course ID provided');
    }

    const teacherUser = allUsers.find(u => u._id === teacher);
    if (!teacherUser || teacherUser.role !== 'teacher') {
        res.status(400);
        throw new Error('Invalid teacher ID provided or user is not a teacher');
    }

    // Basic time validation (HH:MM format check)
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (!timeRegex.test(startTime) || !timeRegex.test(endTime)) {
        res.status(400);
        throw new Error('Please use HH:MM format for startTime and endTime (e.g., 09:00 or 14:30)');
    }

    // Check for overlapping entries for the same room and time
    const overlap = allTimetableEntries.some(entry =>
        entry.room === room &&
        entry.dayOfWeek === dayOfWeek &&
        ((startTime >= entry.startTime && startTime < entry.endTime) ||
        (endTime > entry.startTime && endTime <= entry.endTime) ||
        (startTime <= entry.startTime && endTime >= entry.endTime))
    );

    if (overlap) {
        res.status(400);
        throw new Error('Overlapping timetable entry detected for this room and time slot.');
    }

    const newEntry = {
        _id: generateUniqueId(),
        course,
        teacher,
        room,
        dayOfWeek,
        startTime,
        endTime,
        class: assignedClass,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allTimetableEntries.push(newEntry);
    await writeData(TIMETABLE_FILE, allTimetableEntries);

    const populatedNewEntry = populateTimetableEntry(newEntry, allCourses, allUsers);

    res.status(201).json(populatedNewEntry);
});

// @desc    Update a timetable entry
// @route   PUT /api/timetable/:id
// @access  Private (Admin only)
exports.updateTimetableEntry = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to update timetable entries');
    }

    const entryId = req.params.id;
    const { course, teacher, room, dayOfWeek, startTime, endTime, class: assignedClass } = req.body;

    let allTimetableEntries = await readData(TIMETABLE_FILE);
    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    const entryIndex = allTimetableEntries.findIndex(e => e._id === entryId);

    if (entryIndex === -1) {
        res.status(404);
        throw new Error('Timetable entry not found');
    }

    let entryToUpdate = allTimetableEntries[entryIndex];

    // Validate course ID if provided
    if (course !== undefined) {
        const courseExists = allCourses.some(c => c._id === course);
        if (!courseExists) {
            res.status(400);
            throw new Error('Invalid course ID provided for update');
        }
    }

    // Validate teacher ID if provided
    if (teacher !== undefined) {
        const teacherUser = allUsers.find(u => u._id === teacher);
        if (!teacherUser || teacherUser.role !== 'teacher') {
            res.status(400);
            throw new Error('Invalid teacher ID provided for update or user is not a teacher');
        }
    }

    // Basic time validation for startTime/endTime if provided
    const timeRegex = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
    if (startTime !== undefined && !timeRegex.test(startTime)) {
        res.status(400);
        throw new Error('Please use HH:MM format for startTime (e.g., 09:00 or 14:30)');
    }
    if (endTime !== undefined && !timeRegex.test(endTime)) {
        res.status(400);
        throw new Error('Please use HH:MM format for endTime (e.g., 09:00 or 14:30)');
    }

    // Check for overlapping entries for the same room and time, excluding the current entry being updated
    const overlap = allTimetableEntries.some((entry, idx) =>
        idx !== entryIndex && // Exclude the current entry
        (room !== undefined ? entry.room === room : entry.room === entryToUpdate.room) &&
        (dayOfWeek !== undefined ? entry.dayOfWeek === dayOfWeek : entry.dayOfWeek === entryToUpdate.dayOfWeek) &&
        (( (startTime !== undefined ? startTime : entryToUpdate.startTime) >= entry.startTime && (startTime !== undefined ? startTime : entryToUpdate.startTime) < entry.endTime) ||
        ( (endTime !== undefined ? endTime : entryToUpdate.endTime) > entry.startTime && (endTime !== undefined ? endTime : entryToUpdate.endTime) <= entry.endTime) ||
        ( (startTime !== undefined ? startTime : entryToUpdate.startTime) <= entry.startTime && (endTime !== undefined ? endTime : entryToUpdate.endTime) >= entry.endTime))
    );

    if (overlap) {
        res.status(400);
        throw new Error('Overlapping timetable entry detected for this room and time slot.');
    }

    entryToUpdate.course = course !== undefined ? course : entryToUpdate.course;
    entryToUpdate.teacher = teacher !== undefined ? teacher : entryToUpdate.teacher;
    entryToUpdate.room = room !== undefined ? room : entryToUpdate.room;
    entryToUpdate.dayOfWeek = dayOfWeek !== undefined ? dayOfWeek : entryToUpdate.dayOfWeek;
    entryToUpdate.startTime = startTime !== undefined ? startTime : entryToUpdate.startTime;
    entryToUpdate.endTime = endTime !== undefined ? endTime : entryToUpdate.endTime;
    entryToUpdate.class = assignedClass !== undefined ? assignedClass : entryToUpdate.class;
    entryToUpdate.updatedAt = new Date().toISOString();

    allTimetableEntries[entryIndex] = entryToUpdate;
    await writeData(TIMETABLE_FILE, allTimetableEntries);

    const populatedUpdatedEntry = populateTimetableEntry(entryToUpdate, allCourses, allUsers);
    res.status(200).json(populatedUpdatedEntry);
});

// @desc    Delete a timetable entry
// @route   DELETE /api/timetable/:id
// @access  Private (Admin only)
exports.deleteTimetableEntry = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to delete timetable entries');
    }

    const entryId = req.params.id;
    let allTimetableEntries = await readData(TIMETABLE_FILE);

    const entryToDelete = allTimetableEntries.find(e => e._id === entryId);

    if (!entryToDelete) {
        res.status(404);
        throw new Error('Timetable entry not found');
    }

    const initialLength = allTimetableEntries.length;
    allTimetableEntries = allTimetableEntries.filter(e => e._id !== entryId);

    if (allTimetableEntries.length === initialLength) {
        res.status(404);
        throw new Error('Timetable entry not found after filter (should not happen if found initially)');
    }

    await writeData(TIMETABLE_FILE, allTimetableEntries);
    res.status(200).json({ message: `Timetable entry with ID ${entryId} removed successfully` });
});