const express = require('express');
const { v4: uuidv4 } = require('uuid');
const { readData, writeData } = require('./dataStore');

const router = express.Router();

// Get all available rewards.
router.get('/', (_req, res) => {
  const data = readData();
  res.json(data.rewards);
});

// Create a new reward.
router.post('/', (req, res) => {
  const { title, points } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ message: 'Reward title is required.' });
  }

  const numericPoints = Number(points);
  if (Number.isNaN(numericPoints) || numericPoints <= 0) {
    return res.status(400).json({ message: 'Points must be a positive number.' });
  }

  const data = readData();
  const newReward = {
    id: uuidv4(),
    title: title.trim(),
    points: numericPoints,
  };

  data.rewards.push(newReward);
  writeData(data);

  return res.status(201).json(newReward);
});

// Redeem a reward for a child if enough points are available.
router.post('/redeem', (req, res) => {
  const { childId, rewardId } = req.body;

  const data = readData();
  const child = data.children.find((entry) => entry.id === childId);
  const reward = data.rewards.find((entry) => entry.id === rewardId);

  if (!child) {
    return res.status(404).json({ message: 'Child not found.' });
  }

  if (!reward) {
    return res.status(404).json({ message: 'Reward not found.' });
  }

  if (child.totalPoints < reward.points) {
    return res.status(400).json({ message: 'Not enough points to redeem this reward.' });
  }

  child.totalPoints -= reward.points;

  const redemption = {
    id: uuidv4(),
    childId,
    rewardId,
    redeemedAt: new Date().toISOString(),
  };

  data.redemptions.push(redemption);
  writeData(data);

  return res.json({
    message: 'Reward redeemed successfully.',
    redemption,
    child,
  });
});

module.exports = router;
