import React from 'react';
import { ShieldCheck, Clock, FileText, BarChart3, AlertTriangle } from 'lucide-react';

interface HeaderProps {
  currentDateStr: string;
}

export default function Header({ currentDateStr }: HeaderProps) {
  // Format the date to show elegantly in Indonesian
  const formatIndoDate = (dateStr: string) => {
    try {
      const parts = dateStr.split('-');
      if (parts.length !== 3) return dateStr;
      
      const year = parts[0];
      const monthIndex = parseInt(parts[1], 10) - 1;
      const day = parts[2];
      
      const months = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      
      return `${day} ${months[monthIndex]} ${year}`;
    } catch {
      return dateStr;
    }
  };

  return (
    <header className="bg-gradient-to-r from-white via-indigo-50/10 to-white dark:from-slate-900 dark:via-indigo-950 dark:to-slate-900 text-slate-800 dark:text-white shadow-md dark:shadow-xl border-b border-indigo-100/40 dark:border-indigo-900/40 relative overflow-hidden shrink-0 transition-all duration-300">
      {/* Absolute decorative gradient highlights */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/5 dark:bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-10 left-10 w-60 h-60 bg-sky-500/5 dark:bg-sky-500/15 rounded-full blur-2xl pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-4 py-5 sm:px-6 lg:px-8 relative z-10 font-sans">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center space-x-4">
            {/* Elegant logo with French colors */}
            <div className="relative flex-shrink-0">
              <div className="w-14 h-14 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/60 flex items-center justify-center shadow-md relative overflow-hidden">
                {/* French Flag miniature bar indicator */}
                <div className="absolute top-0 left-0 right-0 h-1 flex">
                  <div className="w-1/3 h-full bg-[#002654]" />
                  <div className="w-1/3 h-full bg-white" />
                  <div className="w-1/3 h-full bg-[#ED2939]" />
                </div>
                <FileText className="w-7 h-7 text-indigo-600 dark:text-indigo-400 animate-pulse" />
              </div>
            </div>
            
            <div>
              <div className="flex items-center space-x-2">
                <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border border-indigo-150/80 dark:border-indigo-400/20">
                  MONITORING SYSTEM
                </span>
                <span className="inline-flex items-center space-x-1 text-xs text-slate-500 dark:text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping"></span>
                  <span>Aktif</span>
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-850 dark:text-white mt-1">
                Laporan TRB &amp; Invoice
              </h1>
              <p className="text-xs sm:text-sm text-indigo-700 dark:text-indigo-200/80 font-medium tracking-wide">
                Warehouse Prancis • Real-Time Daily, Weekly &amp; Monthly Performance
              </p>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 self-start md:self-center">
            {/* Current report date badge */}
            <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md border border-slate-200/80 dark:border-slate-700/50 rounded-xl px-4 py-2 flex items-center space-x-3 text-slate-600 dark:text-slate-350 shadow-sm">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <div className="text-left">
                <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-widest font-bold font-sans">Tanggal Laporan</div>
                <div className="text-sm font-semibold text-slate-800 dark:text-white font-mono">{formatIndoDate(currentDateStr)}</div>
              </div>
            </div>

            {/* General state metrics quick check */}
            <div className="bg-indigo-50/40 dark:bg-indigo-900/40 backdrop-blur-md border border-indigo-100/60 dark:border-indigo-500/20 rounded-xl px-4 py-2 flex items-center space-x-3 text-slate-600 dark:text-slate-300 shadow-sm">
              <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <div className="text-left">
                <div className="text-[10px] text-indigo-600 dark:text-indigo-300 uppercase tracking-widest font-bold font-sans">SUMBER BERKAT</div>
                <div className="text-sm font-bold text-indigo-950 dark:text-white tracking-wide">Warehouse Prancis</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
