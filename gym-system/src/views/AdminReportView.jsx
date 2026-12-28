import React, { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend
} from 'recharts';
import { jsPDF } from 'jspdf';
import {
  BarChart3, Users, UserCog, DollarSign, TrendingUp,
  Download, Printer, Loader2, RefreshCw, FileText
} from 'lucide-react';
import adminService from '../services/adminService';
import { drawGymLetterheadHeader, drawGymLetterheadFooter } from '../utils/gymLetterhead';

const PLAN_COLORS = ['#ef4444', '#f59e0b', '#a855f7', '#3b82f6', '#71717a'];
const FINANCE_COLORS = ['#22c55e', '#ef4444'];
const TRAINER_COLORS = ['#22c55e', '#f59e0b', '#71717a'];
const METHOD_COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ec4899'];

const formatINR = (num) => `₹${Number(num || 0).toLocaleString('en-IN')}`;
const formatPDFINR = (num) => `INR ${Number(num || 0).toLocaleString('en-IN')}`;

const AdminReportView = () => {
  const [period, setPeriod] = useState('monthly'); // weekly | monthly | yearly
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminService.getAdminReport(period);
      setReport(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load admin report.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const summary = report?.summary || {};
  const charts = report?.charts || {};
  const trainersList = report?.trainersList || [];
  const recentMembers = report?.recentMembers || [];

  // =========================================================================
  // AUTO-GENERATED GYM LETTERHEAD PDF DOWNLOAD
  // =========================================================================
  const handleDownloadLetterheadPDF = () => {
    if (!report) return;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const { refId, startY } = drawGymLetterheadHeader(doc, {
      reportTitle: 'OFFICIAL GYM PERFORMANCE & FINANCIAL REPORT',
      periodLabel: report.range?.label || period.toUpperCase(),
      refPrefix: 'IF-RPT',
    });

    // --- 2. EXECUTIVE KPI CARDS (4 Boxes) ---
    let y = startY;
    const boxW = (pageWidth - 28 - 9) / 4;
    const kpis = [
      {
        label: 'TRAINERS COMING',
        value: `${summary.activeTrainers ?? 0} / ${summary.totalTrainers ?? 0}`,
        sub: `${summary.totalPtSessions ?? 0} PT Sessions`,
        accent: [34, 197, 94],
      },
      {
        label: 'MEMBERS ADDED',
        value: `+${summary.newMembersAdded ?? 0}`,
        sub: `${summary.totalMembers ?? 0} Total Members`,
        accent: [59, 130, 246],
      },
      {
        label: 'REVENUE EARNED',
        value: formatPDFINR(summary.totalRevenue),
        sub: `${summary.transactionCount ?? 0} Paid Txns`,
        accent: [220, 38, 38],
      },
      {
        label: 'NET PROFIT',
        value: formatPDFINR(summary.netProfit),
        sub: `Margin: ${summary.profitMargin ?? 0}%`,
        accent: summary.netProfit >= 0 ? [22, 163, 74] : [220, 38, 38],
      },
    ];

    kpis.forEach((kpi, idx) => {
      const bx = 14 + idx * (boxW + 3);
      doc.setFillColor(248, 249, 251);
      doc.setDrawColor(228, 230, 235);
      doc.roundedRect(bx, y, boxW, 24, 2, 2, 'FD');

      doc.setFillColor(...kpi.accent);
      doc.rect(bx, y, boxW, 1.8, 'F');

      doc.setFontSize(7);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(110, 110, 120);
      doc.text(kpi.label, bx + 3, y + 7);

      doc.setFontSize(11);
      doc.setTextColor(20, 20, 25);
      doc.text(kpi.value, bx + 3, y + 15);

      doc.setFontSize(7);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(120, 120, 130);
      doc.text(kpi.sub, bx + 3, y + 20.5);
    });

    // --- 3. FINANCIAL & OPERATIONS BREAKDOWN ---
    y += 33;
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(20, 20, 25);
    doc.text('1. Financial Summary', 14, y);
    y += 5;

    const finRows = [
      ['Gross Revenue Earned', formatPDFINR(summary.totalRevenue)],
      ['Total Operational Expenses (Staff + Maintenance)', formatPDFINR(summary.totalExpenses)],
      ['Net Profit / (Loss)', `${formatPDFINR(summary.netProfit)} (${summary.profitMargin ?? 0}% Margin)`],
      ['Pending / Unpaid Dues', formatPDFINR(summary.pendingDues)],
      ['Member Check-Ins Recorded', `${summary.totalCheckIns ?? 0} visits`],
    ];

    finRows.forEach(([label, val], idx) => {
      if (idx % 2 === 0) {
        doc.setFillColor(246, 247, 250);
        doc.rect(14, y, pageWidth - 28, 7.5, 'F');
      }
      doc.setFontSize(9);
      doc.setFont(undefined, idx === 2 ? 'bold' : 'normal');
      doc.setTextColor(50, 50, 60);
      doc.text(label, 17, y + 5.2);
      doc.setTextColor(idx === 2 ? 22 : 20, idx === 2 ? 120 : 20, idx === 2 ? 60 : 25);
      doc.text(val, pageWidth - 17, y + 5.2, { align: 'right' });
      y += 7.5;
    });

    // --- 4. MEMBERSHIP DISTRIBUTION & PAYMENT METHODS (Side by Side) ---
    y += 9;
    const halfW = (pageWidth - 28 - 8) / 2;

    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(20, 20, 25);
    doc.text('2. Members by Plan', 14, y);
    doc.text('3. Revenue by Method', 14 + halfW + 8, y);
    y += 6;

    const leftStartY = y;
    const planItems = charts.membersByPlan || [];
    if (planItems.length === 0) {
      doc.setFontSize(8.5);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(120, 120, 130);
      doc.text('No members recorded yet.', 14, y + 4);
    } else {
      planItems.slice(0, 6).forEach((item, idx) => {
        const pct = summary.totalMembers > 0 ? Math.round((item.value / summary.totalMembers) * 100) : 0;
        doc.setFontSize(8.5);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(40, 40, 50);
        doc.text(`${item.name}`, 14, y + 4);
        doc.setFont(undefined, 'bold');
        doc.text(`${item.value} (${pct}%)`, 14 + halfW, y + 4, { align: 'right' });
        // Mini bar
        doc.setFillColor(235, 235, 240);
        doc.rect(14, y + 5.5, halfW, 2, 'F');
        doc.setFillColor(220, 38, 38);
        doc.rect(14, y + 5.5, (halfW * pct) / 100, 2, 'F');
        y += 9.5;
      });
    }

    let rightY = leftStartY;
    const methodItems = charts.revenueByMethod || [];
    const rx = 14 + halfW + 8;
    if (methodItems.length === 0) {
      doc.setFontSize(8.5);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(120, 120, 130);
      doc.text('No paid transactions in this period.', rx, rightY + 4);
    } else {
      methodItems.slice(0, 6).forEach((item) => {
        const pct = summary.totalRevenue > 0 ? Math.round((item.value / summary.totalRevenue) * 100) : 0;
        doc.setFontSize(8.5);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(40, 40, 50);
        doc.text(`${item.name}`, rx, rightY + 4);
        doc.setFont(undefined, 'bold');
        doc.text(`${formatPDFINR(item.value)} (${pct}%)`, rx + halfW, rightY + 4, { align: 'right' });
        doc.setFillColor(235, 235, 240);
        doc.rect(rx, rightY + 5.5, halfW, 2, 'F');
        doc.setFillColor(34, 197, 94);
        doc.rect(rx, rightY + 5.5, (halfW * pct) / 100, 2, 'F');
        rightY += 9.5;
      });
    }

    y = Math.max(y, rightY) + 8;

    // --- 5. TRAINERS ROSTER SUMMARY ---
    if (y < pageHeight - 60) {
      doc.setFontSize(11);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(20, 20, 25);
      doc.text('4. Trainers Attendance & Roster', 14, y);
      y += 5;

      doc.setFillColor(24, 24, 28);
      doc.rect(14, y, pageWidth - 28, 7, 'F');
      doc.setFontSize(8);
      doc.setTextColor(255, 255, 255);
      doc.text('Trainer Name', 17, y + 4.8);
      doc.text('Specialty', 72, y + 4.8);
      doc.text('Status', 132, y + 4.8);
      doc.text('Sessions', pageWidth - 17, y + 4.8, { align: 'right' });
      y += 7;

      if (trainersList.length === 0) {
        doc.setFontSize(8.5);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(120, 120, 130);
        doc.text('No trainers registered in the system.', 17, y + 5);
        y += 8;
      } else {
        trainersList.slice(0, 6).forEach((t, idx) => {
          if (y > pageHeight - 42) return;
          if (idx % 2 === 0) {
            doc.setFillColor(248, 249, 251);
            doc.rect(14, y, pageWidth - 28, 6.8, 'F');
          }
          doc.setFontSize(8.5);
          doc.setFont(undefined, 'normal');
          doc.setTextColor(35, 35, 45);
          doc.text(String(t.name || ''), 17, y + 4.7);
          doc.text(String(t.specialty || ''), 72, y + 4.7);
          doc.text(String(t.status || 'Active'), 132, y + 4.7);
          doc.text(String(t.sessionsThisMonth || 0), pageWidth - 17, y + 4.7, { align: 'right' });
          y += 6.8;
        });
      }
    }

    // --- 6. OFFICIAL LETTERHEAD FOOTER & SIGNATURE ---
    drawGymLetterheadFooter(doc, refId, 'IronForge Gym Administration');

    doc.save(`IronForge_Gym_Report_${period}_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
      {/* HEADER + CONTROLS */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <BarChart3 className="text-red-500" size={24} /> Gym Analytics & Reports
          </h2>
          <p className="text-sm text-zinc-400">
            {report?.range?.label || 'Visual performance breakdown across trainers, members, revenue, and profit.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Period Switcher */}
          <div className="flex bg-zinc-900 border border-zinc-800 p-1 rounded-xl">
            {[
              { id: 'weekly', label: 'Weekly' },
              { id: 'monthly', label: 'Monthly' },
              { id: 'yearly', label: 'Yearly' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  period === opt.id
                    ? 'bg-red-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={loadReport}
            className="p-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 hover:text-white transition-colors"
            title="Refresh Report"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            type="button"
            disabled={!report}
            onClick={() => window.print()}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Printer size={15} /> Print
          </button>

          <button
            type="button"
            disabled={!report}
            onClick={handleDownloadLetterheadPDF}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-900/25 transition-colors disabled:opacity-50"
          >
            <Download size={15} /> Download Letterhead PDF
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-900/20 border border-red-500/40 text-red-400 p-4 rounded-xl text-sm">
          {error}
        </div>
      )}

      {loading && !report ? (
        <div className="py-24 flex items-center justify-center text-zinc-500 gap-2">
          <Loader2 className="animate-spin" size={20} /> Generating gym report...
        </div>
      ) : (
        <>
          {/* TOP 4 KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiCard
              icon={<UserCog size={20} />}
              iconStyle="bg-purple-500/15 text-purple-400"
              label="Trainers Coming"
              value={`${summary.activeTrainers ?? 0} / ${summary.totalTrainers ?? 0}`}
              sub={`${summary.totalPtSessions ?? 0} PT Sessions • ${summary.onLeaveTrainers ?? 0} On Leave`}
            />
            <KpiCard
              icon={<Users size={20} />}
              iconStyle="bg-blue-500/15 text-blue-400"
              label="Members Added"
              value={`+${summary.newMembersAdded ?? 0}`}
              sub={`${summary.totalMembers ?? 0} Total • ${summary.paidMembers ?? 0} Paid`}
            />
            <KpiCard
              icon={<DollarSign size={20} />}
              iconStyle="bg-red-500/15 text-red-400"
              label="Revenue Earned"
              value={formatINR(summary.totalRevenue)}
              sub={`${summary.transactionCount ?? 0} Paid Txns • ${formatINR(summary.pendingDues)} Pending`}
            />
            <KpiCard
              icon={<TrendingUp size={20} />}
              iconStyle="bg-green-500/15 text-green-400"
              label="Net Profit"
              value={formatINR(summary.netProfit)}
              sub={`Margin: ${summary.profitMargin ?? 0}% • Exp: ${formatINR(summary.totalExpenses)}`}
            />
          </div>

          {/* PIE CHARTS GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* 1. Pie Chart: Revenue, Expenses & Net Profit */}
            <ChartCard
              title="Profit & Expense Breakdown"
              subtitle={`Revenue ${formatINR(summary.totalRevenue)} • Profit Margin ${summary.profitMargin ?? 0}%`}
            >
              {(charts.financialSplit || []).length === 0 ? (
                <EmptyChartState text="No revenue or expense records for this period." />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.financialSplit}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        outerRadius={95}
                        label={({ name, percent }) => `${name} (${Math.round(percent * 100)}%)`}
                      >
                        {charts.financialSplit.map((_, idx) => (
                          <Cell key={idx} fill={FINANCE_COLORS[idx % FINANCE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatINR(value)}
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            {/* 2. Pie Chart: Trainers Coming & Status */}
            <ChartCard
              title="Trainers Coming & Status"
              subtitle={`${summary.activeTrainers ?? 0} Active trainers coming out of ${summary.totalTrainers ?? 0} total`}
            >
              {(charts.trainersByStatus || []).length === 0 ? (
                <EmptyChartState text="No trainers added yet. Add trainers in the Trainers tab." />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.trainersByStatus}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        outerRadius={95}
                        label={({ name, percent }) => `${name} (${Math.round(percent * 100)}%)`}
                      >
                        {charts.trainersByStatus.map((_, idx) => (
                          <Cell key={idx} fill={TRAINER_COLORS[idx % TRAINER_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            {/* 3. Pie Chart: Members by Plan */}
            <ChartCard
              title="Members by Membership Plan"
              subtitle={`+${summary.newMembersAdded ?? 0} new member(s) added this period`}
            >
              {(charts.membersByPlan || []).length === 0 ? (
                <EmptyChartState text="No members registered yet." />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.membersByPlan}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        outerRadius={95}
                        label={({ name, percent }) => `${name} (${Math.round(percent * 100)}%)`}
                      >
                        {charts.membersByPlan.map((_, idx) => (
                          <Cell key={idx} fill={PLAN_COLORS[idx % PLAN_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            {/* 4. Pie Chart: Revenue by Payment Method */}
            <ChartCard
              title="Revenue by Payment Mode"
              subtitle={`Total earned: ${formatINR(summary.totalRevenue)} across ${summary.transactionCount ?? 0} payment(s)`}
            >
              {(charts.revenueByMethod || []).length === 0 ? (
                <EmptyChartState text="No paid transactions recorded in this period." />
              ) : (
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.revenueByMethod}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="48%"
                        outerRadius={95}
                        label={({ name, percent }) => `${name} (${Math.round(percent * 100)}%)`}
                      >
                        {charts.revenueByMethod.map((_, idx) => (
                          <Cell key={idx} fill={METHOD_COLORS[idx % METHOD_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => formatINR(value)}
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '12px', color: '#fff' }}
                        itemStyle={{ color: '#fff' }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>
          </div>

          {/* LETTERHEAD PREVIEW BANNER + RECENTLY ADDED MEMBERS */}
          <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="p-3 bg-red-600/15 text-red-500 rounded-xl">
                <FileText size={22} />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  Official IronForge Gym Letterhead Report Ready
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Automatically includes gym letterhead header, GST/contact block, reference number, financial &amp; trainer tables, and authorized signatory footer.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadLetterheadPDF}
              className="shrink-0 bg-white text-black hover:bg-zinc-200 px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors"
            >
              <Download size={15} /> Download Official PDF
            </button>
          </div>

          {recentMembers.length > 0 && (
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
              <div className="p-5 border-b border-zinc-800">
                <h3 className="text-base font-bold text-white">
                  New Members Added ({recentMembers.length})
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-950 text-zinc-500 text-[10px] uppercase font-bold">
                    <tr>
                      <th className="px-5 py-3">Member</th>
                      <th className="px-5 py-3">Code</th>
                      <th className="px-5 py-3">Plan</th>
                      <th className="px-5 py-3">Fee Status</th>
                      <th className="px-5 py-3 text-right">Joined</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/50">
                    {recentMembers.map((m) => (
                      <tr key={m._id} className="hover:bg-zinc-800/30">
                        <td className="px-5 py-3 font-bold text-white">{m.name}</td>
                        <td className="px-5 py-3 text-xs font-mono text-zinc-500">{m.memberCode}</td>
                        <td className="px-5 py-3 text-xs text-zinc-300">{m.plan}</td>
                        <td className="px-5 py-3">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                              m.paymentStatus === 'Paid'
                                ? 'bg-green-500/15 text-green-400 border-green-500/30'
                                : 'bg-red-500/15 text-red-400 border-red-500/30'
                            }`}
                          >
                            {m.paymentStatus}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-zinc-500">
                          {m.createdAt ? new Date(m.createdAt).toLocaleDateString('en-IN') : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

const KpiCard = ({ icon, iconStyle, label, value, sub }) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
    <div className="flex items-center justify-between mb-3">
      <div className={`p-2.5 rounded-xl ${iconStyle}`}>{icon}</div>
      <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-500">{label}</span>
    </div>
    <p className="text-2xl font-black text-white">{value}</p>
    <p className="text-[11px] text-zinc-400 mt-1">{sub}</p>
  </div>
);

const ChartCard = ({ title, subtitle, children }) => (
  <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
    <div className="mb-4">
      <h3 className="text-base font-bold text-white">{title}</h3>
      <p className="text-xs text-zinc-500">{subtitle}</p>
    </div>
    {children}
  </div>
);

const EmptyChartState = ({ text }) => (
  <div className="h-64 flex items-center justify-center text-xs text-zinc-500 italic bg-zinc-950/60 rounded-xl border border-zinc-800/70">
    {text}
  </div>
);

export default AdminReportView;
