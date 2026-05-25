import React from 'react';
import { AlertTriangle, HelpCircle, FileText, Download, Layers } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Company, DocumentItem, FilterState } from '../types';
import { COMPANIES, DELAY_STATUSES } from '../data';
import { enrichDocumentForDate } from '../utils/documentHelper';
import { downloadDailyExcel } from '../utils/reportDownloader';

const mtdMonthsList = [
  { value: '2026-05', label: 'Mei 2026 (Siklus Berjalan)', keyLabel: 'MTD Mei 2026' },
  { value: '2026-06', label: 'Juni 2026 (Siklus Berikutnya)', keyLabel: 'MTD Jun 2026' },
  { value: '2026-07', label: 'Juli 2026 (Siklus Berikutnya)', keyLabel: 'MTD Jul 2026' },
  { value: '2026-08', label: 'Agustus 2026 (Siklus Berikutnya)', keyLabel: 'MTD Ags 2026' },
  { value: '2026-09', label: 'September 2026 (Siklus Berikutnya)', keyLabel: 'MTD Sep 2026' },
  { value: '2026-10', label: 'Oktober 2026 (Siklus Berikutnya)', keyLabel: 'MTD Okt 2026' },
  { value: '2026-11', label: 'November 2026 (Siklus Berikutnya)', keyLabel: 'MTD Nov 2026' },
  { value: '2026-12', label: 'Desember 2026 (Siklus Berikutnya)', keyLabel: 'MTD Des 2026' }
];

interface ReportDailyProps {
  filters: FilterState;
  filteredDocs: DocumentItem[];
  allDocs: DocumentItem[];
  setDocuments: React.Dispatch<React.SetStateAction<DocumentItem[]>>;
}

export default function ReportDaily({ filters, filteredDocs, allDocs, setDocuments }: ReportDailyProps) {
  const selectedDate = filters.startDate;
  
  const [selectedMtdMonthStr, setSelectedMtdMonthStr] = React.useState<string>(() => {
    const currentPrefix = selectedDate.substring(0, 7);
    return mtdMonthsList.some(m => m.value === currentPrefix) ? currentPrefix : '2026-05';
  });

  React.useEffect(() => {
    const currentPrefix = selectedDate.substring(0, 7);
    if (mtdMonthsList.some(m => m.value === currentPrefix)) {
      setSelectedMtdMonthStr(currentPrefix);
    }
  }, [selectedDate]);

  const selectedMtdObj = React.useMemo(() => {
    return mtdMonthsList.find(m => m.value === selectedMtdMonthStr) || mtdMonthsList[0];
  }, [selectedMtdMonthStr]);

  const mtdMonths = React.useMemo(() => [{
    label: selectedMtdObj.keyLabel,
    shortLabel: selectedMtdObj.label.split(' (')[0],
    monthVal: selectedMtdObj.value,
    isCurrent: true
  }], [selectedMtdObj]);

  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  // Handler to delete a document immediately from the daily view
  const handleDeleteDoc = (id: string) => {
    setConfirmDeleteId(id);
  };

  const executeDeleteDoc = async (id: string) => {
    try {
      await fetch(`/api/documents/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
    } catch (e) {
      console.log('Backend offline, penarikan dokumen hanya diterapkan di local memory.');
    }
    setDocuments(prev => prev.filter(d => d.id !== id));
    setConfirmDeleteId(null);
  };

  // Get documents for a specific company on the selected report date (including previous pending documents)
  const getCompanyDocsForDate = (companyId: string, date: string, category: 'New' | 'Pending') => {
    return allDocs
      .filter(d => d.companyId === companyId)
      .map(d => enrichDocumentForDate(d, date))
      .filter(d => {
        if (d.category !== category) return false;
        if (category === 'Pending') {
          return d.date <= date;
        }
        return d.date === date;
      });
  };

  // Check if a document is excluded by active filters other than date
  const isDocFilteredIn = (doc: DocumentItem) => {
    // Check Search
    if (filters.search && !doc.id.toLowerCase().includes(filters.search.toLowerCase())) {
      return false;
    }
    // Check Company
    if (filters.companyId !== 'ALL' && doc.companyId !== filters.companyId) {
      return false;
    }
    // Check Category
    if (filters.category !== 'ALL' && doc.category !== filters.category) {
      return false;
    }
    // Check DocType
    if (filters.docType !== 'ALL' && doc.type !== filters.docType) {
      return false;
    }
    // Check DelayStatus
    if (filters.delayStatus !== 'ALL' && doc.delayStatus !== filters.delayStatus) {
      return false;
    }
    return true;
  };

  // Summarize counts for our quick top summary card
  const getSummaryCounts = () => {
    return COMPANIES.map(c => {
      const news = getCompanyDocsForDate(c.id, selectedDate, 'New').filter(isDocFilteredIn);
      const pends = getCompanyDocsForDate(c.id, selectedDate, 'Pending').filter(isDocFilteredIn);
      return {
        companyName: c.name,
        new: news.length,
        pending: pends.length
      };
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. Combined Master Table containing Ringkasan Harian, Manifes & Monitoring MTD Harian */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-5 overflow-hidden">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 mb-4 border-b border-slate-100 dark:border-slate-800 gap-2">
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-2">
              <Layers className="w-5 h-5 text-indigo-500" />
              <span>Ringkasan, Manifes &amp; Monitoring MTD Harian</span>
            </h3>
            <p className="text-xs text-slate-500">
              Rangkuman efisiensi &amp; monitoring harian logistik Warehouse Prancis per unit PT pada tanggal <strong className="text-indigo-650 dark:text-indigo-400 font-bold">{selectedDate}</strong>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* Dropdown untuk MTD Bulan Ini & Selanjutnya */}
            <div className="relative">
              <select
                value={selectedMtdMonthStr}
                onChange={(e) => setSelectedMtdMonthStr(e.target.value)}
                className="pl-3 pr-8 py-1.5 text-xs font-bold bg-indigo-50/50 dark:bg-indigo-950/45 text-indigo-700 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 cursor-pointer shadow-xs appearance-none"
                title="Pilih Bulan Monitoring MTD"
              >
                {mtdMonthsList.map(m => (
                  <option key={m.value} value={m.value} className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200">
                    MTD {m.label.split(' (')[0]}
                  </option>
                ))}
              </select>
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-2 text-indigo-650 dark:text-indigo-400">
                <svg className="fill-current h-3.5 w-3.5" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
                  <path d="M9.293 12.95l.707.707L15.657 8l-1.414-1.414L10 10.828 5.757 6.586 4.343 8z"/>
                </svg>
              </div>
            </div>

            <span className="text-xs font-mono bg-slate-100 dark:bg-slate-800 px-2.5 py-1.5 text-slate-550 rounded font-bold">
              Total {filteredDocs.length} Dokumen Disaring
            </span>
            <button 
              onClick={() => {
                const companyMap = COMPANIES.reduce((acc, curr) => {
                  acc[curr.id] = curr.name;
                  return acc;
                }, {} as Record<string, string>);
                downloadDailyExcel(selectedDate, filteredDocs, companyMap);
              }}
              className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40 text-emerald-700 dark:text-emerald-450 border border-emerald-200/60 dark:border-emerald-900/40 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-sm select-none"
              title="Ekspor laporan harian kustom PT ke Excel (.xlsx)"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor Excel</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[950px]">
            <thead>
              {/* Top main columns headers */}
              <tr className="bg-indigo-950 text-white font-semibold">
                <th rowSpan={2} className="p-3 border border-indigo-900/50 min-w-[150px] font-bold text-center">NAMA PT &amp; STATUS</th>
                {mtdMonths.map(month => (
                  <th key={month.label} colSpan={2} className="p-2 border border-indigo-900/50 text-center font-bold min-w-[285px]">
                    {month.label} (MTD)
                  </th>
                ))}
                <th className="p-3 border border-indigo-900/50 text-center font-bold" style={{ minWidth: '320px' }}>
                  Dibuat Hari Ini &amp; Dikirim Langsung (New)
                </th>
                <th className="p-3 border border-indigo-900/50 text-center font-bold" style={{ minWidth: '320px' }}>
                  Pending TRB / Invoice
                </th>
              </tr>
              {/* Secondary column headers for MTD details */}
              <tr className="bg-indigo-900 text-white font-bold">
                {mtdMonths.map(month => (
                  <React.Fragment key={`${month.label}-sub`}>
                    <th className="p-2 px-4 border border-indigo-850 text-center text-white text-[11px] font-extrabold uppercase tracking-wider min-w-[100px]">New</th>
                    <th className="p-2 px-4 border border-indigo-850 text-center text-white text-[11px] font-extrabold uppercase tracking-wider min-w-[185px] leading-snug">Pending<br />TRB / Invoice</th>
                  </React.Fragment>
                ))}
                <th className="p-2 border border-indigo-850 text-center text-[10px] bg-slate-900 text-slate-300">Daftar Dokumen (ID)</th>
                <th className="p-2 border border-indigo-850 text-center text-[10px] bg-slate-900 text-slate-300">Daftar Dokumen (ID)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {COMPANIES.map((company, cIndex) => {
                // Documents matching date, company & category
                const rawNewDocs = getCompanyDocsForDate(company.id, selectedDate, 'New');
                const rawPendingDocs = getCompanyDocsForDate(company.id, selectedDate, 'Pending');

                // Filter according to custom rules
                const newDocs = rawNewDocs.filter(isDocFilteredIn);
                const pendingDocs = rawPendingDocs.filter(isDocFilteredIn);

                // Calculate operational status
                const totalLoad = newDocs.length + pendingDocs.length;
                const statusLabel = 
                  pendingDocs.some(d => d.delayStatus === 'tunda_7') ? 'Tunda Berat' :
                  pendingDocs.some(d => d.delayStatus === 'tunda_3') ? 'Tunda Sedang' :
                  pendingDocs.some(d => d.delayStatus === 'tunda_1') ? 'Tunda Ringan' :
                  pendingDocs.length > 0 ? 'Tunda Ringan' :
                  totalLoad > 0 ? 'Lancar / Bersih' : 'Senggang';
                
                const badgeColor = 
                  statusLabel === 'Tunda Berat' ? 'bg-red-50 text-red-700 dark:bg-red-955/20 dark:text-red-400 border border-red-200/50' :
                  statusLabel === 'Tunda Sedang' ? 'bg-orange-50 text-orange-700 dark:bg-orange-955/20 dark:text-orange-400 border border-orange-200/50' :
                  statusLabel === 'Tunda Ringan' ? 'bg-yellow-50 text-yellow-800 dark:bg-yellow-955/20 dark:text-yellow-400 border border-yellow-200/50' :
                  statusLabel === 'Lancar / Bersih' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-955/20 dark:text-emerald-400 border border-emerald-200/50' :
                  'bg-slate-50 text-slate-500 dark:bg-slate-800/60 dark:text-slate-400 border border-slate-205';

                // Dynamic MTD columns calculation
                const mtdValues = mtdMonths.map(month => {
                  const staticHistory = company.mtdHistory.find(m => m.period === month.label) || { newCount: 0, trbInvCount: 0 };
                  
                  if (month.isCurrent) {
                    const currentMonthPrefix = selectedMtdMonthStr;
                    const isCurrentSelectedMonth = selectedMtdMonthStr === selectedDate.substring(0, 7);
                    
                    let lastDay = 31;
                    if (selectedMtdMonthStr === '2026-02') lastDay = 28;
                    else if (['2026-04', '2026-06', '2026-09', '2026-11'].includes(selectedMtdMonthStr)) lastDay = 30;
                    
                    if (isCurrentSelectedMonth) {
                      lastDay = parseInt(selectedDate.substring(8, 10));
                    }
                    
                    let totalNew = 0;
                    let totalPendingAccumulated = 0;
                    
                    for (let d = 1; d <= lastDay; d++) {
                      const dayStr = `${currentMonthPrefix}-${String(d).padStart(2, '0')}`;
                      
                      const compDocsOnDay = allDocs
                        .filter(doc => doc.companyId === company.id && doc.date.startsWith(currentMonthPrefix) && doc.date <= dayStr)
                        .filter(isDocFilteredIn);
                      
                      // Count newly created docs that were 'New' on day d
                      const newsOnDay = compDocsOnDay.filter(doc => {
                        if (doc.date !== dayStr) return false;
                        const enrichedOnDay = enrichDocumentForDate(doc, dayStr);
                        return enrichedOnDay.category === 'New';
                      }).length;
                      
                      totalNew += newsOnDay;
                      
                      // Count pending docs as of day d
                      const pendingOnDay = compDocsOnDay.filter(doc => {
                        const enrichedOnDay = enrichDocumentForDate(doc, dayStr);
                        return enrichedOnDay.category === 'Pending';
                      }).length;
                      
                      totalPendingAccumulated += pendingOnDay;
                    }
                    
                    return {
                      newCount: totalNew,
                      trbInvCount: totalPendingAccumulated
                    };
                  }
                  
                  return {
                    newCount: staticHistory.newCount,
                    trbInvCount: staticHistory.trbInvCount
                  };
                });

                // Alternate background shading for PT rows
                const rowBg = cIndex % 2 === 0 
                  ? 'bg-slate-50/40 dark:bg-slate-900/20' 
                  : 'bg-white dark:bg-slate-950/20';

                return (
                  <tr key={company.id} className={`${rowBg} hover:bg-slate-100/40 dark:hover:bg-slate-800/20 transition-all`}>
                    {/* Company title banner style */}
                    <td className="p-3 border border-indigo-900/20 dark:border-slate-800 align-middle font-bold text-white bg-indigo-950 dark:bg-slate-950 sticky left-0 z-10 shadow-sm">
                      <div className="flex flex-col space-y-1.5">
                        <span className="text-white font-extrabold uppercase tracking-wide text-xs">{company.name}</span>
                        <span className="text-[9px] text-slate-350 dark:text-slate-450 font-medium">Warehouse FR-{100 + cIndex}</span>
                        <div>
                          <span className={`inline-block px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider ${badgeColor}`}>
                            {statusLabel}
                          </span>
                        </div>
                      </div>
                    </td>

                    {/* Dynamic MTD columns */}
                    {mtdValues.map((vals, vIdx) => {
                      const hasDailyActivity = newDocs.length > 0 || pendingDocs.length > 0;
                      return (
                        <React.Fragment key={vIdx}>
                          <td className="p-2 px-4 border border-slate-200 dark:border-slate-800 text-center font-black text-slate-705 dark:text-slate-300 font-mono text-base bg-slate-50/10">
                            {hasDailyActivity ? (
                              <span className="text-emerald-600 dark:text-emerald-450 font-black text-base sm:text-lg">{vals.newCount}</span>
                            ) : '-'}
                          </td>
                          <td className="p-2 px-4 border border-slate-200 dark:border-slate-800 text-center font-black text-slate-750 dark:text-slate-300 font-mono text-base bg-slate-50/10">
                            {hasDailyActivity ? (
                              <span className="text-orange-600 dark:text-orange-450 font-black text-base sm:text-lg">{vals.trbInvCount}</span>
                            ) : '-'}
                          </td>
                        </React.Fragment>
                      );
                    })}

                    {/* List of New Document IDs with giant counter */}
                    <td className="p-3 border border-slate-205 dark:border-slate-800 align-top">
                      <div className="flex items-start">
                        {/* Enlarged counter block */}
                        <div className="flex flex-col items-center justify-center bg-emerald-50/30 dark:bg-emerald-950/20 border border-emerald-500/20 rounded-xl p-2 mr-3.5 min-w-[54px] text-center shrink-0">
                          <span className="text-2xl sm:text-3xl font-black text-emerald-600 dark:text-emerald-450 font-mono tracking-tight leading-none mb-1">
                            {newDocs.length}
                          </span>
                          <span className="text-[8px] text-emerald-600 dark:text-emerald-450 font-black tracking-widest">NEW</span>
                        </div>

                        {/* Badges container */}
                        <div className="flex-1">
                          {newDocs.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 max-h-[180px] overflow-y-auto pr-1">
                              {newDocs.map(doc => {
                                const delayConf = DELAY_STATUSES[doc.delayStatus];
                                return (
                                  <span 
                                    key={doc.id}
                                    title={`${doc.type} - ${delayConf.label}. Klik ikon silang (x) untuk menghapus dari database.`}
                                    className={`px-2 py-1 rounded font-mono text-[10px] font-bold ${delayConf.color} text-slate-900 border border-black/5 shadow-sm transition-all flex items-center space-x-1.5 group`}
                                  >
                                    <span className="select-all font-semibold">{doc.id}</span>
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteDoc(doc.id);
                                      }}
                                      className="ml-1 px-1 bg-red-650 text-white hover:bg-red-800 rounded text-[9px] font-extrabold cursor-pointer transition-colors shadow-sm self-center leading-none"
                                      title="Hapus dokumen ini dari database"
                                    >
                                      &times;
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-slate-350 dark:text-slate-600 italic font-medium">
                              {rawNewDocs.length > 0 ? 'Disaring Keluar' : 'Tidak ada transaksi baru'}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    {/* List of Pending Document IDs with giant counter */}
                    <td className="p-3 border border-slate-205 dark:border-slate-800 align-top">
                      <div className="flex items-start">
                        {/* Enlarged counter block */}
                        <div className="flex flex-col items-center justify-center bg-orange-50/30 dark:bg-orange-950/20 border border-orange-500/20 rounded-xl p-2 mr-3.5 min-w-[54px] text-center shrink-0">
                          <span className="text-2xl sm:text-3xl font-black text-orange-600 dark:text-orange-450 font-mono tracking-tight leading-none mb-1">
                            {pendingDocs.length}
                          </span>
                          <span className="text-[8px] text-orange-600 dark:text-orange-450 font-black tracking-widest">PENDING</span>
                        </div>

                        {/* Badges container */}
                        <div className="flex-1">
                          {pendingDocs.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5 max-h-[180px] overflow-y-auto pr-1">
                              {pendingDocs.map(doc => {
                                const delayConf = DELAY_STATUSES[doc.delayStatus];
                                return (
                                  <span 
                                    key={doc.id}
                                    title={`${doc.type} - ${delayConf.label}. Klik ikon silang (x) untuk menghapus dari database.`}
                                    className={`px-2 py-1 rounded font-mono text-[10px] font-bold ${delayConf.color} text-slate-900 border border-black/5 shadow-sm transition-all flex items-center space-x-1.5 group`}
                                  >
                                    <span className="select-all font-semibold">{doc.id}</span>
                                    {doc.delayStatus !== 'normal' && (
                                      <AlertTriangle className="w-3 h-3 text-red-900 animate-pulse" />
                                    )}
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteDoc(doc.id);
                                      }}
                                      className="ml-1 px-1 bg-red-650 text-white hover:bg-red-800 rounded text-[9px] font-extrabold cursor-pointer transition-colors shadow-sm self-center leading-none"
                                      title="Hapus dokumen ini dari database"
                                    >
                                      &times;
                                    </button>
                                  </span>
                                );
                              })}
                            </div>
                          ) : (
                            <div className="text-center py-4 text-slate-350 dark:text-slate-600 italic font-medium">
                              {rawPendingDocs.length > 0 ? 'Disaring Keluar' : 'Bersih / Tidak ada tundaan'}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Legend block at bottom left coordinates as requested from screenshot layout */}
        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-4 text-xs">
          <span className="font-bold text-slate-500 uppercase tracking-widest text-[10px]">Keterangan Warna Tunda:</span>
          <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-850">
            <span className="w-3.5 h-3.5 rounded bg-emerald-500"></span>
            <span className="text-slate-605 dark:text-slate-300 font-medium">Kirim Hari Ini</span>
          </div>
          <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-850">
            <span className="w-3.5 h-3.5 rounded bg-yellow-400"></span>
            <span className="text-slate-605 dark:text-slate-300 font-medium font-bold text-yellow-600 dark:text-yellow-400">Tunda Ringan (&gt; 1 Hari)</span>
          </div>
          <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-850">
            <span className="w-3.5 h-3.5 rounded bg-orange-500"></span>
            <span className="text-slate-605 dark:text-slate-300 font-medium font-bold text-orange-600 dark:text-orange-400">Tunda Sedang (&gt; 3 Hari)</span>
          </div>
          <div className="flex items-center space-x-2 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-100 dark:border-slate-850">
            <span className="w-3.5 h-3.5 rounded bg-red-600"></span>
            <span className="text-slate-605 dark:text-slate-300 font-bold text-red-655 dark:text-red-400">Tunda Berat (&gt; 7 Hari)</span>
          </div>
        </div>
      </div>

      {/* Elegant Custom State Modal for Document Deletion (Bypassing blockable iframe window.confirm) */}
      <AnimatePresence>
        {confirmDeleteId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmDeleteId(null)}
              className="absolute inset-0 bg-slate-950/70 backdrop-blur-xs transition-opacity"
            />
            
            {/* Modal Card content */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="relative w-full max-w-sm overflow-hidden rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl z-10"
            >
              <div className="flex items-start space-x-3.5">
                <div className="p-2 bg-rose-550/10 text-rose-600 dark:text-rose-400 rounded-xl shrink-0">
                  <AlertTriangle className="w-5 h-5 animate-pulse" />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Hapus Manifes
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Apakah Anda yakin ingin menghapus / membatalkan dokumen <strong className="font-mono text-rose-600 dark:text-rose-450 select-all font-bold text-xs">{confirmDeleteId}</strong> secara permanen dari database master?
                  </p>
                  <p className="text-[10px] text-slate-400 leading-normal">
                    Tindakan ini tidak bisa dibatalkan dan akan langsung memotong status MTD harian secara real-time.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-end items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => executeDeleteDoc(confirmDeleteId)}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 active:bg-rose-800 rounded-lg shadow-sm hover:shadow cursor-pointer transition-all flex items-center space-x-1.5"
                >
                  <span>Ya, Hapus Permanen</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
