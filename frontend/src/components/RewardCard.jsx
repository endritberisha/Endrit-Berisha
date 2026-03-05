function RewardCard({ reward, onRedeem, disabled, canRedeem }) {
  return (
    <div className="rounded-2xl border-4 border-pink-200 bg-white p-4 shadow-md">
      <p className="text-lg font-bold text-pink-600">🎁 {reward.title}</p>
      <p className="mt-1 text-sm text-slate-600">{reward.points} points</p>
      {onRedeem ? (
        <button
          type="button"
          className="mt-3 w-full rounded-xl bg-bubblegum px-3 py-2 font-semibold text-white transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => onRedeem(reward.id)}
          disabled={disabled || !canRedeem}
        >
          Redeem reward ⭐
        </button>
      ) : null}
    </div>
  );
}

export default RewardCard;
