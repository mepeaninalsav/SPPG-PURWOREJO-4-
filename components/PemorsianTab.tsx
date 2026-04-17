'use client';

import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, onSnapshot, serverTimestamp, query, orderBy, where, getDocs } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { toast } from 'sonner';
import { Loader2, CheckCircle2, Clock, AlertTriangle, Share2 } from 'lucide-react';
import { AsistenLapangan } from './AsistenLapanganTab';
import { DataAlergi } from './DataAlergiTab';

interface Pemorsian {
  id: string;
  lokasi_id: string;
  status: 'belum' | 'sedang' | 'selesai';
  checklist: boolean;
  waktu_selesai: any;
}

export default function PemorsianTab({ currentMenu }: { currentMenu?: any }) {
  const [asistenData, setAsistenData] = useState<AsistenLapangan[]>([]);
  const [alergiData, setAlergiData] = useState<DataAlergi[]>([]);
  const [pemorsianData, setPemorsianData] = useState<Pemorsian[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [filterTipe, setFilterTipe] = useState<'sekolah' | 'kader'>('sekolah');

  const isToday = (date: Date | undefined) => {
    if (!date) return false;
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  useEffect(() => {
    // Get today's date at midnight for filtering
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Fetch Asisten Lapangan (only pending/diproses, or maybe all for today to show progress)
    // For simplicity, we fetch all and filter in memory if needed, or just fetch all for today.
    // Since we don't have a strict date field, we'll fetch all and filter by status pending/diproses.
    const qAsisten = query(collection(db, 'asisten_lapangan'), orderBy('created_at', 'desc'));
    const unsubAsisten = onSnapshot(qAsisten, (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as AsistenLapangan[];
      // Filter only today's data or pending/diproses
      const activeData = data.filter(d => d.status !== 'selesai' || isToday(d.created_at?.toDate()));
      setAsistenData(activeData);
    });

    const qAlergi = query(collection(db, 'data_alergi'));
    const unsubAlergi = onSnapshot(qAlergi, (snapshot) => {
      setAlergiData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as DataAlergi[]);
    });

    const qPemorsian = query(collection(db, 'pemorsian'));
    const unsubPemorsian = onSnapshot(qPemorsian, (snapshot) => {
      setPemorsianData(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Pemorsian[]);
      setLoading(false);
    });

    return () => {
      unsubAsisten();
      unsubAlergi();
      unsubPemorsian();
    };
  }, []);

  const handleStatusChange = async (lokasiId: string, newStatus: 'belum' | 'sedang' | 'selesai') => {
    try {
      const lokasi = asistenData.find(a => a.id === lokasiId);
      if (!lokasi) return;
      const existing = pemorsianData.find(p => p.lokasi_id === lokasiId);
      
      if (existing) {
        await updateDoc(doc(db, 'pemorsian', existing.id), {
          status: newStatus,
          checklist: newStatus === 'selesai',
          waktu_selesai: newStatus === 'selesai' ? serverTimestamp() : null
        });
      } else {
        await addDoc(collection(db, 'pemorsian'), {
          lokasi_id: lokasiId,
          status: newStatus,
          checklist: newStatus === 'selesai',
          waktu_selesai: newStatus === 'selesai' ? serverTimestamp() : null
        });
      }

      // If selesai, also update asisten_lapangan status
      if (newStatus === 'selesai') {
        await updateDoc(doc(db, 'asisten_lapangan', lokasiId), {
          status: 'selesai',
          updated_at: serverTimestamp()
        });

        // Update distribution status
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const alergi = alergiData.filter(a => a.nama_lokasi === lokasi.nama_lokasi);
        const alergiKecil = alergi.filter(a => a.jenis_porsi === 'kecil').reduce((sum, a) => sum + (a.jumlah || 0), 0);
        const alergiBesar = alergi.filter(a => a.jenis_porsi === 'besar').reduce((sum, a) => sum + (a.jumlah || 0), 0);

        const qDist = query(collection(db, 'distributions'), where('sekolah', '==', lokasi.nama_lokasi));
        const snapDist = await getDocs(qDist);
        
        let foundToday = false;
        const authUid = 'system'; // We don't have direct access to auth here, fallback to system. Actually we can import auth.
        
        for (const d of snapDist.docs) {
          const distDate = d.data().createdAt?.toDate();
          if (distDate && distDate >= today) {
            foundToday = true;
            await updateDoc(doc(db, 'distributions', d.id), {
              status: 'PEMORSIAN_SELESAI',
              porsiKecil: lokasi.total_kecil,
              porsiBesar: lokasi.total_besar,
              alergiKecil: alergiKecil,
              alergiBesar: alergiBesar,
              updatedAt: serverTimestamp()
            });
          }
        }

        if (!foundToday) {
          await addDoc(collection(db, 'distributions'), {
            sekolah: lokasi.nama_lokasi,
            porsiKecil: lokasi.total_kecil,
            porsiBesar: lokasi.total_besar,
            alergiKecil: alergiKecil,
            alergiBesar: alergiBesar,
            status: 'PEMORSIAN_SELESAI',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            authorUid: auth.currentUser?.uid || 'system'
          });
        }
      } else if (newStatus === 'sedang') {
        await updateDoc(doc(db, 'asisten_lapangan', lokasiId), {
          status: 'diproses',
          updated_at: serverTimestamp()
        });
      }

      toast.success(`Status pemorsian diperbarui`);
    } catch (error) {
      console.error("Error updating pemorsian:", error);
      toast.error("Gagal memperbarui status");
    }
  };

  const shareWhatsApp = () => {
    const totalKecil = asistenData.reduce((sum, item) => sum + item.total_kecil, 0);
    const totalBesar = asistenData.reduce((sum, item) => sum + item.total_besar, 0);
    const selesaiCount = pemorsianData.filter(p => p.status === 'selesai').length;
    const totalCount = asistenData.length;
    const progress = totalCount > 0 ? Math.round((selesaiCount / totalCount) * 100) : 0;

    const text = `*📊 Laporan Pemorsian Hari Ini*\n\n` +
                 `Total Porsi Kecil: ${totalKecil}\n` +
                 `Total Porsi Besar: ${totalBesar}\n` +
                 `Progress: ${progress}% (${selesaiCount}/${totalCount} Lokasi)\n` +
                 `Status: ${progress === 100 ? 'Selesai Semua ✅' : 'Sedang Berjalan ⏳'}\n\n` +
                 `_Generated by Sistem SPPG_`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  }

  const filteredData = asistenData.filter(d => d.tipe === filterTipe);
  
  // Calculate totals for dashboard
  const todayAlergi = alergiData.filter(a => isToday(a.created_at?.toDate()));
  const totalAlergiKecil = todayAlergi.reduce((sum, a) => a.jenis_porsi === 'kecil' ? sum + a.jumlah : sum, 0);
  const totalAlergiBesar = todayAlergi.reduce((sum, a) => a.jenis_porsi === 'besar' ? sum + a.jumlah : sum, 0);

  const totalKecil = Math.max(0, asistenData.reduce((sum, item) => sum + item.total_kecil, 0) - totalAlergiKecil);
  const totalBesar = Math.max(0, asistenData.reduce((sum, item) => sum + item.total_besar, 0) - totalAlergiBesar);
  const selesaiCount = asistenData.filter(d => d.status === 'selesai').length;
  const progress = asistenData.length > 0 ? Math.round((selesaiCount / asistenData.length) * 100) : 0;

  // Calculate bahan baku
  // Kecil: Nasi 100g, Lauk 50g, Sayur 50g
  // Besar: Nasi 150g, Lauk 75g, Sayur 75g
  const totalNasi = (totalKecil * 100) + (totalBesar * 150);
  const totalLauk = (totalKecil * 50) + (totalBesar * 75);
  const totalSayur = (totalKecil * 50) + (totalBesar * 75);
  
  const addBuffer = (val: number) => val * 1.1; // +10%

  return (
    <div className="space-y-6">
      {/* Sinkronisasi Data Ahli Gizi: Info Menu Hari Ini */}
      {currentMenu && (
        <div className="bg-white p-6 rounded-xl shadow-sm border border-orange-200 bg-orange-50/30">
          <h2 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <span className="text-orange-600">🍽️</span> Menu Hari Ini dari Ahli Gizi
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm">
              <h3 className="font-bold text-gray-700 mb-2">Menu Biasa</h3>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{currentMenu.regularMenu || 'Belum ada menu biasa.'}</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-red-100 shadow-sm">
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

      {/* Dashboard Ringkasan */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 font-medium mb-1">Total Porsi Kecil</p>
          <p className="text-3xl font-bold text-blue-600">{totalKecil}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 font-medium mb-1">Total Porsi Besar</p>
          <p className="text-3xl font-bold text-purple-600">{totalBesar}</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 font-medium mb-1">Total Lokasi</p>
          <p className="text-3xl font-bold text-gray-800">{asistenData.length}</p>
          <p className="text-xs text-gray-500 mt-1">Sekolah & Kader</p>
        </div>
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
          <p className="text-sm text-gray-500 font-medium mb-1">Progress Pemorsian</p>
          <div className="flex items-end gap-2">
            <p className="text-3xl font-bold text-green-600">{progress}%</p>
            <p className="text-sm text-gray-500 mb-1">({selesaiCount}/{asistenData.length})</p>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div className="bg-green-600 h-2 rounded-full" style={{ width: `${progress}%` }}></div>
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
            const status = pemorsian?.status || 'belum';
            const alergi = alergiData.filter(a => a.nama_lokasi === item.nama_lokasi);

            return (
              <div key={item.id} className={`p-6 transition-colors ${status === 'selesai' ? 'bg-green-50/50' : ''}`}>
                <div className="flex flex-col md:flex-row justify-between gap-4">
                  <div className="flex-1">
                    <h3 className="text-xl font-bold text-gray-800 mb-3">{item.nama_lokasi}</h3>
                    
                    <div className="flex flex-wrap gap-4 mb-4">
                      <div className="bg-blue-50 px-4 py-2 rounded-lg border border-blue-100">
                        <p className="text-xs text-blue-600 font-bold">TOTAL KECIL</p>
                        <p className="text-2xl font-black text-blue-800">{item.total_kecil}</p>
                      </div>
                      <div className="bg-purple-50 px-4 py-2 rounded-lg border border-purple-100">
                        <p className="text-xs text-purple-600 font-bold">TOTAL BESAR</p>
                        <p className="text-2xl font-black text-purple-800">{item.total_besar}</p>
                      </div>
                    </div>

                    <div className="text-sm text-gray-600 mb-4">
                      {item.tipe === 'sekolah' ? (
                        <p>Detail: Siswa Kecil ({item.porsi_kecil}), Tendik Kecil ({item.tendik_kecil}) | Siswa Besar ({item.porsi_besar}), Tendik Besar ({item.tendik_besar})</p>
                      ) : (
                        <p>Detail: Balita ({item.balita}) | Bumil ({item.bumil}), Busui ({item.busui}), 3B ({item.tiga_b})</p>
                      )}
                    </div>

                    {/* Peringatan Alergi */}
                    {alergi.length > 0 && (
                      <div className="mb-4 space-y-2">
                        {alergi.map(a => (
                          <div key={a.id} className="flex items-center gap-2 text-red-600 font-bold text-sm bg-red-50 p-2 rounded-lg border border-red-100">
                            <AlertTriangle className="w-4 h-4" />
                            <span>⚠️ {a.nama_penerima} ({a.jumlah} Porsi tanpa {a.jenis_alergi})</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col justify-center gap-2 min-w-[200px]">
                    <p className="text-xs font-bold text-gray-500 text-center mb-1">Status Pemorsian</p>
                    <button 
                      onClick={() => handleStatusChange(item.id, 'belum')}
                      className={`py-2 px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors ${status === 'belum' ? 'bg-gray-200 text-gray-800 ring-2 ring-gray-400' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
                    >
                      <div className={`w-4 h-4 rounded-full border-2 ${status === 'belum' ? 'border-gray-800 bg-gray-800' : 'border-gray-400'}`}></div>
                      Belum Dikerjakan
                    </button>
                    <button 
                      onClick={() => handleStatusChange(item.id, 'sedang')}
                      className={`py-2 px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors ${status === 'sedang' ? 'bg-yellow-100 text-yellow-800 ring-2 ring-yellow-400' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
                    >
                      <Loader2 className={`w-4 h-4 ${status === 'sedang' ? 'animate-spin' : ''}`} />
                      Sedang Dikerjakan
                    </button>
                    <button 
                      onClick={() => handleStatusChange(item.id, 'selesai')}
                      className={`py-2 px-4 rounded-lg font-bold text-sm flex items-center justify-center gap-2 transition-colors ${status === 'selesai' ? 'bg-green-500 text-white shadow-md' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'}`}
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Selesai
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
          
          {filteredData.length === 0 && (
            <div className="p-12 text-center text-gray-500">
              Tidak ada data {filterTipe} yang perlu diproses hari ini.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
