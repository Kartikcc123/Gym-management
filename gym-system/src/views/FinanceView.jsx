import React, { useState, useMemo, useEffect, useCallback } from 'react';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import {
  DollarSign, Download, Search, TrendingUp, TrendingDown,
  FileText, X, CheckCircle, Calendar, Share2, Plus, Loader2
} from 'lucide-react';
import adminService from '../services/adminService';
import { downloadGymFinalBillPDF } from '../utils/gymLetterhead';

const RANGE_OPTIONS = [
  { value: 'this_month', label: 'This Month' },
  { value: 'last_month', label: 'Last Month' },
  { value: 'this_year', label: 'This Year' },
  { value: 'all', label: 'All Time' },
];

const formatINR = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const formatDateShort = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';

const FinanceView = () => {
  const [timeRange, setTimeRange] = useState('this_month');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [summary, setSummary] = useState({
    income: 0,
    expense: 0,
    profit: 0,
    pendingAmount: 0,
    chartData: [5, 5, 5, 5],
  });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [formData, setFormData] = useState({
    memberName: '',
    plan: 'Gold Plan',
    amount: 4999,
    method: 'upi',
    status: 'paid',
  });

  const fetchFinance = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getFinanceSummary(timeRange);
      if (data.summary) setSummary(data.summary);
      setTransactions(data.transactions || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load finance data.');
    } finally {
      setLoading(false);
    }
  }, [timeRange]);

  useEffect(() => {
    fetchFinance();
  }, [fetchFinance]);

  const filteredTransactions = useMemo(() => {
    return transactions.filter(
      (t) =>
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.status.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [transactions, searchQuery]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await adminService.recordTransaction(formData);
      setShowModal(false);
      setFormData({ memberName: '', plan: 'Gold Plan', amount: 4999, method: 'upi', status: 'paid' });
      await fetchFinance();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to record payment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExport = () => {
    const dataToExport = filteredTransactions.map((t) => ({
      'Invoice ID': t.id,
      Member: t.name,
      Plan: t.plan,
      Date: formatDateShort(t.date),
      'Amount (INR)': t.amount,
      Status: t.status,
      Method: t.method,
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Finance_Report');
    XLSX.writeFile(workbook, 'Gym_Finance_Report.xlsx');
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {/* SUMMARY SECTION */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h3 className="text-lg font-bold text-white">Revenue Overview</h3>
              <p className="text-xs text-zinc-500">Live payment totals from MongoDB.</p>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-2.5 text-zinc-400" />
                <select
                  value={timeRange}
                  onChange={(e) => setTimeRange(e.target.value)}
                  className="bg-zinc-950 border border-zinc-800 text-xs font-bold text-white rounded-xl pl-9 pr-4 py-2 outline-none focus:border-red-600 cursor-pointer"
                >
                  {RANGE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(true)}
                className="bg-red-600 hover:bg-red-700 text-white px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5"
              >
                <Plus size={14} /> Record Payment
              </button>
            </div>
          </div>

          <div className="flex items-end justify-between h-40 gap-4 mt-6 px-4">
            <ChartBar height={`${summary.chartData[0]}%`} label="Period 1" />
            <ChartBar height={`${summary.chartData[1]}%`} label="Period 2" />
            <ChartBar height={`${summary.chartData[2]}%`} label="Period 3" />
            <ChartBar height={`${summary.chartData[3]}%`} label="Period 4" active />
          </div>
        </div>

        <div className="space-y-4">
          <MetricCard title="Total Income" value={formatINR(summary.income)} sub={`${transactions.length} txns`} positive={true} />
          <MetricCard title="Estimated Expenses" value={formatINR(summary.expense)} sub="Staff + Maint." positive={false} />
          <MetricCard title="Net Profit" value={formatINR(summary.profit)} sub={summary.profit >= 0 ? 'Positive' : 'Deficit'} positive={summary.profit >= 0} highlight />
        </div>
      </div>

      {/* TRANSACTION TABLE */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800 flex flex-col md:flex-row justify-between items-center gap-4">
          <h3 className="text-lg font-bold text-white">Transactions</h3>
          <div className="flex gap-2 w-full md:w-auto">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3 top-2.5 text-zinc-500" />
              <input
                type="text"
                placeholder="Search name, ID, status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-zinc-950 border border-zinc-800 text-sm text-white rounded-xl pl-10 pr-4 py-2 w-full md:w-64 focus:border-red-600 outline-none"
              />
            </div>
            <button
              type="button"
              onClick={handleExport}
              className="bg-zinc-800 hover:bg-zinc-700 text-white px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors"
            >
              <Download size={16} /> Export
            </button>
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex justify-center text-zinc-500">
            <Loader2 className="animate-spin" />
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className="py-16 text-center text-zinc-500 text-sm">
            No transactions recorded for this period yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-zinc-950 text-zinc-500 text-[10px] uppercase font-bold">
                <tr>
                  <th className="px-6 py-4">Invoice ID</th>
                  <th className="px-6 py-4">Member</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/50">
                {filteredTransactions.map((trx) => (
                  <TransactionRow
                    key={trx._id || trx.id}
                    data={trx}
                    onViewReceipt={() => setSelectedReceipt(trx)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* RECEIPT MODAL */}
      {selectedReceipt && (
        <ReceiptModal data={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}

      {/* RECORD PAYMENT MODAL */}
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

            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
              <DollarSign size={20} className="text-red-500" /> Record Payment
            </h2>

            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Member Name</label>
                <input
                  type="text"
                  required
                  value={formData.memberName}
                  onChange={(e) => setFormData({ ...formData, memberName: e.target.value })}
                  className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Plan / Service</label>
                  <input
                    type="text"
                    required
                    value={formData.plan}
                    onChange={(e) => setFormData({ ...formData, plan: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.amount}
                    onChange={(e) => setFormData({ ...formData, amount: Number(e.target.value) })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Method</label>
                  <select
                    value={formData.method}
                    onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="upi">UPI</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="netbanking">Net Banking</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Status</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full bg-black border border-zinc-800 text-white rounded-lg p-3 focus:border-red-600 outline-none"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="failed">Failed</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 rounded-lg mt-4 disabled:opacity-50"
              >
                {submitting ? 'Recording...' : 'Save Transaction'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ==========================================
// SUB-COMPONENTS
// ==========================================
const ChartBar = ({ height, label, active }) => (
  <div className="h-full flex flex-col items-center justify-end gap-2 w-full group">
    <div
      style={{ height }}
      className={`w-full rounded-t-lg transition-all duration-500 ${
        active
          ? 'bg-red-600 shadow-[0_0_15px_rgba(220,38,38,0.4)]'
          : 'bg-zinc-800 group-hover:bg-zinc-700'
      }`}
    />
    <span className="text-[10px] font-bold text-zinc-500">{label}</span>
  </div>
);

const MetricCard = ({ title, value, sub, positive, highlight }) => (
  <div className={`p-5 rounded-2xl border transition-all ${highlight ? 'bg-zinc-800 border-zinc-700' : 'bg-zinc-900 border-zinc-800'}`}>
    <p className="text-xs font-bold text-zinc-500 uppercase">{title}</p>
    <div className="flex justify-between items-end mt-2">
      <h3 className="text-2xl font-black text-white">{value}</h3>
      <span className={`text-xs font-bold flex items-center ${positive ? 'text-green-500' : 'text-red-500'}`}>
        {positive ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
        {sub}
      </span>
    </div>
  </div>
);

const TransactionRow = ({ data, onViewReceipt }) => {
  const isDanger = data.status === 'Failed';
  const isPending = data.status === 'Pending';
  return (
    <tr className="hover:bg-zinc-800/30 transition-colors">
      <td className="px-6 py-4 text-xs font-mono text-zinc-500">#{data.id}</td>
      <td className="px-6 py-4">
        <div className="text-sm font-bold text-white">{data.name}</div>
        <div className="text-xs text-zinc-500">{data.plan}</div>
      </td>
      <td className="px-6 py-4 text-xs text-zinc-400">{formatDateShort(data.date)}</td>
      <td className="px-6 py-4 text-sm font-bold text-white">₹{Number(data.amount || 0).toLocaleString('en-IN')}</td>
      <td className="px-6 py-4">
        <span className={`text-[10px] font-bold px-2 py-1 rounded border ${
          isDanger
            ? 'bg-red-500/10 text-red-500 border-red-500/20'
            : isPending
            ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
            : 'bg-green-500/10 text-green-500 border-green-500/20'
        }`}>
          {data.status}
        </span>
      </td>
      <td className="px-6 py-4 text-right">
        <button
          type="button"
          onClick={onViewReceipt}
          className="text-zinc-500 hover:text-white transition-colors p-2 hover:bg-zinc-800 rounded-lg"
        >
          <FileText size={16} />
        </button>
      </td>
    </tr>
  );
};

const ReceiptModal = ({ data, onClose }) => {
  const generatePDF = () => {
    downloadGymFinalBillPDF(jsPDF, {
      invoiceId: data.id,
      memberName: data.name,
      planName: data.plan,
      amount: data.amount,
      method: data.method,
      status: data.status || 'Paid',
      paymentDate: data.date,
    });
  };

  const handleShare = async () => {
    const text = `Receipt: #${data.id}\nName: ${data.name}\nAmount: ₹${data.amount}\nDate: ${formatDateShort(data.date)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Payment Receipt', text, url: window.location.href });
      } catch (err) {
        console.error('Share failed:', err);
      }
    } else {
      navigator.clipboard.writeText(text);
      alert('Receipt details copied to clipboard!');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-white text-black rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl">
        <div className="bg-zinc-100 p-4 border-b flex justify-between items-center">
          <h3 className="font-bold flex items-center gap-2">
            <CheckCircle className="text-green-600" size={18} /> Payment Receipt
          </h3>
          <button type="button" onClick={onClose}>
            <X size={20} className="text-zinc-500 hover:text-black" />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="text-center">
            <h2 className="text-3xl font-black">₹{Number(data.amount || 0).toLocaleString('en-IN')}</h2>
            <p className="text-sm text-zinc-500 mt-1">{data.status}</p>
          </div>
          <div className="bg-zinc-50 rounded-xl p-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-zinc-500">Transaction ID</span><span className="font-mono font-bold">#{data.id}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Date</span><span className="font-bold">{formatDateShort(data.date)}</span></div>
            <div className="flex justify-between"><span className="text-zinc-500">Payment Method</span><span className="font-bold">{data.method}</span></div>
            <div className="border-t border-zinc-200 my-2" />
            <div className="flex justify-between"><span className="text-zinc-500">Billed To</span><span className="font-bold">{data.name}</span></div>
          </div>
        </div>
        <div className="p-4 border-t bg-zinc-50 flex gap-3">
          <button
            type="button"
            onClick={generatePDF}
            className="flex-1 bg-black text-white font-bold py-3 rounded-xl hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2"
          >
            <Download size={16} /> Download PDF
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex-1 border border-zinc-300 font-bold py-3 rounded-xl hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2"
          >
            <Share2 size={16} /> Share
          </button>
        </div>
      </div>
    </div>
  );
};

export default FinanceView;
