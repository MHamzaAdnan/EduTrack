// backend/routes/feeRoutes.js
const express = require('express');
const router = express.Router();
const Fee = require('../models/Fee'); 
const User = require('../models/User'); 

router.get('/', async (req, res) => {
  try {
    const fees = await Fee.find()
      .populate('student', 'name email studentId class') 
      .populate('receivedBy', 'name email employeeId role'); 
    res.status(200).json(fees);
  } catch (error) {
    console.error('Error fetching fees:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.get('/student/:studentId', async (req, res) => {
  try {
    const studentFees = await Fee.find({ student: req.params.studentId })
      .populate('receivedBy', 'name email role')
      .sort({ dueDate: -1 }); 
    if (!studentFees || studentFees.length === 0) {
      return res.status(404).json({ message: 'Is student ki koi fees history nahi mili.' });
    }
    res.status(200).json(studentFees);
  } catch (error) {
    console.error('Error fetching student fees:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.post('/', async (req, res) => {
  const { student, amount, month, dueDate, paidDate, status, receivedBy, transactionId } = req.body;

  if (!student || !amount || !month || !dueDate) {
    return res.status(400).json({ message: 'Please saari zaroori fields shamil karein: student, amount, month, dueDate.' });
  }

  try {
    const studentExists = await User.findById(student);
    if (!studentExists || studentExists.role !== 'student') {
      return res.status(404).json({ message: 'Student nahi mila ya yeh user student nahi hai.' });
    }

    if (receivedBy) {
        const receiverExists = await User.findById(receivedBy);
        if (!receiverExists) {
            return res.status(404).json({ message: 'ReceivedBy user not found.' });
        }
    }


    const newFee = new Fee({
      student,
      amount,
      month,
      dueDate,
      paidDate: paidDate || (status === 'Paid' ? new Date() : undefined), 
      status: status || 'Pending',
      receivedBy,
      transactionId,
    });

    const savedFee = await newFee.save();
    res.status(201).json(savedFee);
  } catch (error) {
    console.error('Error creating fee entry:', error);
    if (error.code === 11000) { 
      return res.status(409).json({ message: 'Is student ki is mahine ki fee entry pehle hi maujood hai.' });
    }
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.put('/:id', async (req, res) => {
  try {
    const { status, paidDate, receivedBy } = req.body;
    const updateFields = { ...req.body };

    if (status === 'Paid' && !updateFields.paidDate) {
      updateFields.paidDate = new Date();
    }
    if (status !== 'Paid' && updateFields.paidDate) {
        updateFields.paidDate = null;
    }

    if (receivedBy) {
        const receiverExists = await User.findById(receivedBy);
        if (!receiverExists) {
            return res.status(404).json({ message: 'ReceivedBy user not found.' });
        }
    }


    const updatedFee = await Fee.findByIdAndUpdate(
      req.params.id,
      updateFields,
      { new: true, runValidators: true }
    ).populate('student', 'name email').populate('receivedBy', 'name');

    if (!updatedFee) {
      return res.status(404).json({ message: 'Fee record nahi mila.' });
    }
    res.status(200).json(updatedFee);
  } catch (error) {
    console.error('Error updating fee record:', error);
    if (error.code === 11000) {
        return res.status(409).json({ message: 'Is student ki is mahine ki fee entry pehle hi maujood hai.' });
    }
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    const deletedFee = await Fee.findByIdAndDelete(req.params.id);
    if (!deletedFee) {
      return res.status(404).json({ message: 'Fee record nahi mila.' });
    }
    res.status(204).send(); 
  } catch (error) {
    console.error('Error deleting fee record:', error);
    res.status(500).json({ message: 'Server Error', details: error.message });
  }
});

module.exports = router;