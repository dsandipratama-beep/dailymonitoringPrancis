import { Company, DocumentItem } from './types';

export const COMPANIES: Company[] = [
  {
    id: 'PT_BAPJ',
    name: 'PT. BAPJ',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 26, trbInvCount: 26 },
      { period: 'MTD Jan 2026', newCount: 135, trbInvCount: 59 },
      { period: 'MTD Feb 2026', newCount: 103, trbInvCount: 98 },
      { period: 'MTD Mar 2026', newCount: 145, trbInvCount: 72 },
      { period: 'MTD Apr 2026', newCount: 112, trbInvCount: 84 },
      { period: 'MTD Mei 2026', newCount: 98, trbInvCount: 45 },
    ],
  },
  {
    id: 'PT_SHM',
    name: 'PT. SHM',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 119, trbInvCount: 9 },
      { period: 'MTD Jan 2026', newCount: 103, trbInvCount: 12 },
      { period: 'MTD Feb 2026', newCount: 138, trbInvCount: 10 },
      { period: 'MTD Mar 2026', newCount: 120, trbInvCount: 15 },
      { period: 'MTD Apr 2026', newCount: 125, trbInvCount: 14 },
      { period: 'MTD Mei 2026', newCount: 85, trbInvCount: 11 },
    ],
  },
  {
    id: 'PT_BSSI',
    name: 'PT. BSSI',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 14, trbInvCount: 1 },
      { period: 'MTD Jan 2026', newCount: 10, trbInvCount: 1 },
      { period: 'MTD Feb 2026', newCount: 13, trbInvCount: 0 },
      { period: 'MTD Mar 2026', newCount: 9, trbInvCount: 2 },
      { period: 'MTD Apr 2026', newCount: 11, trbInvCount: 1 },
      { period: 'MTD Mei 2026', newCount: 7, trbInvCount: 1 },
    ],
  },
  {
    id: 'PT_SKE',
    name: 'PT. SKE',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 31, trbInvCount: 0 },
      { period: 'MTD Jan 2026', newCount: 23, trbInvCount: 11 },
      { period: 'MTD Feb 2026', newCount: 24, trbInvCount: 0 },
      { period: 'MTD Mar 2026', newCount: 19, trbInvCount: 4 },
      { period: 'MTD Apr 2026', newCount: 21, trbInvCount: 5 },
      { period: 'MTD Mei 2026', newCount: 15, trbInvCount: 3 },
    ],
  },
  {
    id: 'PT_NEW_ET',
    name: 'PT. NEW ET',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 13, trbInvCount: 0 },
      { period: 'MTD Jan 2026', newCount: 3, trbInvCount: 2 },
      { period: 'MTD Feb 2026', newCount: 8, trbInvCount: 0 },
      { period: 'MTD Mar 2026', newCount: 11, trbInvCount: 1 },
      { period: 'MTD Apr 2026', newCount: 9, trbInvCount: 1 },
      { period: 'MTD Mei 2026', newCount: 6, trbInvCount: 1 },
    ],
  },
  {
    id: 'PT_BSRI',
    name: 'PT. BSRI',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 0, trbInvCount: 0 },
      { period: 'MTD Jan 2026', newCount: 0, trbInvCount: 0 },
      { period: 'MTD Feb 2026', newCount: 0, trbInvCount: 0 },
      { period: 'MTD Mar 2026', newCount: 0, trbInvCount: 0 },
      { period: 'MTD Apr 2026', newCount: 0, trbInvCount: 0 },
      { period: 'MTD Mei 2026', newCount: 0, trbInvCount: 0 },
    ],
  },
  {
    id: 'PT_SRB',
    name: 'PT. SRB',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 40, trbInvCount: 12 },
      { period: 'MTD Jan 2026', newCount: 22, trbInvCount: 4 },
      { period: 'MTD Feb 2026', newCount: 38, trbInvCount: 1 },
      { period: 'MTD Mar 2026', newCount: 30, trbInvCount: 5 },
      { period: 'MTD Apr 2026', newCount: 28, trbInvCount: 4 },
      { period: 'MTD Mei 2026', newCount: 18, trbInvCount: 3 },
    ],
  },
  {
    id: 'PT_BOI',
    name: 'PT. BOI',
    mtdHistory: [
      { period: 'MTD Des 2025', newCount: 0, trbInvCount: 1774 },
      { period: 'MTD Jan 2026', newCount: 16, trbInvCount: 1041 },
      { period: 'MTD Feb 2026', newCount: 0, trbInvCount: 758 },
      { period: 'MTD Mar 2026', newCount: 5, trbInvCount: 820 },
      { period: 'MTD Apr 2026', newCount: 8, trbInvCount: 890 },
      { period: 'MTD Mei 2026', newCount: 4, trbInvCount: 610 },
    ],
  },
];

// Helper to determine delay status display name/color
export const DELAY_STATUSES = {
  normal: { label: 'Kirim Hari Ini', color: 'bg-emerald-500', text: 'text-emerald-700 dark:text-emerald-300', fill: '#10b981', desc: 'Selesai hari ini / on time' },
  tunda_1: { label: 'Tunda > 1 Hari', color: 'bg-yellow-400', text: 'text-yellow-850 dark:text-yellow-350', fill: '#facc15', desc: 'Tunda TRB > 1 hari' },
  tunda_3: { label: 'Tunda > 3 Hari', color: 'bg-orange-500', text: 'text-orange-850 dark:text-orange-355', fill: '#f97316', desc: 'Tunda TRB > 3 hari' },
  tunda_7: { label: 'Tunda > 7 Hari', color: 'bg-red-600', text: 'text-red-800 dark:text-red-200', fill: '#dc2626', desc: 'Tunda TRB > 7 hari' },
};

export const RAW_DOCUMENTS: DocumentItem[] = [];

// Aggregated lists of years & months available for selection
export const REPORT_PERIODS = [
  { value: '2026-05', label: 'Mei 2026' },
  { value: '2026-04', label: 'April 2026' },
  { value: '2026-03', label: 'Maret 2026' },
  { value: '2026-02', label: 'Februari 2026' },
  { value: '2026-01', label: 'Januari 2026' },
  { value: '2025-12', label: 'Desember 2025' }
];
