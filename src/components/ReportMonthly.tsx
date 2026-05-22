import React, { useState } from 'react';
import { Calendar, BarChart3, TrendingUp, HelpCircle, Award, PieChart, Info, Percent, Download, FileSpreadsheet, FileText, AlertCircle, CheckCircle2 } from 'lucide-react';
import { COMPANIES, DELAY_STATUSES } from '../data';
import { Company, FilterState, DocumentItem } from '../types';
import { enrichDocumentForDate } from '../utils/documentHelper';
import { downloadMonthlyExcel, downloadMonthlyPDF } from '../utils/reportDownloader';

interface ReportMonthlyProps {
  filters: FilterState;
  allDocs: DocumentItem[];
}

export default function ReportMonthly({ filters, allDocs }: ReportMonthlyProps) {
  const [selectedMonthStr, setSelectedMonthStr] = useState<string>('2026-05'); // Mei 2026 default
  const [hoveredLineIndex, setHoveredLineIndex] = useState<number | null>(null);
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);

  const monthsList: { value: string; label: string; isDynamic?: boolean; periodKey?: string }[] = [
    { value: '2026-05', label: 'Mei 2026 (Siklus Berjalan)', isDynamic: true },
    { value: '2026-06', label: 'Juni 2026 (Siklus Berikutnya)', isDynamic: true },
    { value: '2026-07', label: 'Juli 2026 (Siklus Berikutnya)', isDynamic: true },
    { value: '2026-08', label: 'Agustus 2026 (Siklus Berikutnya)', isDynamic: true },
    { value: '2026-09', label: 'September 2026 (Siklus Berikutnya)', isDynamic: true },
    { value: '2026-10', label: 'Oktober 2026 (Siklus Berikutnya)', isDynamic: true },
    { value: '2026-11', label: 'November 2026 (Siklus Berikutnya)', isDynamic: true },
    { value: '2026-12', label: 'Desember 2026 (Siklus Berikutnya)', isDynamic: true }
  ];

  // Fetch or compile data for selected month
  const getMonthMetrics = () => {
    const sel = monthsList.find(m => m.value === selectedMonthStr) || monthsList[0];

    if (sel.isDynamic) {
      // Compile MTD dynamically for selected month
      return COMPANIES.map(c => {
        const currentMonthPrefix = selectedMonthStr;
        const isCurrentMonth = selectedMonthStr === filters.startDate.substring(0, 7);
        let lastDay = 31;
        if (selectedMonthStr === '2026-02') lastDay = 28;
        else if (['2026-04', '2026-06', '2026-09', '2026-11'].includes(selectedMonthStr)) lastDay = 30;
        
        if (isCurrentMonth) {
          lastDay = parseInt(filters.startDate.substring(8, 10));
        }
        
        let mtdNewCount = 0;
        let mtdPendingCount = 0;
        
        for (let d = 1; d <= lastDay; d++) {
          const dayStr = `${currentMonthPrefix}-${String(d).padStart(2, '0')}`;
          
          const compDocsOnDay = allDocs
            .filter(doc => doc.companyId === c.id && doc.date.startsWith(currentMonthPrefix) && doc.date <= dayStr);
          
          // Count newly created docs that were 'New' on day d
          const newsOnDay = compDocsOnDay.filter(doc => {
            if (doc.date !== dayStr) return false;
            const enrichedOnDay = enrichDocumentForDate(doc, dayStr);
            return enrichedOnDay.category === 'New';
          }).length;
          
          mtdNewCount += newsOnDay;
          
          // Count pending docs as of day d
          const pendingOnDay = compDocsOnDay.filter(doc => {
            const enrichedOnDay = enrichDocumentForDate(doc, dayStr);
            return enrichedOnDay.category === 'Pending';
          }).length;
          
          mtdPendingCount += pendingOnDay;
        }
        
        return {
          companyId: c.id,
          name: c.name,
          newCount: mtdNewCount,
          trbInvCount: mtdPendingCount,
          total: mtdNewCount + mtdPendingCount
        };
      });
    } else {
      // Retrieve from company's MTD history
      return COMPANIES.map(c => {
        const h = c.mtdHistory.find(item => item.period === sel.periodKey) || { newCount: 0, trbInvCount: 0 };
        return {
          companyId: c.id,
          name: c.name,
          newCount: h.newCount,
          trbInvCount: h.trbInvCount,
          total: h.newCount + h.trbInvCount
        };
      });
    }
  };

  const monthData = getMonthMetrics();

  // Calculations
  const grandTotal = monthData.reduce((acc, curr) => acc + curr.total, 0);
  const totalNews = monthData.reduce((acc, curr) => acc + curr.newCount, 0);
  const totalTrbInv = monthData.reduce((acc, curr) => acc + curr.trbInvCount, 0);

  // Sorting for leaderboards
  const sortedByVolume = [...monthData].sort((a, b) => b.total - a.total);
  const topCompany = sortedByVolume[0] ? sortedByVolume[0].name : 'N/A';

  // SVG Chart Dimensions
  const maxVal = Math.max(...monthData.map(d => Math.max(d.newCount, d.trbInvCount, 15)));
  const chartHeight = 220;
  const chartWidth = 540;
  const paddingY = 30;
  const paddingX = 45;

  // Render SVG Stacked Bar dimensions
  const getBarCoordinates = (index: number) => {
    const barWidths = 40;
    const xStep = (chartWidth - paddingX * 2) / monthData.length;
    const x = paddingX + index * xStep + (xStep - barWidths) / 2;
    return { x, barWidths };
  };

  // 1. Group documents by Date (X-Axis for Trend Chart)
  const getDatesInMonth = (monthStr: string) => {
    const dates: string[] = [];
    const isCurrentMonth = monthStr === filters.startDate.substring(0, 7);
    
    // Determine last day of month to construct the grid
    let lastDayNum = 31;
    if (monthStr === '2026-02') lastDayNum = 28;
    else if (['2026-04', '2026-06', '2026-09', '2026-11'].includes(monthStr)) lastDayNum = 30;
    
    // For ongoing dynamic month, cap at the reference startDate day
    if (isCurrentMonth) {
      lastDayNum = parseInt(filters.startDate.substring(8, 10));
    }
    
    for (let d = 1; d <= lastDayNum; d++) {
      dates.push(`${monthStr}-${String(d).padStart(2, '0')}`);
    }
    return dates;
  };

  const monthDates = getDatesInMonth(selectedMonthStr);

  const dailyTrendData = monthDates.map((date, index) => {
    const dayNum = index + 1;
    // Check if we have actual documents for this month
    const hasDetailedDocs = allDocs.some(d => d.date.startsWith(selectedMonthStr));

    if (hasDetailedDocs) {
      // Real detailed data specifically to selected PT / doc types filters
      const dayNewDocs = allDocs
        .filter(d => d.companyId === (filters.companyId === 'ALL' ? d.companyId : filters.companyId) && d.date === date && (filters.docType === 'ALL' || d.type === filters.docType))
        .map(d => enrichDocumentForDate(d, date))
        .filter(d => d.category === 'New');
      
      const dayPendingDocs = allDocs
        .filter(d => {
          if (d.date > date) return false;
          if (filters.companyId !== 'ALL' && d.companyId !== filters.companyId) return false;
          if (filters.docType !== 'ALL' && d.type !== filters.docType) return false;
          return true;
        })
        .map(d => enrichDocumentForDate(d, date))
        .filter(d => d.category === 'Pending');

      return {
        date,
        label: dayNum.toString(),
        newCount: dayNewDocs.length,
        pendingCount: dayPendingDocs.length,
        total: dayNewDocs.length + dayPendingDocs.length,
        isSimulated: false
      };
    } else {
      // Historical archive month aggregate distribution
      // Create a nice natural loading wave across days so chart is beautifully rendered
      const dayFactor = 1 + 0.35 * Math.sin(dayNum / 2) + 0.22 * Math.cos(dayNum / 3.5);
      const baseNew = totalNews / monthDates.length;
      const basePending = totalTrbInv / monthDates.length;

      const simulatedNew = totalNews > 0 ? Math.max(1, Math.round(baseNew * dayFactor * 10) / 10) : 0;
      const simulatedPending = totalTrbInv > 0 ? Math.max(1, Math.round(basePending * dayFactor * 10) / 10) : 0;

      return {
        date,
        label: dayNum.toString(),
        newCount: Math.round(simulatedNew),
        pendingCount: Math.round(simulatedPending),
        total: Math.round(simulatedNew) + Math.round(simulatedPending),
        isSimulated: true
      };
    }
  });

  // Find precise indices to show on trend chart x-axis without overlap
  const shownTrendLabelIndices = React.useMemo(() => {
    const N = dailyTrendData.length;
    if (N === 0) return new Set<number>();
    if (N <= 10) {
      return new Set(Array.from({ length: N }, (_, i) => i));
    }
    const indices: number[] = [0];
    const step = N > 20 ? 5 : 3;
    for (let i = step; i < N - 1; i += step) {
      if (N - 1 - i >= 3) {
        indices.push(i);
      }
    }
    indices.push(N - 1);
    return new Set(indices);
  }, [dailyTrendData]);

  // Trend Chart Calculations and Coordinates
  const maxDayValue = Math.max(...dailyTrendData.map(d => Math.max(d.newCount, d.pendingCount, 4)));
  const trendChartHeight = 220;
  const trendChartWidth = 540;
  const tPaddingY = 30;
  const tPaddingX = 45;

  const getTrendCoordinates = (index: number, value: number) => {
    if (dailyTrendData.length === 0) return { x: 0, y: 0 };
    const xStep = (trendChartWidth - tPaddingX * 2) / Math.max(1, dailyTrendData.length - 1);
    const x = tPaddingX + index * xStep;
    const scaleY = (trendChartHeight - tPaddingY * 2) / maxDayValue;
    const y = trendChartHeight - tPaddingY - value * scaleY;
    return { x, y };
  };

  const getLinePath = (dataKey: 'newCount' | 'pendingCount') => {
    if (dailyTrendData.length === 0) return '';
    return dailyTrendData.reduce((path, d, index) => {
      const { x, y } = getTrendCoordinates(index, d[dataKey]);
      return path + (index === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
    }, '');
  };

  const getAreaPath = (dataKey: 'newCount' | 'pendingCount') => {
    if (dailyTrendData.length === 0) return '';
    const points = dailyTrendData.map((d, index) => getTrendCoordinates(index, d[dataKey]));
    const firstPoint = points[0];
    const lastPoint = points[points.length - 1];
    
    let path = `M ${firstPoint.x} ${trendChartHeight - tPaddingY}`;
    points.forEach(point => {
      path += ` L ${point.x} ${point.y}`;
    });
    path += ` L ${lastPoint.x} ${trendChartHeight - tPaddingY} Z`;
    return path;
  };

  // Compile individual filter-compliant documents list for the manifest audit
  const getMonthlyDocs = () => {
    const isCurrentMonth = selectedMonthStr === filters.startDate.substring(0, 7);
    return allDocs
      .filter(doc => {
        if (!doc.date.startsWith(selectedMonthStr)) return false;
        if (isCurrentMonth && doc.date > filters.startDate) return false;
        if (filters.companyId !== 'ALL' && doc.companyId !== filters.companyId) return false;
        if (filters.docType !== 'ALL' && doc.type !== filters.docType) return false;
        if (filters.search.trim() !== '') {
          const term = filters.search.toLowerCase();
          if (!doc.id.toLowerCase().includes(term)) return false;
        }
        return true;
      })
      .map(doc => {
        const evalDate = isCurrentMonth ? filters.startDate : doc.date;
        return enrichDocumentForDate(doc, evalDate);
      })
      .filter(enriched => {
        // Temukan yang pending saja
        return enriched.category === 'Pending';
      });
  };

  const monthlyDocs = getMonthlyDocs();

  const handleDownloadExcel = () => {
    const monthlyDocsRaw = allDocs.filter(d => d.date.substring(0, 7) === selectedMonthStr);
    const companySummary = monthData.map(item => ({
      name: item.name,
      totalDocs: item.total,
      newCount: item.newCount,
      pendingCount: item.trbInvCount,
      percent: item.total > 0 && grandTotal > 0 ? Math.round((item.total / grandTotal) * 100) : 0
    }));
    const stats = {
      total: grandTotal,
      newCount: totalNews,
      pendingCount: totalTrbInv,
      period: monthsList.find(m => m.value === selectedMonthStr)?.label || selectedMonthStr
    };
    downloadMonthlyExcel(monthlyDocsRaw, companySummary, stats);
  };

  const handleDownloadPDF = () => {
    const monthlyDocsRaw = allDocs.filter(d => d.date.substring(0, 7) === selectedMonthStr);
    const companySummary = monthData.map(item => ({
      name: item.name,
      totalDocs: item.total,
      newCount: item.newCount,
      pendingCount: item.trbInvCount,
      percent: item.total > 0 && grandTotal > 0 ? Math.round((item.total / grandTotal) * 100) : 0
    }));
    const stats = {
      total: grandTotal,
      newCount: totalNews,
      pendingCount: totalTrbInv,
      period: monthsList.find(m => m.value === selectedMonthStr)?.label || selectedMonthStr
    };
    downloadMonthlyPDF(monthlyDocsRaw, companySummary, stats);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Selector row & explanation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 rounded-2xl flex flex-col lg:flex-row justify-between items-stretch lg:items-center gap-4 shadow-xs">
        <div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span>Fokus Bulanan &amp; Arsip MTD</span>
          </h3>
          <p className="text-xs text-slate-400">Pilih rentang bulan untuk memanggil arsip Month-To-Date historis</p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          {/* Month selector dropdown */}
          <div className="relative">
            <select
              value={selectedMonthStr}
              onChange={(e) => setSelectedMonthStr(e.target.value)}
              className="w-full sm:w-64 px-3.5 py-2 text-xs font-bold bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-slate-750 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-sm appearance-none pr-8"
            >
              {monthsList.map(m => (
                <option key={m.value} value={m.value} className="text-slate-800 dark:text-slate-200 font-semibold">
                  {m.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2.5 text-slate-400">
              <svg className="fill-current h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
              </svg>
            </div>
          </div>

          {/* Export Actions */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadExcel}
              className="flex-1 sm:flex-initial flex items-center justify-center space-x-1 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/30 dark:hover:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border border-emerald-200/60 dark:border-emerald-900/40 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
              title="Unduh laporan bulanan format Excel (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Unduh Excel</span>
            </button>
            <button
              onClick={handleDownloadPDF}
              className="flex-1 sm:flex-initial flex items-center justify-center space-x-1 px-3.5 py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm"
              title="Unduh laporan bulanan format PDF"
            >
              <FileText className="w-4 h-4" />
              <span>Unduh PDF</span>
            </button>
          </div>
        </div>
      </div>

      {/* Monthly KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Month Record */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Total Transaksi Bulanan</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-extrabold text-slate-850 dark:text-slate-100 font-mono">{grandTotal}</span>
            <span className="text-xs text-sky-500 font-bold">Dokumen</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-2">Kumulatif seluruh anak perusahaan</div>
        </div>

        {/* Total New Month Record */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Akumulasi New (Dibuat)</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-extrabold text-emerald-600 font-mono">{totalNews}</span>
            <span className="text-xs text-slate-400 font-bold">unit</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-2">Dibuat langsung &amp; terkirim</div>
        </div>

        {/* Total Processed TRB/INV */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-4 rounded-xl shadow-xs">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">Akumulasi Tertunda (Pending)</span>
          <div className="flex items-baseline space-x-2 mt-1">
            <span className="text-2xl font-extrabold text-amber-500 font-mono">{totalTrbInv}</span>
            <span className="text-[10px] text-slate-400 font-bold">unit</span>
          </div>
          <div className="text-[10px] text-slate-400 mt-2">Penjumlahan hari demi hari sebelumnya</div>
        </div>

        {/* Top Performer */}
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-4 rounded-xl text-white shadow-xs relative overflow-hidden">
          <Award className="absolute right-2 bottom-2 w-14 h-14 text-indigo-500/20 pointer-events-none" />
          <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-widest block">PT Volume Tertinggi</span>
          <div className="text-lg font-black tracking-tight mt-1 truncate">{topCompany}</div>
          <div className="text-[10px] text-indigo-200/80 mt-2">Kontribusi proses logistik dominan</div>
        </div>
      </div>

      {/* Main Charts & Rankings Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart A: Monthly stacked bar comparisons across companies */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 rounded-2xl lg:col-span-2 shadow-xs">
          <div className="mb-4">
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center space-x-2">
              <BarChart3 className="w-4.5 h-4.5 text-indigo-500" />
              <span>Komparasi Volume MTD Perusahaan ({monthsList.find(m => m.value === selectedMonthStr)?.label.split(' (')[0]})</span>
            </h4>
            <p className="text-xs text-slate-400">Analisis komparatif New vs TRB/INV yang diserap masing-masing PT</p>
          </div>

          <div className="relative">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full">
              {/* Grid backgrounds */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const val = Math.round(maxVal * ratio);
                const y = paddingY + (4 - i) * ((chartHeight - paddingY * 2) / 4);
                return (
                  <g key={i}>
                    <line 
                      x1={paddingX} 
                      y1={y} 
                      x2={chartWidth - paddingX} 
                      y2={y} 
                      stroke="#f1f5f9" 
                      className="dark:stroke-slate-800"
                      strokeWidth="1" 
                    />
                    <text 
                      x={paddingX - 8} 
                      y={y + 3} 
                      textAnchor="end" 
                      className="text-[8px] fill-slate-400 dark:fill-slate-650 font-semibold font-mono"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Draw Bar pillars for each company */}
              {monthData.map((d, index) => {
                const { x, barWidths } = getBarCoordinates(index);
                const scaleY = (chartHeight - paddingY * 2) / maxVal;
                
                // New Bar heights
                const newBarH = d.newCount * scaleY;
                const newBarY = chartHeight - paddingY - newBarH;

                // TRB/INV Bar heights
                const trbBarH = d.trbInvCount * scaleY;
                const trbBarY = chartHeight - paddingY - trbBarH;

                return (
                  <g key={d.companyId} className="group cursor-pointer" onMouseEnter={() => setHoveredBarIndex(index)} onMouseLeave={() => setHoveredBarIndex(null)}>
                    {/* Background hover indicator */}
                    <rect 
                      x={x - 4} 
                      y={paddingY} 
                      width={barWidths + 8} 
                      height={chartHeight - paddingY * 2} 
                      fill="transparent" 
                      className="group-hover:fill-slate-50/50 dark:group-hover:fill-slate-800/10 transition-colors rounded"
                    />

                    {/* Stacked Pillar A: Dibuat (New) placed on its left equivalent */}
                    <rect 
                      x={x} 
                      y={newBarY} 
                      width={barWidths / 2.2} 
                      height={Math.max(2, newBarH)} 
                      fill="#10b981" 
                      rx={2}
                      className="transition-all duration-300 shadow-sm"
                    />

                    {/* Stacked Pillar B: TRB/INV placed on right */}
                    <rect 
                      x={x + barWidths / 1.9} 
                      y={trbBarY} 
                      width={barWidths / 2.2} 
                      height={Math.max(2, trbBarH)} 
                      fill="#6366f1" 
                      rx={2}
                      className="transition-all duration-300 shadow-sm"
                    />

                    {/* Company short name label bottom */}
                    <text 
                      x={x + barWidths / 2} 
                      y={chartHeight - 12} 
                      textAnchor="middle" 
                      className="text-[8px] fill-slate-500 dark:fill-slate-400 font-bold"
                    >
                      {d.name.replace('PT. ', '')}
                    </text>

                    {/* Simple on-pillar values on hover */}
                    {hoveredBarIndex === index && (
                      <g>
                        <rect 
                          x={x - 20} 
                          y={Math.min(newBarY, trbBarY) - 35} 
                          width={75} 
                          height={28} 
                          rx={4} 
                          fill="#0f172a" 
                        />
                        <text 
                          x={x + 17.5} 
                          y={Math.min(newBarY, trbBarY) - 17} 
                          textAnchor="middle" 
                          fill="white" 
                          className="text-[8px] font-bold"
                        >
                          N: {d.newCount} | T: {d.trbInvCount}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Legend indicators */}
            <div className="flex justify-center space-x-6 mt-4 text-[10px] font-semibold">
              <div className="flex items-center space-x-1 text-emerald-600">
                <span className="w-3 h-3 rounded bg-emerald-500 block"></span>
                <span>Dokumen Dibuat (New)</span>
              </div>
              <div className="flex items-center space-x-1 text-indigo-650 dark:text-indigo-400">
                <span className="w-3 h-3 rounded bg-indigo-500 block"></span>
                <span>Diserap Warehouse (TRB / INV)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Company leaderboard / ranking breakdown */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 rounded-2xl flex flex-col justify-between shadow-xs">
          <div>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center space-x-1.5 mb-3">
              <PieChart className="w-4 h-4 text-indigo-500" />
              <span>Volume Loading Share</span>
            </h4>
            
            <div className="space-y-3 max-h-[220px] overflow-y-auto pr-1">
              {sortedByVolume.map((item, index) => {
                const sharePercent = grandTotal > 0 ? Math.round((item.total / grandTotal) * 100) : 0;
                
                return (
                  <div key={item.companyId} className="flex items-center justify-between text-xs py-1.5 border-b border-slate-50 dark:border-slate-850">
                    <div className="flex items-center space-x-2">
                      <span className="w-5 h-5 rounded-md bg-indigo-50 dark:bg-indigo-950 text-indigo-650 dark:text-indigo-400 flex items-center justify-center font-bold text-[10px]">
                        {index + 1}
                      </span>
                      <span className="font-bold text-slate-700 dark:text-slate-350">{item.name}</span>
                    </div>

                    <div className="flex items-center space-x-3 text-right">
                      <span className="font-mono text-slate-500 text-[10px]">{item.total} unit</span>
                      <span className="px-1.5 py-0.5 rounded bg-slate-105 dark:bg-slate-800 font-bold font-mono text-[10px] text-indigo-650 dark:text-indigo-400">
                        {sharePercent}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-slate-800/60 bg-indigo-50/30 dark:bg-slate-950 p-3 rounded-xl flex items-start space-x-2">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <p className="text-[10px] text-slate-500 leading-normal">
              Informasi loading share merepresentasikan tingkat kesibukan administratif masing-masing anak perusahaan terhadap muat total logistik rilis harian.
            </p>
          </div>
        </div>
      </div>

      {/* NEW: Tren Pengiriman Bulanan daily line trend chart (Requested by user) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 rounded-2xl hover:shadow-xs transition-all duration-300 shadow-xs">
        <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 uppercase tracking-widest flex items-center space-x-1.5">
              <TrendingUp className="w-4.5 h-4.5 text-emerald-500" />
              <span>Tren Pengiriman Bulanan (New vs pending)</span>
            </h4>
            <p className="text-xs text-slate-400 font-medium">Hubungan fluktuasi harian antara transaksi dibuat baru vs tertunda untuk periode {monthsList.find(m => m.value === selectedMonthStr)?.label.split(' (')[0]}</p>
          </div>

          {dailyTrendData[0]?.isSimulated && (
            <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/20 text-amber-750 dark:text-amber-350 border border-amber-100 dark:border-amber-900/60 text-[10px] font-bold select-none shadow-xs">
              Distribusi Historis MTD
            </span>
          )}
        </div>

        {dailyTrendData.length > 0 ? (
          <div className="relative">
            <svg viewBox={`0 0 ${trendChartWidth} ${trendChartHeight}`} className="w-full">
              {/* Defs block for background gradients */}
              <defs>
                <linearGradient id="mGradNew" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="mGradPending" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f97316" stopOpacity="0.2" />
                  <stop offset="100%" stopColor="#f97316" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              {/* Horizontal grid guide lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const val = Math.round(maxDayValue * ratio);
                const y = tPaddingY + (4 - i) * ((trendChartHeight - tPaddingY * 2) / 4);
                return (
                  <g key={i}>
                    <line 
                      x1={tPaddingX} 
                      y1={y} 
                      x2={trendChartWidth - tPaddingX} 
                      y2={y} 
                      stroke="#f1f5f9" 
                      className="dark:stroke-slate-800"
                      strokeWidth="1" 
                      strokeDasharray="4,4"
                    />
                    <text 
                      x={tPaddingX - 10} 
                      y={y + 3} 
                      textAnchor="end" 
                      className="text-[9px] fill-slate-405 dark:fill-slate-600 font-mono font-semibold"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {/* Vertical daily guides for better structural visibility */}
              {dailyTrendData.map((d, index) => {
                const shouldShowLabel = shownTrendLabelIndices.has(index);
                const { x } = getTrendCoordinates(index, d.newCount);

                return (
                  <g key={index}>
                    {shouldShowLabel && (
                      <>
                        <line 
                          x1={x} 
                          y1={tPaddingY} 
                          x2={x} 
                          y2={trendChartHeight - tPaddingY} 
                          stroke="#f1f5f9" 
                          className="dark:stroke-slate-800 opacity-60"
                          strokeWidth="1"
                        />
                        <text 
                          x={x} 
                          y={trendChartHeight - 12} 
                          textAnchor="middle" 
                          className="text-[8px] fill-slate-405 dark:fill-slate-500 font-mono font-bold"
                        >
                          Tgl {d.label}
                        </text>
                      </>
                    )}
                  </g>
                );
              })}

              {/* Area Underlines */}
              <path d={getAreaPath('newCount')} fill="url(#mGradNew)" className="transition-all duration-300" />
              <path d={getAreaPath('pendingCount')} fill="url(#mGradPending)" className="transition-all duration-300" />

              {/* Continuous Trendlines */}
              <path 
                d={getLinePath('newCount')} 
                fill="none" 
                stroke="#10b981" 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                className="transition-all duration-300"
              />
              <path 
                d={getLinePath('pendingCount')} 
                fill="none" 
                stroke="#f97316" 
                strokeWidth="2.5" 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                className="transition-all duration-300"
              />

              {/* Interactive Hover Markers & Tooltips */}
              {dailyTrendData.map((d, index) => {
                const coordNew = getTrendCoordinates(index, d.newCount);
                const coordPending = getTrendCoordinates(index, d.pendingCount);
                const isHovered = hoveredLineIndex === index;

                return (
                  <g key={index} onMouseEnter={() => setHoveredLineIndex(index)} onMouseLeave={() => setHoveredLineIndex(null)}>
                    {/* Wider transparent interaction hotspots */}
                    <rect 
                      x={coordNew.x - 8} 
                      y={tPaddingY} 
                      width={16} 
                      height={trendChartHeight - tPaddingY * 2} 
                      fill="transparent" 
                      className="cursor-pointer"
                    />

                    {/* Circular marker pins */}
                    <circle 
                      cx={coordNew.x} 
                      cy={coordNew.y} 
                      r={isHovered ? 4.5 : 2.5} 
                      fill="#10b981" 
                      stroke="white" 
                      strokeWidth={1.5} 
                    />
                    <circle 
                      cx={coordPending.x} 
                      cy={coordPending.y} 
                      r={isHovered ? 4.5 : 2.5} 
                      fill="#f97316" 
                      stroke="white" 
                      strokeWidth={1.5} 
                    />

                    {/* Highly detailed responsive absolute tooltip inside safe SVG box */}
                    {isHovered && (
                      <g className="pointer-events-none">
                        <rect 
                          x={coordNew.x > trendChartWidth / 2 ? coordNew.x - 110 : coordNew.x + 8} 
                          y={tPaddingY + 5} 
                          width={105} 
                          height={46} 
                          rx={8} 
                          fill="#0f172a" 
                          opacity="0.96" 
                          className="shadow"
                        />
                        <text 
                          x={coordNew.x > trendChartWidth / 2 ? coordNew.x - 102 : coordNew.x + 16} 
                          y={tPaddingY + 17} 
                          fill="white" 
                          className="text-[9px] font-extrabold"
                        >
                          Tanggal: {d.date.split('-').reverse().join('/')}
                        </text>
                        <text 
                          x={coordNew.x > trendChartWidth / 2 ? coordNew.x - 102 : coordNew.x + 16} 
                          y={tPaddingY + 29} 
                          fill="#34d399" 
                          className="text-[8px] font-bold"
                        >
                          • Dibuat (New): {d.newCount} unit
                        </text>
                        <text 
                          x={coordNew.x > trendChartWidth / 2 ? coordNew.x - 102 : coordNew.x + 16} 
                          y={tPaddingY + 39} 
                          fill="#fb923c" 
                          className="text-[8px] font-bold"
                        >
                          • Tertunda (Pend): {d.pendingCount} unit
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Custom Legend layout */}
            <div className="flex justify-center space-x-6 mt-2 text-[10px] font-bold">
              <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-450">
                <span className="w-2.5 h-0.5 bg-emerald-500 block"></span>
                <span>Dibuat Baru (New)</span>
              </div>
              <div className="flex items-center space-x-1.5 text-orange-600 dark:text-orange-450">
                <span className="w-2.5 h-0.5 bg-orange-500 block"></span>
                <span>Tertunda (Pending)</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-10 italic text-slate-400">Tidak ada pencatatan tren rilis untuk bulan seleksi ini</div>
        )}
      </div>

      {/* NEW: Manifest Audit Transaksi Bulanan table block (Requested by user) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 p-5 rounded-2xl shadow-xs">
        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 mb-3.5 uppercase tracking-wider flex flex-col sm:flex-row justify-between items-start sm:items-center gap-1">
          <span>Manifest Audit Transaksi Bulanan ({monthlyDocs.length} Temuan)</span>
          <span className="text-[10px] text-slate-450 font-bold tracking-widest uppercase normal-case">
            Periode: {monthsList.find(m => m.value === selectedMonthStr)?.label.split(' (')[0]}
          </span>
        </h4>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800/50 text-slate-500 font-bold bg-slate-50 dark:bg-slate-950">
                <th className="p-2.5">No ID Dokumen</th>
                <th className="p-2.5">NAMA PT</th>
                <th className="p-2.5">Tanggal Post</th>
                <th className="p-2.5">Kategori</th>
                <th className="p-2.5">Tipe</th>
                <th className="p-2.5">Status Tunda</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-850">
              {monthlyDocs.length > 0 ? (
                monthlyDocs.slice(0, 15).map((doc, dIdx) => {
                  const cmp = COMPANIES.find(c => c.id === doc.companyId)?.name || doc.companyId;
                  const delStatus = DELAY_STATUSES[doc.delayStatus as keyof typeof DELAY_STATUSES] || { label: 'Normal / On Time', color: 'bg-emerald-500', text: 'text-emerald-700' };

                  return (
                    <tr key={`${doc.id}-${dIdx}`} className="hover:bg-slate-50 dark:hover:bg-slate-850/60 transition-colors">
                      <td className="p-2.5 font-bold font-mono text-slate-700 dark:text-slate-300">{doc.id}</td>
                      <td className="p-2.5 text-slate-600 dark:text-slate-400 font-semibold">{cmp}</td>
                      <td className="p-2.5 font-mono text-slate-500">{doc.date}</td>
                      <td className="p-2.5">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                          doc.category === 'New' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-300 dark:border-emerald-900/60' 
                            : 'bg-orange-50 text-orange-700 border border-orange-100 dark:bg-orange-950/20 dark:text-orange-300 dark:border-orange-900/60'
                        }`}>
                          {doc.category}
                        </span>
                      </td>
                      <td className="p-2.5">
                        <span className="font-bold text-slate-550 dark:text-indigo-400 font-mono">{doc.type}</span>
                      </td>
                      <td className="p-2.5">
                        <span className={`inline-flex items-center space-x-1 font-bold ${delStatus.text}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${delStatus.color}`} />
                          <span>{delStatus.label}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-slate-450 italic bg-slate-50/50 dark:bg-slate-950/50 rounded-b-xl">
                    Tidak ada manifest transaksi tercatat untuk bulan ini
                  </td>
                </tr>
              )}
              {monthlyDocs.length > 15 && (
                <tr>
                  <td colSpan={6} className="text-center py-2.5 text-slate-400 italic font-medium bg-slate-55">
                    Menampilkan 15 dari total {monthlyDocs.length} transaksi bulanan. Unduh Excel/PDF untuk laporan rilis lengkap.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
