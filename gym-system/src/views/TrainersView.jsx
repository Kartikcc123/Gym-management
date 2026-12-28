import React, { useState, useEffect, useCallback } from 'react';
import {
  UserCog, Calendar, DollarSign, Star, X, Loader2, Trash2, PlusCircle
} from 'lucide-react';
import adminService from '../services/adminService';

const TrainersView = () => {
  const [trainers, setTrainers] = useState([]);
  const [summary, setSummary] = useState({ activeTrainers: 0, totalSessions: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    specialty: '',
    activeClients: 0,
    sessionsThisMonth: 0,
    commission: 0,
    rating: 5.0,
    schedule: 'Mon-Sat, 6:00 AM - 2:00 PM',
  });

  const fetchTrainers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getTrainers();
      setTrainers(data.trainers || []);
      if (data.summary) setSummary(data.summary);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load trainers.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTrainers();
  }, [fetchTrainers]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminService.createTrainer(formData);
      setShowModal(false);
      setFormData({
        name: '',
        email: '',
        phone: '',
        specialty: '',
        activeClients: 0,
        sessionsThisMonth: 0,
        commission: 0,
        rating: 5.0,
        schedule: 'Mon-Sat, 6:00 AM - 2:00 PM',
      });
      await fetchTrainers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add trainer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogSession = async (trainer) => {
    try {
      await adminService.updateTrainer(trainer._id, {
        sessionsThisMonth: (trainer.sessionsThisMonth || 0) + 1,
        commission: (trainer.commission || 0) + 500,
      });
      await fetchTrainers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to log session');
    }
  };

  const handleDelete = async (trainer) => {
    if (!window.confirm(`Remove trainer "${trainer.name}"?`)) return;
    try {
      await adminService.deleteTrainer(trainer._id);
      await fetchTrainers();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to remove trainer');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {/* HEADER */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">Trainer Management</h2>
          <p className="text-zinc-500 text-sm">
            {summary.activeTrainers} Active Trainer(s) • {summary.totalSessions} PT Sessions this month
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2"
        >
          <UserCog size={16} /> Add Trainer
        </button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-16 flex justify-center text-zinc-500">
          <Loader2 className="animate-spin" />
        </div>
      ) : trainers.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500 text-sm">
          No trainers added yet. Click <span className="text-white font-bold">Add Trainer</span> to register your first coach.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trainers.map((t) => (
            <div key={t._id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 hover:border-zinc-700 transition-all">
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-lg font-black text-white uppercase">
                    {t.name?.charAt(0) || 'T'}
                  </div>
                  <div>
                    <h3 className="font-bold text-white text-lg">{t.name}</h3>
                    <p className="text-xs text-zinc-500">{t.specialty}</p>
                    <p className="text-[11px] text-zinc-500 mt-0.5">{t.schedule}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 bg-yellow-500/10 text-yellow-500 px-2 py-1 rounded-lg text-xs font-bold">
                  <Star size={12} fill="currentColor" /> {Number(t.rating || 5).toFixed(1)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-4">
                <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Sessions</p>
                  <p className="text-white font-bold text-lg flex items-center gap-1">
                    <Calendar size={14} className="text-blue-500" /> {t.sessionsThisMonth || 0}
                  </p>
                </div>
                <div className="bg-zinc-950 p-3 rounded-xl border border-zinc-800">
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Commission</p>
                  <p className="text-white font-bold text-lg flex items-center gap-1">
                    <DollarSign size={14} className="text-green-500" /> ₹{Number(t.commission || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleLogSession(t)}
                  className="flex-1 bg-zinc-800 hover:bg-zinc-700 text-white py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5"
                >
                  <PlusCircle size={14} /> Log PT Session
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(t)}
                  className="px-3 border border-zinc-700 hover:border-red-600 hover:text-red-500 text-zinc-400 py-2 rounded-xl text-xs font-bold transition-colors"
                  title="Remove Trainer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ADD TRAINER MODAL */}
      {showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-white"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold text-white mb-6">Add New Trainer</h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Specialty</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Strength & Conditioning, Yoga"
                  value={formData.specialty}
                  onChange={(e) => setFormData({ ...formData, specialty: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Monthly Commission (₹)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.commission}
                    onChange={(e) => setFormData({ ...formData, commission: Number(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Shift Schedule</label>
                <input
                  type="text"
                  value={formData.schedule}
                  onChange={(e) => setFormData({ ...formData, schedule: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg mt-4 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Add Trainer'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainersView;
