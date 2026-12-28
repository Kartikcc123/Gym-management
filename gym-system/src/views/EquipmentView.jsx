import React, { useState, useEffect, useCallback } from 'react';
import {
  Wrench, CheckCircle, AlertOctagon, Plus, X, Loader2, Trash2
} from 'lucide-react';
import adminService from '../services/adminService';

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';

const EquipmentView = () => {
  const [filter, setFilter] = useState('All Equipment');
  const [equipment, setEquipment] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: 'Strength',
    status: 'Operational',
    issue: '',
  });

  const fetchEquipment = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getEquipment(filter);
      setEquipment(data.equipment || []);
      setTotalCount(data.totalCount ?? 0);
      setMaintenanceLogs(data.maintenanceLogs || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load equipment inventory.');
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    fetchEquipment();
  }, [fetchEquipment]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminService.createEquipment(formData);
      setShowModal(false);
      setFormData({ name: '', category: 'Strength', status: 'Operational', issue: '' });
      await fetchEquipment();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to add asset');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportIssue = async (asset) => {
    const issue = window.prompt(`Describe maintenance issue for "${asset.name}":`);
    if (!issue || !issue.trim()) return;
    const costStr = window.prompt('Estimated service cost in ₹ (optional, default 0):', '0');
    try {
      await adminService.reportMaintenance(asset._id, {
        issue: issue.trim(),
        cost: Number(costStr) || 0,
      });
      await fetchEquipment();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to report issue');
    }
  };

  const handleResolve = async (asset) => {
    if (!window.confirm(`Mark "${asset.name}" as Operational?`)) return;
    try {
      await adminService.resolveMaintenance(asset._id);
      await fetchEquipment();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to resolve maintenance');
    }
  };

  const handleDelete = async (asset) => {
    if (!window.confirm(`Delete "${asset.name}" from inventory?`)) return;
    try {
      await adminService.deleteEquipment(asset._id);
      await fetchEquipment();
    } catch (err) {
      alert(err.response?.data?.message || 'Delete failed');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {/* 1. HEADER & CONTROLS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Equipment Inventory</h2>
          <p className="text-sm text-zinc-500">Manage {totalCount} gym asset(s) and maintenance logs.</p>
        </div>
        <div className="flex gap-2">
          <select
            className="bg-zinc-900 border border-zinc-800 text-sm text-white rounded-xl px-4 py-2 outline-none focus:border-red-600"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option>All Equipment</option>
            <option>Cardio</option>
            <option>Strength</option>
            <option>Free Weights</option>
            <option>Accessories</option>
            <option>Maintenance Needed</option>
          </select>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 shadow-lg shadow-red-900/20"
          >
            <Plus size={16} /> Add Asset
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* 2. EQUIPMENT GRID */}
      {loading ? (
        <div className="py-16 flex justify-center text-zinc-500">
          <Loader2 className="animate-spin" />
        </div>
      ) : equipment.length === 0 ? (
        <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-12 text-center text-zinc-500 text-sm">
          No equipment matches this filter. Click <span className="text-white font-bold">Add Asset</span> to register equipment.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {equipment.map((asset) => {
            const danger = asset.status !== 'Operational';
            return (
              <div
                key={asset._id}
                className={`p-5 rounded-2xl border transition-all ${
                  danger ? 'bg-red-900/10 border-red-900/50' : 'bg-zinc-900 border-zinc-800'
                }`}
              >
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-white font-bold text-lg">{asset.name}</h3>
                    <p className="text-xs text-zinc-500 font-mono">
                      {asset.assetCode || 'AST'} • {asset.category}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {danger ? (
                      <AlertOctagon className="text-red-500" size={22} />
                    ) : (
                      <CheckCircle className="text-green-500" size={22} />
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(asset)}
                      className="text-zinc-600 hover:text-red-500 transition-colors"
                      title="Delete Asset"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {danger && asset.issue && (
                  <div className="bg-red-950/50 border border-red-900/30 rounded-lg p-3 mb-4">
                    <p className="text-xs text-red-400 font-bold mb-1">Current Issue:</p>
                    <p className="text-xs text-red-200">{asset.issue}</p>
                  </div>
                )}

                <div className="flex justify-between items-center mt-4 pt-4 border-t border-zinc-800/50">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-bold">Status</p>
                    <span className={`text-xs font-bold ${danger ? 'text-red-500' : 'text-green-500'}`}>
                      {asset.status}
                    </span>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-zinc-500 uppercase font-bold">Next Service</p>
                    <p className="text-xs text-zinc-300">
                      {danger ? 'Action Required' : formatDate(asset.nextService)}
                    </p>
                  </div>
                </div>

                <div className="flex gap-2 mt-4">
                  {danger ? (
                    <button
                      type="button"
                      onClick={() => handleResolve(asset)}
                      className="flex-1 py-2 bg-green-600 hover:bg-green-700 text-white text-xs font-bold rounded-lg transition-colors"
                    >
                      Mark Operational
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleReportIssue(asset)}
                      className="flex-1 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-200 text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Wrench size={13} /> Report Issue
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. MAINTENANCE LOG TABLE */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden mt-8">
        <div className="p-6 border-b border-zinc-800">
          <h3 className="text-lg font-bold text-white">Maintenance Log</h3>
        </div>
        {maintenanceLogs.length === 0 ? (
          <div className="py-10 text-center text-zinc-500 text-sm">
            No maintenance logs recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-950 text-zinc-500 text-[10px] uppercase font-bold">
                <tr>
                  <th className="px-6 py-4">Asset</th>
                  <th className="px-6 py-4">Issue</th>
                  <th className="px-6 py-4">Technician</th>
                  <th className="px-6 py-4">Cost</th>
                  <th className="px-6 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {maintenanceLogs.map((log) => (
                  <tr key={log._id} className="hover:bg-zinc-800/30">
                    <td className="px-6 py-4 text-sm text-white font-bold">{log.assetName}</td>
                    <td className="px-6 py-4 text-xs text-zinc-400">{log.issue}</td>
                    <td className="px-6 py-4 text-xs text-zinc-400">{log.technician}</td>
                    <td className="px-6 py-4 text-sm text-white">₹{Number(log.cost || 0).toLocaleString('en-IN')}</td>
                    <td className="px-6 py-4 text-xs text-zinc-500">{formatDate(log.date)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ADD ASSET MODAL */}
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

            <h2 className="text-xl font-bold text-white mb-6">Add Equipment Asset</h2>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Machine / Asset Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Treadmill #4, Smith Machine"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="Strength">Strength</option>
                    <option value="Cardio">Cardio</option>
                    <option value="Free Weights">Free Weights</option>
                    <option value="Accessories">Accessories</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Initial Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="Operational">Operational</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Out of Service">Out of Service</option>
                  </select>
                </div>
              </div>

              {formData.status !== 'Operational' && (
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Issue Description</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Belt slipping, motor overheating"
                    value={formData.issue}
                    onChange={(e) => setFormData({ ...formData, issue: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg mt-4 disabled:opacity-50"
              >
                {submitting ? 'Adding...' : 'Add Asset'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EquipmentView;
