import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, doc, setDoc, deleteDoc, updateDoc } from "firebase/firestore";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Mendukung parsing JSON body
  app.use(express.json());

  // Membaca konfigurasi Firebase
  const configPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (!fs.existsSync(configPath)) {
    throw new Error("Berkas firebase-applet-config.json tidak ditemukan!");
  }
  const firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));

  // Inisialisasi Firebase & Firestore
  const firebaseApp = initializeApp(firebaseConfig);
  const db = getFirestore(firebaseApp, firebaseConfig.firestoreDatabaseId);

  console.log("[FIREBASE] Berhasil terhubung ke Firestore:", firebaseConfig.projectId);

  // Cek apakah ada data lokal lama di db.json untuk dimigrasikan ke Firestore
  const dbPath = path.join(process.cwd(), "db.json");
  if (fs.existsSync(dbPath)) {
    try {
      const localDocs = JSON.parse(fs.readFileSync(dbPath, "utf-8"));
      if (Array.isArray(localDocs) && localDocs.length > 0) {
        console.log(`[SEED] Menemukan ${localDocs.length} data lokal di db.json. Mengunggah ke Firestore jika kosong...`);
        const querySnapshot = await getDocs(collection(db, "documents"));
        if (querySnapshot.empty) {
          console.log("[SEED] Firestore kosong. Memulai migrasi otomatis dari db.json ke Firestore...");
          for (const docItem of localDocs) {
            if (docItem && docItem.id) {
              await setDoc(doc(db, "documents", docItem.id), docItem);
            }
          }
          console.log("[SEED] Migrasi otomatis dari db.json ke Firestore berhasil!");
        } else {
          console.log("[SEED] Firestore sudah memiliki data. Migrasi dilewati.");
        }
      }
    } catch (e) {
      console.error("[SEED] Gagal melakukan migrasi data lokal:", e);
    }
  }

  // API 1: Mendapatkan seluruh daftar dokumen ledger
  app.get("/api/documents", async (req, res) => {
    try {
      const querySnapshot = await getDocs(collection(db, "documents"));
      const docs: any[] = [];
      querySnapshot.forEach((docRef) => {
        docs.push(docRef.data());
      });
      
      // Urutkan dokumen: tanggal terbaru lebih dulu, lalu ID secara alfabetis descending
      docs.sort((a, b) => {
        const dateA = a.date || "";
        const dateB = b.date || "";
        if (dateA !== dateB) return dateB.localeCompare(dateA);
        return (b.id || "").localeCompare(a.id || "");
      });

      res.json(docs);
    } catch (err: any) {
      console.error("Gagal mendapatkan dokumen dari Firestore:", err);
      res.status(500).json({ error: "Gagal mengambil data dari database awan" });
    }
  });

  // API 2: Menyimpan dokumen baru
  app.post("/api/documents", async (req, res) => {
    try {
      const newDoc = req.body;
      if (!newDoc || !newDoc.id) {
        return res.status(400).json({ error: "Nomor ID dokumen diperlukan" });
      }

      // Cegah duplikasi ID Dokumen di backend
      const querySnapshot = await getDocs(collection(db, "documents"));
      let exists = false;
      querySnapshot.forEach((docRef) => {
        const data = docRef.data();
        if (data.id && data.id.toLowerCase() === newDoc.id.toLowerCase()) {
          exists = true;
        }
      });

      if (exists) {
        return res.status(400).json({ error: "Nomor ID Dokumen sudah terdaftar di server database." });
      }

      await setDoc(doc(db, "documents", newDoc.id), newDoc);
      res.status(201).json(newDoc);
    } catch (err: any) {
      console.error("Gagal menyimpan dokumen baru ke Firestore:", err);
      res.status(500).json({ error: "Gagal menyimpan dokumen ke database awan" });
    }
  });

  // API 3: Menghapus (Revoke/Delete) dokumen berasarkan ID
  app.delete("/api/documents/:id", async (req, res) => {
    try {
      const { id } = req.params;
      await deleteDoc(doc(db, "documents", id));
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("Gagal menghapus dokumen dari Firestore:", err);
      res.status(500).json({ error: "Gagal menghapus dokumen dari database awan" });
    }
  });

  // API 4: Menyelesaikan / rilis dokumen tunda (Resolve)
  app.post("/api/documents/:id/resolve", async (req, res) => {
    try {
      const { id } = req.params;
      const { resolvedOn } = req.body;
      
      await updateDoc(doc(db, "documents", id), { resolvedOn });
      res.json({ success: true, id });
    } catch (err: any) {
      console.error("Gagal merilis dokumen tunda di Firestore:", err);
      res.status(500).json({ error: "Gagal menyelaraskan status penyelesaian di database awan" });
    }
  });

  // API 5: Factory Reset Database
  app.post("/api/documents/reset", async (req, res) => {
    try {
      const querySnapshot = await getDocs(collection(db, "documents"));
      for (const document of querySnapshot.docs) {
        await deleteDoc(doc(db, "documents", document.id));
      }
      res.json({ success: true });
    } catch (err: any) {
      console.error("Gagal meriset Firestore:", err);
      res.status(500).json({ error: "Gagal melakukan riset database awan" });
    }
  });

  // Integrasi Vite Middleware untuk menyajikan frontend
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[SERVER_BACKEND] Server full-stack aktif di port ${PORT}`);
  });
}

startServer();
