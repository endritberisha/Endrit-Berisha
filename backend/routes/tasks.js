const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('./dataStore');

const router = express.Router();

// Get all available tasks.
router.get('/', (_req, res) => {
  const data = readData();
  res.json(data.tasks);
});

// Create a new task with points.
router.post('/', (req, res) => {
  const { title, points } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Task title is required.' });
  }

  const numericPoints = Number(points);
  if (Number.isNaN(numericPoints) || numericPoints <= 0) {
    return res.status(400).json({ message: 'Points must be a positive number.' });
  }

  const data = readData();
  const newTask = {
    id: uuidv4(),
    title: title.trim(),
    points: numericPoints,
  };

  data.tasks.push(newTask);
  writeData(data);

  return res.status(201).json(newTask);
});

// Mark a task complete for a child and award points.
router.post('/complete', (req, res) => {
  const { childId, taskId } = req.body;

  const data = readData();
  const child = data.children.find((entry) => entry.id === childId);
  const task = data.tasks.find((entry) => entry.id === taskId);

  if (!child) {
    return res.status(404).json({ message: 'Child not found.' });
  }

  if (!task) {
    return res.status(404).json({ message: 'Task not found.' });
  }

  child.totalPoints += task.points;

  const completion = {
    id: uuidv4(),
    childId,
    taskId,
    completedAt: new Date().toISOString(),
  };

  data.completions.push(completion);
  writeData(data);

  return res.json({
    message: 'Task marked complete.',
    completion,
    child,
  });
});

module.exports = router;
