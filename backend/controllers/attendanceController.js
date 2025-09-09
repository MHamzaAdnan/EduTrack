// backend/controllers/attendanceController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const ATTENDANCE_FILE = 'attendance';
const USER_FILE = 'users';
const COURSE_FILE = 'courses';

const populateAttendanceRecord = (record, users, courses) => {
    const student = users.find(u => u._id === record.student);
    const markedBy = users.find(u => u._id === record.markedBy);
    const course = courses.find(c => c._id === record.course);

    return {
        ...record,
        student: student ? { _id: student._id, name: student.name, email: student.email, studentId: student.studentId, class: student.class } : record.student,
        markedBy: markedBy ? { _id: markedBy._id, name: markedBy.name, role: markedBy.role } : record.markedBy,
        course: course ? { _id: course._id, name: course.name, code: course.code } : record.course,
    };
};

exports.getAllAttendance = asyncHandler(async (req, res) => {
    const allAttendance = await readData(ATTENDANCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    let filteredAttendance = [];

    if (req.user.role === 'admin') {
        filteredAttendance = allAttendance;
    } else if (req.user.role === 'student') {
        filteredAttendance = allAttendance.filter(record => record.student === req.user.id);
    } else if (req.user.role === 'teacher') {
        const coursesTaughtByUser = allCourses.filter(course => course.teacher === req.user.id);
        const courseIdsTaught = coursesTaughtByUser.map(course => course._id);
        filteredAttendance = allAttendance.filter(record => courseIdsTaught.includes(record.course));
    } else {
        res.status(403);
        throw new Error('Not authorized to view attendance records');
    }

    const populatedAttendance = filteredAttendance.map(record =>
        populateAttendanceRecord(record, allUsers, allCourses)
    );

    res.status(200).json(populatedAttendance);
});

exports.getAttendanceByStudent = asyncHandler(async (req, res) => {
    const studentId = req.params.studentId;

    const allAttendance = await readData(ATTENDANCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    const studentUser = allUsers.find(user => user._id === studentId && user.role === 'student');

    if (!studentUser) {
        res.status(404);
        throw new Error('Student not found');
    }

    let attendanceRecords = [];

    if (req.user.role === 'admin') {
        attendanceRecords = allAttendance.filter(record => record.student === studentId);
    } else if (req.user.role === 'teacher') {
        const coursesTaughtByUser = allCourses.filter(course => course.teacher === req.user.id);
        const courseIdsTaught = coursesTaughtByUser.map(course => course._id);

        attendanceRecords = allAttendance.filter(record =>
            record.student === studentId && courseIdsTaught.includes(record.course)
        );
    } else if (req.user.role === 'student' && req.user.id === studentId) {
        attendanceRecords = allAttendance.filter(record => record.student === studentId);
    } else {
        res.status(403);
        throw new Error('Not authorized to view this student\'s attendance records');
    }

    const populatedRecords = attendanceRecords.map(record =>
        populateAttendanceRecord(record, allUsers, allCourses)
    );

    res.status(200).json(populatedRecords);
});

exports.addAttendance = asyncHandler(async (req, res) => {
    const { student, date, status, course, class: studentClass } = req.body; // Use 'class' for studentClass

    // Check required fields
    if (!student || !date || !status || !course || !studentClass) {
        res.status(400);
        throw new Error('Please include all required fields: student, date, status, course, class');
    }

    const allAttendance = await readData(ATTENDANCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    // Validate student, course, and markedBy (req.user.id) exists
    const studentExists = allUsers.some(user => user._id === student && user.role === 'student');
    const courseExists = allCourses.some(c => c._id === course);
    const markerExists = allUsers.some(user => user._id === req.user.id);

    if (!studentExists) {
        res.status(400);
        throw new Error('Invalid student ID provided');
    }
    if (!courseExists) {
        res.status(400);
        throw new Error('Invalid course ID provided');
    }
    if (!markerExists) {
        res.status(400);
        throw new Error('User marking attendance not found');
    }

    // Only admin or the teacher of the specific course can add attendance
    const courseObj = allCourses.find(c => c._id === course);
    if (!courseObj) { // Should not happen due to courseExists check above, but for safety
        res.status(400);
        throw new Error('Course not found');
    }

    if (req.user.role !== 'admin' && (req.user.role !== 'teacher' || courseObj.teacher !== req.user.id)) {
        res.status(403);
        throw new Error('Not authorized to add attendance for this course');
    }


    const newAttendanceRecord = {
        _id: generateUniqueId(),
        student,
        date: new Date(date).toISOString().split('T')[0], // Store date as YYYY-MM-DD
        status,
        markedBy: req.user.id,
        course,
        class: studentClass,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allAttendance.push(newAttendanceRecord);
    await writeData(ATTENDANCE_FILE, allAttendance);

    // Populate and send response
    const populatedNewRecord = populateAttendanceRecord(newAttendanceRecord, allUsers, allCourses);
    res.status(201).json(populatedNewRecord);
});

exports.updateAttendance = asyncHandler(async (req, res) => {
    const attendanceId = req.params.id;
    const { status } = req.body; // Only allowing status update for simplicity, can extend

    if (!status) {
        res.status(400);
        throw new Error('Please provide a status to update');
    }

    let allAttendance = await readData(ATTENDANCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    const recordIndex = allAttendance.findIndex(record => record._id === attendanceId);

    if (recordIndex === -1) {
        res.status(404);
        throw new Error('Attendance record not found');
    }

    let attendanceRecord = allAttendance[recordIndex];

    // Get course details for authorization
    const courseObj = allCourses.find(c => c._id === attendanceRecord.course);
    if (!courseObj) {
        res.status(400);
        throw new Error('Associated course not found for this attendance record');
    }

    // Only admin or the teacher of the specific course can update attendance
    if (req.user.role !== 'admin' && (req.user.role !== 'teacher' || courseObj.teacher !== req.user.id)) {
        res.status(403);
        throw new Error('Not authorized to update this attendance record');
    }

    // Update the record
    attendanceRecord.status = status;
    attendanceRecord.updatedAt = new Date().toISOString();

    allAttendance[recordIndex] = attendanceRecord;
    await writeData(ATTENDANCE_FILE, allAttendance);

    // Populate and send response
    const populatedUpdatedRecord = populateAttendanceRecord(attendanceRecord, allUsers, allCourses);
    res.status(200).json(populatedUpdatedRecord);
});

exports.deleteAttendance = asyncHandler(async (req, res) => {
    const attendanceId = req.params.id;

    let allAttendance = await readData(ATTENDANCE_FILE);
    const initialLength = allAttendance.length;

    // Only admin can delete attendance records
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to delete attendance records');
    }

    // Find the record to ensure it exists before filtering
    const recordToDelete = allAttendance.find(record => record._id === attendanceId);
    if (!recordToDelete) {
        res.status(404);
        throw new Error('Attendance record not found');
    }

    allAttendance = allAttendance.filter(record => record._id !== attendanceId);

    if (allAttendance.length === initialLength) {
        // This case should ideally not be reached if recordToDelete check is passed
        res.status(404);
        throw new Error('Attendance record not found after filter attempt');
    }

    await writeData(ATTENDANCE_FILE, allAttendance);
    res.status(200).json({ message: `Attendance record with ID ${attendanceId} removed successfully` });
});