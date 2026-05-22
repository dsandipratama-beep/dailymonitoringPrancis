import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import { DocumentItem } from '../types';

/**
 * Membantu memformat tanggal berformat YYYY-MM-DD ke format Indonesia (DD MMM YYYY)
 */
const formatIndoDate = (dateStr: string) => {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  const year = parts[0];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  return `${day} ${months[monthIdx] || parts[1]} ${year}`;
};

/**
 * 1. DOWNLOAD EXCEL - LAPORAN MINGGUAN
 */
export const downloadWeeklyExcel = (
  weeklyDocs: DocumentItem[],
  rangeDates: string[],
  companyBreakdown: Array<{ name: string; newCount: number; pendingCount: number; total: number }>,
  filters: any
) => {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan Perusahaan (PT Summary Breakdown)
  const summaryData = companyBreakdown.map((comp, idx) => ({
    'No': idx + 1,
    'Nama Perusahaan': comp.name,
    'Baru Dibuat / Dikirim (New)': comp.newCount,
    'Keterlambatan (Pending)': comp.pendingCount,
    'Total Volume Transaksi': comp.total
  }));

  const wsSummary = XLSX.utils.aoa_to_sheet([
    ['Laporan Mingguan - Ringkasan Performa PT (Warehouse Prancis)'],
    [`Rentang Tanggal: ${formatIndoDate(filters.startDate)} s/d ${formatIndoDate(filters.endDate)}`],
    [], // baris kosong
  ]);
  XLSX.utils.sheet_add_json(wsSummary, summaryData, { origin: 'A4' });
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Performa PT');

  // Sheet 2: Detail Transaksi Dokumen
  const detailData = weeklyDocs.map((doc, idx) => {
    let delayLabel = 'Kirim Hari Ini';
    if (doc.delayStatus === 'tunda_1') delayLabel = 'Tunda >1 Hari';
    if (doc.delayStatus === 'tunda_3') delayLabel = 'Tunda >3 Hari';
    if (doc.delayStatus === 'tunda_7') delayLabel = 'Tunda >7 Hari';

    return {
      'No': idx + 1,
      'Nomor Ledger ID': doc.id,
      'Tanggal Input': doc.date,
      'Tipe Dokumen': doc.type,
      'Kategori Status': doc.category,
      'Detail Status Tunda': delayLabel,
      'ID Perusahaan': doc.companyId,
      'Tanggal Rilis (Penyelesaian)': doc.resolvedOn || '-'
    };
  });

  const wsDetails = XLSX.utils.aoa_to_sheet([
    ['Daftar Detail Sesi Ledger Logistik Mingguan - Prancis Warehouse'],
    [`Data Terfilter: Tipe=${filters.docType || 'Semua'}, Status=${filters.category || 'Semua'}`],
    [],
  ]);
  XLSX.utils.sheet_add_json(wsDetails, detailData, { origin: 'A4' });
  XLSX.utils.book_append_sheet(wb, wsDetails, 'Detail Sesi Logistik');

  // Workbook Write
  XLSX.writeFile(wb, `Laporan_Mingguan_Warehouse_Prancis_${filters.startDate}_to_${filters.endDate}.xlsx`);
};

/**
 * 2. DOWNLOAD PDF - LAPORAN MINGGUAN
 */
export const downloadWeeklyPDF = (
  weeklyDocs: DocumentItem[],
  rangeDates: string[],
  companyBreakdown: Array<{ name: string; newCount: number; pendingCount: number; total: number }>,
  filters: any
) => {
  const doc = new jsPDF();
  
  // Header Perancis Elegan (Merah, Putih, Biru)
  doc.setFillColor(0, 38, 84); // Navy Perancis
  doc.rect(0, 0, 210, 15, 'F');
  doc.setFillColor(237, 41, 57); // Merah Perancis
  doc.rect(0, 15, 210, 2, 'F');

  // Judul Utama
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 41, 59);
  doc.text('LAPORAN PERFORMA MINGGUAN LOGISTIK', 14, 30);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Warehouse Prancis • Systemic Monitoring System', 14, 35);
  doc.text(`Rentang Tanggal: ${formatIndoDate(filters.startDate)} s/d ${formatIndoDate(filters.endDate)}`, 14, 40);

  // Divider Line
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 44, 196, 44);

  // Widget Performa Stats
  const totalWeekly = weeklyDocs.length;
  const newWeekly = weeklyDocs.filter(d => d.category === 'New').length;
  const pendingWeekly = weeklyDocs.filter(d => d.category === 'Pending').length;
  const efficiency = totalWeekly > 0 ? Math.round((newWeekly / totalWeekly) * 100) : 0;

  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, 48, 182, 18, 2, 2, 'F');
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('TOTAL TRANSAKSI', 20, 54);
  doc.text('DOKUMEN RIIL (NEW)', 68, 54);
  doc.text('TERTUNDA (PENDING)', 116, 54);
  doc.text('EFISIENSI KERJA MTD', 158, 54);

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`${totalWeekly} Dok`, 20, 60);
  doc.text(`${newWeekly} Dok`, 68, 60);
  doc.text(`${pendingWeekly} Dok`, 116, 60);
  doc.text(`${efficiency}%`, 158, 60);

  // 1. TABEL RINGKASAN PERUSAHAAN (PT)
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('I. Distribusi Beban Sesi Kerja per Unit PT', 14, 76);

  // Table header
  let currentY = 82;
  doc.setFillColor(79, 70, 229);
  doc.rect(14, currentY, 182, 7, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('NAMA PERUSAHAAN (PT)', 18, currentY + 5);
  doc.text('BARU/DIKIRIM (NEW)', 105, currentY + 5);
  doc.text('TERTUNDA (PENDING)', 145, currentY + 5);
  doc.text('TOTAL', 180, currentY + 5);

  currentY += 7;
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  companyBreakdown.forEach((comp, idx) => {
    // Zebra striping
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, currentY, 182, 6, 'F');
    }
    
    doc.text(comp.name, 18, currentY + 4.5);
    doc.text(`${comp.newCount} Dok`, 105, currentY + 4.5);
    doc.text(`${comp.pendingCount} Dok`, 145, currentY + 4.5);
    doc.text(`${comp.total} Dok`, 180, currentY + 4.5);
    
    currentY += 6;
  });

  // 2. TABEL TRANSKASI LEDGER DOKUMEN (PEEK)
  currentY += 8;
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('II. Sampel Manifes Dokumen Dalam Mingguan (Max 15 Baris)', 14, currentY);

  currentY += 5;
  doc.setFillColor(30, 41, 59);
  doc.rect(14, currentY, 182, 7, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('ID DOKUMEN', 18, currentY + 5);
  doc.text('TANGGAL', 55, currentY + 5);
  doc.text('TIPE', 85, currentY + 5);
  doc.text('KATEGORI', 105, currentY + 5);
  doc.text('STATUS KETERLAMBATAN', 135, currentY + 5);
  doc.text('PERUSAHAAN', 170, currentY + 5);

  currentY += 7;
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  // Batasi detail dokumen di PDF agar rapi muat 1 halaman, selebihnya bisa diekspor di Excel
  const limitedDocs = weeklyDocs.slice(0, 15);
  limitedDocs.forEach((docItem, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, currentY, 182, 6, 'F');
    }

    let delayLabel = 'Kirim Hari Ini';
    if (docItem.delayStatus === 'tunda_1') delayLabel = 'Tunda >1 Hari';
    if (docItem.delayStatus === 'tunda_3') delayLabel = 'Tunda >3 Hari';
    if (docItem.delayStatus === 'tunda_7') delayLabel = 'Tunda >7 Hari';

    doc.text(docItem.id, 18, currentY + 4.5);
    doc.text(docItem.date, 55, currentY + 4.5);
    doc.text(docItem.type, 85, currentY + 4.5);
    doc.text(docItem.category, 105, currentY + 4.5);
    doc.text(delayLabel, 135, currentY + 4.5);
    doc.text(docItem.companyId.replace('PT_', ''), 170, currentY + 4.5);
    
    currentY += 6;
  });

  if (weeklyDocs.length > 15) {
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`*Ditampilkan 15 dari ${weeklyDocs.length} transaksi dokumen. Untuk melihat rincian riil penuh, ekspor via file Excel (*.xlsx).`, 14, currentY + 5);
  }

  // Footer & Tanda Tangan digital
  const footerY = 270;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, footerY, 196, footerY);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Halaman 1 dari 1', 14, footerY + 6);
  doc.text('Dibuat otomatis oleh Sistem Monitor Warehouse Prancis', 120, footerY + 6);

  doc.save(`Laporan_Mingguan_Warehouse_Prancis_${filters.startDate}.pdf`);
};

/**
 * 3. DOWNLOAD EXCEL - LAPORAN BULANAN
 */
export const downloadMonthlyExcel = (
  monthlyDocs: DocumentItem[],
  companySummary: Array<{ name: string; totalDocs: number; newCount: number; pendingCount: number; percent: number }>,
  stats: { total: number; newCount: number; pendingCount: number; period: string }
) => {
  const wb = XLSX.utils.book_new();

  // Sheet 1: Rangkuman Statistik Bulanan
  const summaryData = companySummary.map((comp, idx) => ({
    'No': idx + 1,
    'Nama PT': comp.name,
    'Dokumen Baru': comp.newCount,
    'Dokumen Tertunda': comp.pendingCount,
    'Persentase Kontribusi': `${comp.percent}%`,
    'Total Dokumen': comp.totalDocs,
  }));

  const wsSummary = XLSX.utils.aoa_to_sheet([
    ['Laporan Bulanan Akumulatif (Warehouse Prancis)'],
    [`Sesi Target Periode: ${stats.period}`],
    [`Akumulasi: Baru=${stats.newCount}, Tertunda=${stats.pendingCount}, Total=${stats.total}`],
    [],
  ]);
  XLSX.utils.sheet_add_json(wsSummary, summaryData, { origin: 'A5' });
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Bulanan');

  // Sheet 2: Detail Transaksi Bulanan Sesi Ini
  const detailData = monthlyDocs.map((doc, idx) => {
    let delayLabel = 'Kirim Hari Ini';
    if (doc.delayStatus === 'tunda_1') delayLabel = 'Tunda >1 Hari';
    if (doc.delayStatus === 'tunda_3') delayLabel = 'Tunda >3 Hari';
    if (doc.delayStatus === 'tunda_7') delayLabel = 'Tunda >7 Hari';

    return {
      'No': idx + 1,
      'Nomor Dokumen Ledger': doc.id,
      'Tanggal Input': doc.date,
      'Tipe (TRB/INV)': doc.type,
      'Status': doc.category,
      'Detail Keterlambatan': delayLabel,
      'Kode PT': doc.companyId,
      'Rilis Selesai': doc.resolvedOn || '-'
    };
  });

  const wsDetails = XLSX.utils.aoa_to_sheet([
    [`Detail Transaksi Dokumen Sesi Perusahaan Bulanan - ${stats.period}`],
    [`Total Terfilter: ${monthlyDocs.length} transaksi`],
    []
  ]);
  XLSX.utils.sheet_add_json(wsDetails, detailData, { origin: 'A4' });
  XLSX.utils.book_append_sheet(wb, wsDetails, 'Daftar Detail Sesi Bulanan');

  XLSX.writeFile(wb, `Laporan_Bulanan_Warehouse_Prancis_${stats.period.replace(/\s+/g, '_')}.xlsx`);
};

/**
 * 4. DOWNLOAD PDF - LAPORAN BULANAN
 */
export const downloadMonthlyPDF = (
  monthlyDocs: DocumentItem[],
  companySummary: Array<{ name: string; totalDocs: number; newCount: number; pendingCount: number; percent: number }>,
  stats: { total: number; newCount: number; pendingCount: number; period: string }
) => {
  const doc = new jsPDF();
  
  // Header Perancis Elegan (Merah, Putih, Biru)
  doc.setFillColor(0, 38, 84); // Navy Perancis
  doc.rect(0, 0, 210, 15, 'F');
  doc.setFillColor(237, 41, 57); // Merah Perancis
  doc.rect(0, 15, 210, 2, 'F');

  // Judul Utama Laporan Bulanan
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(30, 41, 59);
  doc.text(`LAPORAN KINERJA BULANAN WAREHOUSE`, 14, 30);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 116, 139);
  doc.text('Warehouse Prancis • Systemic Monthly Audit System', 14, 35);
  doc.text(`Periode Laporan: ${stats.period}`, 14, 40);

  // Divider Line
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 44, 196, 44);

  // Rangkuman Statistik Bulanan Widget
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, 48, 182, 18, 2, 2, 'F');
  
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('AGREGAT TRANSAKSI', 20, 54);
  doc.text('BARU/DITERIMA', 68, 54);
  doc.text('BELUM SELESAI (PENDING)', 116, 54);
  doc.text('RASIO SELESAI', 158, 54);

  const completedRatio = stats.total > 0 ? Math.round((stats.newCount / stats.total) * 100) : 0;

  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text(`${stats.total} Dokumen`, 20, 60);
  doc.text(`${stats.newCount} Dok`, 68, 60);
  doc.text(`${stats.pendingCount} Dok`, 116, 60);
  doc.text(`${completedRatio}%`, 158, 60);

  // 1. RINGKASAN PT
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('I. Beban Kinerja dan Kontribusi per Unit PT', 14, 76);

  let currentY = 82;
  doc.setFillColor(2, 132, 199); // Sky blue
  doc.rect(14, currentY, 182, 7, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('NAMA PT (PERUSAHAAN)', 18, currentY + 5);
  doc.text('DOKUMEN BARU', 95, currentY + 5);
  doc.text('DOK TERTUNDA (PENDING)', 125, currentY + 5);
  doc.text('KONTRIBUSI', 160, currentY + 5);
  doc.text('TOTAL', 182, currentY + 5);

  currentY += 7;
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(30, 41, 59);

  companySummary.forEach((comp, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, currentY, 182, 6, 'F');
    }
    
    doc.text(comp.name, 18, currentY + 4.5);
    doc.text(`${comp.newCount} Dok`, 95, currentY + 4.5);
    doc.text(`${comp.pendingCount} Dok`, 125, currentY + 4.5);
    doc.text(`${comp.percent}%`, 160, currentY + 4.5);
    doc.text(`${comp.totalDocs}`, 182, currentY + 4.5);
    
    currentY += 6;
  });

  // 2. DETIL TRANSAKSI
  currentY += 8;
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(30, 41, 59);
  doc.text('II. Sampel Manifes Transaksi Logistik Ter-Input (Max 15 Baris)', 14, currentY);

  currentY += 5;
  doc.setFillColor(30, 41, 59);
  doc.rect(14, currentY, 182, 7, 'F');
  doc.setFont('Helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text('LEDGER ID DOKUMEN', 18, currentY + 5);
  doc.text('TANGGAL', 55, currentY + 5);
  doc.text('TIPE', 85, currentY + 5);
  doc.text('STATUS', 105, currentY + 5);
  doc.text('STATUS KETERLAMBATAN', 135, currentY + 5);
  doc.text('G-PT', 175, currentY + 5);

  currentY += 7;
  doc.setFont('Helvetica', 'normal');
  doc.setTextColor(51, 65, 85);

  const limitedDocs = monthlyDocs.slice(0, 15);
  limitedDocs.forEach((docItem, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, currentY, 182, 6, 'F');
    }

    let delayLabel = 'Kirim Hari Ini';
    if (docItem.delayStatus === 'tunda_1') delayLabel = 'Tunda >1 Hari';
    if (docItem.delayStatus === 'tunda_3') delayLabel = 'Tunda >3 Hari';
    if (docItem.delayStatus === 'tunda_7') delayLabel = 'Tunda >7 Hari';

    doc.text(docItem.id, 18, currentY + 4.5);
    doc.text(docItem.date, 55, currentY + 4.5);
    doc.text(docItem.type, 85, currentY + 4.5);
    doc.text(docItem.category, 105, currentY + 4.5);
    doc.text(delayLabel, 135, currentY + 4.5);
    doc.text(docItem.companyId.replace('PT_', ''), 175, currentY + 4.5);
    
    currentY += 6;
  });

  if (monthlyDocs.length > 15) {
    doc.setFont('Helvetica', 'italic');
    doc.setFontSize(7);
    doc.setTextColor(148, 163, 184);
    doc.text(`*Ditampilkan 15 dari ${monthlyDocs.length} transaksi dokumen. Untuk melihat rincian riil penuh, ekspor via file Excel (*.xlsx).`, 14, currentY + 5);
  }

  const footerY = 270;
  doc.setDrawColor(226, 232, 240);
  doc.line(14, footerY, 196, footerY);
  
  doc.setFont('Helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(148, 163, 184);
  doc.text('Halaman 1 dari 1', 14, footerY + 6);
  doc.text(`Audit bulanan per unit PT. Dibuat otomatis oleh Monitor System.`, 110, footerY + 6);

  doc.save(`Laporan_Bulanan_Warehouse_Prancis_${stats.period.replace(/\s+/g, '_')}.pdf`);
};

/**
 * 5. DOWNLOAD EXCEL - LAPORAN HARIAN
 */
export const downloadDailyExcel = (
  selectedDate: string,
  dailyDocs: DocumentItem[],
  companyMap: Record<string, string>
) => {
  const wb = XLSX.utils.book_new();

  const data = dailyDocs.map((doc, idx) => {
    let delayLabel = 'Kirim Hari Ini';
    if (doc.delayStatus === 'tunda_1') delayLabel = 'Tunda >1 Hari';
    if (doc.delayStatus === 'tunda_3') delayLabel = 'Tunda >3 Hari';
    if (doc.delayStatus === 'tunda_7') delayLabel = 'Tunda >7 Hari';

    return {
      'No': idx + 1,
      'Nomor Ledger ID': doc.id,
      'Tanggal Manifes': doc.date,
      'Tipe Dokumen': doc.type,
      'Kategori Status': doc.category,
      'Status Keterlambatan': delayLabel,
      'Nama Perusahaan': companyMap[doc.companyId] || doc.companyId,
      'Selesai/Rilis Pada': doc.resolvedOn || '-'
    };
  });

  const ws = XLSX.utils.aoa_to_sheet([
    [`Laporan Harian Audit Logistik Warehouse Prancis`],
    [`Tanggal Evaluasi: ${formatIndoDate(selectedDate)}`],
    [],
  ]);
  XLSX.utils.sheet_add_json(ws, data, { origin: 'A4' });

  XLSX.utils.book_append_sheet(wb, ws, 'Manifes Harian');
  XLSX.writeFile(wb, `Laporan_Harian_Warehouse_Prancis_${selectedDate}.xlsx`);
};

