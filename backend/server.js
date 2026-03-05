const express = require('express');
const cors = require('cors');

const childrenRoutes = require('./routes/children');
const tasksRoutes = require('./routes/tasks');
const rewardsRoutes = require('./routes/rewards');
const childDetailsRoutes = require('./routes/childDetails');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'StarSteps API' });
});

app.use('/children', childrenRoutes);
app.use('/tasks', tasksRoutes);
app.use('/rewards', rewardsRoutes);
app.use('/child-details', childDetailsRoutes);

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`StarSteps backend running at http://localhost:${PORT}`);
});
