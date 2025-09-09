// backend/controllers/gradeController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const GRADE_FILE = 'grades';
const USER_FILE = 'users';     // To populate student and teacher details
const COURSE_FILE = 'courses'; // To populate course details

// Helper function to calculate grade letter based on score
const calculateGradeLetter = (score) => {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    if (score >= 50) return 'D';
    return 'F';
};

// Helper function to populate related details (student, course, teacher)
const populateGradeRecord = (grade, users, courses) => {
    const student = users.find(u => u._id === grade.student);
    const course = courses.find(c => c._id === grade.course);
    const teacher = users.find(u => u._id === grade.teacher);

    return {
        ...grade,
        student: student ? { _id: student._id, name: student.name, email: student.email, studentId: student.studentId } : grade.student,
        course: course ? { _id: course._id, name: course.name, code: course.code } : grade.course,
        teacher: teacher ? { _id: teacher._id, name: teacher.name, email: teacher.email } : grade.teacher,
    };
};

// @desc    Get all grades
// @route   GET /api/grades
// @access  Private (Admin/Teacher can get all; Student can get their own)
exports.getAllGrades = asyncHandler(async (req, res) => {
    const allGrades = await readData(GRADE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    let gradesToReturn = [];

    if (req.user.role === 'student') {
        gradesToReturn = allGrades.filter(grade => grade.student === req.user.id);
    } else if (req.user.role === 'teacher') {
        gradesToReturn = allGrades.filter(grade => grade.teacher === req.user.id);
    } else if (req.user.role === 'admin') {
        gradesToReturn = allGrades;
    }

    const populatedGrades = gradesToReturn.map(grade =>
        populateGradeRecord(grade, allUsers, allCourses)
    );

    res.status(200).json(populatedGrades);
});

// @desc    Get grades for a specific student
// @route   GET /api/grades/student/:studentId
// @access  Private (Admin/Teacher/Student themselves)
exports.getGradesByStudent = asyncHandler(async (req, res) => {
    const studentId = req.params.studentId;

    const allUsers = await readData(USER_FILE);
    const studentUser = allUsers.find(u => u._id === studentId && u.role === 'student');

    if (!studentUser) {
        res.status(404);
        throw new Error('Student not found or invalid student ID');
    }

    // Authorization check
    if (req.user.role === 'student' && req.user.id !== studentId) {
        res.status(403);
        throw new Error('Not authorized to view other students\' grades');
    }
    // Teachers can view any student's grades IF they teach the course associated with the grade.
    // For simplicity here, we allow teachers to view any student's grade if they are teachers,
    // assuming they might have administrative duties, but a stricter check could filter by course.
    // Admin can view all.

    const allGrades = await readData(GRADE_FILE);
    const allCourses = await readData(COURSE_FILE);

    const studentGrades = allGrades.filter(grade => grade.student === studentId);

    const populatedGrades = studentGrades.map(grade =>
        populateGradeRecord(grade, allUsers, allCourses)
    );

    res.status(200).json(populatedGrades);
});

// @desc    Add a new grade
// @route   POST /api/grades
// @access  Private (Teacher/Admin)
exports.addGrade = asyncHandler(async (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to add grades');
    }

    const { student, course, examType, score, remarks } = req.body;

    if (!student || !course || !examType || score === undefined) {
        res.status(400);
        throw new Error('Please add all required fields: student, course, examType, score');
    }

    if (score < 0 || score > 100) {
        res.status(400);
        throw new Error('Score must be between 0 and 100');
    }

    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);
    const allGrades = await readData(GRADE_FILE);

    // Validate student, course, and teacher (the one adding the grade)
    const studentExists = allUsers.some(u => u._id === student && u.role === 'student');
    const courseExists = allCourses.some(c => c._id === course);
    const teacherIsAuthorized = req.user.role === 'admin' || (req.user.role === 'teacher' && allCourses.some(c => c._id === course && c.teacher === req.user.id));

    if (!studentExists) {
        res.status(400);
        throw new Error('Invalid student ID');
    }
    if (!courseExists) {
        res.status(400);
        throw new Error('Invalid course ID');
    }
    if (!teacherIsAuthorized) {
        res.status(403);
        throw new Error('Teacher not authorized to add grades for this course');
    }

    const newGrade = {
        _id: generateUniqueId(),
        student: student,
        course: course,
        examType: examType,
        score: Number(score),
        teacher: req.user.id, // The user adding the grade is the teacher
        gradeLetter: calculateGradeLetter(Number(score)),
        remarks: remarks || '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allGrades.push(newGrade);
    await writeData(GRADE_FILE, allGrades);

    const populatedNewGrade = populateGradeRecord(newGrade, allUsers, allCourses);
    res.status(201).json(populatedNewGrade);
});

// @desc    Update a grade
// @route   PUT /api/grades/:id
// @access  Private (Teacher/Admin)
exports.updateGrade = asyncHandler(async (req, res) => {
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to update grades');
    }

    const gradeId = req.params.id;
    const { student, course, examType, score, remarks } = req.body;

    let allGrades = await readData(GRADE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    const gradeIndex = allGrades.findIndex(g => g._id === gradeId);

    if (gradeIndex === -1) {
        res.status(404);
        throw new Error('Grade not found');
    }

    let gradeToUpdate = allGrades[gradeIndex];

    if (req.user.role === 'teacher') {
        const courseOfGrade = allCourses.find(c => c._id === gradeToUpdate.course);
        if (!courseOfGrade || courseOfGrade.teacher !== req.user.id) {
            res.status(403);
            throw new Error('Teacher not authorized to update this grade');
        }
    }

    // Validate inputs if provided for update
    if (student !== undefined) {
        const studentExists = allUsers.some(u => u._id === student && u.role === 'student');
        if (!studentExists) {
            res.status(400);
            throw new Error('Invalid student ID for update');
        }
    }
    if (course !== undefined) {
        const courseExists = allCourses.some(c => c._id === course);
        if (!courseExists) {
            res.status(400);
            throw new Error('Invalid course ID for update');
        }
        // If course is updated, re-check teacher authorization for the new course
        if (req.user.role === 'teacher' && !allCourses.some(c => c._id === course && c.teacher === req.user.id)) {
             res.status(403);
             throw new Error('Teacher not authorized to assign grade to this new course');
        }
    }
    if (score !== undefined) {
        if (score < 0 || score > 100) {
            res.status(400);
            throw new Error('Score must be between 0 and 100');
        }
    }

    gradeToUpdate.student = student !== undefined ? student : gradeToUpdate.student;
    gradeToUpdate.course = course !== undefined ? course : gradeToUpdate.course;
    gradeToUpdate.examType = examType !== undefined ? examType : gradeToUpdate.examType;
    gradeToUpdate.score = score !== undefined ? Number(score) : gradeToUpdate.score;
    gradeToUpdate.remarks = remarks !== undefined ? remarks : gradeToUpdate.remarks;
    gradeToUpdate.gradeLetter = calculateGradeLetter(gradeToUpdate.score); // Recalculate if score changed
    gradeToUpdate.updatedAt = new Date().toISOString();

    allGrades[gradeIndex] = gradeToUpdate;
    await writeData(GRADE_FILE, allGrades);

    const populatedUpdatedGrade = populateGradeRecord(gradeToUpdate, allUsers, allCourses);
    res.status(200).json(populatedUpdatedGrade);
});

exports.deleteGrade = asyncHandler(async (req, res) => {
    if (req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to delete grades');
    }

    const gradeId = req.params.id;
    let allGrades = await readData(GRADE_FILE);

    const initialLength = allGrades.length;
    allGrades = allGrades.filter(g => g._id !== gradeId);

    if (allGrades.length === initialLength) {
        res.status(404);
        throw new Error('Grade not found');
    }

    await writeData(GRADE_FILE, allGrades);
    res.status(200).json({ message: `Grade with ID ${gradeId} removed successfully` });
});