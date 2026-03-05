const API_BASE = 'http://localhost:4000';

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || 'Request failed');
  }

  return response.json();
}

export const api = {
  getChildren: () => request('/children'),
  createChild: (payload) => request('/children', { method: 'POST', body: JSON.stringify(payload) }),
  getTasks: () => request('/tasks'),
  createTask: (payload) => request('/tasks', { method: 'POST', body: JSON.stringify(payload) }),
  completeTask: (payload) => request('/tasks/complete', { method: 'POST', body: JSON.stringify(payload) }),
  getRewards: () => request('/rewards'),
  createReward: (payload) => request('/rewards', { method: 'POST', body: JSON.stringify(payload) }),
  redeemReward: (payload) => request('/rewards/redeem', { method: 'POST', body: JSON.stringify(payload) }),
  getChildDetails: (childId) => request(`/child-details/${childId}`),
};
