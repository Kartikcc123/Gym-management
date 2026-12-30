import api from './api';

// Accepts a plain list or an object like { trainers: [...] }
const toList = (data, key) => (Array.isArray(data) ? data : data?.[key] || []);

const publicService = {
  getPosts: async (category = 'All') => {
    const { data } = await api.get('/posts', {
      params: category && category !== 'All' ? { category } : {},
    });
    return toList(data, 'posts');
  },

  getPublicTrainers: async () => {
    const { data } = await api.get('/trainers/public');
    return toList(data, 'trainers');
  },

  getPublicClasses: async () => {
    const { data } = await api.get('/classes');
    return toList(data, 'classes');
  },

  submitFreeTrialLead: async (payload) => {
    const { data } = await api.post('/leads/public', payload);
    return data;
  },
};

export default publicService;