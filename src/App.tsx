import React, { useState, useMemo } from 'react';
import { CalendarRange, Activity, CalendarDays, HelpCircle, FileSpreadsheet, Sparkles, Building, Moon, Sun, ShieldCheck, FileDown, Loader2 } from 'lucide-react';
import { FilterState, DocumentItem } from './types';
import { RAW_DOCUMENTS } from './data';
import { enrichDocumentForDate, getFormattedDateOffset } from './utils/documentHelper';
import Header from './components/Header';
import SummaryStats from './components/SummaryStats';
import Filters from './components/Filters';
import ReportDaily from './components/ReportDaily';
import ReportMonthly from './components/ReportMonthly';
import AdminPanel from './components/AdminPanel';
import ExecutiveSummary from './components/ExecutiveSummary';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

export default function App() {
  const [activeTab, setActiveTab] = useState<'daily' | 'monthly' | 'admin'>('daily');
  const [themeMode, setThemeMode] = useState<'light' | 'dark'>('light');
  
  // Ambil data awal dari localStorage sebagai fallback instan
  const [documents, setDocuments] = useState<DocumentItem[]>(() => {
    try {
      const local = localStorage.getItem('france_wh_documents');
      return local ? JSON.parse(local) : RAW_DOCUMENTS;
    } catch (e) {
      return RAW_DOCUMENTS;
    }
  });

  // Sinkronisasi data awal dengan API server Express jika berjalan
  React.useEffect(() => {
    const backupFromAPI = async () => {
      try {
        const response = await fetch('/api/documents');
        if (response.ok) {
          const remoteDocs = await response.json();
          if (remoteDocs) {
            setDocuments(remoteDocs);
            localStorage.setItem('france_wh_documents', JSON.stringify(remoteDocs));
          }
        }
      } catch (err) {
        console.log('Backend API offline, berjalan di mode client-side standalone.', err);
      }
    };
    backupFromAPI();
  }, []);

  // Back up data ke localStorage setiap kali state documents berubah
  React.useEffect(() => {
    localStorage.setItem('france_wh_documents', JSON.stringify(documents));
  }, [documents]);

  // Initialize filters starting per today dynamically with clean slate
  const [filters, setFilters] = useState<FilterState>(() => {
    const today = getFormattedDateOffset(0);
    return {
      startDate: today, // Mulai per tanggal hari ini
      endDate: today,   
      companyId: 'ALL',
      category: 'ALL',
      docType: 'ALL',
      delayStatus: 'ALL',
      search: '',
    };
  });

  // Unique list of dates in historical records for custom components use
  const availableDates = useMemo(() => {
    const dates = documents.map(doc => doc.date);
    return Array.from(new Set(dates)).sort();
  }, [documents]);

  // Filter raw documents based on filters select
  const filteredDocs = useMemo<DocumentItem[]>(() => {
    return documents
      .map(doc => enrichDocumentForDate(doc, filters.startDate))
      .filter(doc => {
        // 1. Date filter (Daily tab looks at startDate exactly, other tabs look at range)
        if (activeTab === 'daily') {
          if (doc.date !== filters.startDate) {
            const isPastPending = doc.category === 'Pending' && doc.date < filters.startDate;
            if (!isPastPending) return false;
          }
        } else {
          if (doc.date < filters.startDate || doc.date > filters.endDate) return false;
        }

        // 2. Company PT filter
        if (filters.companyId !== 'ALL' && doc.companyId !== filters.companyId) {
          return false;
        }

        // 3. Category (New vs Pending)
        if (filters.category !== 'ALL' && doc.category !== filters.category) {
          return false;
        }

        // 4. Type (TRB vs INV)
        if (filters.docType !== 'ALL' && doc.type !== filters.docType) {
          return false;
        }

        // 5. Delay Status
        if (filters.delayStatus !== 'ALL' && doc.delayStatus !== filters.delayStatus) {
          return false;
        }

        // 6. Search ID filter
        if (filters.search.trim() !== '') {
          const term = filters.search.toLowerCase();
          if (!doc.id.toLowerCase().includes(term)) {
            return false;
          }
        }

        return true;
      });
  }, [filters, activeTab, documents]);

  const toggleTheme = () => {
    setThemeMode(prev => prev === 'light' ? 'dark' : 'light');
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  const handleDownloadPDF = async () => {
    const element = document.getElementById('dashboard-capture-area');
    if (!element) return;
    
    setIsGeneratingPdf(true);
    try {
      // Small pause to let any UI updates or layout changes settle
      await new Promise(resolve => setTimeout(resolve, 300));

      const canvas = await html2canvas(element, {
        scale: 1.5, // 1.5 is ideal for modern screens and avoids browser out-of-memory
        useCORS: true,
        allowTaint: true,
        logging: false,
        scrollX: 0,
        scrollY: 0,
        backgroundColor: themeMode === 'dark' ? '#0b0f19' : '#f8fafc', // match active looking background
        onclone: (clonedDoc) => {
          const el = clonedDoc.getElementById('dashboard-capture-area');
          if (el) {
            el.style.padding = '12px';
            el.style.width = '1200px'; // Lock a consistent width for pdf render quality
          }
        }
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      
      const imgWidth = 210; // A4 layout width in mm
      const pageHeight = 295; // A4 layout page height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
      heightLeft -= pageHeight;

      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight, undefined, 'FAST');
        heightLeft -= pageHeight;
      }

      const activeLabel = activeTab === 'daily' ? 'Harian' : 'Bulanan';
      const dateName = filters.startDate;
      pdf.save(`Dashboard_Prancis_${activeLabel}_${dateName}.pdf`);
    } catch (error) {
      console.error('Gagal membuat PDF:', error);
      alert('Gagal mengunduh PDF Dashboard: ' + (error instanceof Error ? error.message : String(error)));
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  React.useEffect(() => {
    if (themeMode === 'dark') {
      document.documentElement.classList.add('dark');
      document.body.className = "bg-slate-950 text-slate-100";
    } else {
      document.documentElement.classList.remove('dark');
      document.body.className = "bg-slate-50 text-slate-800";
    }
  }, [themeMode]);

  return (
    <div className={`${themeMode === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'} min-h-screen font-sans transition-colors duration-300 flex flex-col`}>
      {/* High-Fidelity header indicating France Warehouse Dashboard */}
      <Header currentDateStr={filters.startDate} />

      {/* Primary layout contents container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:px-6 lg:px-8 space-y-6">
        
        {/* Under-header toolbar featuring tab selects and theme toggle buttons */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 px-4 py-3.5 rounded-2xl gap-3 shadow-sm">
          
          {/* Main report mode tab triggers and Admin Menu */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white dark:bg-slate-950 p-1 border border-slate-200/80 dark:border-slate-800 rounded-xl w-full sm:w-auto shadow-sm">
            {/* Daily tab */}
            <button
              onClick={() => {
                setActiveTab('daily');
                // Auto restore harian focus to today
                setFilters(prev => ({ ...prev, startDate: getFormattedDateOffset(0) }));
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'daily'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-650 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 shadow-xs font-extrabold'
                  : 'text-slate-650 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100/60 dark:hover:bg-slate-850/60'
              }`}
            >
              <CalendarRange className="w-4 h-4" />
              <span>Laporan Harian</span>
            </button>

            {/* Monthly tab */}
            <button
              onClick={() => {
                setActiveTab('monthly');
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'monthly'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-650 dark:text-indigo-400 border border-indigo-100 dark:border-indigo-900/60 shadow-xs font-extrabold'
                  : 'text-slate-650 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100/60 dark:hover:bg-slate-850/60'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span>Arsip Bulanan (MTD)</span>
            </button>

            {/* Dedicated Admin Portal Tab Menu */}
            <button
              onClick={() => {
                setActiveTab('admin');
              }}
              className={`flex-1 sm:flex-initial flex items-center justify-center space-x-2 px-4 py-2 rounded-lg text-xs font-extrabold transition-all border cursor-pointer ${
                activeTab === 'admin'
                  ? 'bg-violet-50 dark:bg-violet-950/45 text-violet-700 dark:text-violet-400 border-violet-150 dark:border-violet-900 shadow-xs'
                  : 'bg-white dark:bg-slate-950 text-violet-650 dark:text-violet-400 border-slate-200 dark:border-slate-800 hover:bg-violet-50/60 dark:hover:bg-violet-950/20'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Portal Input Admin PT</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
            {/* Quick Toggle Link back and forth between normal view and active admin portal */}
            <button
              onClick={() => setActiveTab(prev => prev === 'admin' ? 'daily' : 'admin')}
              className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer select-none ${
                activeTab === 'admin'
                  ? 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/45 dark:text-violet-400 dark:border-violet-900/60'
                  : 'bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 hover:bg-slate-100/80'
              }`}
              title="Saklar cepat antara Dasbor Utama dan Portal Admin"
            >
              <ShieldCheck className={`w-4 h-4 ${activeTab === 'admin' ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'}`} />
              <span>{activeTab === 'admin' ? 'Buka Dashboard' : 'Akses Portal Admin'}</span>
            </button>

            {/* Context/Location tag */}
            <div className="text-[10px] uppercase tracking-widest font-bold text-slate-400 flex items-center space-x-1">
              <Building className="w-3.5 h-3.5 text-indigo-500" />
              <span>Status: <strong className="text-emerald-500 font-extrabold">LIVE SYNC</strong></span>
            </div>

            {/* Dynamic PDF Downloader of the precise Dashboard view */}
            {activeTab !== 'admin' && (
              <button
                disabled={isGeneratingPdf}
                onClick={handleDownloadPDF}
                className="flex items-center space-x-1.5 px-3 py-2 bg-gradient-to-r from-rose-505 to-red-600 hover:from-rose-600 hover:to-red-700 text-white disabled:opacity-50 text-xs font-black rounded-xl shadow-sm transition-all cursor-pointer group"
                title="Unduh seluruh tampilan laporan dashboard persis seperti yang Anda lihat saat ini"
              >
                {isGeneratingPdf ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>Sedang Menyusun...</span>
                  </>
                ) : (
                  <>
                    <FileDown className="w-4 h-4 group-hover:scale-110 duration-200 shrink-0" />
                    <span>Download PDF Dashboard</span>
                  </>
                )}
              </button>
            )}

            {/* Real-time single theme toggler without labels */}
            <button 
              onClick={toggleTheme}
              className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800/80 hover:bg-slate-200/60 dark:hover:bg-slate-900 transition-all cursor-pointer text-slate-500 dark:text-slate-400 shadow-sm shrink-0 group"
              title={themeMode === 'light' ? 'Nyalakan Mode Gelap' : 'Nyalakan Mode Terang'}
            >
              <div className="relative w-4.5 h-4.5 flex items-center justify-center">
                {themeMode === 'light' ? (
                  <Moon className="w-4.5 h-4.5 text-indigo-650 transition-all group-hover:scale-110 duration-200" />
                ) : (
                  <Sun className="w-4.5 h-4.5 text-amber-400 fill-amber-400/20 transition-all group-hover:rotate-45 duration-300" />
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Render Dashboard Filters & Statistics ONLY when not on the Admin Input view */}
        {activeTab !== 'admin' && (
          <div id="dashboard-capture-area" className="space-y-6 p-1 rounded-2xl">
            {/* Dynamic Filters component */}
            <Filters 
              filters={filters} 
              setFilters={setFilters} 
              availableDates={availableDates} 
            />

            {/* Bento Top KPI Summary cards */}
            <SummaryStats filteredDocs={filteredDocs} allDocs={documents} />

            {/* Dynamic Executive Summary card */}
            <ExecutiveSummary filteredDocs={filteredDocs} />

            {/* Render Active Reports tabs inside Dashboard Monitoring */}
            <div className="space-y-4">
              {activeTab === 'daily' && (
                <ReportDaily 
                  filters={filters} 
                  filteredDocs={filteredDocs} 
                  allDocs={documents}
                  setDocuments={setDocuments}
                />
              )}

              {activeTab === 'monthly' && (
                <ReportMonthly 
                  filters={filters}
                  allDocs={documents}
                />
              )}
            </div>
          </div>
        )}

        {/* Dedicated Admin Input Workspace portal of PT Transactions (TRB & Invoices) */}
        {activeTab === 'admin' && (
          <div className="border border-violet-100 dark:border-slate-800/60 rounded-2xl overflow-hidden shadow-md animate-fade-in">
            <AdminPanel 
              documents={documents} 
              setDocuments={setDocuments} 
              currentDate={filters.startDate} 
            />
          </div>
        )}
      </main>

      {/* Elegant minimalist footer */}
      <footer className="mt-auto border-t border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 py-4.5 text-center text-xs text-slate-400 transition-colors duration-200">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-2">
          <span>
            © 2026 French Logistics Group • <strong>Warehouse Prancis</strong>
          </span>
          <span className="flex items-center space-x-1.5 font-semibold text-indigo-650 dark:text-indigo-400 font-mono">
            <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
            <span>ID Agen: SYSTEM_ONLINE • V2.5.0</span>
          </span>
        </div>
      </footer>
    </div>
  );
}
