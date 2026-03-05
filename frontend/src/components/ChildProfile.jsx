function ChildProfile({ child }) {
  if (!child) {
    return (
      <div className="rounded-2xl bg-white p-4 shadow-md">
        <p className="text-slate-500">Select a child profile to view details.</p>
      </div>
    );
  }

  const stars = Math.min(6, Math.floor(child.totalPoints / 20));

  return (
    <div className="rounded-2xl bg-white p-4 shadow-md">
      <h2 className="text-2xl font-bold text-sky-800">{child.name}</h2>
      <p className="mt-2 text-lg text-yellow-500">{'⭐'.repeat(stars)}{'☆'.repeat(6 - stars)}</p>
      <p className="mt-2 text-slate-700">Points: <strong>{child.totalPoints}</strong></p>
    </div>
  );
}

export default ChildProfile;
