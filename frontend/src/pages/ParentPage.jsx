import { useEffect, useMemo, useState } from 'react';
import TaskCard from '../components/TaskCard';
import RewardCard from '../components/RewardCard';
import { api } from '../services/api';

function ParentPage() {
  const [children, setChildren] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [rewards, setRewards] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [childName, setChildName] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPoints, setTaskPoints] = useState('');
  const [rewardTitle, setRewardTitle] = useState('');
  const [rewardPoints, setRewardPoints] = useState('');

  const selectedChild = useMemo(
    () => children.find((child) => child.id === selectedChildId),
    [children, selectedChildId]
  );

  async function loadData() {
    setError('');
    try {
      const [childrenData, tasksData, rewardsData] = await Promise.all([
        api.getChildren(),
        api.getTasks(),
        api.getRewards(),
      ]);
      setChildren(childrenData);
      setTasks(tasksData);
      setRewards(rewardsData);
      if (!selectedChildId && childrenData.length > 0) {
        setSelectedChildId(childrenData[0].id);
      }
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAddChild(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.createChild({ name: childName });
      setChildName('');
      await loadData();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddTask(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.createTask({ title: taskTitle, points: Number(taskPoints) });
      setTaskTitle('');
      setTaskPoints('');
      await loadData();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddReward(event) {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await api.createReward({ title: rewardTitle, points: Number(rewardPoints) });
      setRewardTitle('');
      setRewardPoints('');
      await loadData();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCompleteTask(taskId) {
    if (!selectedChildId) return;

    setLoading(true);
    setError('');
    try {
      await api.completeTask({ childId: selectedChildId, taskId });
      await loadData();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-100 via-yellow-50 to-pink-100 p-6">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-3xl bg-white p-6 shadow-lg">
          <h1 className="text-4xl font-extrabold text-sky-700">StarSteps Parent Dashboard ⭐</h1>
          <p className="mt-2 text-slate-600">Create tasks, award points, and set exciting rewards for your kids.</p>
        </header>

        {error ? <p className="rounded-xl bg-red-100 p-3 text-red-700">{error}</p> : null}

        <section className="grid gap-4 md:grid-cols-3">
          <form className="rounded-2xl bg-white p-4 shadow" onSubmit={handleAddChild}>
            <h2 className="text-xl font-bold text-sky-700">Add child 👧</h2>
            <input
              className="mt-2 w-full rounded-lg border p-2"
              placeholder="Child name"
              value={childName}
              onChange={(event) => setChildName(event.target.value)}
            />
            <button className="mt-3 w-full rounded-lg bg-sky-500 p-2 font-semibold text-white" disabled={loading}>
              Add child
            </button>
          </form>

          <form className="rounded-2xl bg-white p-4 shadow" onSubmit={handleAddTask}>
            <h2 className="text-xl font-bold text-minty">Add task ✅</h2>
            <input
              className="mt-2 w-full rounded-lg border p-2"
              placeholder="Task title"
              value={taskTitle}
              onChange={(event) => setTaskTitle(event.target.value)}
            />
            <input
              className="mt-2 w-full rounded-lg border p-2"
              placeholder="Points"
              type="number"
              min="1"
              value={taskPoints}
              onChange={(event) => setTaskPoints(event.target.value)}
            />
            <button className="mt-3 w-full rounded-lg bg-minty p-2 font-semibold text-slate-800" disabled={loading}>
              Add task
            </button>
          </form>

          <form className="rounded-2xl bg-white p-4 shadow" onSubmit={handleAddReward}>
            <h2 className="text-xl font-bold text-pink-600">Add reward 🎁</h2>
            <input
              className="mt-2 w-full rounded-lg border p-2"
              placeholder="Reward title"
              value={rewardTitle}
              onChange={(event) => setRewardTitle(event.target.value)}
            />
            <input
              className="mt-2 w-full rounded-lg border p-2"
              placeholder="Points"
              type="number"
              min="1"
              value={rewardPoints}
              onChange={(event) => setRewardPoints(event.target.value)}
            />
            <button className="mt-3 w-full rounded-lg bg-bubblegum p-2 font-semibold text-white" disabled={loading}>
              Add reward
            </button>
          </form>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow">
          <h2 className="text-xl font-bold text-slate-700">Choose child</h2>
          <select
            className="mt-2 w-full rounded-lg border p-2"
            value={selectedChildId}
            onChange={(event) => setSelectedChildId(event.target.value)}
          >
            <option value="">Select child</option>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name} ({child.totalPoints} points)
              </option>
            ))}
          </select>
          {selectedChild ? <p className="mt-2 text-sm text-slate-600">Current child: {selectedChild.name}</p> : null}
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-bold text-slate-700">Tasks</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {tasks.map((task) => (
              <TaskCard key={task.id} task={task} onComplete={handleCompleteTask} disabled={!selectedChildId || loading} />
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-bold text-slate-700">Rewards catalog</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {rewards.map((reward) => (
              <RewardCard key={reward.id} reward={reward} />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ParentPage;
