import api from './api';

const adminService = {
  // --- Dashboard & Admin ---
  getDashboardStats: async () => {
    const { data } = await api.get('/admin/stats');
    return data;
  },

  getAdminReport: async (period = 'monthly') => {
    const { data } = await api.get('/admin/report', { params: { period } });
    return data;
  },

  globalSearch: async (query) => {
    const { data } = await api.get('/admin/global-search', { params: { query } });
    return data;
  },

  getAuditLogs: async () => {
    const { data } = await api.get('/admin/audit-logs');
    return data.logs || [];
  },

  // --- Leads ---
  getLeads: async (status) => {
    const { data } = await api.get('/leads', { params: status ? { status } : {} });
    return data.leads || [];
  },

  createLead: async (payload) => {
    const { data } = await api.post('/leads', payload);
    return data.lead;
  },

  updateLead: async (id, payload) => {
    const { data } = await api.put(`/leads/${id}`, payload);
    return data.lead;
  },

  convertLead: async (id) => {
    const { data } = await api.put(`/leads/${id}/convert`);
    return data;
  },

  deleteLead: async (id) => {
    const { data } = await api.delete(`/leads/${id}`);
    return data;
  },

  // --- Members ---
  getMembers: async (params = {}) => {
    const { data } = await api.get('/members', { params });
    return data;
  },

  createMember: async (payload) => {
    const { data } = await api.post('/members', payload);
    return data.member;
  },

  updateMember: async (id, payload) => {
    const { data } = await api.put(`/members/${id}`, payload);
    return data.member;
  },

  renewMember: async (id, payload = {}) => {
    const { data } = await api.put(`/members/${id}/renew`, payload);
    return data;
  },

  checkInMember: async (id) => {
    const { data } = await api.put(`/members/${id}/checkin`);
    return data.member;
  },

  deleteMember: async (id) => {
    const { data } = await api.delete(`/members/${id}`);
    return data;
  },

  getMemberPlan: async (id) => {
    const { data } = await api.get(`/members/${id}/plan`);
    return data;
  },

  updateMemberDiet: async (id, dietPlan) => {
    const { data } = await api.put(`/members/${id}/diet`, { dietPlan });
    return data;
  },

  updateMemberWorkout: async (id, workoutSchedule) => {
    const { data } = await api.put(`/members/${id}/workout`, { workoutSchedule });
    return data;
  },

  // --- Trainers ---
  getTrainers: async () => {
    const { data } = await api.get('/trainers');
    return data;
  },

  createTrainer: async (payload) => {
    const { data } = await api.post('/trainers', payload);
    return data.trainer;
  },

  updateTrainer: async (id, payload) => {
    const { data } = await api.put(`/trainers/${id}`, payload);
    return data.trainer;
  },

  deleteTrainer: async (id) => {
    const { data } = await api.delete(`/trainers/${id}`);
    return data;
  },

  // --- Finance ---
  getFinanceSummary: async (range = 'this_month') => {
    const { data } = await api.get('/finance/summary', { params: { range } });
    return data;
  },

  recordTransaction: async (payload) => {
    const { data } = await api.post('/finance/transactions', payload);
    return data.payment;
  },

  updateTransactionStatus: async (id, status) => {
    const { data } = await api.put(`/finance/transactions/${id}`, { status });
    return data.payment;
  },

  // --- Equipment ---
  getEquipment: async (filter = 'All Equipment') => {
    const { data } = await api.get('/equipment', { params: { filter } });
    return data;
  },

  createEquipment: async (payload) => {
    const { data } = await api.post('/equipment', payload);
    return data.equipment;
  },

  reportMaintenance: async (id, payload) => {
    const { data } = await api.post(`/equipment/${id}/maintenance`, payload);
    return data.equipment;
  },

  resolveMaintenance: async (id, payload = {}) => {
    const { data } = await api.put(`/equipment/${id}/resolve`, payload);
    return data.equipment;
  },

  deleteEquipment: async (id) => {
    const { data } = await api.delete(`/equipment/${id}`);
    return data;
  },
};

export default adminService;
