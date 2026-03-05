import { useEffect, useMemo, useState } from 'react';
import ChildProfile from '../components/ChildProfile';
import ProgressBar from '../components/ProgressBar';
import RewardCard from '../components/RewardCard';
import { api } from '../services/api';

function ChildPage() {
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [details, setDetails] = useState(null);
  const [rewards, setRewards] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const selectedChild = useMemo(
    () => children.find((child) => child.id === selectedChildId),
    [children, selectedChildId]
  );

  async function loadChildren() {
    const childrenData = await api.getChildren();
    setChildren(childrenData);
    if (!selectedChildId && childrenData.length > 0) {
      setSelectedChildId(childrenData[0].id);
    }
  }

  async function loadData() {
    setError('');
    try {
      await loadChildren();
      const rewardsData = await api.getRewards();
      setRewards(rewardsData);
    } catch (loadError) {
      setError(loadError.message);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    async function loadDetails() {
      if (!selectedChildId) return;
      setError('');
      try {
        const childDetails = await api.getChildDetails(selectedChildId);
        setDetails(childDetails);
      } catch (detailError) {
        setError(detailError.message);
      }
    }

    loadDetails();
  }, [selectedChildId]);

  async function handleRedeemReward(rewardId) {
    if (!selectedChildId) return;
    setLoading(true);
    setError('');

    try {
      await api.redeemReward({ childId: selectedChildId, rewardId });
      await loadChildren();
      const childDetails = await api.getChildDetails(selectedChildId);
      setDetails(childDetails);
    } catch (redeemError) {
      setError(redeemError.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-yellow-100 via-sky-100 to-pink-100 p-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-3xl bg-white p-6 shadow-lg">
          <h1 className="text-4xl font-extrabold text-pink-600">StarSteps Child Dashboard 🌟</h1>
          <p className="mt-2 text-slate-600">Track your stars, celebrate completed tasks, and redeem fun rewards.</p>
        </header>

        {error ? <p className="rounded-xl bg-red-100 p-3 text-red-700">{error}</p> : null}

        <section className="rounded-2xl bg-white p-4 shadow">
          <label className="text-sm font-semibold text-slate-700">Choose child</label>
          <select
            className="mt-2 w-full rounded-lg border p-2"
            value={selectedChildId}
            onChange={(event) => setSelectedChildId(event.target.value)}
          >
            <option value="">Select child</option>
            {children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </select>
        </section>

        <section className="grid gap-4 md:grid-cols-2">
          <ChildProfile child={selectedChild} />
          <ProgressBar points={selectedChild?.totalPoints || 0} />
        </section>

        <section className="rounded-2xl bg-white p-4 shadow">
          <h2 className="text-2xl font-bold text-slate-700">Completed Tasks ✅</h2>
          <ul className="mt-3 space-y-2">
            {details?.completedTasks?.length ? (
              details.completedTasks.slice(0, 8).map((entry) => (
                <li key={entry.id} className="rounded-lg bg-green-50 p-2 text-green-700">
                  ✔ {entry.task.title} (+{entry.task.points})
                </li>
              ))
            ) : (
              <li className="text-slate-500">No completed tasks yet.</li>
            )}
          </ul>
        </section>

        <section>
          <h2 className="mb-3 text-2xl font-bold text-slate-700">Available Rewards 🎉</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {rewards.map((reward) => (
              <RewardCard
                key={reward.id}
                reward={reward}
                onRedeem={handleRedeemReward}
                canRedeem={(selectedChild?.totalPoints || 0) >= reward.points}
                disabled={loading || !selectedChildId}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

export default ChildPage;
