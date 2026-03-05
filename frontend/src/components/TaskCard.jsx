function TaskCard({ task, onComplete, disabled }) {
  return (
    <div className="rounded-2xl border-4 border-sky-200 bg-white p-4 shadow-md">
      <p className="text-lg font-bold text-sky-700">⭐ {task.title}</p>
      <p className="mt-1 text-sm text-slate-600">+{task.points} points</p>
      {onComplete ? (
        <button
          type="button"
          className="mt-3 w-full rounded-xl bg-minty px-3 py-2 font-semibold text-slate-900 transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onComplete(task.id)}
          disabled={disabled}
        >
          Mark task complete ✅
        </button>
      ) : null}
    </div>
  );
}

export default TaskCard;
