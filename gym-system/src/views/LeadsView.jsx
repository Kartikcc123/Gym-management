import React, { useState, useEffect, useCallback } from 'react';
import { UserPlus, Phone, CheckCircle, X, Loader2, Trash2, ArrowRight } from 'lucide-react';
import adminService from '../services/adminService';

const NEXT_STAGE = {
  new: 'contacted',
  contacted: 'trial',
};

const LeadsView = () => {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    interestedPlan: 'Silver',
    status: 'new',
    notes: '',
  });

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getLeads();
      setLeads(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load leads.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleAddLead = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminService.createLead(formData);
      setShowModal(false);
      setFormData({ name: '', phone: '', email: '', interestedPlan: 'Silver', status: 'new', notes: '' });
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add lead');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceStatus = async (lead) => {
    const nextStatus = NEXT_STAGE[lead.status];
    if (!nextStatus) return;
    try {
      await adminService.updateLead(lead._id, { status: nextStatus });
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to update lead status');
    }
  };

  const handleConvert = async (id) => {
    if (!window.confirm('Convert this lead into an active paying member?')) return;
    try {
      await adminService.convertLead(id);
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || 'Conversion failed');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this lead?')) return;
    try {
      await adminService.deleteLead(id);
      await fetchLeads();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  const renderColumn = (title, status, colorClass) => {
    const items = leads.filter((l) => l.status === status);
    return (
      <div className="bg-zinc-900/50 p-4 rounded-xl border border-zinc-800 h-full flex flex-col">
        <h3 className={`font-bold mb-4 uppercase text-xs tracking-wider px-2 py-1 rounded inline-block self-start border ${colorClass}`}>
          {title} ({items.length})
        </h3>

        <div className="space-y-3 flex-1 overflow-y-auto">
          {items.map((lead) => (
            <div key={lead._id} className="bg-black p-4 rounded-lg border border-zinc-800 shadow-sm hover:border-zinc-700 transition">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h4 className="font-bold text-white text-sm">{lead.name}</h4>
                  <div className="flex items-center gap-1 text-xs text-zinc-500 mt-1">
                    <Phone size={12} /> {lead.phone}
                  </div>
                  {lead.email && <p className="text-[11px] text-zinc-500 mt-0.5">{lead.email}</p>}
                </div>
                <div className="flex items-center gap-1">
                  {NEXT_STAGE[lead.status] && (
                    <button
                      type="button"
                      onClick={() => handleAdvanceStatus(lead)}
                      className="text-blue-400 hover:bg-blue-900/20 p-1.5 rounded transition"
                      title={`Move to ${NEXT_STAGE[lead.status]}`}
                    >
                      <ArrowRight size={15} />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleConvert(lead._id)}
                    className="text-green-500 hover:bg-green-900/20 p-1.5 rounded transition"
                    title="Convert to Member"
                  >
                    <CheckCircle size={15} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(lead._id)}
                    className="text-zinc-500 hover:text-red-500 hover:bg-red-900/20 p-1.5 rounded transition"
                    title="Delete Lead"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
              <div className="mt-3 flex justify-between items-center">
                <span className="text-[10px] bg-zinc-900 px-2 py-1 rounded text-zinc-400 border border-zinc-800">
                  {lead.interestedPlan || 'General'}
                </span>
                <span className="text-[10px] text-zinc-600">
                  {lead.createdAt ? new Date(lead.createdAt).toLocaleDateString('en-IN') : ''}
                </span>
              </div>
            </div>
          ))}
          {items.length === 0 && (
            <p className="text-zinc-600 text-xs text-center py-6 italic">No leads here</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white">Lead Management</h1>
          <p className="text-zinc-400 text-sm">Track enquiries, advance stages, and convert leads into members</p>
        </div>
        <button
          type="button"
          onClick={() => setShowModal(true)}
          className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold text-sm transition"
        >
          <UserPlus size={18} /> Add New Lead
        </button>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20 text-zinc-500"><Loader2 className="animate-spin" /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 min-h-[420px]">
          {renderColumn('New Enquiries', 'new', 'bg-blue-500/10 text-blue-400 border-blue-500/20')}
          {renderColumn('Contacted / In Progress', 'contacted', 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20')}
          {renderColumn('Ready for Trial', 'trial', 'bg-purple-500/10 text-purple-400 border-purple-500/20')}
        </div>
      )}

      {/* ADD LEAD MODAL */}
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

            <h2 className="text-xl font-bold text-white mb-6">Add New Lead</h2>

            <form onSubmit={handleAddLead} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    required
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Interested Plan</label>
                  <select
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                    value={formData.interestedPlan}
                    onChange={(e) => setFormData({ ...formData, interestedPlan: e.target.value })}
                  >
                    <option value="Silver">Silver Plan</option>
                    <option value="Gold">Gold Plan</option>
                    <option value="Platinum">Platinum Plan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1">Current Status</label>
                <select
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="new">New Enquiry</option>
                  <option value="contacted">Contacted</option>
                  <option value="trial">Trial Scheduled</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg mt-4 disabled:opacity-50"
              >
                {submitting ? 'Saving...' : 'Save Lead'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadsView;
