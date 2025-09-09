// backend/controllers/resourceController.js

const asyncHandler = require('express-async-handler');
const { readData, writeData, generateUniqueId } = require('../utils/fileOperations');

const RESOURCE_FILE = 'resources';
const USER_FILE = 'users';   // To populate uploadedBy details
const COURSE_FILE = 'courses'; // To populate course details

// Helper function to populate related details (uploadedBy, course)
const populateResourceRecord = (resource, users, courses) => {
    const uploadedBy = users.find(u => u._id === resource.uploadedBy);
    const course = courses.find(c => c._id === resource.course);

    return {
        ...resource,
        uploadedBy: uploadedBy ? { _id: uploadedBy._id, name: uploadedBy.name, email: uploadedBy.email, role: uploadedBy.role } : resource.uploadedBy,
        course: course ? { _id: course._id, name: course.name, code: course.code } : resource.course,
    };
};

// @desc    Get all resources
// @route   GET /api/resources
// @access  Public (or Private, depending on app logic)
exports.getAllResources = asyncHandler(async (req, res) => {
    const allResources = await readData(RESOURCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    const populatedResources = allResources.map(resource =>
        populateResourceRecord(resource, allUsers, allCourses)
    );

    res.status(200).json(populatedResources);
});

// @desc    Get single resource by ID
// @route   GET /api/resources/:id
// @access  Public (or Private)
exports.getResourceById = asyncHandler(async (req, res) => {
    const resourceId = req.params.id;

    const allResources = await readData(RESOURCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    const resource = allResources.find(r => r._id === resourceId);

    if (!resource) {
        res.status(404);
        throw new Error('Resource not found');
    }

    const populatedResource = populateResourceRecord(resource, allUsers, allCourses);
    res.status(200).json(populatedResource);
});

// @desc    Add a new resource
// @route   POST /api/resources
// @access  Private (Teacher/Admin)
exports.addResource = asyncHandler(async (req, res) => {
    // Only teacher or admin can add resources
    if (req.user.role !== 'teacher' && req.user.role !== 'admin') {
        res.status(403);
        throw new Error('Not authorized to add resources');
    }

    const { title, description, fileUrl, linkUrl, course, resourceType } = req.body;

    if (!title) {
        res.status(400);
        throw new Error('Please add a resource title');
    }

    if (!fileUrl && !linkUrl) {
        res.status(400);
        throw new Error('Either fileUrl or linkUrl must be provided');
    }

    if (fileUrl && linkUrl) {
        res.status(400);
        throw new Error('Cannot provide both fileUrl and linkUrl');
    }

    const allCourses = await readData(COURSE_FILE);
    const allResources = await readData(RESOURCE_FILE);

    // Validate course ID if provided
    let courseId = null;
    if (course) {
        const courseExists = allCourses.some(c => c._id === course);
        if (!courseExists) {
            res.status(400);
            throw new Error('Invalid course ID provided');
        }
        courseId = course;
    }

    // Teacher specific authorization for course resources
    if (req.user.role === 'teacher' && courseId) {
        const courseAssignedToTeacher = allCourses.some(c => c._id === courseId && c.teacher === req.user.id);
        if (!courseAssignedToTeacher) {
            res.status(403);
            throw new Error('Teacher not authorized to add resources for this course');
        }
    }

    const newResource = {
        _id: generateUniqueId(),
        title,
        description: description || '',
        fileUrl: fileUrl || '',
        linkUrl: linkUrl || '',
        uploadedBy: req.user.id,
        course: courseId,
        resourceType: resourceType || (fileUrl ? 'document' : 'link'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };

    allResources.push(newResource);
    await writeData(RESOURCE_FILE, allResources);

    const allUsers = await readData(USER_FILE); // Re-read to ensure latest data for population
    const populatedNewResource = populateResourceRecord(newResource, allUsers, allCourses);

    res.status(201).json(populatedNewResource);
});

// @desc    Update a resource
// @route   PUT /api/resources/:id
// @access  Private (Admin only, or uploader)
exports.updateResource = asyncHandler(async (req, res) => {
    const resourceId = req.params.id;
    const { title, description, fileUrl, linkUrl, course, resourceType } = req.body;

    let allResources = await readData(RESOURCE_FILE);
    const allUsers = await readData(USER_FILE);
    const allCourses = await readData(COURSE_FILE);

    const resourceIndex = allResources.findIndex(r => r._id === resourceId);

    if (resourceIndex === -1) {
        res.status(404);
        throw new Error('Resource not found');
    }

    let resourceToUpdate = allResources[resourceIndex];

    // Only admin, or the teacher who uploaded it, can update
    if (req.user.role !== 'admin' && resourceToUpdate.uploadedBy !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to update this resource');
    }

    // Validate course ID if changed
    if (course !== undefined) {
        const courseExists = allCourses.some(c => c._id === course);
        if (!courseExists) {
            res.status(400);
            throw new Error('Invalid course ID provided for update');
        }
        // If course is updated, re-check teacher authorization for the new course
        if (req.user.role === 'teacher') {
            const newCourseAssignedToTeacher = allCourses.some(c => c._id === course && c.teacher === req.user.id);
            if (!newCourseAssignedToTeacher) {
                res.status(403);
                throw new Error('Teacher not authorized to assign resource to this new course');
            }
        }
    }

    // Ensure only one of fileUrl or linkUrl is present if updated
    if (fileUrl !== undefined && linkUrl !== undefined) {
        res.status(400);
        throw new Error('Cannot provide both fileUrl and linkUrl');
    }
    if (fileUrl === '' && linkUrl === '') { // If both are explicitly cleared, which means none is present
        res.status(400);
        throw new Error('Either fileUrl or linkUrl must be provided');
    }

    resourceToUpdate.title = title !== undefined ? title : resourceToUpdate.title;
    resourceToUpdate.description = description !== undefined ? description : resourceToUpdate.description;
    resourceToUpdate.fileUrl = fileUrl !== undefined ? fileUrl : resourceToUpdate.fileUrl;
    resourceToUpdate.linkUrl = linkUrl !== undefined ? linkUrl : resourceToUpdate.linkUrl;
    resourceToUpdate.course = course !== undefined ? course : resourceToUpdate.course;
    resourceToUpdate.resourceType = resourceType !== undefined ? resourceType : (fileUrl !== undefined ? (fileUrl === '' ? resourceToUpdate.resourceType : 'document') : (linkUrl !== undefined ? (linkUrl === '' ? resourceToUpdate.resourceType : 'link') : resourceToUpdate.resourceType));
    resourceToUpdate.updatedAt = new Date().toISOString();

    // If a URL type is changed, ensure the other is cleared
    if (fileUrl !== undefined && fileUrl !== resourceToUpdate.fileUrl) {
        resourceToUpdate.linkUrl = '';
    } else if (linkUrl !== undefined && linkUrl !== resourceToUpdate.linkUrl) {
        resourceToUpdate.fileUrl = '';
    }


    allResources[resourceIndex] = resourceToUpdate;
    await writeData(RESOURCE_FILE, allResources);

    const populatedUpdatedResource = populateResourceRecord(resourceToUpdate, allUsers, allCourses);
    res.status(200).json(populatedUpdatedResource);
});

// @desc    Delete a resource
// @route   DELETE /api/resources/:id
// @access  Private (Admin only, or uploader)
exports.deleteResource = asyncHandler(async (req, res) => {
    const resourceId = req.params.id;
    let allResources = await readData(RESOURCE_FILE);

    const resourceToDelete = allResources.find(r => r._id === resourceId);

    if (!resourceToDelete) {
        res.status(404);
        throw new Error('Resource not found');
    }

    // Only admin, or the teacher who uploaded it, can delete
    if (req.user.role !== 'admin' && resourceToDelete.uploadedBy !== req.user.id) {
        res.status(403);
        throw new Error('Not authorized to delete this resource');
    }

    const initialLength = allResources.length;
    allResources = allResources.filter(r => r._id !== resourceId);

    if (allResources.length === initialLength) {
        res.status(404);
        throw new Error('Resource not found after filter (should not happen if found initially)');
    }

    await writeData(RESOURCE_FILE, allResources);
    res.status(200).json({ message: `Resource with ID ${resourceId} removed successfully` });
});