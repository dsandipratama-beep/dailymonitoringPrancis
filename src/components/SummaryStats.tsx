import React from 'react';
import { FileDown, Clock, AlertCircle, Sparkles, CheckCircle2 } from 'lucide-react';
import { DocumentItem } from '../types';
import { DELAY_STATUSES } from '../data';

interface SummaryStatsProps {
  filteredDocs: DocumentItem[];
  allDocs: DocumentItem[];
}

export default function SummaryStats({ filteredDocs, allDocs }: SummaryStatsProps) {
  const total = filteredDocs.length;
  const newCount = filteredDocs.filter(d => d.category === 'New').length;
  const pendingCount = filteredDocs.filter(d => d.category === 'Pending').length;

  // Counts based on DelayStatus
  const delayNormal = filteredDocs.filter(d => d.delayStatus === 'normal').length;
  const delay1 = filteredDocs.filter(d => d.delayStatus === 'tunda_1').length;
  const delay3 = filteredDocs.filter(d => d.delayStatus === 'tunda_3').length;
  const delay7 = filteredDocs.filter(d => d.delayStatus === 'tunda_7').length;

  const newDocRatio = total > 0 ? Math.round((newCount / total) * 100) : 0;
  const pendingDocRatio = total > 0 ? Math.round((pendingCount / total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 animate-fade-in">
      {/* Total Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-5 relative overflow-hidden transition-all duration-300 hover:shadow-lg group">
        <div className="absolute top-0 right-0 p-3 text-slate-100 dark:text-slate-900 group-hover:scale-110 transition-transform">
          <Sparkles className="w-24 h-24 text-slate-50 dark:text-slate-800/50 absolute top-[-20px] right-[-20px]" />
        </div>
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-xl">
            <FileDown className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Total Dokumen</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight mt-0.5">{total}</h3>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between text-xs border-t border-slate-100 dark:border-slate-800/60 pt-3">
          <span className="text-slate-500">Dari total kumulatif data harian</span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400 font-mono">100%</span>
        </div>
      </div>

      {/* New Documents Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-5 relative overflow-hidden transition-all duration-300 hover:shadow-lg group">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 rounded-xl">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Hari Ini (New)</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight mt-0.5">{newCount}</h3>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Rasio Terproses Langsung</span>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 font-mono">{newDocRatio}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-emerald-500 h-full rounded-full transition-all duration-500" style={{ width: `${newDocRatio}%` }}></div>
          </div>
        </div>
      </div>

      {/* Pending Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-5 relative overflow-hidden transition-all duration-300 hover:shadow-lg group">
        <div className="flex items-center space-x-3">
          <div className="p-3 bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 rounded-xl">
            <Clock className="w-6 h-6 animate-spin-slow" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Tertunda (Pending)</p>
            <h3 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100 tracking-tight mt-0.5">{pendingCount}</h3>
          </div>
        </div>
        <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/60">
          <div className="flex justify-between text-xs text-slate-500 mb-1">
            <span>Rasio Tertunda</span>
            <span className="font-semibold text-orange-600 dark:text-orange-400 font-mono">{pendingDocRatio}%</span>
          </div>
          <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
            <div className="bg-orange-500 h-full rounded-full transition-all duration-500" style={{ width: `${pendingDocRatio}%` }}></div>
          </div>
        </div>
      </div>

      {/* Delays Alert Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-5 transition-all duration-300 hover:shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest">Status Keterlambatan</p>
          <AlertCircle className="w-5 h-5 text-red-500" />
        </div>
        
        <div className="grid grid-cols-4 gap-2 text-center mt-3">
          {/* Normal */}
          <div className="bg-emerald-50 dark:bg-emerald-950/20 p-2 rounded-xl border border-emerald-100 dark:border-emerald-900/40">
            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 mx-auto mb-1"></div>
            <div className="text-sm font-extrabold text-emerald-700 dark:text-emerald-400">{delayNormal}</div>
            <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase select-none">Hari Ini</div>
          </div>
          {/* Tunda 1 */}
          <div className="bg-yellow-50 dark:bg-yellow-950/20 p-2 rounded-xl border border-yellow-100 dark:border-yellow-900/40">
            <div className="w-2.5 h-2.5 rounded-full bg-yellow-400 mx-auto mb-1"></div>
            <div className="text-sm font-extrabold text-yellow-700 dark:text-yellow-400">{delay1}</div>
            <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase select-none">&gt;1 Hari</div>
          </div>
          {/* Tunda 3 */}
          <div className="bg-orange-50 dark:bg-orange-950/20 p-2 rounded-xl border border-orange-100 dark:border-orange-900/40">
            <div className="w-2.5 h-2.5 rounded-full bg-orange-500 mx-auto mb-1"></div>
            <div className="text-sm font-extrabold text-orange-700 dark:text-orange-400">{delay3}</div>
            <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase select-none">&gt;3 Hari</div>
          </div>
          {/* Tunda 7 */}
          <div className="bg-red-50 dark:bg-red-950/20 p-2 rounded-xl border border-red-100 dark:border-red-900/40">
            <div className="w-2.5 h-2.5 rounded-full bg-red-600 mx-auto mb-1"></div>
            <div className="text-sm font-extrabold text-red-700 dark:text-red-400">{delay7}</div>
            <div className="text-[9px] text-slate-400 dark:text-slate-500 font-bold uppercase select-none">&gt;7 Hari</div>
          </div>
        </div>
      </div>
    </div>
  );
}
