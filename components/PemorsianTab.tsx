'use client';

import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, onSnapshot, serverTimestamp, query, orderBy, where, getDocs, limit } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Clock, AlertTriangle, Share2, RefreshCw, Bell } from 'lucide-react';
import { AsistenLapangan } from './AsistenLapanganTab';
import { DataAlergi } from './DataAlergiTab';

interface Pemorsian {
  id: string;
  lokasi_id: string;
  status: 'BELUM MULAI' | 'PROSES' | 'SELESAI';
  total_keseluruhan: number;
  total_selesai: number;
  sisa_total: number;
  tanggal_pemorsian: string;
  waktu_selesai: any;
  updated_at: any;
  pic_sekolah?: string;
  pic_3b?: string;
  kapasitas_foodtray?: number;
  // Categorized realization
  realisasi_porsi_kecil?: number;
  realisasi_tendik_kecil?: number;
  realisasi_porsi_besar?: number;
  realisasi_tendik_besar?: number;
  realisasi_alergi_kecil?: number;
  realisasi_alergi_besar?: number;
  realisasi_balita?: number;
  realisasi_bumil?: number;
  realisasi_busui?: number;
  realisasi_kader?: number;
}

export default function PemorsianTab({ currentMenu, currentUserData }: { currentMenu?: any, currentUserData?: any }) {
  const [asistenData, setAsistenData] = useState<AsistenLapangan[]>([]);
  const [alergiData, setAlergiData] = useState<DataAlergi[]>([]);
  const [pemorsianData, setPemorsianData] = useState<Pemorsian[]>([]);
  const [picSekolahList, setPicSekolahList] = useState<any[]>([]);
  const [pic3BList, setPic3BList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Settings state for time restriction
  const [startTime, setStartTime] = useState('03:00');
  const [endTime, setEndTime] = useState('10:00');
  const [isTimeRestricted, setIsTimeRestricted] = useState(false);
  
  const [filterTipe, setFilterTipe] = useState<'sekolah' | 'kader'>('sekolah');
  const [editingPemorsian, setEditingPemorsian] = useState<AsistenLapangan | null>(null);
  const [jumlahTali, setJumlahTali] = useState(0);
  const [taliSelesai, setTaliSelesai] = useState(0);
  const [tanggalPemorsian, setTanggalPemorsian] = useState(new Date().toISOString().split('T')[0]);
  const [picSekolah, setPicSekolah] = useState('');
  const [pic3B, setPic3B] = useState('');
  const [kapasitasFoodtray, setKapasitasFoodtray] = useState(5);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // New states for categorized realization
  const [relKecil, setRelKecil] = useState(0);
  const [relTendikKecil, setRelTendikKecil] = useState(0);
  const [relBesar, setRelBesar] = useState(0);
  const [relTendikBesar, setRelTendikBesar] = useState(0);
  const [relAlergiKecil, setRelAlergiKecil] = useState(0);
  const [relAlergiBesar, setRelAlergiBesar] = useState(0);
  const [relBalita, setRelBalita] = useState(0);
  const [relBumil, setRelBumil] = useState(0);
  const [relBusui, setRelBusui] = useState(0);
  const [relKader, setRelKader] = useState(0);
  const [isChecked, setIsChecked] = useState(false);

  const isToday = (date: Date | undefined) => {
    if (!date) return false;
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  useEffect(() => {
    // Fetch time settings
    const unsubSettings = onSnapshot(doc(db, 'settings', 'pemorsian_time'), (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        if (data.startTime) setStartTime(data.startTime);
        if (data.endTime) setEndTime(data.endTime);
      }
    });

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const qAsisten = query(collection(db, 'asisten_lapangan'), orderBy('created_at', 'desc'), limit(150));
    const unsubAsisten = onSnapshot(qAsisten, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AsistenLapangan[];
      // Keep only active data or today's data (Asisten lapangan might be master templates)
      const activeData = data.filter(d => d.status !== 'selesai' || isToday(d.created_at?.toDate()));
      setAsistenData(activeData);
    });

    const qAlergi = query(collection(db, 'data_alergi'), limit(300));
    const unsubAlergi = onSnapshot(qAlergi, (snapshot) => {
      setAlergiData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DataAlergi[]);
    });

    const qPemorsian = query(collection(db, 'pemorsian'), limit(400));
    const qPICSekolah = query(collection(db, 'pic_sekolah_data'));
    const qPIC3B = query(collection(db, 'pic_3b_data'));
    
    const unsubPemorsian = onSnapshot(qPemorsian, (snapshot) => {
      setPemorsianData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Pemorsian[]);
      setLoading(false);
    });

    const unsubPICSekolah = onSnapshot(qPICSekolah, (snapshot) => {
      setPicSekolahList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubPIC3B = onSnapshot(qPIC3B, (snapshot) => {
      setPic3BList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => {
      unsubAsisten();
      unsubAlergi();
      unsubPemorsian();
      unsubPICSekolah();
      unsubPIC3B();
    };
  }, []);

  const isWithinTime = () => {
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentTimeStr = `${currentHours.toString().padStart(2, '0')}:${currentMinutes.toString().padStart(2, '0')}`;
    
    return currentTimeStr >= startTime && currentTimeStr <= endTime;
  };

  const checkTimeRestriction = () => {
    if (!isWithinTime()) {
      toast.error(`Akses ditolak: Input pemorsian hanya diizinkan antara jam ${startTime} hingga ${endTime}.`);
      return false;
    }
    return true;
  };

  const handleUpdatePemorsian = async (
    item: AsistenLapangan, 
    targetDate: string, 
    picSek?: string, 
    pic3b?: string, 
    capFoodtray?: number,
    realizations?: Partial<Pemorsian>
  ) => {
    if (!checkTimeRestriction()) return;
    try {
      setIsSubmitting(true);
      const existing = pemorsianData.find(p => p.lokasi_id === item.id);
      
      const totalKebutuhan = (item.total_kecil || 0) + (item.total_besar || 0);

      // Use realizations partial or fallback to existing data for accurate total calculation
      const currentRealizations = {
        realisasi_porsi_kecil: realizations?.realisasi_porsi_kecil ?? existing?.realisasi_porsi_kecil ?? 0,
        realisasi_tendik_kecil: realizations?.realisasi_tendik_kecil ?? existing?.realisasi_tendik_kecil ?? 0,
        realisasi_porsi_besar: realizations?.realisasi_porsi_besar ?? existing?.realisasi_porsi_besar ?? 0,
        realisasi_tendik_besar: realizations?.realisasi_tendik_besar ?? existing?.realisasi_tendik_besar ?? 0,
        realisasi_alergi_kecil: realizations?.realisasi_alergi_kecil ?? existing?.realisasi_alergi_kecil ?? 0,
        realisasi_alergi_besar: realizations?.realisasi_alergi_besar ?? existing?.realisasi_alergi_besar ?? 0,
        realisasi_balita: realizations?.realisasi_balita ?? existing?.realisasi_balita ?? 0,
        realisasi_bumil: realizations?.realisasi_bumil ?? existing?.realisasi_bumil ?? 0,
        realisasi_busui: realizations?.realisasi_busui ?? existing?.realisasi_busui ?? 0,
        realisasi_kader: realizations?.realisasi_kader ?? existing?.realisasi_kader ?? 0,
      };

      const totalSelesai = Object.values(currentRealizations).reduce((a, b) => a + b, 0);

      let status: 'BELUM MULAI' | 'PROSES' | 'SELESAI' = 'BELUM MULAI';
      
      if (totalSelesai >= totalKebutuhan && totalKebutuhan > 0) {
        status = 'SELESAI';
      } else if (totalSelesai > 0) {
        status = 'PROSES';
      }

      const sisa = status === 'SELESAI' ? 0 : Math.max(0, totalKebutuhan - totalSelesai);

      const payload = {
        lokasi_id: item.id,
        nama_instansi: item.nama_lokasi,
        total_keseluruhan: totalKebutuhan,
        total_selesai: status === 'SELESAI' ? Math.max(totalKebutuhan, totalSelesai) : totalSelesai,
        sisa_total: sisa,
        status,
        tanggal_pemorsian: targetDate,
        updated_at: serverTimestamp(),
        waktu_selesai: status === 'SELESAI' ? serverTimestamp() : null,
        pic_sekolah: picSek || '',
        pic_3b: pic3b || '',
        kapasitas_foodtray: capFoodtray || 5,
        ...realizations
      };

      if (existing) {
        await updateDoc(doc(db, 'pemorsian', existing.id), payload);
      } else {
        await addDoc(collection(db, 'pemorsian'), {
          ...payload,
          created_at: serverTimestamp()
        });
      }

      // SYNC TO DISTRIBUTIONS (Loading Foodtray)
      const qDist = query(
        collection(db, 'distributions'), 
        where('sekolah', '==', item.nama_lokasi), 
        limit(10)
      );
      const distSnap = await getDocs(qDist);
      const existingDist = distSnap.docs.find(d => d.data().status !== 'RETUR_SELESAI');

      const totalOmpreng = Math.ceil(totalKebutuhan / (capFoodtray || 5));
      
      const distPayload = {
        sekolah: item.nama_lokasi,
        porsiKecil: item.porsi_kecil || 0,
        porsiBesar: item.porsi_besar || 0,
        tendikKecil: item.tendik_kecil || 0,
        tendikBesar: item.tendik_besar || 0,
        balita: item.balita || 0,
        bumil: item.bumil || 0,
        busui: item.busui || 0,
        kader: item.tiga_b || 0,
        alergiKecil: item.alergi_kecil || 0,
        alergiBesar: item.alergi_besar || 0,
        picSekolah: picSek || '',
        pic3B: pic3b || '',
        totalOmpreng,
        status: status === 'SELESAI' ? 'PEMORSIAN_SELESAI' : 'PENDING' as any,
        updatedAt: serverTimestamp(),
        authorUid: auth.currentUser?.uid || 'system'
      };

      if (existingDist) {
        await updateDoc(doc(db, 'distributions', existingDist.id), distPayload);
      } else {
        await addDoc(collection(db, 'distributions'), {
          ...distPayload,
          createdAt: serverTimestamp()
        });
      }

      // Sync to Asisten Lapangan status
      let asistenStatus: 'pending' | 'diproses' | 'selesai' = 'pending';
      if (status === 'PROSES') asistenStatus = 'diproses';
      if (status === 'SELESAI') asistenStatus = 'selesai';

      await updateDoc(doc(db, 'asisten_lapangan', item.id), {
        status: asistenStatus,
        updated_at: serverTimestamp()
      });

      // FCM & WhatsApp Notification if finished
      if (status === 'SELESAI') {
        // FCM Notification
        try {
          await fetch('/api/notify-drivers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              sekolah: item.nama_lokasi,
              totalOmpreng,
              status: 'PEMORSIAN_SELESAI'
            })
          });
        } catch (fcmErr) {
          console.error('Failed to trigger FCM:', fcmErr);
        }

        const waText = `*NOTIFIKASI PEMORSIAN SELESAI*\n\n` +
                       `Instansi: *${item.nama_lokasi}*\n` +
                       `Status: ✅ SELESAI\n` +
                       `Total: ${totalKebutuhan} porsi siap kirim\n\n` +
                       `_Sistem Pemorsian SPPG_`;
        
        window.open(`https://wa.me/?text=${encodeURIComponent(waText)}`, '_blank');
      }

      setEditingPemorsian(null);
      toast.success(`Progress pemorsian ${item.nama_lokasi} diperbarui`);
    } catch (error) {
      console.error("Error updating pemorsian:", error);
      toast.error("Gagal memperbarui data pemorsian");
    } finally {
      setIsSubmitting(false);
    }
  };

  const shareWAOverview = () => {
    const totalPorsi = pemorsianData.reduce((s, p) => s + p.total_keseluruhan, 0);
    const totalSelesai = pemorsianData.reduce((s, p) => s + p.total_selesai, 0);
    const selesaiCount = pemorsianData.filter(p => p.status === 'SELESAI').length;
    
    const text = `*📊 DASHBOARD PEMORSIAN SPPG*\n\n` +
                 `Total Kebutuhan: ${totalPorsi} porsi\n` +
                 `Telah Selesai: ${totalSelesai} porsi\n` +
                 `Progress: ${selesaiCount}/${pemorsianData.length} Lokasi Selesai\n\n` +
                 `_Pantau terus di aplikasi SPPG_`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const handleManualStatusUpdate = async (item: AsistenLapangan, newStatus: 'BELUM MULAI' | 'PROSES' | 'SELESAI') => {
    if (!checkTimeRestriction()) return;
    try {
      setIsSubmitting(true);
      const existing = pemorsianData.find(p => p.lokasi_id === item.id);
      
      const totalKebutuhan = (item.total_kecil || 0) + (item.total_besar || 0);
      
      let realizations: Partial<Pemorsian> = {};
      
      if (newStatus === 'SELESAI') {
        realizations = {
          realisasi_porsi_kecil: item.porsi_kecil || 0,
          realisasi_tendik_kecil: item.tendik_kecil || 0,
          realisasi_porsi_besar: item.porsi_besar || 0,
          realisasi_tendik_besar: item.tendik_besar || 0,
          realisasi_alergi_kecil: item.alergi_kecil || 0,
          realisasi_alergi_besar: item.alergi_besar || 0,
          realisasi_balita: item.balita || 0,
          realisasi_bumil: item.bumil || 0,
          realisasi_busui: item.busui || 0,
          realisasi_kader: item.tiga_b || 0,
        };
      } else if (newStatus === 'BELUM MULAI') {
        realizations = {
          realisasi_porsi_kecil: 0,
          realisasi_tendik_kecil: 0,
          realisasi_porsi_besar: 0,
          realisasi_tendik_besar: 0,
          realisasi_alergi_kecil: 0,
          realisasi_alergi_besar: 0,
          realisasi_balita: 0,
          realisasi_bumil: 0,
          realisasi_busui: 0,
          realisasi_kader: 0,
        };
      }

      await handleUpdatePemorsian(
        item, 
        existing?.tanggal_pemorsian || new Date().toISOString().split('T')[0],
        existing?.pic_sekolah || '',
        existing?.pic_3b || '',
        existing?.kapasitas_foodtray || 5,
        realizations
      );

    } catch (error) {
      console.error("Error manual status update:", error);
      toast.error("Gagal mengubah status secara manual");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncAllPemorsian = async () => {
    if (!window.confirm("Sinkronkan rincian porsi di semua data pemorsian aktif dengan input data master Asisten Lapangan terbaru? (Ini juga akan sinkron ke Loading Foodtray)")) return;
    
    setIsSubmitting(true);
    let successCount = 0;
    try {
      for (const p of pemorsianData) {
        const asisten = asistenData.find(a => a.id === p.lokasi_id);
        if (asisten) {
          const totalKebutuhan = (asisten.total_kecil || 0) + (asisten.total_besar || 0);

          const totalSelesai = 
            (p.realisasi_porsi_kecil || 0) + 
            (p.realisasi_tendik_kecil || 0) + 
            (p.realisasi_porsi_besar || 0) + 
            (p.realisasi_tendik_besar || 0) + 
            (p.realisasi_alergi_kecil || 0) + 
            (p.realisasi_alergi_besar || 0) +
            (p.realisasi_balita || 0) +
            (p.realisasi_bumil || 0) +
            (p.realisasi_busui || 0) +
            (p.realisasi_kader || 0);
          
          let newStatus: 'BELUM MULAI' | 'PROSES' | 'SELESAI' = 'BELUM MULAI';
          if (totalSelesai >= totalKebutuhan && totalKebutuhan > 0) {
            newStatus = 'SELESAI';
          } else if (totalSelesai > 0) {
            newStatus = 'PROSES';
          }

          const sisa = newStatus === 'SELESAI' ? 0 : Math.max(0, totalKebutuhan - totalSelesai);

          // Update Pemorsian
          await updateDoc(doc(db, 'pemorsian', p.id), {
            nama_instansi: asisten.nama_lokasi,
            total_keseluruhan: totalKebutuhan,
            total_selesai: newStatus === 'SELESAI' ? Math.max(totalKebutuhan, totalSelesai) : totalSelesai,
            sisa_total: sisa,
            status: newStatus,
            updated_at: serverTimestamp()
          });

          // Sync to Distributions
          const qDist = query(
            collection(db, 'distributions'), 
            where('sekolah', '==', asisten.nama_lokasi), 
            limit(10)
          );
          const distSnap = await getDocs(qDist);
          const existingDist = distSnap.docs.find(d => d.data().status !== 'RETUR_SELESAI');

          const cap = p.kapasitas_foodtray || 5;
          const totalOmpreng = Math.ceil(totalKebutuhan / cap);
          
          const distPayload = {
            sekolah: asisten.nama_lokasi,
            porsiKecil: asisten.porsi_kecil || 0,
            porsiBesar: asisten.porsi_besar || 0,
            tendikKecil: asisten.tendik_kecil || 0,
            tendikBesar: asisten.tendik_besar || 0,
            balita: asisten.balita || 0,
            bumil: asisten.bumil || 0,
            busui: asisten.busui || 0,
            kader: asisten.tiga_b || 0,
            alergiKecil: asisten.alergi_kecil || 0,
            alergiBesar: asisten.alergi_besar || 0,
            picSekolah: p.pic_sekolah || '',
            pic3B: p.pic_3b || '',
            totalOmpreng,
            status: newStatus === 'SELESAI' ? 'PEMORSIAN_SELESAI' : 'PENDING' as any,
            updatedAt: serverTimestamp(),
            authorUid: auth.currentUser?.uid || 'system'
          };

          if (existingDist) {
            await updateDoc(doc(db, 'distributions', existingDist.id), distPayload);
          } else {
            await addDoc(collection(db, 'distributions'), {
              ...distPayload,
              createdAt: serverTimestamp()
            });
          }
          
          successCount++;
        }
      }
      toast.success(`${successCount} data berhasil disinkronkan sepenuhnya (Pemorsian & Loading)`);
    } catch (error) {
      console.error("Error syncing all pemorsian:", error);
      toast.error("Gagal sinkronisasi data");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyFromPrevious = async () => {
    // Get date for yesterday
    const d = new Date();
    d.setDate(d.getDate() - 1);
    const prevDate = d.toISOString().split('T')[0];

    if (!window.confirm(`Salin data pemorsian dari tanggal ${prevDate}? (Status akan direset ke BELUM MULAI)`)) return;
    
    setLoading(true);
    try {
      const q = query(collection(db, 'pemorsian'), where('tanggal_pemorsian', '==', prevDate));
      const snapshot = await getDocs(q);
      
      if (snapshot.empty) {
        toast.error(`Tidak ada data ditemukan pada tanggal ${prevDate}`);
        setLoading(false);
        return;
      }

      let copiedCount = 0;
      for (const docSnap of snapshot.docs) {
        const item = docSnap.data();
        
        // Remove id and created_at to avoid conflicts
        delete item.id;
        delete item.created_at;
        delete item.waktu_selesai;
        
        // Check if location already exists for today
        const exists = pemorsianData.some(p => p.lokasi_id === item.lokasi_id && p.tanggal_pemorsian === tanggalPemorsian);
        if (!exists) {
          await addDoc(collection(db, 'pemorsian'), {
            ...item,
            status: 'BELUM MULAI',
            total_selesai: 0,
            sisa_total: item.total_keseluruhan,
            tanggal_pemorsian: tanggalPemorsian, // Use current date for the new entries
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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px] bg-gray-50/50 rounded-xl border border-gray-100/50 transition-colors">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">Memuat data pemorsian...</p>
      </div>
    );
  }

  const filteredData = asistenData.filter(d => {
    const isTipeMatch = d.tipe === filterTipe;
    const pemorsian = pemorsianData.find(p => p.lokasi_id === d.id);
    const status = pemorsian?.status || 'BELUM MULAI';
    return isTipeMatch && status !== 'SELESAI';
  });
  
  // Calculate totals for dashboard
  const totalPorsiBersih = pemorsianData.reduce((s, p) => s + (p.total_keseluruhan || 0), 0);
  const totalRealisasi = pemorsianData.reduce((s, p) => s + (p.total_selesai || 0), 0);
  const selesaiCount = pemorsianData.filter(p => p.status === 'SELESAI').length;
  const progressPercent = pemorsianData.length > 0 ? Math.round((selesaiCount / pemorsianData.length) * 100) : 0;

  // Derive counts for Schools vs 3B
  const schoolLocations = asistenData.filter(d => d.tipe === 'sekolah');
  const countSekolahTotal = schoolLocations.length;
  const countSekolahSelesai = schoolLocations.filter(d => {
    const p = pemorsianData.find(pd => pd.lokasi_id === d.id);
    return p?.status === 'SELESAI';
  }).length;

  const item3BLocations = asistenData.filter(d => d.tipe === 'kader');
  const count3BTotal = item3BLocations.length;
  const count3BSelesai = item3BLocations.filter(d => {
    const p = pemorsianData.find(pd => pd.lokasi_id === d.id);
    return p?.status === 'SELESAI';
  }).length;

  // Derive granular porsi totals for raw material calculation
  const totalKecil = asistenData.reduce((sum, item) => sum + ((item.total_kecil || 0) - (item.alergi_kecil || 0)), 0);
  const totalBesar = asistenData.reduce((sum, item) => sum + ((item.total_besar || 0) - (item.alergi_besar || 0)), 0);

  // Calculate bahan baku
  // Kecil: Nasi 100g, Lauk 50g, Sayur 50g
  // Besar: Nasi 150g, Lauk 75g, Sayur 75g
  const totalNasi = (totalKecil * 100) + (totalBesar * 150);
  const totalLauk = (totalKecil * 50) + (totalBesar * 75);
  const totalSayur = (totalKecil * 50) + (totalBesar * 75);
  
  const addBuffer = (val: number) => val * 1.1; // +10%

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-gray-800 tracking-tight">DASHBOARD PEMORSIAN</h1>
          <p className="text-gray-500 text-sm">Monitoring realisasi pengemasan porsi per kategori</p>
        </div>
        <div className="flex items-center gap-2">
          {('Notification' in window && Notification.permission !== 'granted') && (
            <button
              onClick={() => {
                Notification.requestPermission().then(permission => {
                  if (permission === 'granted') toast.success('Notifikasi diaktifkan!');
                });
              }}
              className="flex-1 md:flex-none px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2 border border-blue-200"
            >
              <Bell className="w-4 h-4" /> Aktifkan Notifikasi
            </button>
          )}
          <button 
            onClick={shareWAOverview}
            className="flex-1 md:flex-none px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2"
          >
            <Share2 className="w-4 h-4" /> Share Progress
          </button>
        </div>
      </div>

      {/* Sinkronisasi Data Ahli Gizi: Info Menu Hari Ini */}
      {currentMenu && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-orange-200 bg-orange-50/30 transition-colors">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-orange-600">🍽️</span> Menu Hari Ini dari Ahli Gizi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm transition-colors">
              <h3 className="font-bold text-gray-700 mb-2">Menu Biasa</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{currentMenu.regularMenu || 'Belum ada menu biasa.'}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-red-100 shadow-sm transition-colors">
              <h3 className="font-bold text-red-700 mb-2">Menu Alergi</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{currentMenu.allergyMenu || 'Belum ada menu alergi.'}</p>
              {currentMenu.allergyNotes && (
                <div className="mt-3 p-3 bg-red-50 text-red-700 text-xs font-bold rounded-lg border border-red-200">
                  ⚠️ Catatan Khusus: {currentMenu.allergyNotes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dashboard Ringkasan Utama */}
      {!isWithinTime() && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-center gap-3 animate-pulse">
          <AlertTriangle className="w-6 h-6 text-red-600" />
          <div>
            <p className="font-bold text-red-900">Input Pemorsian Dinonaktifkan</p>
            <p className="text-sm text-red-700">Saat ini di luar jam operasional yang dikonfigurasi ({startTime} - {endTime}).</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <p className="text-sm text-gray-500 font-medium mb-1">Total Kebutuhan</p>
          <p className="text-3xl font-bold text-blue-600">{totalPorsiBersih} <span className="text-sm text-gray-400 font-normal">porsi</span></p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <p className="text-sm text-gray-500 font-medium mb-1">Total Terkemas</p>
          <p className="text-3xl font-bold text-green-600">{totalRealisasi}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <p className="text-sm text-gray-500 font-medium mb-1">Total Sekolah</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-bold text-indigo-600">{countSekolahSelesai}</p>
            <p className="text-sm text-gray-400 mb-1">/ {countSekolahTotal}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <p className="text-sm text-gray-500 font-medium mb-1">Total 3B</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-bold text-purple-600">{count3BSelesai}</p>
            <p className="text-sm text-gray-400 mb-1">/ {count3BTotal}</p>
          </div>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <p className="text-sm text-gray-500 font-medium mb-1">Sisa Belum Dikemas</p>
          <p className="text-3xl font-bold text-red-600">{totalPorsiBersih - totalRealisasi}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
          <p className="text-sm text-gray-500 font-medium mb-1">Progress Pemorsian</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-bold text-blue-700">{progressPercent}%</p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2">
            <div className="bg-blue-700 h-1.5 rounded-full" style={{ width: `${progressPercent}%` }}></div>
          </div>
        </div>
      </div>

      {/* Ringkasan Detail (ala Asisten Lapangan) */}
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
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.porsi_kecil || 0), 0)}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Siswa Besar</p>
              <p className="text-2xl font-black text-blue-900">
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.porsi_besar || 0), 0)}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Tendik Kecil</p>
              <p className="text-2xl font-black text-blue-900">
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.tendik_kecil || 0), 0)}
              </p>
            </div>
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-100 transition-colors">
              <p className="text-xs text-blue-600 font-bold uppercase">Tendik Besar</p>
              <p className="text-2xl font-black text-blue-900">
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.tendik_besar || 0), 0)}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Kecil</p>
              <p className="text-xl font-bold text-gray-800">
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.total_kecil || 0), 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Besar</p>
              <p className="text-xl font-bold text-gray-800">
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.total_besar || 0), 0)}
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
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.balita || 0), 0)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">Bumil (Besar)</p>
              <p className="text-2xl font-black text-purple-900">
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.bumil || 0), 0)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">Busui (Besar)</p>
              <p className="text-2xl font-black text-purple-900">
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.busui || 0), 0)}
              </p>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg border border-purple-100 transition-colors">
              <p className="text-xs text-purple-600 font-bold uppercase">3B (Besar)</p>
              <p className="text-2xl font-black text-purple-900">
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.tiga_b || 0), 0)}
              </p>
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Kecil</p>
              <p className="text-xl font-bold text-gray-800">
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.total_kecil || 0), 0)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500 font-bold uppercase">Grand Total Besar</p>
              <p className="text-xl font-bold text-gray-800">
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.total_besar || 0), 0)}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* NEW: Total Keseluruhan (Sekolah + 3B) */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
            🏆 Grand Total Target Porsi (Sekolah + 3B)
          </h3>
          <span className="bg-gray-100 px-3 py-1 rounded-full text-[10px] font-bold text-gray-500 border border-gray-200 uppercase tracking-widest">TARGET HARIAN</span>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm transition-colors">
            <p className="text-xs font-bold text-blue-600 uppercase mb-1 tracking-widest">Total Porsi Sekolah</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-blue-900">
                {asistenData.filter(i => i.tipe === 'sekolah').reduce((s, i) => s + (i.total_kecil || 0) + (i.total_besar || 0), 0)}
              </p>
              <span className="text-xs font-bold text-blue-500">PORSI</span>
            </div>
            <p className="text-[10px] text-blue-400 mt-1 italic">Gabungan Kecil & Besar</p>
          </div>
          
          <div className="bg-purple-50 p-4 rounded-xl border border-purple-100 shadow-sm transition-colors">
            <p className="text-xs font-bold text-purple-600 uppercase mb-1 tracking-widest">Total Porsi 3B</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-purple-900">
                {asistenData.filter(i => i.tipe === 'kader').reduce((s, i) => s + (i.total_kecil || 0) + (i.total_besar || 0), 0)}
              </p>
              <span className="text-xs font-bold text-purple-500">PORSI</span>
            </div>
            <p className="text-[10px] text-purple-400 mt-1 italic">Gabungan Kecil & Besar</p>
          </div>
          
          <div className="bg-green-50 p-4 rounded-xl border border-green-200 shadow-sm transition-colors">
            <p className="text-xs font-bold text-green-600 uppercase mb-1 tracking-widest">Grand Total Porsi</p>
            <div className="flex items-baseline gap-2">
              <p className="text-3xl font-black text-green-900">
                {asistenData.reduce((s, i) => s + (i.total_kecil || 0) + (i.total_besar || 0), 0)}
              </p>
              <span className="text-xs font-bold text-green-500">TOTAL</span>
            </div>
            <p className="text-[10px] text-green-400 mt-1 italic">Sekolah + 3B</p>
          </div>
        </div>
      </div>

      {/* Checklist Pemorsian */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex gap-2">
          <button 
            onClick={() => setFilterTipe('sekolah')}
            className={`flex-1 py-2 rounded-lg font-bold text-sm transition-colors ${filterTipe === 'sekolah' ? 'bg-blue-100 text-blue-700' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
          >
            ☑ Sekolah
          </button>
          <button 
            onClick={() => setFilterTipe('kader')}
            className={`flex-1 py-2 rounded-lg font-bold text-sm transition-colors ${filterTipe === 'kader' ? 'bg-purple-100 text-purple-700' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
          >
            ☑ 3B
          </button>
        </div>

        <div className="divide-y divide-gray-100">
          {filteredData.map(item => {
            const pemorsian = pemorsianData.find(p => p.lokasi_id === item.id);
            const status = pemorsian?.status || 'BELUM MULAI';
            const alergi = alergiData.filter(a => a.nama_lokasi === item.nama_lokasi);
            const totalKebutuhan = (item.total_kecil || 0) + (item.total_besar || 0);
            const progress = (pemorsian && totalKebutuhan > 0) ? Math.round((pemorsian.total_selesai / totalKebutuhan) * 100) : 0;

            return (
              <div key={item.id} className={`p-6 transition-colors ${status === 'SELESAI' ? 'bg-green-50/50' : ''}`}>
                <div className="flex flex-col lg:flex-row justify-between gap-6">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-xl font-bold text-gray-800">{item.nama_lokasi}</h3>
                      <span className={`px-3 py-1 rounded-full text-[10px] font-black tracking-widest ${
                        status === 'SELESAI' ? 'bg-green-600 text-white' : 
                        status === 'PROSES' ? 'bg-yellow-400 text-yellow-900' : 
                        'bg-gray-200 text-gray-600'
                      }`}>
                        {status}
                      </span>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      {item.tipe === 'sekolah' ? (
                        <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
                          <p className="text-[10px] font-black text-blue-600 uppercase mb-3 tracking-widest">📋 Rincian Target (Sekolah)</p>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Porsi Kecil (Siswa + Tendik)</span>
                              <span className="font-bold text-gray-800">{(item.porsi_kecil || 0) + (item.tendik_kecil || 0)}</span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1">
                              <span className="text-gray-500">Porsi Besar (Siswa + Tendik)</span>
                              <span className="font-bold text-gray-800">{(item.porsi_besar || 0) + (item.tendik_besar || 0)}</span>
                            </div>
                            <div className="flex justify-between border-b border-gray-100 pb-1 font-bold text-red-600">
                              <span>Total Alergi</span>
                              <span>{(item.alergi_kecil || 0) + (item.alergi_besar || 0)}</span>
                            </div>
                            <div className="flex justify-between text-blue-700 pt-1 border-t border-gray-200 font-black uppercase text-[10px]">
                              <span>Total Kebutuhan</span>
                              <span className="text-xs">{totalKebutuhan}</span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-purple-50 p-4 rounded-xl border border-purple-100">
                          <p className="text-[10px] font-black text-purple-600 uppercase mb-3 tracking-widest">📋 Rincian Target (3B & Kader)</p>
                          <div className="space-y-2 text-xs">
                            <div className="flex justify-between border-b border-purple-100 pb-1">
                              <span className="text-gray-500">Balita</span>
                              <span className="font-bold text-gray-800">{item.balita || 0}</span>
                            </div>
                            <div className="flex justify-between border-b border-purple-100 pb-1">
                              <span className="text-gray-500">Bumil / Busui / Kader / 3B</span>
                              <span className="font-bold text-gray-800">{(item.bumil || 0) + (item.busui || 0) + (item.tiga_b || 0)}</span>
                            </div>
                             <div className="flex justify-between border-b border-purple-100 pb-1 font-bold text-red-600">
                              <span>Total Alergi</span>
                              <span>{(item.alergi_kecil || 0) + (item.alergi_besar || 0)}</span>
                            </div>
                            <div className="flex justify-between text-purple-700 pt-1 border-t border-purple-200 font-black uppercase text-[10px]">
                              <span>Total Kebutuhan</span>
                              <span className="text-xs">{totalKebutuhan}</span>
                            </div>
                          </div>
                        </div>
                      )}

                      <div className="bg-blue-600 p-4 rounded-xl text-white shadow-lg shadow-blue-100">
                        <p className="text-[10px] font-black opacity-70 uppercase mb-3 tracking-widest flex items-center gap-2">
                           Realisasi Saat Ini
                        </p>
                        {pemorsian ? (
                          <div className="space-y-3">
                            <div className="grid grid-cols-2 gap-2">
                              <div className="bg-blue-500/30 p-2 rounded-lg border border-blue-400/30">
                                <p className="text-[8px] font-bold opacity-70 uppercase mb-1 text-center">Selesai</p>
                                <p className="text-xl font-black text-center leading-none">
                                  {pemorsian.total_selesai}
                                </p>
                              </div>
                              <div className="bg-blue-500/30 p-2 rounded-lg border border-blue-400/30">
                                <p className="text-[8px] font-bold opacity-70 uppercase mb-1 text-center">Sisa</p>
                                <p className="text-xl font-black text-center leading-none">
                                  {pemorsian.sisa_total}
                                </p>
                              </div>
                            </div>
                             <div className="pt-2 border-t border-blue-500/50 flex justify-between items-center text-[10px] font-bold">
                              <span className="opacity-80 uppercase tracking-tighter italic">Box Terisi: {Math.ceil(pemorsian.total_selesai / (pemorsian.kapasitas_foodtray || 5))}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full py-4 bg-blue-700/30 rounded-lg border border-dashed border-blue-400/50">
                            <Clock className="w-6 h-6 opacity-40 animate-pulse" />
                            <p className="text-[9px] font-bold text-center opacity-70 uppercase mt-2">Menunggu Realisasi</p>
                          </div>
                        )}
                      </div>
                    </div>

                    {pemorsian && (
                      <div className="mt-4 space-y-2">
                        <div className="flex justify-between text-xs font-bold text-gray-500 mb-1">
                          <span>Progress Pengemasan ({pemorsian.total_selesai}/{pemorsian.total_keseluruhan} Porsi)</span>
                          <span>{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden border border-gray-200">
                          <div className={`h-full transition-all duration-500 ${progress === 100 ? 'bg-green-500' : 'bg-blue-500'}`} style={{ width: `${progress}%` }}></div>
                        </div>
                      </div>
                    )}

                    {/* Peringatan Alergi */}
                    {alergi.length > 0 && (
                      <div className="mt-4 space-y-1">
                        {alergi.map(a => (
                          <div key={a.id} className="flex items-center gap-2 text-red-600 font-bold text-[10px] bg-red-50 p-2 rounded-lg border border-red-100">
                            <AlertTriangle className="w-3 h-3" />
                            <span>⚠️ {a.nama_penerima} ({a.jumlah} Tanpa {a.jenis_alergi})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col justify-center gap-2 min-w-[220px]">
                    <div className="grid grid-cols-3 gap-1 mb-1">
                      <button 
                        onClick={() => handleManualStatusUpdate(item, 'BELUM MULAI')}
                        disabled={isSubmitting || status === 'BELUM MULAI' || !isWithinTime()}
                        className={`py-2 rounded-lg text-[9px] font-black uppercase transition-all border ${
                          status === 'BELUM MULAI' || !isWithinTime()
                            ? 'bg-gray-100 border-gray-300 text-gray-400' 
                            : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50 active:scale-95'
                        }`}
                        title="Set ke Belum Mulai"
                      >
                        Reset
                      </button>
                      <button 
                        onClick={() => handleManualStatusUpdate(item, 'PROSES')}
                        disabled={isSubmitting || status === 'PROSES' || !isWithinTime()}
                        className={`py-2 rounded-lg text-[9px] font-black uppercase transition-all border ${
                          status === 'PROSES' || !isWithinTime()
                            ? 'bg-yellow-100 border-yellow-300 text-yellow-600' 
                            : 'bg-white border-yellow-200 text-yellow-600 hover:bg-yellow-50 active:scale-95'
                        }`}
                        title="Set ke Proses"
                      >
                        Proses
                      </button>
                      <button 
                        onClick={() => handleManualStatusUpdate(item, 'SELESAI')}
                        disabled={isSubmitting || status === 'SELESAI' || !isWithinTime()}
                        className={`py-2 rounded-lg text-[9px] font-black uppercase transition-all border ${
                          status === 'SELESAI' || !isWithinTime()
                            ? 'bg-green-100 border-green-300 text-green-600' 
                            : 'bg-white border-green-200 text-green-600 hover:bg-green-50 active:scale-95'
                        }`}
                        title="Set ke Selesai"
                      >
                        Selesai
                      </button>
                    </div>

                      <button 
                        onClick={() => {
                          if (!checkTimeRestriction()) return;
                          setEditingPemorsian(item);
                          setTanggalPemorsian(pemorsian?.tanggal_pemorsian || new Date().toISOString().split('T')[0]);
                          setPicSekolah(pemorsian?.pic_sekolah || '');
                          setPic3B(pemorsian?.pic_3b || '');
                          setKapasitasFoodtray(pemorsian?.kapasitas_foodtray || 5);
                          setRelKecil(pemorsian?.realisasi_porsi_kecil || 0);
                          setRelTendikKecil(pemorsian?.realisasi_tendik_kecil || 0);
                          setRelBesar(pemorsian?.realisasi_porsi_besar || 0);
                          setRelTendikBesar(pemorsian?.realisasi_tendik_besar || 0);
                          setRelAlergiKecil(pemorsian?.realisasi_alergi_kecil || 0);
                          setRelAlergiBesar(pemorsian?.realisasi_alergi_besar || 0);
                          setRelBalita(pemorsian?.realisasi_balita || 0);
                          setRelBumil(pemorsian?.realisasi_bumil || 0);
                          setRelBusui(pemorsian?.realisasi_busui || 0);
                          setRelKader(pemorsian?.realisasi_kader || 0);
                          setIsChecked(false);
                        }}
                        className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm transition-all flex items-center justify-center gap-2 text-sm"
                      >
                        {pemorsian ? 'Update Detail Porsi' : 'Mulai Input Porsi'}
                      </button>
                    {pemorsian?.status === 'SELESAI' && (
                      <div className="flex items-center justify-center gap-1 text-green-600 font-bold text-[10px] bg-green-50 py-2 rounded-lg">
                        <CheckCircle2 className="w-3 h-3" /> SIAP KIRIM KE LOADING
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
          
          {filteredData.length === 0 && (
            <div className="p-12 text-center text-gray-500">
              Tidak ada data {filterTipe} yang perlu diproses hari ini.
            {/* Note: 'kader' text in filterTipe can be shown if not handled, but usually handled by label */}
            </div>
          )}
        </div>
      </div>

      {/* Modal Input TALI */}
      {editingPemorsian && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-8 border-b border-gray-100 bg-blue-600 text-white">
              <h3 className="text-2xl font-black text-center">{editingPemorsian.nama_lokasi}</h3>
              <p className="text-center text-blue-100 text-sm mt-1 font-bold">MANAJEMEN PENGEMASAN (INPUT REALISASI)</p>
            </div>
            
            <div className="p-8 space-y-8 overflow-y-auto max-h-[60vh]">
              <div className="grid grid-cols-1 gap-6">
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Tanggal Pemorsian</label>
                  <input 
                    type="date" 
                    value={tanggalPemorsian || ""}
                    onChange={(e) => setTanggalPemorsian(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl text-lg font-bold text-gray-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-3">PIC Sekolah</label>
                    <select
                      value={picSekolah || ""}
                      onChange={(e) => setPicSekolah(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl font-bold text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Pilih PIC Sekolah</option>
                      {picSekolahList.map(p => (
                        <option key={p.id} value={p.nama_pic}>{p.nama_pic} ({p.nama_sekolah})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-3">PIC 3B</label>
                    <select
                      value={pic3B || ""}
                      onChange={(e) => setPic3B(e.target.value)}
                      className="w-full px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl font-bold text-gray-700 outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Pilih PIC 3B</option>
                      {pic3BList.map(p => (
                        <option key={p.id} value={p.nama_pic}>{p.nama_pic}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-3">Kapasitas Box/Foodtray (per Box)</label>
                  <input 
                    type="number" 
                    value={kapasitasFoodtray ?? 5}
                    onChange={(e) => setKapasitasFoodtray(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-100 rounded-2xl font-bold text-gray-800 outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-6 border-t border-gray-100">
                  <h4 className="text-sm font-black text-blue-600 uppercase tracking-widest mb-6">Realisasi Porsi</h4>
                  
                  {editingPemorsian.tipe === 'sekolah' ? (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Porsi Kecil</label>
                          <input type="number" value={relKecil} onChange={e => setRelKecil(Number(e.target.value))} className="w-full px-4 py-2 bg-blue-50 rounded-xl font-bold text-blue-700 border border-blue-100" />
                          <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.porsi_kecil}</p>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Tendik Kecil</label>
                          <input type="number" value={relTendikKecil} onChange={e => setRelTendikKecil(Number(e.target.value))} className="w-full px-4 py-2 bg-blue-50 rounded-xl font-bold text-blue-700 border border-blue-100" />
                          <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.tendik_kecil}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Porsi Besar</label>
                          <input type="number" value={relBesar} onChange={e => setRelBesar(Number(e.target.value))} className="w-full px-4 py-2 bg-indigo-50 rounded-xl font-bold text-indigo-700 border border-indigo-100" />
                          <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.porsi_besar}</p>
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Tendik Besar</label>
                          <input type="number" value={relTendikBesar} onChange={e => setRelTendikBesar(Number(e.target.value))} className="w-full px-4 py-2 bg-indigo-50 rounded-xl font-bold text-indigo-700 border border-indigo-100" />
                          <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.tendik_besar}</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Alergi Kecil</label>
                          <input type="number" value={relAlergiKecil} onChange={e => setRelAlergiKecil(Number(e.target.value))} className="w-full px-4 py-2 bg-red-50 rounded-xl font-bold text-red-700 border border-red-100" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Alergi Besar</label>
                          <input type="number" value={relAlergiBesar} onChange={e => setRelAlergiBesar(Number(e.target.value))} className="w-full px-4 py-2 bg-red-50 rounded-xl font-bold text-red-700 border border-red-100" />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Balita</label>
                          <input type="number" value={relBalita} onChange={e => setRelBalita(Number(e.target.value))} className="w-full px-4 py-2 bg-purple-50 rounded-xl font-bold text-purple-700 border border-purple-100" />
                          <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.balita}</p>
                        </div>
                        <div>
                           <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Bumil</label>
                           <input type="number" value={relBumil} onChange={e => setRelBumil(Number(e.target.value))} className="w-full px-4 py-2 bg-pink-50 rounded-xl font-bold text-pink-700 border border-pink-100" />
                           <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.bumil}</p>
                         </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Busui</label>
                          <input type="number" value={relBusui} onChange={e => setRelBusui(Number(e.target.value))} className="w-full px-4 py-2 bg-orange-50 rounded-xl font-bold text-orange-700 border border-orange-100" />
                          <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.busui}</p>
                        </div>
                        <div>
                           <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Kader / 3B</label>
                           <input type="number" value={relKader} onChange={e => setRelKader(Number(e.target.value))} className="w-full px-4 py-2 bg-teal-50 rounded-xl font-bold text-teal-700 border border-teal-100" />
                           <p className="text-[9px] mt-1 text-gray-400 font-bold">Target: {editingPemorsian.tiga_b}</p>
                         </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                         <div>
                           <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Alergi Kecil</label>
                           <input type="number" value={relAlergiKecil} onChange={e => setRelAlergiKecil(Number(e.target.value))} className="w-full px-4 py-2 bg-red-50 rounded-xl font-bold text-red-700 border border-red-100" />
                         </div>
                         <div>
                           <label className="block text-[10px] font-black text-gray-400 uppercase mb-2">Alergi Besar</label>
                           <input type="number" value={relAlergiBesar} onChange={e => setRelAlergiBesar(Number(e.target.value))} className="w-full px-4 py-2 bg-red-50 rounded-xl font-bold text-red-700 border border-red-100" />
                         </div>
                       </div>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-gray-100 flex items-center gap-3">
                  <input 
                    type="checkbox" 
                    id="ready-to-submit"
                    checked={isChecked}
                    onChange={(e) => setIsChecked(e.target.checked)}
                    className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <label htmlFor="ready-to-submit" className="text-sm font-bold text-gray-700 cursor-pointer">
                    Cek Ulang (Pastikan data sudah benar sebelum sinkron)
                  </label>
                </div>
              </div>
            </div>

            <div className="p-8 bg-gray-50 flex gap-4">
              <button 
                onClick={() => setEditingPemorsian(null)}
                className="flex-1 py-4 text-gray-500 font-bold hover:bg-gray-200 rounded-2xl transition-colors"
                disabled={isSubmitting}
              >
                Batal
              </button>
              <button 
                onClick={() => handleUpdatePemorsian(
                  editingPemorsian, 
                  tanggalPemorsian, 
                  picSekolah, 
                  pic3B, 
                  kapasitasFoodtray,
                  {
                    realisasi_porsi_kecil: relKecil,
                    realisasi_tendik_kecil: relTendikKecil,
                    realisasi_porsi_besar: relBesar,
                    realisasi_tendik_besar: relTendikBesar,
                    realisasi_alergi_kecil: relAlergiKecil,
                    realisasi_alergi_besar: relAlergiBesar,
                    realisasi_balita: relBalita,
                    realisasi_bumil: relBumil,
                    realisasi_busui: relBusui,
                    realisasi_kader: relKader
                  }
                )}
                className="flex-[2] py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-black shadow-lg shadow-blue-200 transition-all disabled:bg-blue-300 flex items-center justify-center gap-2"
                disabled={isSubmitting || !isChecked}
              >
                {isSubmitting ? <Loader2 className="w-6 h-6 animate-spin" /> : 'SINKRON DATA PORSI'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
