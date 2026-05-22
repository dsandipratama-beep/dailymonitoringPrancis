export type DocType = 'TRB' | 'INV';
export type DocCategory = 'New' | 'Pending' | 'Resolved';
export type DelayStatus = 'normal' | 'tunda_1' | 'tunda_3' | 'tunda_7';

export interface DocumentItem {
  id: string;
  date: string; // format: YYYY-MM-DD
  type: DocType;
  category: DocCategory;
  delayStatus: DelayStatus;
  companyId: string;
  resolvedOn?: string; // format: YYYY-MM-DD, date on which it was completed/sent
}

export interface MtdMetric {
  period: string; // e.g. "MTD Des 2025", "MTD Jan 2026", "MTD Feb 2026", "MTD Mar 2027"
  newCount: number;
  trbInvCount: number;
}

export interface Company {
  id: string;
  name: string;
  mtdHistory: MtdMetric[];
}

export interface FilterState {
  startDate: string;
  endDate: string;
  companyId: string;
  category: 'ALL' | DocCategory;
  docType: 'ALL' | DocType;
  delayStatus: 'ALL' | DelayStatus;
  search: string;
}

export interface PerformanceSummary {
  companyName: string;
  newCount: number;
  pendingCount: number;
  totalTrbInv: number;
}
