const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('./dataStore');

const router = express.Router();

// Get all children.
router.get('/', (_req, res) => {
  const data = readData();
  res.json(data.children);
});

// Add a child account.
router.post('/', (req, res) => {
  const { name } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Child name is required.' });
  }

  const data = readData();
  const newChild = {
    id: uuidv4(),
    name: name.trim(),
    totalPoints: 0,
  };

  data.children.push(newChild);
  writeData(data);

  return res.status(201).json(newChild);
});

module.exports = router;
