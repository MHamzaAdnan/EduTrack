// backend/routes/resourceRoutes.js
const express = require('express');
const router = express.Router();
const Resource = require('../models/Resource'); 
const User = require('../models/User'); 

router.get('/', async (req, res) => {
  try {
    let query = {};

    const resources = await Resource.find(query)
      .populate('uploadedBy', 'name email role employeeId'); 
    res.status(200).json(resources);
  } catch (error) {
    console.error('Error fetching resources:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.get('/subject/:subjectName', async (req, res) => {
  try {
    const subjectResources = await Resource.find({ subject: req.params.subjectName })
      .populate('uploadedBy', 'name email role');
    if (!subjectResources || subjectResources.length === 0) {
      return res.status(404).json({ message: 'Is subject ke koi resources nahi mile.' });
    }
    res.status(200).json(subjectResources);
  } catch (error) {
    console.error('Error fetching subject resources:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.post('/', async (req, res) => {
  const { title, description, fileUrl, fileType, uploadedBy, subject, class: resourceClass, accessRole } = req.body;

  if (!title || !fileUrl || !fileType || !uploadedBy) {
    return res.status(400).json({ message: 'Please saari zaroori fields shamil karein: title, fileUrl, fileType, uploadedBy.' });
  }

  try {
    const uploaderExists = await User.findById(uploadedBy);
    if (!uploaderExists || (uploaderExists.role !== 'teacher' && uploaderExists.role !== 'admin')) {
      return res.status(403).json({ message: 'Resource upload karne ki ijazat nahi hai (Sirf teacher ya admin).' });
    }

    const newResource = new Resource({
      title,
      description,
      fileUrl,
      fileType,
      uploadedBy,
      subject,
      class: resourceClass,
      accessRole: accessRole || 'all',
    });

    const savedResource = await newResource.save();
    res.status(201).json(savedResource);
  } catch (error) {
    console.error('Error creating resource:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const updatedResource = await Resource.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    ).populate('uploadedBy', 'name email');

    if (!updatedResource) {
      return res.status(404).json({ message: 'Resource nahi mila.' });
    }
    res.status(200).json(updatedResource);
  } catch (error) {
    console.error('Error updating resource:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deletedResource = await Resource.findByIdAndDelete(req.params.id);
    if (!deletedResource) {
      return res.status(404).json({ message: 'Resource nahi mila.' });
    }
    res.status(204).send(); 
  } catch (error) {
    console.error('Error deleting resource:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

module.exports = router;