import React, { useState } from 'react';
import { Filter, Search, RotateCcw, Building2, Layers, Calendar, Clock, Sparkles } from 'lucide-react';
import { FilterState } from '../types';
import { COMPANIES } from '../data';
import { getFormattedDateOffset } from '../utils/documentHelper';

interface FiltersProps {
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  availableDates: string[];
}

export default function Filters({ filters, setFilters, availableDates }: FiltersProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  const resetFilters = () => {
    const today = getFormattedDateOffset(0);
    setFilters({
      startDate: today,
      endDate: today,
      companyId: 'ALL',
      category: 'ALL',
      docType: 'ALL',
      delayStatus: 'ALL',
      search: '',
    });
  };

  const handleQuickDateSelect = (date: string) => {
    setFilters(prev => ({
      ...prev,
      startDate: date,
      endDate: date
    }));
  };

  const handleCompanyChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, companyId: e.target.value }));
  };

  const handleCategoryChange = (val: 'ALL' | 'New' | 'Pending') => {
    setFilters(prev => ({ ...prev, category: val }));
  };

  const handleTypeChange = (val: 'ALL' | 'TRB' | 'INV') => {
    setFilters(prev => ({ ...prev, docType: val }));
  };

  const handleDelayChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setFilters(prev => ({ ...prev, delayStatus: e.target.value as any }));
  };

  // Convert date format "YYYY-MM-DD" into readable Indo date format for buttons
  const getFormatDateLabel = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length !== 3) return dateStr;
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    return `${parts[2]} ${months[parseInt(parts[1], 10) - 1]}`;
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-md rounded-2xl overflow-hidden transition-all duration-300">
      {/* Header filter click toggle */}
      <div 
        className="px-5 py-4 bg-slate-50 dark:bg-slate-850 border-b border-slate-100 dark:border-slate-800/85 flex items-center justify-between cursor-pointer select-none"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center space-x-2.5">
          <div className="p-1.5 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg text-indigo-600 dark:text-indigo-400">
            <Filter className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">Saringan &amp; Filter Data</h3>
            <p className="text-xs text-slate-400">Sesuaikan rentang waktu, PT, kategori, atau cari nomor dokumen</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3" onClick={(e) => e.stopPropagation()}>
          {/* Quick Clear Button */}
          <button 
            onClick={resetFilters}
            className="flex items-center space-x-1.5 text-xs font-semibold text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-450 transition-colors px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Atur Ulang</span>
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="p-5 space-y-5 animate-slide-down">
          {/* Top Row: Search and Quick Date Selector */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Search Input */}
            <div className="lg:col-span-5 relative">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                Cari Nomor Dokumen (ID)
              </label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Cari TRB/2605, BAD-IT, dll..."
                  value={filters.search}
                  onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all text-sm outline-none font-mono"
                />
                <Search className="w-4.5 h-4.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              </div>
            </div>

            {/* Quick report date shortcuts */}
            <div className="lg:col-span-7">
              <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-1.5">
                Pilih Tanggal Laporan Cepat (Harian)
              </label>
              <div className="flex flex-wrap gap-2">
                {/* Dynamically generated dates for today and the next three days */}
                {[
                  getFormattedDateOffset(0),
                  getFormattedDateOffset(1),
                  getFormattedDateOffset(2),
                  getFormattedDateOffset(3)
                ].map((date) => {
                  const isActive = filters.startDate === date && filters.endDate === date;
                  return (
                    <button
                      key={date}
                      onClick={() => handleQuickDateSelect(date)}
                      className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold tracking-wide transition-all uppercase flex items-center space-x-1.5 cursor-pointer ${
                        isActive
                          ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-900 text-indigo-650 dark:text-indigo-400 font-extrabold shadow-xs'
                          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900 shadow-sm'
                      }`}
                    >
                      <Sparkles className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-450'}`} />
                      <span>{getFormatDateLabel(date)}</span>
                    </button>
                  );
                })}

                {/* Reset to show weekly range quickly from today onwards */}
                <button
                  onClick={() => {
                    const today = getFormattedDateOffset(0);
                    const weekLater = getFormattedDateOffset(7);
                    setFilters(prev => ({ ...prev, startDate: today, endDate: weekLater }));
                  }}
                  className={`px-3.5 py-2.5 rounded-xl border text-xs font-bold tracking-wide transition-all uppercase cursor-pointer ${
                    filters.startDate === getFormattedDateOffset(0) && filters.endDate === getFormattedDateOffset(7)
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-900 text-indigo-650 dark:text-indigo-400 font-extrabold shadow-xs'
                      : 'bg-white dark:bg-slate-950/40 border-indigo-150 dark:border-indigo-900/40 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 shadow-sm'
                  }`}
                >
                  Tampilkan Mingguan ({getFormatDateLabel(getFormattedDateOffset(0))} - {getFormatDateLabel(getFormattedDateOffset(7))})
                </button>
              </div>
            </div>
          </div>

          {/* Grid Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1.5">
            {/* Range Tanggal */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 flex flex-col space-y-2">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center space-x-1">
                <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                <span>Rentang Waktu</span>
              </span>
              <div className="flex items-center space-x-1.5 w-full">
                <input
                  type="date"
                  value={filters.startDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                  className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-1.5 py-1.5 text-xs lg:text-[11px] xl:text-xs text-slate-700 dark:text-slate-350 outline-none text-center focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
                <span className="text-slate-400 text-xs shrink-0 select-none">-</span>
                <input
                  type="date"
                  value={filters.endDate}
                  onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                  className="flex-1 min-w-0 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-1.5 py-1.5 text-xs lg:text-[11px] xl:text-xs text-slate-700 dark:text-slate-350 outline-none text-center focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Perusahaan / NAMA PT */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 flex flex-col space-y-2">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center space-x-1">
                <Building2 className="w-3.5 h-3.5 text-indigo-500" />
                <span>NAMA PT (Perusahaan)</span>
              </span>
              <select
                value={filters.companyId}
                onChange={handleCompanyChange}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg px-2.5 py-1.5 text-xs outline-none focus:ring-1 focus:ring-indigo-500"
              >
                <option value="ALL">Semua PT (Gabungan)</option>
                {COMPANIES.map(company => (
                  <option key={company.id} value={company.id}>{company.name}</option>
                ))}
              </select>
            </div>

            {/* Kategori */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 flex flex-col space-y-2">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center space-x-1">
                <Layers className="w-3.5 h-3.5 text-indigo-500" />
                <span>Kategori Dokumen</span>
              </span>
              <div className="flex bg-white dark:bg-slate-950 p-1 rounded-lg border border-slate-200 dark:border-slate-800 gap-1 shadow-sm">
                {(['ALL', 'New', 'Pending'] as const).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => handleCategoryChange(cat)}
                    className={`flex-1 py-1.5 rounded text-[10px] font-bold uppercase transition-all cursor-pointer ${
                      filters.category === cat
                        ? 'bg-slate-100 dark:bg-slate-850 text-indigo-650 dark:text-indigo-400 shadow-sm font-extrabold'
                        : 'text-slate-600 dark:text-slate-300 hover:text-indigo-650 dark:hover:text-indigo-400'
                    }`}
                  >
                    {cat === 'ALL' ? 'Semua' : cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Delay Status & Type */}
            <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-900 flex flex-col space-y-2">
              <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase flex items-center space-x-1">
                <Clock className="w-3.5 h-3.5 text-indigo-500" />
                <span>Keterlambatan / Tipe</span>
              </span>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={filters.delayStatus}
                  onChange={handleDelayChange}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg px-2 py-1 text-[10px] uppercase font-bold outline-none"
                >
                  <option value="ALL">Keterlambatan (Semua)</option>
                  <option value="normal">Kirim Hari Ini</option>
                  <option value="tunda_1">Tunda &gt; 1 Hari</option>
                  <option value="tunda_3">Tunda &gt; 3 Hari</option>
                  <option value="tunda_7">Tunda &gt; 7 Hari</option>
                </select>

                <select
                  value={filters.docType}
                  onChange={(e) => handleTypeChange(e.target.value as any)}
                  className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 rounded-lg px-2 py-1 text-[10px] uppercase font-bold outline-none"
                >
                  <option value="ALL">Tipe (Semua)</option>
                  <option value="TRB">TRB Only</option>
                  <option value="INV">Invoice</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
