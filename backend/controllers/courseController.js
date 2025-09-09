// backend/controllers/courseController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const COURSE_FILE = 'courses';
const USER_FILE = 'users'; // To populate teacher and student details

// Helper function to populate user details for courses (similar to Mongoose .populate())
const populateCourseRecord = (course, users) => {
    const teacher = users.find(u => u._id === course.teacher);
    const students = course.students.map(studentId => {
        const student = users.find(u => u._id === studentId);
        return student ? { _id: student._id, name: student.name, email: student.email, studentId: student.studentId } : studentId;
    }).filter(s => s !== undefined); // Filter out any students not found

    return {
        ...course,
        teacher: teacher ? { _id: teacher._id, name: teacher.name, email: teacher.email, employeeId: teacher.employeeId } : course.teacher,
        students: students,
    };
};

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public (or Private, depending on app logic)
exports.getAllCourses = asyncHandler(async (req, res) => {
    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    const populatedCourses = allCourses.map(course =>
        populateCourseRecord(course, allUsers)
    );
    res.status(200).json(populatedCourses);
});

// @desc    Get single course by ID
// @route   GET /api/courses/:id
// @access  Public (or Private)
exports.getCourseById = asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    const course = allCourses.find(c => c._id === courseId);

    if (!course) {
        res.status(404);
        throw new Error('Course not found');
    }

    const populatedCourse = populateCourseRecord(course, allUsers);
    res.status(200).json(populatedCourse);
});

// @desc    Add a new course
// @route   POST /api/courses
// @access  Private (Admin only)
exports.addCourse = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to add a course');
    }

    const { name, code, description, credits, department, teacher } = req.body;

    if (!name || !code || !credits || !department) {
        res.status(400);
        throw new Error('Please add all required fields: name, code, credits, department');
    }

    const allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    // Check if course name or code already exists
    const courseExists = allCourses.some(c => c.name === name || c.code === code);
    if (courseExists) {
        res.status(400);
        throw new Error('Course with this name or code already exists');
    }

    // Validate teacher if provided
    let teacherId = null;
    if (teacher) {
        const teacherUser = allUsers.find(u => u._id === teacher);
        if (!teacherUser || teacherUser.role !== 'teacher') {
            res.status(400);
            throw new Error('Invalid teacher ID provided or user is not a teacher');
        }
        teacherId = teacherUser._id;
    }

    const newCourse = {
        _id: generateUniqueId(),
        name,
        code,
        description: description || '',
        credits: Number(credits),
        department,
        teacher: teacherId,
        students: [], // No students enrolled initially
        startDate: req.body.startDate ? new Date(req.body.startDate).toISOString() : null,
        endDate: req.body.endDate ? new Date(req.body.endDate).toISOString() : null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allCourses.push(newCourse);
    await writeData(COURSE_FILE, allCourses);

    const populatedNewCourse = populateCourseRecord(newCourse, allUsers);
    res.status(201).json(populatedNewCourse);
});

// @desc    Update a course
// @route   PUT /api/courses/:id
// @access  Private (Admin only)
exports.updateCourse = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to update a course');
    }

    const courseId = req.params.id;
    const { name, code, description, credits, department, teacher, startDate, endDate } = req.body;

    let allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    const courseIndex = allCourses.findIndex(c => c._id === courseId);

    if (courseIndex === -1) {
        res.status(404);
        throw new Error('Course not found');
    }

    let courseToUpdate = allCourses[courseIndex];

    // Check for uniqueness if name or code is being updated
    if ((name && name !== courseToUpdate.name && allCourses.some(c => c.name === name && c._id !== courseId)) ||
        (code && code !== courseToUpdate.code && allCourses.some(c => c.code === code && c._id !== courseId))) {
        res.status(400);
        throw new Error('Course with this name or code already exists');
    }

    // Validate teacher ID if provided for update
    let newTeacherId = courseToUpdate.teacher;
    if (teacher !== undefined) {
        if (teacher === null || teacher === '') { // Allow clearing the teacher
            newTeacherId = null;
        } else {
            const teacherUser = allUsers.find(u => u._id === teacher);
            if (!teacherUser || teacherUser.role !== 'teacher') {
                res.status(400);
                throw new Error('Invalid teacher ID provided for update or user is not a teacher');
            }
            newTeacherId = teacherUser._id;
        }
    }

    courseToUpdate = {
        ...courseToUpdate,
        name: name !== undefined ? name : courseToUpdate.name,
        code: code !== undefined ? code : courseToUpdate.code,
        description: description !== undefined ? description : courseToUpdate.description,
        credits: credits !== undefined ? Number(credits) : courseToUpdate.credits,
        department: department !== undefined ? department : courseToUpdate.department,
        teacher: newTeacherId,
        startDate: startDate !== undefined ? new Date(startDate).toISOString() : courseToUpdate.startDate,
        endDate: endDate !== undefined ? new Date(endDate).toISOString() : courseToUpdate.endDate,
        updatedAt: new Date().toISOString(),
    };

    allCourses[courseIndex] = courseToUpdate;
    await writeData(COURSE_FILE, allCourses);

    const populatedUpdatedCourse = populateCourseRecord(courseToUpdate, allUsers);
    res.status(200).json(populatedUpdatedCourse);
});

// @desc    Delete a course
// @route   DELETE /api/courses/:id
// @access  Private (Admin only)
exports.deleteCourse = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to delete a course');
    }

    const courseId = req.params.id;
    let allCourses = await readData(COURSE_FILE);

    const initialLength = allCourses.length;
    allCourses = allCourses.filter(c => c._id !== courseId);

    if (allCourses.length === initialLength) {
        res.status(404);
        throw new Error('Course not found');
    }

    await writeData(COURSE_FILE, allCourses);
    res.status(200).json({ message: `Course with ID ${courseId} removed successfully` });
});

// @desc    Enroll a student in a course
// @route   POST /api/courses/:id/enroll
// @access  Private (Admin or Teacher for their course)
exports.enrollStudent = asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    const { studentId } = req.body; // Expecting student's _id

    if (!studentId) {
        res.status(400);
        throw new Error('Please provide a student ID to enroll');
    }

    let allCourses = await readData(COURSE_FILE);
    const allUsers = await readData(USER_FILE);

    const courseIndex = allCourses.findIndex(c => c._id === courseId);
    if (courseIndex === -1) {
        res.status(404);
        throw new Error('Course not found');
    }

    let courseToUpdate = allCourses[courseIndex];

    // Only admin or the teacher of this course can enroll students
    if (req.user.role !== 'admin' && courseToUpdate.teacher !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to enroll students in this course');
    }

    const studentUser = allUsers.find(u => u._id === studentId);
    if (!studentUser || studentUser.role !== 'student') {
        res.status(400);
        throw new Error('Invalid student ID provided or user is not a student');
    }

    // Check if student is already enrolled
    if (courseToUpdate.students.includes(studentId)) {
        res.status(400);
        throw new Error('Student already enrolled in this course');
    }

    courseToUpdate.students.push(studentId);
    courseToUpdate.updatedAt = new Date().toISOString();

    allCourses[courseIndex] = courseToUpdate;
    await writeData(COURSE_FILE, allCourses);

    const populatedUpdatedCourse = populateCourseRecord(courseToUpdate, allUsers);
    res.status(200).json(populatedUpdatedCourse);
});

// @desc    Unenroll a student from a course
// @route   DELETE /api/courses/:id/unenroll/:studentId
// @access  Private (Admin or Teacher for their course)
exports.unenrollStudent = asyncHandler(async (req, res) => {
    const courseId = req.params.id;
    const studentIdToRemove = req.params.studentId;

    let allCourses = await readData(COURSE_FILE);

    const courseIndex = allCourses.findIndex(c => c._id === courseId);
    if (courseIndex === -1) {
        res.status(404);
        throw new Error('Course not found');
    }

    let courseToUpdate = allCourses[courseIndex];

    // Only admin or the teacher of this course can unenroll students
    if (req.user.role !== 'admin' && courseToUpdate.teacher !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to unenroll students from this course');
    }

    const initialLength = courseToUpdate.students.length;
    courseToUpdate.students = courseToUpdate.students.filter(student => student !== studentIdToRemove);

    if (courseToUpdate.students.length === initialLength) {
        res.status(404);
        throw new Error('Student not found in this course');
    }

    courseToUpdate.updatedAt = new Date().toISOString();

    allCourses[courseIndex] = courseToUpdate;
    await writeData(COURSE_FILE, allCourses);

    const allUsers = await readData(USER_FILE); // Re-read users for population
    const populatedUpdatedCourse = populateCourseRecord(courseToUpdate, allUsers);
    res.status(200).json(populatedUpdatedCourse);
});