function ProgressBar({ points }) {
  const target = 100;
  const progress = Math.min((points / target) * 100, 100);

  return (
    <div className="rounded-2xl bg-white p-4 shadow-md">
      <div className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-700">
        <span>Points progress ⭐</span>
        <span>{points}/{target}</span>
      </div>
      <div className="h-4 overflow-hidden rounded-full bg-slate-200">
        <div
          className="h-full rounded-full bg-gradient-to-r from-yellow-300 to-orange-400 transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
