import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { jsPDF } from 'jspdf';
import {
  CreditCard, Calendar, Download, CheckCircle,
  ChevronRight, FileText, Loader2
} from 'lucide-react';
import useAuth from '../../../hooks/useAuth';
import paymentService from '../../../services/paymentService';
import { downloadGymFinalBillPDF } from '../../../utils/gymLetterhead';

const formatMethod = (method) => {
  const labels = {
    card: 'Card',
    upi: 'UPI',
    netbanking: 'Net Banking',
    cash: 'Cash',
  };
  return labels[method] || 'Card';
};

const formatDateShort = (dateValue) => {
  if (!dateValue) return 'N/A';
  return new Date(dateValue).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const BillingHistory = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadPayments = async () => {
      try {
        const data = await paymentService.getMyPayments();
        if (isMounted) setPayments(data?.payments || []);
      } catch (err) {
        console.error('Failed to fetch payment history:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadPayments();
    return () => {
      isMounted = false;
    };
  }, []);

  const downloadInvoicePDF = (payment) => {
    downloadGymFinalBillPDF(jsPDF, {
      invoiceId: payment.invoiceId,
      memberName: user?.name || 'Member',
      memberEmail: user?.email || '',
      memberCode: user?.id ? `IF-${String(user.id).slice(-6).toUpperCase()}` : '',
      planName: payment.plan,
      amount: payment.amount,
      method: payment.method,
      status: payment.status || 'Paid',
      paymentDate: payment.createdAt,
      billingStart: payment.billingPeriodStart || payment.createdAt,
      billingEnd: payment.billingPeriodEnd,
    });
  };

  const activePlanName =
    user?.subscription?.status === 'active' && user?.subscription?.plan !== 'None'
      ? `${user.subscription.plan} Plan`
      : user?.plan && user.plan !== 'None'
      ? `${user.plan} Plan`
      : 'No Active Plan';

  const statusLabel =
    user?.subscription?.status === 'active'
      ? 'Active'
      : user?.subscription?.status === 'expired'
      ? 'Expired'
      : 'Inactive';

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4 } },
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      className="max-w-5xl mx-auto space-y-8"
    >
      {/* 1. HEADER & CURRENT STATUS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Current Plan Card */}
        <div className="md:col-span-2 bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />

          <div className="flex justify-between items-start mb-6">
            <div>
              <h2 className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-1">Current Subscription</h2>
              <h3 className="text-3xl font-black italic text-white uppercase">{activePlanName}</h3>
            </div>
            <div className="p-3 bg-red-600/10 rounded-xl border border-red-600/20 text-red-500">
              <CreditCard size={24} />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 sm:items-center text-sm text-zinc-400">
            <div className="flex items-center gap-2">
              <CheckCircle size={16} className={statusLabel === 'Active' ? 'text-green-500' : 'text-zinc-500'} />
              <span>
                Status: <span className="text-white font-bold">{statusLabel}</span>
              </span>
            </div>
            <div className="hidden sm:block w-1 h-1 bg-zinc-700 rounded-full" />
            <div className="flex items-center gap-2">
              <Calendar size={16} />
              <span>
                Next Billing:{' '}
                <span className="text-white font-bold">
                  {formatDateShort(user?.subscription?.endDate)}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Upgrade / Change Plan Card */}
        <button
          type="button"
          onClick={() => navigate('/plan-details', { state: { plan: user?.plan || 'Gold' } })}
          className="text-left bg-zinc-900/50 border border-zinc-800 p-6 rounded-2xl flex flex-col justify-between hover:border-zinc-700 transition-colors cursor-pointer group"
        >
          <div>
            <h2 className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-4">Payment Method</h2>
            <div className="flex items-center gap-3 text-white">
              <span className="font-bold text-lg capitalize">
                {formatMethod(user?.subscription?.paymentMethod)}
              </span>
            </div>
          </div>
          <div className="mt-4 flex items-center text-xs text-red-500 font-bold uppercase tracking-wider gap-1 group-hover:gap-2 transition-all">
            Change or Renew Plan <ChevronRight size={14} />
          </div>
        </button>
      </div>

      {/* 2. INVOICE HISTORY TABLE */}
      <div className="bg-zinc-900/50 border border-zinc-800 rounded-2xl overflow-hidden">
        <div className="p-6 border-b border-zinc-800 flex justify-between items-center">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileText size={20} className="text-red-600" /> Billing History
          </h3>
          <span className="text-xs text-zinc-500">{payments.length} invoice(s)</span>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center text-zinc-500 gap-2">
            <Loader2 size={18} className="animate-spin" /> Loading invoices...
          </div>
        ) : payments.length === 0 ? (
          <div className="py-12 text-center text-zinc-500 text-sm">
            No payment records found yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-zinc-800 text-xs font-bold text-zinc-500 uppercase tracking-wider">
                  <th className="p-4 pl-6">Invoice</th>
                  <th className="p-4">Date</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right pr-6">Receipt</th>
                </tr>
              </thead>
              <tbody className="text-sm">
                {payments.map((inv) => (
                  <tr
                    key={inv._id || inv.invoiceId}
                    className="group hover:bg-zinc-900/50 transition-colors border-b border-zinc-800/50 last:border-0"
                  >
                    <td className="p-4 pl-6">
                      <div className="font-bold text-white">{inv.plan} Plan Membership</div>
                      <div className="text-xs text-zinc-500">
                        {inv.invoiceId} • {formatMethod(inv.method)}
                      </div>
                    </td>
                    <td className="p-4 text-zinc-400">{formatDateShort(inv.createdAt)}</td>
                    <td className="p-4 font-bold text-white">
                      ₹{Number(inv.amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="p-4">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-green-900/20 text-green-500 border border-green-900/30 capitalize">
                        <CheckCircle size={10} /> {inv.status}
                      </span>
                    </td>
                    <td className="p-4 text-right pr-6">
                      <button
                        type="button"
                        onClick={() => downloadInvoicePDF(inv)}
                        className="p-2 hover:bg-zinc-800 rounded-lg text-zinc-400 hover:text-white transition-colors"
                        title="Download PDF Receipt"
                      >
                        <Download size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default BillingHistory;
