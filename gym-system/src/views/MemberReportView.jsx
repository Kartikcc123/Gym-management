import React, { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import {
  BarChart3, CalendarCheck, Utensils, Dumbbell, Activity,
  CheckCircle, XCircle, Loader2, Download, Printer, FileText
} from 'lucide-react';
import fitnessService from '../services/fitnessService';
import { drawGymLetterheadHeader, drawGymLetterheadFooter } from '../utils/gymLetterhead';

const formatShortDate = (dateKey) => {
  if (!dateKey) return '';
  return new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
};

const MemberReportView = () => {
  const [period, setPeriod] = useState('weekly'); // weekly | monthly
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadReport = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fitnessService.getMemberReport(period);
      setReport(data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load summary report.');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const summary = report?.summary || {};
  const profile = report?.profile || {};
  const breakdown = report?.dailyBreakdown || [];

  // =========================================================================
  // DOWNLOAD MEMBER REPORT ON OFFICIAL IRONFORGE GYM LETTERHEAD
  // =========================================================================
  const handleDownloadLetterheadPDF = () => {
    if (!report) return;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    const periodLabel = report.range
      ? `${formatShortDate(report.range.start)} - ${formatShortDate(report.range.end)} (${period === 'weekly' ? 'Weekly' : 'Monthly'} • ${report.range.totalDays} days)`
      : period.toUpperCase();

    const { refId, startY } = drawGymLetterheadHeader(doc, {
      reportTitle: 'MEMBER FITNESS & ATTENDANCE SUMMARY REPORT',
      periodLabel,
      refPrefix: 'IF-MEM',
    });

    let y = startY;

    // --- 1. MEMBER PROFILE INFO BAND ---
    doc.setFillColor(246, 247, 250);
    doc.setDrawColor(225, 227, 234);
    doc.roundedRect(14, y, pageWidth - 28, 18, 2, 2, 'FD');

    doc.setFontSize(8);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(110, 110, 120);
    doc.text('MEMBER NAME', 18, y + 6);
    doc.text('ACTIVE PLAN', 76, y + 6);
    doc.text('BODY METRICS', 118, y + 6);
    doc.text('FITNESS GOAL', 160, y + 6);

    doc.setFontSize(9.5);
    doc.setTextColor(20, 20, 25);
    doc.text(String(profile.name || 'Member').slice(0, 24), 18, y + 13);
    doc.text(`${profile.plan || 'None'} Plan`, 76, y + 13);
    const bodyText = `${profile.weight ? `${profile.weight} kg` : '--'}${profile.bmi ? ` • BMI ${profile.bmi}` : ''}`;
    doc.text(bodyText, 118, y + 13);
    doc.text(String(profile.goal || 'General Fitness').slice(0, 20), 160, y + 13);

    // --- 2. 4 KPI SUMMARY BOXES ---
    y += 24;
    const boxW = (pageWidth - 28 - 9) / 4;
    const kpis = [
      {
        label: 'ATTENDANCE',
        value: `${summary.attendanceRate ?? 0}%`,
        sub: `${summary.daysPresent ?? 0} Present / ${summary.daysAbsent ?? 0} Absent`,
        accent: [34, 197, 94],
      },
      {
        label: 'DIET ADHERENCE',
        value: `${summary.dietAdherenceRate ?? 0}%`,
        sub: `${summary.dietCompleted ?? 0}/${summary.dietExpected ?? 0} Meals Ticked`,
        accent: [220, 38, 38],
      },
      {
        label: 'WORKOUT SCORE',
        value: `${summary.workoutAdherenceRate ?? 0}%`,
        sub: `${summary.workoutsCompleted ?? 0}/${summary.workoutsExpected ?? 0} Exercises`,
        accent: [59, 130, 246],
      },
      {
        label: 'AVG NUTRITION',
        value: `${summary.avgCaloriesPerDay ?? 0} kcal`,
        sub: `Avg ${summary.avgProteinPerDay ?? 0}g Protein / day`,
        accent: [168, 85, 247],
      },
    ];

    kpis.forEach((kpi, idx) => {
      const bx = 14 + idx * (boxW + 3);
      doc.setFillColor(248, 249, 251);
      doc.setDrawColor(228, 230, 235);
      doc.roundedRect(bx, y, boxW, 23, 2, 2, 'FD');

      doc.setFillColor(...kpi.accent);
      doc.rect(bx, y, boxW, 1.8, 'F');

      doc.setFontSize(7);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(110, 110, 120);
      doc.text(kpi.label, bx + 3, y + 7);

      doc.setFontSize(12);
      doc.setTextColor(20, 20, 25);
      doc.text(kpi.value, bx + 3, y + 14.8);

      doc.setFontSize(6.8);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(120, 120, 130);
      doc.text(kpi.sub, bx + 3, y + 20);
    });

    // --- 3. DAILY BREAKDOWN TABLE ---
    y += 31;
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(20, 20, 25);
    doc.text('Daily Attendance, Diet & Workout Log', 14, y);
    y += 5;

    const drawTableHeader = (topY) => {
      doc.setFillColor(24, 24, 28);
      doc.rect(14, topY, pageWidth - 28, 7, 'F');
      doc.setFontSize(7.8);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('Date', 17, topY + 4.8);
      doc.text('Day', 42, topY + 4.8);
      doc.text('Attendance', 72, topY + 4.8);
      doc.text('Diet Ticked', 106, topY + 4.8);
      doc.text('Workout Split', 135, topY + 4.8);
      doc.text('Exercises', pageWidth - 17, topY + 4.8, { align: 'right' });
      return topY + 7;
    };

    y = drawTableHeader(y);

    breakdown.forEach((row, idx) => {
      if (y > pageHeight - 38) {
        drawGymLetterheadFooter(doc, refId, 'IronForge Head Coach & Admin');
        doc.addPage();
        // Continuation top bar
        doc.setFillColor(220, 38, 38);
        doc.rect(0, 0, pageWidth, 3, 'F');
        doc.setFontSize(9);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(40, 40, 48);
        doc.text(`IRONFORGE GYM & FITNESS — ${profile.name || 'Member'} (${period.toUpperCase()} REPORT CONT.)`, 14, 12);
        y = drawTableHeader(17);
      }

      if (idx % 2 === 0) {
        doc.setFillColor(248, 249, 251);
        doc.rect(14, y, pageWidth - 28, 6.6, 'F');
      }

      doc.setFontSize(8.2);
      doc.setFont(undefined, 'normal');
      doc.setTextColor(30, 30, 38);
      doc.text(formatShortDate(row.dateKey), 17, y + 4.6);
      doc.text(String(row.dayName || '').slice(0, 9), 42, y + 4.6);

      doc.setFont(undefined, 'bold');
      doc.setTextColor(row.isPresent ? 22 : 160, row.isPresent ? 140 : 60, row.isPresent ? 65 : 60);
      doc.text(row.isPresent ? 'Present' : 'Absent', 72, y + 4.6);

      doc.setFont(undefined, 'normal');
      doc.setTextColor(40, 40, 50);
      doc.text(`${row.dietDone}/${row.dietTotal}`, 106, y + 4.6);
      doc.text(String(row.workoutFocus || 'Rest Day').slice(0, 22), 135, y + 4.6);
      doc.text(`${row.workoutDone}/${row.workoutTotal}`, pageWidth - 17, y + 4.6, { align: 'right' });

      y += 6.6;
    });

    drawGymLetterheadFooter(doc, refId, 'IronForge Head Coach & Admin');

    const safeName = String(profile.name || 'Member').replace(/[^a-z0-9]+/gi, '_');
    doc.save(`IronForge_Member_Report_${safeName}_${period}_${new Date().toISOString().slice(0, 10)}.pdf`);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-in fade-in slide-in-from-bottom-4">
      {/* HEADER + WEEKLY / MONTHLY SWITCH + DOWNLOAD/PRINT */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-black italic uppercase text-white tracking-tight flex items-center gap-2">
            <BarChart3 className="text-red-600" size={28} />
            Summarize <span className="text-red-600">Report</span>
          </h2>
          <p className="text-sm text-zinc-400">
            {report?.range
              ? `${formatShortDate(report.range.start)} – ${formatShortDate(report.range.end)} (${report.range.totalDays} days)`
              : 'Complete attendance, diet, and workout performance summary.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex bg-zinc-900 border border-zinc-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setPeriod('weekly')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                period === 'weekly'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => setPeriod('monthly')}
              className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                period === 'monthly'
                  ? 'bg-red-600 text-white shadow'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Monthly
            </button>
          </div>

          <button
            type="button"
            disabled={!report}
            onClick={() => window.print()}
            className="bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-white px-3.5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors disabled:opacity-50"
          >
            <Printer size={15} /> Print
          </button>

          <button
            type="button"
            disabled={!report}
            onClick={handleDownloadLetterheadPDF}
            className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-900/25 transition-colors disabled:opacity-50"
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

      {loading ? (
        <div className="py-20 flex justify-center text-zinc-500 gap-2 items-center">
          <Loader2 className="animate-spin" /> Generating {period} report...
        </div>
      ) : (
        <>
          {/* SUMMARY CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <ReportMetricCard
              icon={<CalendarCheck size={20} />}
              color="text-green-400 bg-green-500/10"
              label="Attendance"
              value={`${summary.attendanceRate ?? 0}%`}
              sub={`${summary.daysPresent ?? 0} present • ${summary.daysAbsent ?? 0} missed`}
              progress={summary.attendanceRate ?? 0}
              barColor="bg-green-500"
            />
            <ReportMetricCard
              icon={<Utensils size={20} />}
              color="text-red-400 bg-red-500/10"
              label="Diet Adherence"
              value={`${summary.dietAdherenceRate ?? 0}%`}
              sub={`${summary.dietCompleted ?? 0}/${summary.dietExpected ?? 0} meals • ~${summary.avgCaloriesPerDay ?? 0} kcal/d`}
              progress={summary.dietAdherenceRate ?? 0}
              barColor="bg-red-500"
            />
            <ReportMetricCard
              icon={<Dumbbell size={20} />}
              color="text-blue-400 bg-blue-500/10"
              label="Workout Progress"
              value={`${summary.workoutAdherenceRate ?? 0}%`}
              sub={`${summary.workoutsCompleted ?? 0}/${summary.workoutsExpected ?? 0} exercises • ${summary.activeWorkoutDays ?? 0} days`}
              progress={summary.workoutAdherenceRate ?? 0}
              barColor="bg-blue-500"
            />
            <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <div className="p-2.5 rounded-xl bg-purple-500/10 text-purple-400">
                  <Activity size={20} />
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300">
                  {profile.plan} Plan
                </span>
              </div>
              <div>
                <p className="text-xs font-bold uppercase text-zinc-500">Body Snapshot</p>
                <p className="text-2xl font-black text-white mt-0.5">
                  {profile.weight ? `${profile.weight} kg` : '-- kg'}
                  {profile.bmi ? <span className="text-xs font-bold text-zinc-400 ml-2">BMI {profile.bmi}</span> : null}
                </p>
                <p className="text-[11px] text-zinc-500 mt-1 truncate">
                  Goal: {profile.goal || 'General Fitness'} • Avg {summary.avgProteinPerDay ?? 0}g P/day
                </p>
              </div>
            </div>
          </div>

          {/* LETTERHEAD DOWNLOAD BANNER */}
          <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 bg-red-600/15 text-red-500 rounded-xl">
                <FileText size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  Official IronForge Gym Letterhead Report
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Download or print your {period} attendance, diet, and workout performance report on official gym letterhead.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleDownloadLetterheadPDF}
              className="shrink-0 bg-white text-black hover:bg-zinc-200 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors"
            >
              <Download size={14} /> Download PDF
            </button>
          </div>

          {/* DAY-BY-DAY BREAKDOWN */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-zinc-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Daily Breakdown</h3>
                <p className="text-xs text-zinc-500">
                  Attendance, ticked diet meals, and workout progress for each day.
                </p>
              </div>
              <span className="text-xs font-bold uppercase text-zinc-500">
                {period === 'weekly' ? 'Last 7 Days' : 'Month to Date'}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-zinc-950 text-zinc-500 text-[10px] uppercase font-bold">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Attendance</th>
                    <th className="px-5 py-3.5">Diet Ticked</th>
                    <th className="px-5 py-3.5">Workout Split</th>
                    <th className="px-5 py-3.5 text-right">Exercises Done</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/50 text-sm">
                  {breakdown.map((row) => {
                    const dietPct = row.dietTotal > 0 ? Math.round((row.dietDone / row.dietTotal) * 100) : 0;
                    const workoutPct =
                      row.workoutTotal > 0 ? Math.round((row.workoutDone / row.workoutTotal) * 100) : 0;
                    return (
                      <tr key={row.dateKey} className="hover:bg-zinc-800/30 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-white">{formatShortDate(row.dateKey)}</div>
                          <div className="text-[11px] text-zinc-500">{row.dayName}</div>
                        </td>
                        <td className="px-5 py-3.5">
                          {row.isPresent ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-green-400 bg-green-500/10 border border-green-500/25 px-2.5 py-1 rounded-full">
                              <CheckCircle size={12} /> Present
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-500 bg-zinc-800/70 px-2.5 py-1 rounded-full">
                              <XCircle size={12} /> Absent
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                              <div className="h-full bg-red-500 rounded-full" style={{ width: `${dietPct}%` }} />
                            </div>
                            <span className="text-xs font-mono text-zinc-300">
                              {row.dietDone}/{row.dietTotal}
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs font-medium text-zinc-300">
                          {row.workoutFocus}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                              <div className="h-full bg-blue-500 rounded-full" style={{ width: `${workoutPct}%` }} />
                            </div>
                            <span className="text-xs font-mono text-zinc-300">
                              {row.workoutDone}/{row.workoutTotal}
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const ReportMetricCard = ({ icon, color, label, value, sub, progress, barColor }) => (
  <div className="bg-zinc-900/70 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-between">
    <div className="flex items-center justify-between mb-3">
      <div className={`p-2.5 rounded-xl ${color}`}>{icon}</div>
      <span className="text-2xl font-black text-white">{value}</span>
    </div>
    <div>
      <p className="text-xs font-bold uppercase text-zinc-500">{label}</p>
      <p className="text-[11px] text-zinc-400 mt-1">{sub}</p>
      <div className="h-1.5 bg-zinc-800 rounded-full overflow-hidden mt-3">
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${Math.min(progress, 100)}%` }} />
      </div>
    </div>
  </div>
);

export default MemberReportView;
