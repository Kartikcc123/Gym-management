import api from './api';

const fitnessService = {
  // --- Stats ---
  getMemberStats: async () => {
    const { data } = await api.get('/fitness/stats');
    return data.stats;
  },

  // --- Admin-Assigned Plan, Ticks & Summary Reports ---
  getAssignedPlan: async (date) => {
    const { data } = await api.get('/fitness/plan', {
      params: date ? { date } : {},
    });
    return data;
  },

  toggleDietItem: async (dateKey, dietItemId) => {
    const { data } = await api.put('/fitness/diet/toggle', { dateKey, dietItemId });
    return data;
  },

  toggleWorkoutExercise: async (dateKey, exerciseId) => {
    const { data } = await api.put('/fitness/workout/toggle', { dateKey, exerciseId });
    return data;
  },

  getMemberReport: async (period = 'weekly') => {
    const { data } = await api.get('/fitness/report', { params: { period } });
    return data;
  },

  // --- Attendance ---
  scanCounterQr: async (code) => {
    const { data } = await api.post('/attendance/scan', { code });
    return data;
  },

  checkIn: async (payload = {}) => {
    const { data } = await api.post('/attendance/checkin', payload);
    return data;
  },

  getMyAttendance: async (month) => {
    const { data } = await api.get('/attendance/my', {
      params: month ? { month } : {},
    });
    return data;
  },

  getAdminAttendance: async (date) => {
    const { data } = await api.get('/attendance/admin', {
      params: date ? { date } : {},
    });
    return data;
  },

  getTodayAttendance: async () => {
    const { data } = await api.get('/attendance/today');
    return data;
  },

  // --- Workouts ---
  getWorkouts: async () => {
    const { data } = await api.get('/fitness/workouts');
    return data.workouts || [];
  },

  addWorkout: async (payload) => {
    const { data } = await api.post('/fitness/workouts', payload);
    return data.workout;
  },

  toggleWorkout: async (id) => {
    const { data } = await api.put(`/fitness/workouts/${id}/toggle`);
    return data.workout;
  },

  deleteWorkout: async (id) => {
    const { data } = await api.delete(`/fitness/workouts/${id}`);
    return data;
  },

  // --- Meals ---
  getTodayMeals: async () => {
    const { data } = await api.get('/fitness/meals');
    return data;
  },

  addMeal: async (payload) => {
    const { data } = await api.post('/fitness/meals', payload);
    return data.meal;
  },

  deleteMeal: async (id) => {
    const { data } = await api.delete(`/fitness/meals/${id}`);
    return data;
  },

  // --- Classes ---
  getClasses: async () => {
    const { data } = await api.get('/classes');
    return data.classes || [];
  },

  createClass: async (payload) => {
    const { data } = await api.post('/classes', payload);
    return data.gymClass;
  },

  bookClass: async (id) => {
    const { data } = await api.post(`/classes/${id}/book`);
    return data.gymClass;
  },

  cancelClassBooking: async (id) => {
    const { data } = await api.delete(`/classes/${id}/book`);
    return data.gymClass;
  },

  deleteClass: async (id) => {
    const { data } = await api.delete(`/classes/${id}`);
    return data;
  },

  // --- Blog Posts ---
  getPosts: async (category) => {
    const { data } = await api.get('/posts', { params: category && category !== 'All' ? { category } : {} });
    return data.posts || [];
  },

  createPost: async (payload) => {
    const { data } = await api.post('/posts', payload);
    return data.post;
  },

  deletePost: async (id) => {
    const { data } = await api.delete(`/posts/${id}`);
    return data;
  },
};

export default fitnessService;
