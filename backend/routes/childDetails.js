const express = require('express');
const { readData } = require('./dataStore');

const router = express.Router();

// Return one child with completed tasks and redeemed rewards history.
router.get('/:childId', (req, res) => {
  const { childId } = req.params;
  const data = readData();

  const child = data.children.find((entry) => entry.id === childId);
  if (!child) {
    return res.status(404).json({ message: 'Child not found.' });
  }

  const completedTasks = data.completions
    .filter((completion) => completion.childId === childId)
    .map((completion) => {
      const task = data.tasks.find((taskEntry) => taskEntry.id === completion.taskId);
      return {
        ...completion,
        task,
      };
    })
    .filter((entry) => entry.task)
    .sort((a, b) => new Date(b.completedAt) - new Date(a.completedAt));

  const redeemedRewards = data.redemptions
    .filter((redemption) => redemption.childId === childId)
    .map((redemption) => {
      const reward = data.rewards.find((rewardEntry) => rewardEntry.id === redemption.rewardId);
      return {
        ...redemption,
        reward,
      };
    })
    .filter((entry) => entry.reward)
    .sort((a, b) => new Date(b.redeemedAt) - new Date(a.redeemedAt));

  return res.json({
    child,
    completedTasks,
    redeemedRewards,
  });
});

module.exports = router;
