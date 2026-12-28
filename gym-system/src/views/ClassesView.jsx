import React, { useState, useEffect, useCallback } from 'react';
import {
  Calendar, Clock, Users, MapPin, Plus, X, Loader2, CheckCircle, Trash2
} from 'lucide-react';
import fitnessService from '../services/fitnessService';

const formatSchedule = (dt) => {
  if (!dt) return 'TBD';
  return new Date(dt).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const ClassesView = ({ isAdmin = false }) => {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    instructor: '',
    category: 'Strength',
    scheduleTime: '',
    durationMins: 60,
    capacity: 20,
    location: 'Main Studio',
  });

  const loadClasses = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const list = await fitnessService.getClasses();
      setClasses(list);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load classes.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await fitnessService.createClass(formData);
      setShowModal(false);
      setFormData({
        title: '',
        instructor: '',
        category: 'Strength',
        scheduleTime: '',
        durationMins: 60,
        capacity: 20,
        location: 'Main Studio',
      });
      await loadClasses();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to schedule class');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleBooking = async (cls) => {
    try {
      setBusyId(cls._id);
      if (cls.isBooked) {
        await fitnessService.cancelClassBooking(cls._id);
      } else {
        await fitnessService.bookClass(cls._id);
      }
      await loadClasses();
    } catch (err) {
      alert(err.response?.data?.message || 'Booking action failed');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (cls) => {
    if (!window.confirm(`Delete class "${cls.title}"?`)) return;
    try {
      await fitnessService.deleteClass(cls._id);
      await loadClasses();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-white uppercase tracking-tight">
            {isAdmin ? 'Class Schedule Management' : 'Group Classes & Bookings'}
          </h2>
          <p className="text-sm text-zinc-400">
            {isAdmin
              ? 'Schedule sessions and track member bookings.'
              : 'Reserve your spot in upcoming IronForge classes.'}
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2"
          >
            <Plus size={16} /> Schedule Class
          </button>
        )}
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
      ) : classes.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500 text-sm">
          {isAdmin
            ? 'No classes scheduled yet. Click "Schedule Class" to add one.'
            : 'No upcoming classes scheduled right now. Check back soon!'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((cls) => {
            const isFull = cls.spotsLeft <= 0;
            return (
              <div
                key={cls._id}
                className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col justify-between hover:border-zinc-700 transition-all"
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-[10px] font-black uppercase tracking-wider bg-red-600/20 text-red-400 border border-red-600/30 px-2.5 py-1 rounded-full">
                      {cls.category}
                    </span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => handleDelete(cls)}
                        className="text-zinc-600 hover:text-red-500 transition-colors"
                        title="Delete Class"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>

                  <h3 className="text-lg font-bold text-white mb-1">{cls.title}</h3>
                  <p className="text-xs text-zinc-400 mb-4">Instructor: {cls.instructor}</p>

                  <div className="space-y-2 text-xs text-zinc-400 mb-6">
                    <div className="flex items-center gap-2">
                      <Calendar size={14} className="text-red-500" />
                      <span>{formatSchedule(cls.scheduleTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-zinc-500" />
                      <span>{cls.durationMins} mins</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin size={14} className="text-zinc-500" />
                      <span>{cls.location}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users size={14} className="text-zinc-500" />
                      <span>
                        {cls.bookedCount}/{cls.capacity} booked ({cls.spotsLeft} spot{cls.spotsLeft === 1 ? '' : 's'} left)
                      </span>
                    </div>
                  </div>
                </div>

                {!isAdmin && (
                  <button
                    type="button"
                    disabled={busyId === cls._id || (!cls.isBooked && isFull)}
                    onClick={() => handleToggleBooking(cls)}
                    className={`w-full py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-2 transition-colors disabled:opacity-50 ${
                      cls.isBooked
                        ? 'bg-green-600/20 border border-green-600/40 text-green-400 hover:bg-red-600/20 hover:border-red-600/40 hover:text-red-400'
                        : 'bg-red-600 hover:bg-red-700 text-white'
                    }`}
                  >
                    {busyId === cls._id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : cls.isBooked ? (
                      <>
                        <CheckCircle size={14} /> Booked (Click to Cancel)
                      </>
                    ) : isFull ? (
                      'Class Full'
                    ) : (
                      'Book Spot'
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE CLASS MODAL (Admin) */}
      {isAdmin && showModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-800 w-full max-w-md rounded-2xl p-6 relative shadow-2xl">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-white"
            >
              <X size={20} />
            </button>

            <h2 className="text-xl font-bold text-white mb-6">Schedule New Class</h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Class Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Morning HIIT Burn"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Instructor</label>
                  <input
                    type="text"
                    required
                    placeholder="Coach name"
                    value={formData.instructor}
                    onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="Strength">Strength</option>
                    <option value="HIIT">HIIT</option>
                    <option value="Yoga">Yoga</option>
                    <option value="Cardio">Cardio</option>
                    <option value="CrossFit">CrossFit</option>
                    <option value="Mobility">Mobility</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Date & Time</label>
                <input
                  type="datetime-local"
                  required
                  value={formData.scheduleTime}
                  onChange={(e) => setFormData({ ...formData, scheduleTime: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Mins</label>
                  <input
                    type="number"
                    min="15"
                    max="180"
                    value={formData.durationMins}
                    onChange={(e) => setFormData({ ...formData, durationMins: Number(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Capacity</label>
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Room</label>
                  <input
                    type="text"
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg mt-4 disabled:opacity-50"
              >
                {submitting ? 'Scheduling...' : 'Create Class'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassesView;
