'use client';

import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp, query, orderBy, limit, getDocs, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { handleFirestoreError, OperationType } from '@/lib/firebaseError';
import { toast } from 'sonner';
import { Loader2, Plus, Edit, Trash2, CheckCircle2, Clock, XCircle, RefreshCw } from 'lucide-react';
import ErrorBoundary from '@/components/ErrorBoundary';

export interface AsistenLapangan {
  id: string;
  nama_lokasi: string;
  tipe: 'sekolah' | 'kader';
  porsi_kecil: number;
  porsi_besar: number;
  tendik_kecil: number;
  tendik_besar: number;
  bumil: number;
  busui: number;
  balita: number;
  tiga_b: number;
  total_kecil: number;
  total_besar: number;
  alergi_kecil: number;
  alergi_besar: number;
  status: 'pending' | 'diproses' | 'selesai';
  created_at: any;
  updated_at: any;
  tanggal: string;
}

export default function AsistenLapanganTab({ currentMenu, selectedDate }: { currentMenu?: any, selectedDate: string }) {
  const [data, setData] = useState<AsistenLapangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);
  const [alergiData, setAlergiData] = useState<any[]>([]);

  if (asyncError) {
    throw asyncError;
  }
  
  // Form state
  const [tipe, setTipe] = useState<'sekolah' | 'kader'>('sekolah');
  const [namaLokasi, setNamaLokasi] = useState('');
  
  // Sekolah state
  const [porsiKecil, setPorsiKecil] = useState(0);
  const [porsiBesar, setPorsiBesar] = useState(0);
  const [tendikKecil, setTendikKecil] = useState(0);
  const [tendikBesar, setTendikBesar] = useState(0);
  
  // Kader state
  const [bumil, setBumil] = useState(0);
  const [busui, setBusui] = useState(0);
  const [balita, setBalita] = useState(0);
  const [tigaB, setTigaB] = useState(0);

  // Alergi state
  const [alergiKecil, setAlergiKecil] = useState(0);
  const [alergiBesar, setAlergiBesar] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Filter by selectedDate
    const q = query(
      collection(db, 'asisten_lapangan'), 
      where('tanggal', '==', selectedDate),
      orderBy('created_at', 'desc'), 
      limit(250)
    );
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AsistenLapangan[];
      setData(fetchedData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching asisten lapangan:", error);
      // If error is due to missing index, we might need to handle it or just show master data
      if (error.message.includes('requires an index')) {
        // Fallback to non-filtered if index is missing (for first time deployment)
        const fallbackQ = query(collection(db, 'asisten_lapangan'), orderBy('created_at', 'desc'), limit(250));
        getDocs(fallbackQ).then(snap => {
          const fetchedData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AsistenLapangan[];
          setData(fetchedData.filter(d => !d.tanggal || d.tanggal === selectedDate));
          setLoading(false);
        });
      } else {
        toast.error("Gagal mengambil data");
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [selectedDate]);

  useEffect(() => {
    // Sync allergy data real-time
    const qAlergi = query(collection(db, 'data_alergi'), limit(1000));
    const unsubscribeAlergi = onSnapshot(qAlergi, (snapshot) => {
      const fetchedAlergi = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setAlergiData(fetchedAlergi);
    }, (error) => {
      console.error("Error fetching allergies real-time:", error);
    });

    return () => unsubscribeAlergi();
  }, []);

  const resetForm = () => {
    setTipe('sekolah');
    setNamaLokasi('');
    setPorsiKecil(0);
    setPorsiBesar(0);
    setTendikKecil(0);
    setTendikBesar(0);
    setBumil(0);
    setBusui(0);
    setBalita(0);
    setTigaB(0);
    setAlergiKecil(0);
    setAlergiBesar(0);
    setEditingId(null);
  };

  const handleEdit = (item: AsistenLapangan) => {
    setTipe(item.tipe);
    setNamaLokasi(item.nama_lokasi);
    if (item.tipe === 'sekolah') {
      setPorsiKecil(item.porsi_kecil);
      setPorsiBesar(item.porsi_besar);
      setTendikKecil(item.tendik_kecil);
      setTendikBesar(item.tendik_besar);
    } else {
      setBumil(item.bumil);
      setBusui(item.busui);
      setBalita(item.balita);
      setTigaB(item.tiga_b);
    }
    setAlergiKecil(item.alergi_kecil || 0);
    setAlergiBesar(item.alergi_besar || 0);
    setEditingId(item.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus data ini?")) {
      try {
        await deleteDoc(doc(db, 'asisten_lapangan', id));
        toast.success("Data berhasil dihapus");
      } catch (error) {
        console.error("Error deleting data:", error);
        toast.error("Gagal menghapus data");
        try {
          handleFirestoreError(error, OperationType.DELETE, `asisten_lapangan/${id}`);
        } catch (e) {
          setAsyncError(e as Error);
        }
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const sanitizedLokasi = namaLokasi.trim().replace(/[^a-zA-Z0-9\s-]/g, '');
    if (!sanitizedLokasi) {
      toast.error("Nama lokasi tidak valid (hanya huruf, angka, spasi, dan strip)");
      return;
    }
    
    if (porsiKecil < 0 || porsiBesar < 0 || tendikKecil < 0 || tendikBesar < 0 || bumil < 0 || busui < 0 || balita < 0 || tigaB < 0 || alergiKecil < 0 || alergiBesar < 0) {
      toast.error("Jumlah porsi tidak boleh negatif");
      return;
    }

    setIsSubmitting(true);
    try {
      let totalKecil = 0;
      let totalBesar = 0;

      if (tipe === 'sekolah') {
        totalKecil = porsiKecil + tendikKecil;
        totalBesar = porsiBesar + tendikBesar;
      } else {
        totalKecil = balita;
        totalBesar = bumil + busui + tigaB;
      }

      // Use manual inputs for allergy counts
      const finalAlergiKecil = tipe === 'sekolah' ? alergiKecil : 0;
      const finalAlergiBesar = tipe === 'sekolah' ? alergiBesar : 0;

      const payload: any = {
        nama_lokasi: sanitizedLokasi,
        tipe,
        porsi_kecil: porsiKecil,
        porsi_besar: porsiBesar,
        tendik_kecil: tendikKecil,
        tendik_besar: tendikBesar,
        bumil,
        busui,
        balita,
        tiga_b: tigaB,
        total_kecil: totalKecil,
        total_besar: totalBesar,
        alergi_kecil: finalAlergiKecil,
        alergi_besar: finalAlergiBesar,
        updated_at: serverTimestamp(),
        tanggal: selectedDate, // Store the selected date
      };

      if (!editingId) {
        payload.status = 'pending';
      }

      if (editingId) {
        await updateDoc(doc(db, 'asisten_lapangan', editingId), payload);
        toast.success("Data berhasil diperbarui");
      } else {
        await addDoc(collection(db, 'asisten_lapangan'), {
          ...payload,
          created_at: serverTimestamp()
        });
        toast.success("Data berhasil ditambahkan");
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving data:", error);
      toast.error("Gagal menyimpan data");
      try {
        if (editingId) {
          handleFirestoreError(error, OperationType.UPDATE, `asisten_lapangan/${editingId}`);
        } else {
          handleFirestoreError(error, OperationType.CREATE, 'asisten_lapangan');
        }
      } catch (e) {
        setAsyncError(e as Error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateStatus = async (id: string, newStatus: 'pending' | 'diproses' | 'selesai') => {
    try {
      await updateDoc(doc(db, 'asisten_lapangan', id), {
        status: newStatus,
        updated_at: serverTimestamp()
      });
      toast.success(`Status diubah menjadi ${newStatus}`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Gagal mengubah status");
    }
  };

  const handleSyncTotals = async () => {
    if (!window.confirm("Sinkronisasi SEMUA data asisten lapangan berdasarkan rincian porsi? Proses ini bisa memakan waktu jika data banyak.")) return;
    
    setIsSubmitting(true);
    let successCount = 0;
    try {
      // Fetch documents for the selected date
      const q = query(collection(db, 'asisten_lapangan'), where('tanggal', '==', selectedDate));
      const snapshot = await getDocs(q);
      const allDocs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));

      // Fetch all allergy data for syncing
      const allergySnapshot = await getDocs(collection(db, 'data_alergi'));
      const allAllergies = allergySnapshot.docs.map(doc => doc.data() as any);

      for (const item of allDocs) {
        let totalKecil = 0;
        let totalBesar = 0;

        if (item.tipe === 'sekolah') {
          totalKecil = Number(item.porsi_kecil || 0) + Number(item.tendik_kecil || 0);
          totalBesar = Number(item.porsi_besar || 0) + Number(item.tendik_besar || 0);
        } else {
          totalKecil = Number(item.balita || 0);
          totalBesar = Number(item.bumil || 0) + Number(item.busui || 0) + Number(item.tiga_b || 0);
        }

        // Calculate allergy counts for this location
        const locationAllergies = allAllergies.filter((a: any) => a.nama_lokasi === item.nama_lokasi);
        const alergiKecil = locationAllergies.filter((a: any) => a.jenis_porsi === 'kecil').reduce((sum: number, a: any) => sum + (a.jumlah || 0), 0);
        const alergiBesar = locationAllergies.filter((a: any) => a.jenis_porsi === 'besar').reduce((sum: number, a: any) => sum + (a.jumlah || 0), 0);

        if (
          totalKecil !== Number(item.total_kecil || 0) || 
          totalBesar !== Number(item.total_besar || 0) ||
          alergiKecil !== Number(item.alergi_kecil || 0) ||
          alergiBesar !== Number(item.alergi_besar || 0)
        ) {
          await updateDoc(doc(db, 'asisten_lapangan', item.id), {
            total_kecil: totalKecil,
            total_besar: totalBesar,
            alergi_kecil: alergiKecil,
            alergi_besar: alergiBesar,
            updated_at: serverTimestamp(),
          });
          successCount++;
        }
      }
      toast.success(`${successCount} data berhasil disinkronisasi (termasuk data alergi) dari total ${allDocs.length} data`);
    } catch (error) {
      console.error("Error syncing totals:", error);
      toast.error("Gagal sinkronisasi data");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyFromPrevious = async () => {
    // Get date for yesterday
    const d = new Date(selectedDate);
    d.setDate(d.getDate() - 1);
    const prevDate = d.toISOString().split('T')[0];

    if (!window.confirm(`Salin preset lokasi dan porsi dari tanggal ${prevDate}? (Status akan direset ke PENDING)`)) return;

    setLoading(true);
    try {
      const q = query(collection(db, 'asisten_lapangan'), where('tanggal', '==', prevDate));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        toast.error(`Tidak ada data ditemukan pada tanggal ${prevDate}`);
        setLoading(false);
        return;
      }

      let copiedCount = 0;
      for (const docSnap of snapshot.docs) {
        const item = docSnap.data();
        
        // Check if location already exists for today
        const exists = data.some(d => d.nama_lokasi === item.nama_lokasi);
        if (!exists) {
          await addDoc(collection(db, 'asisten_lapangan'), {
            ...item,
            status: 'pending',
            tanggal: selectedDate,
            created_at: serverTimestamp(),
            updated_at: serverTimestamp(),
          });
          copiedCount++;
        }
      }
      
      toast.success(`Berhasil menyalin ${copiedCount} lokasi dari tanggal ${prevDate}`);
    } catch (error) {
      console.error("Error copying data:", error);
      toast.error("Gagal menyalin data");
    } finally {
      setLoading(false);
    }
  };

  const handleResetAllStatuses = async () => {
    if (!window.confirm("Reset SEMUA status lokasi hari ini menjadi PENDING?")) return;
    
    setIsSubmitting(true);
    try {
      for (const item of data) {
        if (item.status !== 'pending') {
          await updateDoc(doc(db, 'asisten_lapangan', item.id), {
            status: 'pending',
            updated_at: serverTimestamp()
          });
        }
      }
      toast.success("Semua status telah direset ke PENDING");
    } catch (error) {
      console.error("Error resetting statuses:", error);
      toast.error("Gagal meriset status");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFinished = data.length > 0 && data.every(item => item.status === 'selesai');
  const isAfter13 = new Date().getUTCHours() + 7 >= 13; // WIB
  const isToday = selectedDate === new Date(new Date().getTime() + 7 * 60 * 60 * 1000).toISOString().split('T')[0];
  const showSuggestion = (isFinished || isAfter13) && isToday;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px] bg-gray-50/50 rounded-xl border border-gray-100/50 transition-colors">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">Memuat data asisten lapangan...</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
    <div className="space-y-6">
      {/* Menu Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 transition-colors">
          <h3 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
            Menu Penerima Manfaat Biasa
          </h3>
          <div className="bg-white p-3 rounded-lg border border-blue-200 min-h-[80px] transition-colors">
            {currentMenu?.regularMenu ? (
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{currentMenu.regularMenu}</p>
            ) : (
              <p className="text-sm text-gray-400 italic">Menu belum diinput oleh Ahli Gizi.</p>
            )}
          </div>
        </div>
        <div className="bg-red-50 p-4 rounded-xl border border-red-100 transition-colors">
          <h3 className="text-sm font-bold text-red-900 mb-2 flex items-center gap-2">
            Menu Penerima Manfaat Alergi
          </h3>
          <div className="bg-white p-3 rounded-lg border border-red-200 min-h-[80px] transition-colors">
            {currentMenu?.allergyMenu ? (
              <p className="text-sm text-gray-700 whitespace-pre-wrap">{currentMenu.allergyMenu}</p>
            ) : (
              <p className="text-sm text-gray-400 italic">Menu belum diinput oleh Ahli Gizi.</p>
            )}
          </div>
        </div>
      </div>

      {showSuggestion && (
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex flex-col md:flex-row justify-between items-center gap-4 animate-in fade-in slide-in-from-top-4 transition-colors">
          <div className="flex items-center gap-3">
            <div className="bg-amber-100 p-2 rounded-full text-amber-600">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-amber-900">
                {isFinished ? "✅ Semua pemorsian hari ini sudah selesai!" : "🕒 Sudah melewati jam 13.00 WIB."}
              </p>
              <p className="text-sm text-amber-700">Mulai persiapan data untuk besok atau reset status?</p>
            </div>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={handleResetAllStatuses}
              className="bg-white hover:bg-amber-100 text-amber-700 px-4 py-2 rounded-lg text-sm font-bold border border-amber-200 transition-colors"
            >
              Reset Status Hari Ini
            </button>
            <button 
              onClick={() => {
                const d = new Date();
                d.setDate(d.getDate() + 1);
                const tomorrowStr = d.toISOString().split('T')[0];
                alert(`Ganti tanggal ke ${tomorrowStr} di bagian atas Dashboard Monitoring untuk mulai persiapan besok.`);
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-bold shadow-sm transition-colors"
            >
              Persiapan Besok
            </button>
          </div>
        </div>
      )}
      
      {/* Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Sekolah Totals */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <h3 className="text-lg font-bold text-blue-800 mb-4 flex items-center gap-2">
            📊 Ringkasan Total Sekolah
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Siswa Kecil</p>
              <p className="text-2xl font-black text-blue-900">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.porsi_kecil || 0), 0)}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Siswa Besar</p>
              <p className="text-2xl font-black text-blue-900">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.porsi_besar || 0), 0)}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Tendik Kecil</p>
              <p className="text-2xl font-black text-blue-900">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.tendik_kecil || 0), 0)}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Tendik Besar</p>
              <p className="text-2xl font-black text-blue-900">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.tendik_besar || 0), 0)}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Kecil</p>
              <p className="text-xl font-bold text-gray-800">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.total_kecil || 0), 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Besar</p>
              <p className="text-xl font-bold text-gray-800">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.total_besar || 0), 0)}
              </p>
            </div>
          </div>
        </div>

        {/* Kader Totals */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <h3 className="text-lg font-bold text-purple-800 mb-4 flex items-center gap-2">
            📊 Ringkasan Total 3B
          </h3>
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">Balita (Kecil)</p>
              <p className="text-2xl font-black text-purple-900">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.balita || 0), 0)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">Bumil (Besar)</p>
              <p className="text-2xl font-black text-purple-900">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.bumil || 0), 0)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">Busui (Besar)</p>
              <p className="text-2xl font-black text-purple-900">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.busui || 0), 0)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">3B (Besar)</p>
              <p className="text-2xl font-black text-purple-900">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.tiga_b || 0), 0)}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Kecil</p>
              <p className="text-xl font-bold text-gray-800">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.total_kecil || 0), 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Besar</p>
              <p className="text-xl font-bold text-gray-800">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.total_besar || 0), 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

       {/* NEW: Total Keseluruhan (Sekolah + 3B) */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            🏆 Grand Total Keseluruhan (Sekolah + 3B)
          </h3>
          <span className="bg-gray-100 px-3 py-1 rounded-full text-[10px] font-bold text-gray-500 border border-gray-200 uppercase tracking-widest">SEMUA TIPE</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm transition-colors">
            <p className="text-xs font-bold text-blue-600 uppercase mb-1 tracking-widest">Total Porsi Sekolah</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-blue-900">
                {data.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.total_kecil || 0) + (i.total_besar || 0), 0)}
              </p>
              <span className="text-xs font-bold text-blue-500">PORSI</span>
            </div>
            <p className="text-[10px] text-blue-400 mt-1 italic">Gabungan Kecil & Besar</p>
          </div>
          
          <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 shadow-sm transition-colors">
            <p className="text-xs font-bold text-purple-600 uppercase mb-1 tracking-widest">Total Porsi 3B</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-purple-900">
                {data.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.total_kecil || 0) + (i.total_besar || 0), 0)}
              </p>
              <span className="text-xs font-bold text-purple-500">PORSI</span>
            </div>
            <p className="text-[10px] text-purple-400 mt-1 italic">Gabungan Kecil & Besar</p>
          </div>
 
          <div className="bg-green-50 p-4 rounded-xl border border-green-200 shadow-sm transition-colors">
            <p className="text-xs font-bold text-green-600 uppercase mb-1 tracking-widest">Grand Total Porsi</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-green-900">
                {data.reduce((s, i) => s + (i.total_kecil || 0) + (i.total_besar || 0), 0)}
              </p>
              <span className="text-xs font-bold text-green-500">TOTAL</span>
            </div>
            <p className="text-[10px] text-green-400 mt-1 italic">Sekolah + 3B</p>
          </div>
        </div>
      </div>

      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Data Asisten Lapangan</h2>
          <p className="text-sm text-gray-500">Kelola data porsi sekolah dan 3B (Tanggal: {selectedDate})</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyFromPrevious}
            disabled={loading || isSubmitting}
            className="flex items-center gap-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 border border-indigo-100"
            title="Salin lokasi dari hari sebelumnya"
          >
            <RefreshCw className="w-4 h-4" />
            Salin Kemarin
          </button>
          <button
            onClick={() => {
              setLoading(true);
              const q = query(
                collection(db, 'asisten_lapangan'), 
                where('tanggal', '==', selectedDate),
                orderBy('created_at', 'desc'), 
                limit(250)
              );
              getDocs(q).then(snapshot => {
                const fetchedData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AsistenLapangan[];
                setData(fetchedData);
                setLoading(false);
                toast.success('Data asisten lapangan diperbarui');
              }).catch(err => {
                setLoading(false);
                toast.error('Gagal mengambil data terbaru');
              });
            }}
            className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors"
            title="Muat Ulang Data dari Server"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
          <button
            onClick={handleSyncTotals}
            disabled={isSubmitting || data.length === 0}
            className="flex items-center gap-2 bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50"
            title="Sinkronisasi Total"
          >
            <RefreshCw className={`w-4 h-4 ${isSubmitting ? 'animate-spin' : ''}`} />
            Sync Total
          </button>
          <button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus className="w-5 h-5" />
            Tambah Data
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {data.map((item) => (
          <div key={item.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between gap-4 transition-colors">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-bold text-gray-800">{item.nama_lokasi}</h3>
                <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                  item.tipe === 'sekolah' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                }`}>
                  {item.tipe.toUpperCase()}
                </span>
                <span className={`px-2 py-1 text-xs font-bold rounded-full flex items-center gap-1 ${
                  item.status === 'selesai' ? 'bg-green-100 text-green-700' :
                  item.status === 'diproses' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {item.status === 'selesai' && <CheckCircle2 className="w-3 h-3" />}
                  {item.status === 'diproses' && <Loader2 className="w-3 h-3 animate-spin" />}
                  {item.status === 'pending' && <Clock className="w-3 h-3" />}
                  {item.status.toUpperCase()}
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                {(() => {
                  const sanitizedName = item.nama_lokasi.toLowerCase();
                  const currentAlergiKecil = alergiData
                    .filter(a => String(a.nama_lokasi || '').trim().toLowerCase() === sanitizedName && a.jenis_porsi === 'kecil')
                    .reduce((sum, a) => sum + (Number(a.jumlah) || 0), 0);
                  const currentAlergiBesar = alergiData
                    .filter(a => String(a.nama_lokasi || '').trim().toLowerCase() === sanitizedName && a.jenis_porsi === 'besar')
                    .reduce((sum, a) => sum + (Number(a.jumlah) || 0), 0);
                  
                  const isStale = currentAlergiKecil !== (item.alergi_kecil || 0) || currentAlergiBesar !== (item.alergi_besar || 0);

                  return (
                    <>
                      <div className="bg-gray-50 p-3 rounded-lg transition-colors">
                        <p className="text-xs text-gray-500 font-medium">Total Porsi Kecil</p>
                        <p className="text-xl font-bold text-gray-800">{item.total_kecil}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded-lg transition-colors">
                        <p className="text-xs text-gray-500 font-medium">Total Porsi Besar</p>
                        <p className="text-xl font-bold text-gray-800">{item.total_besar}</p>
                      </div>

                      <div className={`p-3 rounded-lg border transition-colors ${isStale ? 'bg-orange-100 border-orange-300 animate-pulse text-orange-700' : 'bg-orange-50 border-orange-100'}`}>
                        <p className={`text-xs font-bold uppercase tracking-tight flex items-center gap-1 ${isStale ? 'text-orange-700' : 'text-orange-600'}`}>
                          Alergi Kecil {isStale && <RefreshCw className="w-2 h-2" />}
                        </p>
                        <p className={`text-xl font-black ${isStale ? 'text-orange-800' : 'text-orange-700'}`}>{currentAlergiKecil}</p>
                        {isStale && <p className="text-[8px] text-orange-500">Stored: {item.alergi_kecil || 0}</p>}
                      </div>
                      <div className={`p-3 rounded-lg border transition-colors ${isStale ? 'bg-orange-100 border-orange-300 animate-pulse text-orange-700' : 'bg-orange-50 border-orange-100'}`}>
                        <p className={`text-xs font-bold uppercase tracking-tight flex items-center gap-1 ${isStale ? 'text-orange-700' : 'text-orange-600'}`}>
                          Alergi Besar {isStale && <RefreshCw className="w-2 h-2" />}
                        </p>
                        <p className={`text-xl font-black ${isStale ? 'text-orange-800' : 'text-orange-700'}`}>{currentAlergiBesar}</p>
                        {isStale && <p className="text-[8px] text-orange-500">Stored: {item.alergi_besar || 0}</p>}
                      </div>
                    </>
                  );
                })()}
                
                {item.tipe === 'sekolah' ? (
                  <>
                    <div className="bg-gray-50 p-3 rounded-lg transition-colors">
                      <p className="text-xs text-gray-500 font-medium">Detail Kecil</p>
                      <p className="text-sm text-gray-700">Siswa: {item.porsi_kecil} | Tendik: {item.tendik_kecil}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg transition-colors">
                      <p className="text-xs text-gray-500 font-medium">Detail Besar</p>
                      <p className="text-sm text-gray-700">Siswa: {item.porsi_besar} | Tendik: {item.tendik_besar}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-gray-50 p-3 rounded-lg transition-colors">
                      <p className="text-xs text-gray-500 font-medium">Detail Kecil</p>
                      <p className="text-sm text-gray-700">Balita: {item.balita}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg transition-colors">
                      <p className="text-xs text-gray-500 font-medium">Detail Besar</p>
                      <p className="text-sm text-gray-700">Bumil: {item.bumil} | Busui: {item.busui} | 3B: {item.tiga_b}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
            
            <div className="flex flex-row md:flex-col gap-2 justify-end">
              <select 
                value={item.status || "pending"}
                onChange={(e) => updateStatus(item.id, e.target.value as any)}
                className="px-3 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
              >
                <option value="pending">Pending</option>
                <option value="diproses">Diproses</option>
                <option value="selesai">Selesai</option>
              </select>
              <button onClick={() => handleEdit(item)} className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 border border-transparent">
                <Edit className="w-4 h-4" /> Edit
              </button>
              <button onClick={() => handleDelete(item.id)} className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2 border border-transparent">
                <Trash2 className="w-4 h-4" /> Hapus
              </button>
            </div>
          </div>
        ))}
        {data.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200 transition-colors">
            <p className="text-gray-500">Belum ada data asisten lapangan</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col border border-transparent transition-colors">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-white transition-colors">
              <h3 className="text-xl font-bold text-gray-800">{editingId ? 'Edit Data' : 'Tambah Data'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto bg-white transition-colors">
              <form id="asisten-form" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Tipe Lokasi</label>
                    <select 
                      value={tipe || "sekolah"} 
                      onChange={(e) => setTipe(e.target.value as 'sekolah' | 'kader')}
                      className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
                    >
                      <option value="sekolah">Sekolah</option>
                      <option value="kader">3B</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Nama Lokasi</label>
                    <input 
                      type="text" 
                      value={namaLokasi || ""} 
                      onChange={(e) => setNamaLokasi(e.target.value)}
                      placeholder="Contoh: SDN Purworejo 1"
                      className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none transition-colors"
                      required
                    />
                  </div>
                </div>

                {tipe === 'sekolah' ? (
                  <div className="bg-blue-50 p-4 rounded-xl space-y-4 border border-blue-100 transition-colors">
                    <h4 className="font-bold text-blue-800">Data Porsi Sekolah</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Porsi Kecil (Siswa)</label>
                        <input type="number" min="0" value={porsiKecil ?? 0} onChange={(e) => setPorsiKecil(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Porsi Besar (Siswa)</label>
                        <input type="number" min="0" value={porsiBesar ?? 0} onChange={(e) => setPorsiBesar(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tendik Kecil</label>
                        <input type="number" min="0" value={tendikKecil ?? 0} onChange={(e) => setTendikKecil(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tendik Besar</label>
                        <input type="number" min="0" value={tendikBesar ?? 0} onChange={(e) => setTendikBesar(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4 pt-2 border-t border-blue-200">
                      <div>
                        <label className="block text-sm font-medium text-orange-700 mb-1">Alergi Kecil</label>
                        <input type="number" min="0" value={alergiKecil ?? 0} onChange={(e) => setAlergiKecil(Number(e.target.value))} className="w-full px-4 py-2 border border-orange-300 bg-orange-50 text-orange-800 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-orange-700 mb-1">Alergi Besar</label>
                        <input type="number" min="0" value={alergiBesar ?? 0} onChange={(e) => setAlergiBesar(Number(e.target.value))} className="w-full px-4 py-2 border border-orange-300 bg-orange-50 text-orange-800 rounded-lg focus:ring-2 focus:ring-orange-500 outline-none transition-colors" />
                      </div>
                    </div>
                    <div className="flex gap-4 pt-2 border-t border-blue-200">
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-blue-100 transition-colors">
                        <p className="text-xs text-gray-500">Total Kecil</p>
                        <p className="text-xl font-bold text-blue-700">{porsiKecil + tendikKecil}</p>
                      </div>
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-blue-100 transition-colors">
                        <p className="text-xs text-gray-500">Total Besar</p>
                        <p className="text-xl font-bold text-blue-700">{porsiBesar + tendikBesar}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-purple-50 p-4 rounded-xl space-y-4 border border-purple-100 transition-colors">
                    <h4 className="font-bold text-purple-800">Data Porsi 3B</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Balita (Kecil)</label>
                        <input type="number" min="0" value={balita ?? 0} onChange={(e) => setBalita(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Ibu Hamil (Besar)</label>
                        <input type="number" min="0" value={bumil ?? 0} onChange={(e) => setBumil(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Ibu Menyusui (Besar)</label>
                        <input type="number" min="0" value={busui ?? 0} onChange={(e) => setBusui(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">3B (Besar)</label>
                        <input type="number" min="0" value={tigaB ?? 0} onChange={(e) => setTigaB(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 bg-white text-gray-700 rounded-lg transition-colors" />
                      </div>
                    </div>
                    <div className="flex gap-4 pt-2 border-t border-purple-200">
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-purple-100 transition-colors">
                        <p className="text-xs text-gray-500">Total Kecil</p>
                        <p className="text-xl font-bold text-purple-700">{balita}</p>
                      </div>
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-purple-100 transition-colors">
                        <p className="text-xs text-gray-500">Total Besar</p>
                        <p className="text-xl font-bold text-purple-700">{bumil + busui + tigaB}</p>
                      </div>
                    </div>
                  </div>
                )}
              </form>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50 transition-colors">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-2 text-gray-600 hover:bg-gray-200 rounded-xl font-medium transition-colors"
              >
                Batal
              </button>
              <button 
                type="submit"
                form="asisten-form"
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:bg-blue-300 flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Menyimpan...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Simpan Data
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </ErrorBoundary>
  );
}
