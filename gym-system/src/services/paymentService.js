import api from './api';

const paymentService = {
  subscribe: async ({ plan, paymentMethod }) => {
    const response = await api.post('/payments/subscribe', {
      plan,
      paymentMethod,
    });
    return response.data;
  },

  getMyPayments: async () => {
    const response = await api.get('/payments/my');
    return response.data;
  },
};

export default paymentService;
