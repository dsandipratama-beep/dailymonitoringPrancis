import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

// Inisialisasi Firebase App jika belum diinisialisasi
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
// Tambahkan scope Google Sheets dan Drive
provider.addScope('https://www.googleapis.com/auth/spreadsheets');
provider.addScope('https://www.googleapis.com/auth/drive.file');

// Cache token akses di dalam memori (aman dari kebocoran XSS)
let cachedAccessToken: string | null = null;
let isSigningIn = false;

export const initSheetsAuth = (
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: () => void
) => {
  return onAuthStateChanged(auth, async (user) => {
    if (user) {
      if (cachedAccessToken) {
        if (onAuthSuccess) onAuthSuccess(user, cachedAccessToken);
      } else if (!isSigningIn) {
        // Jika user ada tapi token expired atau belum di cache, hapus sesi agar user login ulang untuk token baru yang valid
        cachedAccessToken = null;
        if (onAuthFailure) onAuthFailure();
      }
    } else {
      cachedAccessToken = null;
      if (onAuthFailure) onAuthFailure();
    }
  });
};

export const googleSheetsSignIn = async (): Promise<{ user: User; accessToken: string } | null> => {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan access token dari Google.');
    }
    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } catch (error) {
    console.error('Login Google Sheets gagal:', error);
    throw error;
  } finally {
    isSigningIn = false;
  }
};

export const getSheetsAccessToken = (): string | null => {
  return cachedAccessToken;
};

export const googleSheetsSignOut = async () => {
  await auth.signOut();
  cachedAccessToken = null;
};

/**
 * Membuat Spreadsheet Google baru dengan API v4.
 */
export const createNewSpreadsheet = async (title: string, token: string): Promise<{ id: string; url: string }> => {
  const response = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: title
      }
    })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Gagal membuat Google Spreadsheet baru.');
  }

  const data = await response.json();
  return {
    id: data.spreadsheetId,
    url: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`
  };
};

/**
 * Sinkronisasi dokumen ke Sheet tertentu dalam Google Spreadsheet.
 */
export const syncDocumentsToSheet = async (
  spreadsheetId: string, 
  token: string, 
  documents: any[],
  companyMap: Record<string, string>
): Promise<boolean> => {
  // Susun data baris untuk Google Sheets
  // Baris pertama adalah Header kolom
  const headers = [
    'ID Dokumen',
    'Tanggal Pembuatan',
    'Tipe Dokumen (TRB/INV)',
    'Kategori',
    'Status Keterlambatan',
    'Nama Perusahaan (PT)',
    'Tanggal Rilis / Selesai'
  ];

  const rows = documents.map(doc => {
    let delayLabel = 'Kirim Hari Ini';
    if (doc.delayStatus === 'tunda_1') delayLabel = 'Tunda >1 Hari';
    if (doc.delayStatus === 'tunda_3') delayLabel = 'Tunda >3 Hari';
    if (doc.delayStatus === 'tunda_7') delayLabel = 'Tunda >7 Hari';

    const companyName = companyMap[doc.companyId] || doc.companyId;

    return [
      doc.id,
      doc.date,
      doc.type,
      doc.category,
      delayLabel,
      companyName,
      doc.resolvedOn || '-'
    ];
  });

  const valueRange = {
    range: 'Sheet1!A1:G' + (rows.length + 1),
    majorDimension: 'ROWS',
    values: [headers, ...rows]
  };

  // Gunakan metode PUT dengan parameter valueInputOption=USER_ENTERED agar data diformat otomatis oleh Google Sheets
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values/Sheet1!A1:G${rows.length + 1}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(valueRange)
    }
  );

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    throw new Error(errData?.error?.message || 'Gagal menulis data ke Google Sheets.');
  }

  return true;
};
