import React, { useState, useMemo, useEffect } from 'react';
import { ShieldCheck, PlusCircle, Trash2, Calendar, FileText, CheckCircle2, Clock, RotateCcw, AlertTriangle, Sparkles, UserCheck, Check, RefreshCw, Filter, Truck, ExternalLink, FileSpreadsheet, LogIn, LogOut, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { COMPANIES, DELAY_STATUSES } from '../data';
import { DocumentItem, DocType, DocCategory, DelayStatus } from '../types';
import { enrichDocumentForDate } from '../utils/documentHelper';
import { 
  initSheetsAuth, 
  googleSheetsSignIn, 
  googleSheetsSignOut, 
  createNewSpreadsheet, 
  syncDocumentsToSheet 
} from '../utils/googleSheetsHelper';

interface AdminPanelProps {
  documents: DocumentItem[];
  setDocuments: React.Dispatch<React.SetStateAction<DocumentItem[]>>;
  currentDate: string;
}

export default function AdminPanel({ documents, setDocuments, currentDate }: AdminPanelProps) {
  // Active Admin character choice
  const [selectedAdminCompanyId, setSelectedAdminCompanyId] = useState<string>('PT_BAPJ');
  
  // Google Sheets Sync States
  const [googleUser, setGoogleUser] = useState<any>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [spreadsheetId, setSpreadsheetId] = useState<string>(() => localStorage.getItem('france_wh_sheet_id') || '');
  const [spreadsheetUrl, setSpreadsheetUrl] = useState<string>(() => localStorage.getItem('france_wh_sheet_url') || '');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncSuccess, setSyncSuccess] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Initialize sheets auth on load
  useEffect(() => {
    const unsubscribe = initSheetsAuth(
      (user, token) => {
        setGoogleUser(user);
        setGoogleToken(token);
      },
      () => {
        setGoogleUser(null);
        setGoogleToken(null);
      }
    );
    return () => unsubscribe();
  }, []);

  const handleGoogleLogin = async () => {
    try {
      setSyncError(null);
      const res = await googleSheetsSignIn();
      if (res) {
        setGoogleUser(res.user);
        setGoogleToken(res.accessToken);
      }
    } catch (err: any) {
      setSyncError(err?.message || 'Gagal login dengan akun Google Anda.');
    }
  };

  const handleGoogleLogout = async () => {
    await googleSheetsSignOut();
    setGoogleUser(null);
    setGoogleToken(null);
  };

  const handleCreateNewSheet = async () => {
    if (!googleToken) return;
    try {
      setSyncError(null);
      setIsSyncing(true);
      const { id, url } = await createNewSpreadsheet(`Master Laporan Warehouse Prancis - ${new Date().toLocaleDateString('id-ID')}`, googleToken);
      setSpreadsheetId(id);
      setSpreadsheetUrl(url);
      localStorage.setItem('france_wh_sheet_id', id);
      localStorage.setItem('france_wh_sheet_url', url);
    } catch (err: any) {
      setSyncError(err?.message || 'Gagal membuat Spreadsheet baru.');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleManualSheetIdChange = (id: string) => {
    setSpreadsheetId(id);
    localStorage.setItem('france_wh_sheet_id', id);
    if (id) {
      const url = `https://docs.google.com/spreadsheets/d/${id}/edit`;
      setSpreadsheetUrl(url);
      localStorage.setItem('france_wh_sheet_url', url);
    } else {
      setSpreadsheetUrl('');
      localStorage.removeItem('france_wh_sheet_url');
    }
  };

  const handleSyncNow = async () => {
    if (!googleToken || !spreadsheetId) return;
    try {
      setSyncError(null);
      setIsSyncing(true);
      setSyncSuccess(false);

      const companyMap = COMPANIES.reduce((acc, curr) => {
        acc[curr.id] = curr.name;
        return acc;
      }, {} as Record<string, string>);

      await syncDocumentsToSheet(spreadsheetId, googleToken, documents, companyMap);
      setSyncSuccess(true);
      setTimeout(() => setSyncSuccess(false), 5000);
    } catch (err: any) {
      setSyncError(err?.message || 'Gagal menyinkronkan data ke Google Sheet.');
    } finally {
      setIsSyncing(false);
    }
  };
  
  // Form fields state
  const [docType, setDocType] = useState<DocType>('TRB');
  const [docCategory, setDocCategory] = useState<DocCategory>('New');
  const [delayStatus, setDelayStatus] = useState<DelayStatus>('normal');
  const [customDocId, setCustomDocId] = useState<string>('');
  const [docDate, setDocDate] = useState<string>(currentDate);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);
  const [successMsg, setSuccessMsg] = useState<string>('');
  const [showResetConfirm, setShowResetConfirm] = useState<boolean>(false);

  // Keep track of documents added specifically during this browser session
  const [sessionInputs, setSessionInputs] = useState<DocumentItem[]>([]);

  // Only show newly inputted documents for the chosen current docDate? (True by default as requested to prevent clutter)
  const [onlyShowCurrentDateInputs, setOnlyShowCurrentDateInputs] = useState<boolean>(true);

  // Daftar Dokumen yang diinput hari ini (dari database global atau session)
  const todayDocuments = useMemo(() => {
    let list: DocumentItem[] = [];
    if (onlyShowCurrentDateInputs) {
      // Tampilkan seluruh dokumen yang memiliki tanggal input sama dengan docDate
      list = documents.filter(d => d.date === docDate);
    } else {
      // Jika filter 'Hari Ini' dimatikan, tampilkan gabungan sessionInputs dengan dokumen hari ini
      const ids = new Set(sessionInputs.map(s => s.id));
      const todayDocs = documents.filter(d => d.date === docDate);
      todayDocs.forEach(d => ids.add(d.id));
      list = documents.filter(d => ids.has(d.id));
    }
    // Hilangkan yang jalan hari ini (category === 'New' / Jalan Hari Ini)
    return list.filter(d => enrichDocumentForDate(d, docDate).category !== 'New');
  }, [documents, sessionInputs, docDate, onlyShowCurrentDateInputs]);

  // Prior pending documents for the currently selected company (PT) which have a date previous to the active docDate
  const priorPendingDocs = useMemo(() => {
    return documents
      .filter(doc => {
        if (doc.companyId !== selectedAdminCompanyId) return false;
        if (doc.date >= docDate) return false;
        // If it was already resolved on or before the current docDate, hide it from the pending resolution panel
        if (doc.resolvedOn && docDate >= doc.resolvedOn) return false;
        return true;
      })
      .map(doc => enrichDocumentForDate(doc, docDate))
      .filter(doc => doc.delayStatus !== 'normal');
  }, [documents, selectedAdminCompanyId, docDate]);

  // Mark pending documents of previous days as already sent (Release & Remove)
  const handleResolvePending = async (id: string) => {
    // Sinkronisasi dengan API backend
    try {
      await fetch(`/api/documents/${encodeURIComponent(id)}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resolvedOn: docDate })
      });
    } catch (e) {
      console.log('Backend offline, status penyelesaian hanya disimpan di local memory.');
    }

    setDocuments(prev => prev.map(d => d.id === id ? { ...d, resolvedOn: docDate } : d));
    setSessionInputs(prev => prev.map(d => d.id === id ? { ...d, resolvedOn: docDate } : d));
  };

  // Get active company object
  const activeCompany = COMPANIES.find(c => c.id === selectedAdminCompanyId) || COMPANIES[0];

  // Auto generator helper for document IDs to match real logistics patterns
  const generateRandomDocId = (type: DocType, companyId: string) => {
    const ptCode = companyId.replace('PT_', '');
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const randAlpha = String.fromCharCode(65 + Math.floor(Math.random() * 26)) + String.fromCharCode(65 + Math.floor(Math.random() * 26));
    
    if (type === 'TRB') {
      // e.g. TRB/2605/BAPJ/9482
      return `TRB/2605/${ptCode}/${randNum}`;
    } else {
      // e.g. BAPJ-INV/2605-9482
      return `${ptCode}-INV/2605-${randNum}`;
    }
  };

  const handleTriggerAutoGenerate = (e: React.MouseEvent) => {
    e.preventDefault();
    const newId = generateRandomDocId(docType, selectedAdminCompanyId);
    setCustomDocId(newId);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    const trimmedId = customDocId.trim();
    if (!trimmedId) {
      alert('Mohon isi atau generate Nomor Dokumen ID!');
      return;
    }

    // Check duplicate ID
    if (documents.some(d => d.id.toLowerCase() === trimmedId.toLowerCase())) {
      alert(`ID Dokumen "${trimmedId}" sudah terdaftar di sistem database.`);
      return;
    }

    // Create item
    const newItem: DocumentItem = {
      id: trimmedId,
      date: docDate,
      type: docType,
      category: docCategory,
      delayStatus: docCategory === 'Pending' ? delayStatus : 'normal',
      companyId: selectedAdminCompanyId
    };

    // Sinkronisasi dengan API backend
    try {
      await fetch('/api/documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      });
    } catch (e) {
      console.log('Backend offline, transaksi baru hanya dicatat di local memory.');
    }

    // Update global state and tracking lists
    setDocuments(prev => [newItem, ...prev]);
    setSessionInputs(prev => [newItem, ...prev]);
    
    // UI Feedback
    setIsSuccess(true);
    setSuccessMsg(`Dokumen ${newItem.id} milik ${activeCompany.name} berhasil direkam ke master ledger!`);
    
    // Clear inputs or reset
    setCustomDocId('');
    setDocCategory('New');
    setDelayStatus('normal');
    
    setTimeout(() => {
      setIsSuccess(false);
    }, 4000);
  };

  // Revoke/Delete document
  const handleRevoke = async (id: string) => {
    // Sinkronisasi dengan API backend
    try {
      await fetch(`/api/documents/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
    } catch (e) {
      console.log('Backend offline, penarikan input dokumen hanya diterapkan di local memory.');
    }

    setDocuments(prev => prev.filter(d => d.id !== id));
    setSessionInputs(prev => prev.filter(d => d.id !== id));
  };

  // Factory reset to original documents
  const handleFactoryReset = () => {
    setShowResetConfirm(true);
  };

  const executeFactoryReset = async () => {
    try {
      await fetch('/api/documents/reset', { method: 'POST' });
    } catch (e) {
      console.log('Backend offline, pembersihan database diselesaikan lewat segarkan browser.');
    }
    localStorage.removeItem('france_wh_documents');
    window.location.reload();
  };

  return (
    <div id="admin-control-center" className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800/90 shadow-lg rounded-2xl p-6 space-y-6">
      
      {/* Admin Panel Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center pb-4 border-b border-slate-100 dark:border-slate-800 gap-4">
        <div>
          <h2 className="text-lg font-black text-slate-850 dark:text-slate-100 flex items-center space-x-2.5">
            <span className="p-1.5 bg-indigo-600 text-white rounded-lg inline-block">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <span>Portal Input Data Admin PT (Multi-Company Ledger)</span>
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Simulasi otorisasi kantor cabang untuk input dokumen TRB atau Invoice harian baik yang terproses ataupun tertunda.
          </p>
        </div>

        {/* Restore Original Preset Trigger */}
        <button
          onClick={handleFactoryReset}
          className="flex items-center space-x-1.5 px-3 py-1.5 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:text-rose-400 border border-rose-200/50 dark:border-rose-900/40 rounded-lg cursor-pointer transition-colors"
          title="Reset semua data hasil input sesi ini ke awal"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Database</span>
        </button>
      </div>

      {/* GOOGLE SHEETS AUTOMATED SYNC CARD (METODE 2) */}
      <div className="bg-slate-50 dark:bg-slate-900/40 border border-slate-200 dark:border-slate-800 p-5 rounded-2xl space-y-4 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 border-b border-slate-200/70 dark:border-slate-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="flex h-2.5 w-2.5 relative">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${googleUser ? 'bg-emerald-400' : 'bg-amber-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${googleUser ? 'bg-emerald-500' : 'bg-amber-500'}`}></span>
              </span>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                Sinkronisasi Otomatis Google Sheets (Metode 2)
              </h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Hubungkan akun Google Anda dan sinkronisasikan seluruh records master logistik secara riil ke Google Spreadsheet.
            </p>
          </div>

          <div>
            {!googleUser ? (
              <button
                onClick={handleGoogleLogin}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-bold rounded-lg cursor-pointer transition-all shadow-sm"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
                  <path
                    fill="#EA4335"
                    d="M12 5.04c1.61 0 3.06.55 4.2 1.6l3.15-3.15C17.43 1.68 14.9 1 12 1 7.35 1 3.4 3.65 1.56 7.56l3.86 3C6.34 7.56 8.94 5.04 12 5.04z"
                  />
                  <path
                    fill="#4285F4"
                    d="M23.49 12.27c0-.81-.07-1.59-.2-2.35H12v4.51h6.46c-.29 1.48-1.14 2.73-2.43 3.58l3.77 2.92c2.2-2.03 3.49-5.01 3.49-8.66z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.42 14.44a6.99 6.99 0 0 1 0-4.88l-3.86-3a11.96 11.96 0 0 0 0 10.88l3.86-3z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c3.24 0 5.97-1.07 7.96-2.92l-3.77-2.92c-1.1.74-2.52 1.18-4.19 1.18-3.06 0-5.66-2.52-6.58-5.52l-3.86 3C3.4 20.35 7.35 23 12 23z"
                  />
                </svg>
                <span>Masuk dengan Google</span>
              </button>
            ) : (
              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300 block">
                    {googleUser.displayName || 'Akun Google'}
                  </span>
                  <span className="text-[10px] text-slate-500 block -mt-0.5">
                    {googleUser.email}
                  </span>
                </div>
                <button
                  onClick={handleGoogleLogout}
                  className="p-1 px-2.5 text-[10px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/20 dark:text-rose-400 border border-slate-200/50 dark:border-slate-800 rounded-lg cursor-pointer transition-colors"
                  title="Keluar dari Akun Google"
                >
                  Keluar
                </button>
              </div>
            )}
          </div>
        </div>

        {googleUser ? (
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
            <div className="md:col-span-8 space-y-1.5">
              <label className="text-[10px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
                ID Dokumen Google Spreadsheet Target
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={spreadsheetId}
                  onChange={(e) => handleManualSheetIdChange(e.target.value)}
                  placeholder="Masukkan Google Spreadsheet ID Anda di sini..."
                  className="flex-1 min-w-0 bg-white dark:bg-slate-950 border border-slate-200/90 dark:border-slate-800 text-slate-800 dark:text-slate-250 rounded-xl px-3.5 py-2 text-xs focus:ring-1 focus:ring-indigo-500 focus:outline-none"
                />
                
                <button
                  onClick={handleCreateNewSheet}
                  disabled={isSyncing}
                  className="px-3 py-2 bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/40 dark:hover:bg-indigo-950/60 text-indigo-750 dark:text-indigo-400 text-xs font-bold rounded-xl border border-indigo-200/50 dark:border-indigo-900/40 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
                  title="Biarkan sistem membuat file spreadsheet baru secara otomatis di Drive Anda"
                >
                  Buat Baru
                </button>
              </div>
            </div>

            <div className="md:col-span-4 flex items-end">
              <button
                onClick={handleSyncNow}
                disabled={isSyncing || !spreadsheetId}
                className={`w-full flex items-center justify-center space-x-1.5 px-4 py-2 text-xs font-bold rounded-xl transition-all shadow-sm cursor-pointer ${
                  isSyncing
                    ? 'bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-600 border border-slate-200 dark:border-slate-850 cursor-not-allowed'
                    : 'bg-indigo-650 hover:bg-indigo-700 text-white border border-indigo-700'
                }`}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Sinkronisasi...' : 'Sinkronisasi Sekarang'}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center space-x-2 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-700 dark:text-amber-400 text-[11px] font-medium leading-relaxed">
            <Lock className="w-4 h-4 flex-shrink-0" />
            <span>
              Silakan hubungkan akun Google Anda terlebih dahulu untuk memulai sync database riil ke spreadsheet.
            </span>
          </div>
        )}

        {spreadsheetUrl && (
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-3 bg-emerald-500/5 border border-emerald-500/10 rounded-xl gap-2">
            <div className="flex items-center space-x-1.5 text-emerald-800 dark:text-emerald-400 text-[11px] font-semibold">
              <FileSpreadsheet className="w-4 h-4" />
              <span>Spreadsheet Anda siap tersambung!</span>
            </div>
            
            <a
              href={spreadsheetUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center space-x-1 text-xs font-extrabold text-emerald-650 hover:text-emerald-700 dark:text-emerald-400 dark:hover:text-emerald-300 hover:underline cursor-pointer"
            >
              <span>Buka Google Spreadsheet</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {syncSuccess && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-850 dark:text-emerald-300 rounded-xl text-xs font-bold flex items-center space-x-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <span>Sinkronisasi Berhasil! Database logistik Warehouse Prancis Anda telah di-sync ke Google Sheet.</span>
          </div>
        )}

        {syncError && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-800 dark:text-rose-400 rounded-xl text-xs font-bold flex items-center space-x-2">
            <AlertTriangle className="w-4 h-4 text-rose-500" />
            <span>Kesalahan: {syncError}</span>
          </div>
        )}
      </div>

      {/* STEP 1: Select Active PT Identity */}
      <div className="space-y-2.5">
        <label className="text-xs font-extrabold text-slate-400 uppercase tracking-widest block">
          1. Pilih Identitas PT Admin Penginput:
        </label>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
          {COMPANIES.map(company => {
            const isSelected = company.id === selectedAdminCompanyId;
            return (
              <button
                key={company.id}
                onClick={() => {
                  setSelectedAdminCompanyId(company.id);
                  // Trigger clear success message
                  setIsSuccess(false);
                }}
                className={`flex flex-col items-center justify-center p-3 rounded-xl border text-center transition-all cursor-pointer ${
                  isSelected 
                    ? 'bg-indigo-50/70 border-indigo-500 dark:bg-indigo-950/50 dark:border-indigo-500 shadow-sm'
                    : 'bg-white border-slate-200 dark:bg-slate-950/45 dark:border-slate-800/80 hover:bg-slate-50/50 dark:hover:bg-indigo-950/10 shadow-xs'
                }`}
              >
                <span className={`w-2 h-2 rounded-full mb-1.5 ${isSelected ? 'bg-indigo-600 animate-pulse' : 'bg-slate-300 dark:bg-slate-700'}`}></span>
                <span className={`text-xs font-bold ${isSelected ? 'text-indigo-950 dark:text-indigo-400' : 'text-slate-600 dark:text-slate-400'}`}>
                  {company.name}
                </span>
                <span className="text-[9px] text-slate-400 mt-0.5 font-mono">FR-{company.id.substring(3, 7) || 'WHS'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Role active status badge */}
      <div className="bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5">
        <div className="flex items-center space-x-2 text-xs">
          <UserCheck className="w-4 h-4 text-emerald-500" />
          <span className="text-slate-600 dark:text-slate-350 font-medium">
            Otoritas Aktif Sesi: <strong className="text-indigo-650 dark:text-indigo-400">Administrator {activeCompany.name}</strong>
          </span>
        </div>
        <span className="text-[10px] font-mono font-bold uppercase py-0.5 px-2 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-400 tracking-wider">
          Ledger Terbuka untuk Diisi
        </span>
      </div>

      {/* STEP 2: Input Details Form */}
      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50/50 dark:bg-slate-950/20 p-5 rounded-2xl border border-slate-150 dark:border-slate-850">
        
        {/* Left column fields */}
        <div className="space-y-4">
          
          {/* Document Type Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 block">Tipe Dokumen:</label>
            <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm">
              <button
                type="button"
                onClick={() => setDocType('TRB')}
                className={`py-1.5 text-xs font-bold rounded transition-all cursor-pointer ${
                  docType === 'TRB' 
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-650 dark:text-indigo-400 border border-indigo-100/50 dark:border-indigo-900 shadow-sm font-extrabold' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-650 dark:hover:text-indigo-400'
                }`}
              >
                Tanda Rilis Barang (TRB)
              </button>
              <button
                type="button"
                onClick={() => setDocType('INV')}
                className={`py-1.5 text-xs font-bold rounded transition-all cursor-pointer ${
                  docType === 'INV' 
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-650 dark:text-indigo-400 border border-indigo-100/50 dark:border-indigo-900 shadow-sm font-extrabold' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-650 dark:hover:text-indigo-400'
                }`}
              >
                Invoice Penjualan (INV)
              </button>
            </div>
          </div>

          {/* Document Category Selection */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 block">Kategori Status Dokumen:</label>
            <div className="grid grid-cols-2 gap-2 bg-white dark:bg-slate-950 p-1 border border-slate-200 dark:border-slate-800 rounded-lg shadow-sm">
              <button
                type="button"
                onClick={() => setDocCategory('New')}
                className={`py-1.5 text-xs font-bold rounded transition-all cursor-pointer ${
                  docCategory === 'New' 
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-650 dark:text-indigo-400 border border-indigo-100/50 dark:border-indigo-900 shadow-sm font-extrabold' 
                    : 'text-slate-600 dark:text-slate-300 hover:text-indigo-650 dark:hover:text-indigo-400'
                }`}
              >
                Jalan Hari Ini (New)
              </button>
              <button
                type="button"
                onClick={() => setDocCategory('Pending')}
                className={`py-1.5 text-xs font-bold rounded transition-all cursor-pointer ${
                  docCategory === 'Pending' 
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-650 dark:text-indigo-400 border border-indigo-100/50 dark:border-indigo-900 shadow-sm font-extrabold' 
                    : 'text-slate-600 dark:text-slate-350 hover:text-indigo-650 dark:hover:text-indigo-400'
                }`}
              >
                Tertunda (Pending)
              </button>
            </div>

            {/* Delay Category Selector if status is Pending */}
            {docCategory === 'Pending' && (
              <div className="mt-2.5 p-3 rounded-xl bg-orange-50 dark:bg-orange-950/20 border border-orange-200 dark:border-orange-900/60 space-y-2">
                <label className="text-[10px] sm:text-xs font-extrabold text-orange-700 dark:text-orange-450 block tracking-wide uppercase">
                  Pilihan Tunda Sesuai Kategori Warna / Hari:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { value: 'normal', label: 'Kirim Hari Ini', css: 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800/80 text-emerald-800 dark:text-emerald-400' },
                      { value: 'tunda_1', label: 'Tunda > 1 Hari', css: 'bg-yellow-50 dark:bg-yellow-950/40 border-yellow-200 dark:border-yellow-800/80 text-yellow-800 dark:text-yellow-400' },
                      { value: 'tunda_3', label: 'Tunda > 3 Hari', css: 'bg-orange-50 dark:bg-orange-950/40 border-orange-200 dark:border-orange-850/85 text-orange-850 dark:text-orange-400' },
                      { value: 'tunda_7', label: 'Tunda > 7 Hari', css: 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80 text-rose-800 dark:text-rose-400' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = delayStatus === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setDelayStatus(opt.value)}
                        className={`py-2 px-2.5 rounded-lg border text-xs font-bold text-center transition-all cursor-pointer ${
                          isSelected 
                            ? `${opt.css} shadow-xs font-extrabold border-orange-400 dark:border-orange-500 ring-1 ring-orange-400`
                            : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-950 dark:hover:bg-slate-900 dark:text-slate-350 dark:border-slate-800'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}


          </div>

          {/* Document ID with Auto Generator option */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-bold text-slate-500 block">Nomor ID Dokumen:</label>
              <button
                type="button"
                onClick={handleTriggerAutoGenerate}
                className="flex items-center space-x-1 text-[10px] font-bold text-indigo-650 hover:text-indigo-800 dark:text-indigo-400 dark:hover:text-indigo-300 cursor-pointer bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded transition-colors"
              >
                <Sparkles className="w-3 h-3 animate-pulse" />
                <span>Auto-Generate ID</span>
              </button>
            </div>
            <input
              type="text"
              value={customDocId}
              onChange={(e) => setCustomDocId(e.target.value)}
              placeholder={docType === 'TRB' ? 'Contoh: TRB/2605/SH0095' : 'Contoh: SHM-INV/2605-001'}
              className="w-full text-xs font-mono font-semibold px-3 py-2 bg-slate-900 border border-slate-700 dark:border-slate-800 rounded-lg text-white focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 placeholder:text-slate-400"
            />
          </div>

          {/* Document Date picker */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-500 flex items-center space-x-1.5">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              <span>Tanggal Posting Transaksi (Siklus):</span>
            </label>
            <input
              type="date"
              value={docDate}
              onChange={(e) => setDocDate(e.target.value)}
              className="w-full text-xs font-mono font-bold px-3 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

        </div>

        {/* Right column fields */}
        <div className="space-y-4 flex flex-col justify-between">
          


          {/* Submit register button */}
          <button
            type="submit"
            className="w-full flex items-center justify-center space-x-2 py-2.5 px-4 bg-indigo-650 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow-md cursor-pointer transition-all hover:translate-y-[-1px] select-none text-center"
          >
            <PlusCircle className="w-4.5 h-4.5" />
            <span>Kirim &amp; Catat Transaksi PT</span>
          </button>

        </div>
      </form>

      {/* SUCCESS CONFIRMATION LIGHTBOX/NOTIFICATION */}
      {/* SUCCESS CONFIRMATION LIGHTBOX/NOTIFICATION */}
      {isSuccess && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 p-4 rounded-xl flex items-center space-x-3 text-emerald-850 dark:text-emerald-300 text-xs animate-fade-in font-medium">
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* SECTION: PENDING DOCUMENTS RESOLUTION (Hapus pending tanggal sebelumnya jika sudah terkirim) */}
      <motion.div 
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="border-t border-slate-200/60 dark:border-slate-800/80 pt-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
          <div>
            <h3 className="text-xs font-black text-slate-850 dark:text-slate-100 uppercase tracking-wider flex items-center space-x-2">
              <Truck className="w-4 h-4 text-orange-500 animate-pulse shrink-0" />
              <span>Daftar Dokumen Pending di Tanggal Sebelumnya ({activeCompany.name})</span>
            </h3>
            <p className="text-[11px] text-slate-500">
              Admin PT bisa menyelesaikan/menghapus dokumen pending dari hari lampau (sebelum {docDate}) jika barang tersebut sudah terkirim.
            </p>
          </div>
          <span className="text-[10px] bg-orange-100 text-orange-850 dark:bg-orange-950/30 dark:text-orange-400 font-bold px-2 py-0.5 rounded-full shrink-0">
            {priorPendingDocs.length} Pending Lampau
          </span>
        </div>

        {priorPendingDocs.length === 0 ? (
          <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-xl text-center text-xs text-slate-450 border border-slate-200/40 dark:border-slate-850">
            ✅ Tidak ada dokumen tertunda dari tanggal sebelumnya untuk <strong className="text-indigo-650 dark:text-indigo-400">{activeCompany.name}</strong> sebelum tanggal {docDate}.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border border-slate-200/60 dark:border-slate-800/75 rounded-xl overflow-hidden bg-slate-50/20 dark:bg-slate-950/10 max-h-56 overflow-y-auto shadow-inner">
            <AnimatePresence initial={false}>
              {priorPendingDocs.map(doc => {
                const delConfig = DELAY_STATUSES[doc.delayStatus];
                return (
                  <motion.div 
                    key={doc.id}
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -30, height: 0, paddingOpacity: 0 }}
                    transition={{ duration: 0.3, ease: "easeInOut" }}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 hover:bg-slate-100/50 dark:hover:bg-slate-900/40 transition-colors gap-2.5 overflow-hidden"
                  >
                    {/* Left block: doc type pill, id, and original date */}
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-mono font-extrabold tracking-wider ${
                        doc.type === 'TRB' 
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100/60 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/40' 
                          : 'bg-violet-50 text-violet-700 border border-violet-100/60 dark:bg-violet-955/20 dark:text-violet-400 dark:border-violet-900/40'
                      }`}>
                        {doc.type}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 truncate select-all" title={doc.id}>
                        {doc.id}
                      </span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 font-medium font-mono">({doc.date})</span>
                    </div>

                    {/* Right block: delay status, dynamic day counter and trigger button */}
                    <div className="flex items-center justify-between sm:justify-end gap-3.5">
                      <span className="flex items-center space-x-1.5 text-[10px] font-bold">
                        <span className={`w-1.5 h-1.5 rounded-full ${delConfig.color}`} />
                        <span className={`${delConfig.text}`}>{delConfig.label}</span>
                      </span>
                      
                      {/* Mark as sent & delete button */}
                      <button
                        onClick={() => handleResolvePending(doc.id)}
                        className="flex items-center space-x-1 py-1 px-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold cursor-pointer transition-all text-[10px] select-none shadow-sm hover:translate-y-[-0.5px] whitespace-nowrap"
                        title="Konfirmasi barang sudah terkirim & hapus dari daftar pending"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Selesai &amp; Kirim</span>
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </motion.div>      {/* SESSION LEDGER - LIST OF ADDED ITEMS BY THE USER FOR INSTANT RECALL */}
      {(sessionInputs.length > 0 || todayDocuments.length > 0) && (
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="space-y-3 border-t border-slate-200/60 dark:border-slate-800/80 pt-5"
        >
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
            <div className="space-y-0.5">
              <span className="text-xs font-extrabold text-slate-455 uppercase tracking-widest block flex items-center space-x-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping"></span>
                <span>Log &amp; Manajemen Dokumen Terdaftar Hari Ini ({todayDocuments.length} Item)</span>
              </span>
              <p className="text-[10px] text-slate-500">
                Gunakan panel ini untuk memonitor, mengoreksi, atau menghapus manifes yang terdaftar pada tanggal evaluasi {docDate} di database.
              </p>
            </div>

            {/* Controls: Toggle filter & Refers Sesi */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              
              {/* Only current date toggle */}
              <button
                type="button"
                onClick={() => setOnlyShowCurrentDateInputs(prev => !prev)}
                className={`flex items-center space-x-1 px-2.5 py-1.5 rounded-lg border text-[10px] font-bold transition-all cursor-pointer select-none ${
                  onlyShowCurrentDateInputs
                    ? 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-400 dark:border-indigo-900/60 shadow-sm'
                    : 'bg-slate-50 text-slate-500 border-slate-200 dark:bg-slate-950 dark:text-slate-400 dark:border-slate-800 hover:bg-slate-100'
                }`}
                title="Saring log agar hanya menampilkan dokumen di tanggal evaluasi terpilih"
              >
                <Filter className="w-3 h-3" />
                <span>Hanya Hari Ini ({docDate})</span>
              </button>

              {/* Clear session list button */}
              <button
                type="button"
                onClick={() => {
                  setSessionInputs([]);
                  setIsSuccess(true);
                  setSuccessMsg('Semua log input untuk filter sesi ini dinetralkan, log harian database murni tetap aktif!');
                  setTimeout(() => setIsSuccess(false), 3000);
                }}
                className="flex items-center space-x-1 px-2.5 py-1.5 text-[10px] font-bold text-slate-600 dark:text-slate-300 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/20 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg cursor-pointer transition-all"
                title="Sembunyikan entri tambahan di luar hari ini"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Refers Log Sesi</span>
              </button>

            </div>
          </div>

          {todayDocuments.length === 0 ? (
            <div className="bg-slate-50 dark:bg-slate-950/40 p-5 rounded-2xl text-center text-xs text-slate-450 border border-slate-200/40 dark:border-slate-850">
              📭 Belum ada data dokumen yang terdaftar untuk tanggal <strong className="font-semibold text-indigo-650 dark:text-indigo-455">{docDate}</strong>. Lakukan penginputan dokumen melalui form di atas.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border border-slate-200/60 dark:border-slate-850 bg-slate-50/40 dark:bg-slate-950/20 rounded-xl overflow-hidden">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-900 border-b border-slate-200/60 dark:border-slate-850 text-slate-555 font-bold">
                    <th className="p-2.5">Oleh Admin</th>
                    <th className="p-2.5">ID Dokumen</th>
                    <th className="p-2.5">Tanggal</th>
                    <th className="p-2.5">Tipe</th>
                    <th className="p-2.5">Kategori</th>
                    <th className="p-2.5">Delay Status</th>
                    <th className="p-2.5 text-center">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-150 dark:divide-slate-805">
                  <AnimatePresence initial={false}>
                    {todayDocuments.map((doc, idx) => {
                      const enrichedDoc = enrichDocumentForDate(doc, docDate);
                      const companyName = COMPANIES.find(c => c.id === enrichedDoc.companyId)?.name || enrichedDoc.companyId;
                      const delConfig = DELAY_STATUSES[enrichedDoc.delayStatus];
                      return (
                        <motion.tr 
                          key={`${enrichedDoc.id}-${idx}`} 
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, x: -30 }}
                          transition={{ duration: 0.35, ease: "easeOut" }}
                          className="hover:bg-slate-100/50 dark:hover:bg-slate-850/60 transition-colors"
                        >
                          <td className="p-2.5 font-bold text-indigo-900 dark:text-indigo-400">{companyName}</td>
                          <td className="p-2.5 font-mono font-bold text-slate-705 dark:text-slate-300">{enrichedDoc.id}</td>
                          <td className="p-2.5 font-mono text-slate-500">{enrichedDoc.date}</td>
                          <td className="p-2.5 font-mono font-bold text-slate-600 dark:text-slate-400">{enrichedDoc.type}</td>
                          <td className="p-2.5">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                              enrichedDoc.category === 'New' 
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-305' 
                                : 'bg-orange-50 text-orange-700 border border-orange-100 dark:bg-orange-950/20 dark:text-orange-305'
                            }`}>
                              {enrichedDoc.category === 'New' ? 'Jalan Hari Ini' : 'Pending'}
                            </span>
                          </td>
                          <td className="p-2.5 font-semibold">
                            <span className="flex items-center space-x-1">
                              <span className={`w-1.5 h-1.5 rounded-full ${delConfig.color}`} />
                              <span className={delConfig.text}>{delConfig.label}</span>
                            </span>
                          </td>
                          <td className="p-2.5 text-center">
                            <button
                              onClick={() => handleRevoke(doc.id)}
                              className="p-1 text-rose-600 hover:text-white hover:bg-rose-600 rounded-lg cursor-pointer transition-all border border-transparent hover:shadow-sm"
                              title="Hapus / Tarik Kembali dokumen ini dari database"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {/* Custom Modal for Factory Reset Confirmation (Bypassing blockable iframe window.confirm) */}
      <AnimatePresence>
        {showResetConfirm && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowResetConfirm(false)}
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
                <div className="p-2 bg-amber-500/10 text-amber-500 rounded-xl shrink-0 animate-pulse">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    Konfirmasi Reset Database
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Apakah Anda yakin ingin memulihkan database ke preset awal? Seluruh perubahan input harian pada sesi ini akan terhapus total.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex justify-end items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowResetConfirm(false)}
                  className="px-3 py-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-800 cursor-pointer transition-colors"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={executeFactoryReset}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:bg-amber-800 rounded-lg shadow-sm hover:shadow cursor-pointer transition-all flex items-center space-x-1.5"
                >
                  <span>Mulai Ulang Database</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
