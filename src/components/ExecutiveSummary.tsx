import React from 'react';
import { FileText, Sparkles, AlertTriangle, CheckCircle, ArrowRight, ShieldAlert, TrendingUp } from 'lucide-react';
import { DocumentItem } from '../types';
import { COMPANIES } from '../data';

interface ExecutiveSummaryProps {
  filteredDocs: DocumentItem[];
}

export default function ExecutiveSummary({ filteredDocs }: ExecutiveSummaryProps) {
  const total = filteredDocs.length;
  
  if (total === 0) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-6 text-center text-slate-400">
        <FileText className="w-10 h-10 mx-auto text-slate-300 mb-2" />
        <p className="text-sm font-medium">Tidak ada data dokumen aktif untuk membuat ringkasan.</p>
      </div>
    );
  }

  // Calculate stats
  const newCount = filteredDocs.filter(d => d.category === 'New').length;
  const pendingCount = filteredDocs.filter(d => d.category === 'Pending').length;
  const delay1 = filteredDocs.filter(d => d.delayStatus === 'tunda_1').length;
  const delay3 = filteredDocs.filter(d => d.delayStatus === 'tunda_3').length;
  const delay7 = filteredDocs.filter(d => d.delayStatus === 'tunda_7').length;

  const pendingRatio = Math.round((pendingCount / total) * 100);

  // Group pending by Company
  const pendingByPT: Record<string, number> = {};
  filteredDocs.forEach(d => {
    if (d.category === 'Pending') {
      const ptName = COMPANIES.find(c => c.id === d.companyId)?.name || d.companyId;
      pendingByPT[ptName] = (pendingByPT[ptName] || 0) + 1;
    }
  });

  let worstPt = '-';
  let worstPtCount = 0;
  Object.entries(pendingByPT).forEach(([pt, count]) => {
    if (count > worstPtCount) {
      worstPtCount = count;
      worstPt = pt;
    }
  });

  // Health status
  let healthStatus = 'OPTIMAL';
  let healthColor = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/25 dark:text-emerald-400 dark:border-emerald-900/40';
  let healthDot = 'bg-emerald-500';
  let healthIcon = <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />;
  let healthMessage = 'Seluruh administrasi sirkulasi logistik berjalan optimal. Tingkat penyelesaian on-time sangat tinggi.';

  if (delay7 > 0 || delay3 > 2 || pendingRatio > 40) {
    healthStatus = 'PERLU ATENSI SEGERA';
    healthColor = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/25 dark:text-rose-400 dark:border-rose-900/40';
    healthDot = 'bg-rose-500';
    healthIcon = <ShieldAlert className="w-5 h-5 text-rose-600 dark:text-rose-400" />;
    healthMessage = 'Terdapat penumpukan dokumen tertunda yang melebihi batas toleransi. Diperlukan tindakan rilis cepat oleh Admin PT.';
  } else if (pendingRatio > 15 || delay1 > 3) {
    healthStatus = 'WASPADA PENUNDAAN';
    healthColor = 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/25 dark:text-amber-400 dark:border-amber-900/40';
    healthDot = 'bg-amber-500';
    healthIcon = <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />;
    healthMessage = 'Sirkulasi logistik tergolong aman, namun terdapat tren tunda harian ringan yang memerlukan pemantauan terus-menerus.';
  }

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl p-5 space-y-4 relative overflow-hidden transition-all duration-300">
      {/* Decorative Top Line indicating French flag */}
      <div className="absolute top-0 left-0 right-0 h-1 flex">
        <div className="w-1/3 h-full bg-blue-600"></div>
        <div className="w-1/3 h-full bg-slate-100 dark:bg-slate-800"></div>
        <div className="w-1/3 h-full bg-red-600"></div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 rounded-xl text-indigo-650 dark:text-indigo-400">
            <Sparkles className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 uppercase tracking-wider">
              Ringkasan Eksekutif Sesi
            </h3>
            <p className="text-xs text-slate-400">Analisis keterlambatan dokumen, performa PT, dan rekomendasi operasional</p>
          </div>
        </div>

        {/* Health status badge */}
        <div className={`px-3 py-1.5 rounded-xl border flex items-center space-x-2 text-xs font-black uppercase tracking-wider ${healthColor}`}>
          <span className={`w-2 h-2 rounded-full ${healthDot} animate-ping`}></span>
          <span>{healthStatus}</span>
        </div>
      </div>

      {/* Grid Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-slate-100 dark:border-slate-800/60 pt-4">
        {/* Summary Narration Card */}
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-start space-x-3 bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl border border-slate-150/40 dark:border-slate-850">
            <div className="mt-0.5">{healthIcon}</div>
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block">Status Kesehatan Alur Kerja</span>
              <p className="text-xs text-slate-650 dark:text-slate-300 leading-relaxed font-semibold">
                {healthMessage}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Delay Spotlight */}
            <div className="bg-slate-50 dark:bg-slate-950/30 p-3 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col justify-between">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Titik Hambatan Terbesar</span>
              <p className="text-xs font-bold text-slate-705 dark:text-slate-205 mt-1.5 flex items-center">
                {worstPtCount > 0 ? (
                  <>
                    <span className="text-rose-650 dark:text-rose-455 font-black mr-1">{worstPt}</span>
                    <span className="text-[11px] font-medium text-slate-500">({worstPtCount} Pending)</span>
                  </>
                ) : (
                  <span className="text-emerald-655 dark:text-emerald-405 font-black">Tidak Ada Penumpukan 🎉</span>
                )}
              </p>
            </div>

            {/* Delay Trend */}
            <div className="bg-slate-50 dark:bg-slate-950/30 p-3 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col justify-between">
              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Komposisi Dokumen Terunda</span>
              <p className="text-xs font-bold text-slate-705 dark:text-slate-205 mt-1.5 font-mono">
                {pendingRatio > 0 ? (
                  <span className="text-orange-600 dark:text-orange-400 font-extrabold">{pendingRatio}% dari volume total</span>
                ) : (
                  <span className="text-emerald-600 dark:text-emerald-400">0% (Bersih / On-Time)</span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Dynamic System Actionable Recommendation Card */}
        <div className="bg-slate-50 dark:bg-slate-950/30 p-4 rounded-xl border border-slate-150/40 dark:border-slate-850 flex flex-col justify-between shadow-inner">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block flex items-center">
              <TrendingUp className="w-3.5 h-3.5 text-indigo-500 mr-1 shrink-0" />
              <span>Rekomendasi Tindakan</span>
            </span>
            <ul className="space-y-2 text-[11px] text-slate-600 dark:text-slate-350 leading-relaxed list-none">
              {delay7 > 0 && (
                <li className="flex items-start">
                  <span className="text-red-500 mr-1.5 font-bold">▪</span>
                  <span>Prioritaskan penanganan langsung untuk <strong className="text-red-650 dark:text-red-400 font-bold">{delay7} invoice/TRB</strong> berstatus <strong className="text-red-650 dark:text-red-400">Tunda Berat</strong> agar tidak didenda.</span>
                </li>
              )}
              {delay3 > 0 && (
                <li className="flex items-start">
                  <span className="text-orange-500 mr-1.5 font-bold">▪</span>
                  <span>Ada <strong className="text-orange-655 dark:text-orange-400 font-bold">{delay3} item</strong> berstatus <strong className="text-orange-655 dark:text-orange-400">Tunda Sedang</strong>. Koordinasikan dengan armada logistik terkait.</span>
                </li>
              )}
              {worstPtCount > 0 && (
                <li className="flex items-start">
                  <span className="text-indigo-500 mr-1.5 font-bold">▪</span>
                  <span>Hubungi perwakilan dari <strong className="text-indigo-650 dark:text-indigo-400 font-bold">{worstPt}</strong> untuk segera mengunggah berkas penyelesaian.</span>
                </li>
              )}
              {pendingCount === 0 && (
                <li className="flex items-start">
                  <span className="text-emerald-500 mr-1.5 font-bold">✓</span>
                  <span>Performa luar biasa! Tidak ada tindakan khusus yang diperlukan saat ini. Tetap pertahankan ritme ini.</span>
                </li>
              )}
            </ul>
          </div>
          
          <div className="pt-3 border-t border-slate-200/50 dark:border-slate-800/50 flex justify-between items-center text-[10px] text-slate-400">
            <span>Saran Diperbarui Berkala</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
          </div>
        </div>
      </div>
    </div>
  );
}
