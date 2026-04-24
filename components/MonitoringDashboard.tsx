'use client';

import React from 'react';
import { Info, MapPin, Loader2, CheckCircle2, Clock, AlertTriangle, Truck, RotateCcw } from 'lucide-react';
import { Distribution, DistributionStatus } from '@/types';
import { db } from '@/lib/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';

interface MonitoringDashboardProps {
  distributions: Distribution[];
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterStatus: DistributionStatus | 'ALL';
  setFilterStatus: (val: DistributionStatus | 'ALL') => void;
  setSelectedDetail: (item: Distribution) => void;
  hasPermission: (p: string) => boolean;
  handleProsesSampaiLokasi: (id: string, sekolah: string) => void;
  asistenLapanganList: any[];
  pemorsianList: any[];
  setActiveTab?: (tab: any) => void;
}

export default function MonitoringDashboard({
  distributions,
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  setSelectedDetail,
  hasPermission,
  handleProsesSampaiLokasi,
  asistenLapanganList,
  pemorsianList,
  setActiveTab
}: MonitoringDashboardProps) {
  const isLate = (updatedAt: any) => {
    if (!updatedAt || !updatedAt.toDate) return false;
    const now = new Date().getTime();
    const updated = updatedAt.toDate().getTime();
    return (now - updated) / (1000 * 60) > 180;
  };

  const handleUpdateStatus = async (id: string, newStatus: DistributionStatus, label: string) => {
    try {
      const payload: any = {
        status: newStatus,
        updatedAt: serverTimestamp()
      };
      
      if (newStatus === 'LOADING_SELESAI') payload.waktuLoadingSelesai = serverTimestamp();
      if (newStatus === 'SAMPAI_LOKASI') payload.waktuTiba = serverTimestamp();
      if (newStatus === 'RETUR_SELESAI') payload.waktuReturSelesai = serverTimestamp();

      await updateDoc(doc(db, 'distributions', id), payload);
      toast.success(`Status ${label} berhasil diperbarui`);
    } catch (error) {
      console.error(error);
      toast.error(`Gagal memperbarui status ${label}`);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-colors">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Dashboard Monitoring Real-Time</h2>
          <p className="text-gray-600">Pantau status distribusi dari Dapur hingga Retur Selesai</p>
        </div>
        <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold transition-colors">
          <div className="w-2 h-2 bg-blue-600 rounded-full animate-ping" /> Live Monitoring
        </div>
      </div>

      {/* Ringkasan Produksi */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 shadow-sm text-center transition-colors">
          <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-1">Total Kebutuhan Bersih</p>
          <p className="text-2xl font-bold text-gray-900">
            {pemorsianList.reduce((s, p) => s + (p.total_keseluruhan || 0), 0).toLocaleString('id-ID')}
          </p>
        </div>
        <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100 shadow-sm text-center transition-colors">
          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-1">Total Terkemas (Realisasi)</p>
          <p className="text-2xl font-bold text-gray-900">
            {pemorsianList.reduce((s, p) => s + (p.total_selesai || 0), 0).toLocaleString('id-ID')}
          </p>
        </div>
        <div className="bg-orange-50 p-4 rounded-xl border border-orange-100 shadow-sm text-center transition-colors">
          <p className="text-[10px] font-black text-orange-600 uppercase tracking-widest mb-1">Sisa Belum Dikemas</p>
          <p className="text-2xl font-bold text-gray-900">
            {(pemorsianList.reduce((s, p) => s + (p.total_keseluruhan || 0), 0) - pemorsianList.reduce((s, p) => s + (p.total_selesai || 0), 0)).toLocaleString('id-ID')}
          </p>
        </div>
        <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100 shadow-sm text-center transition-colors">
          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest mb-1">Progress Pemorsian</p>
          <div className="flex items-end justify-center gap-2">
            <p className="text-2xl font-bold text-gray-900">
              {pemorsianList.length > 0 
                ? Math.round((pemorsianList.filter(p => p.status === 'SELESAI').length / pemorsianList.length) * 100) 
                : 0}%
            </p>
            <p className="text-[10px] text-gray-500 mb-1 font-bold">
              ({pemorsianList.filter(p => p.status === 'SELESAI').length}/{pemorsianList.length})
            </p>
          </div>
        </div>
      </div>

      {/* DETAIL DISTRIBUSI LOADING_SELESAI */}
      {distributions.filter(d => d.status === 'LOADING_SELESAI').length > 0 && (
        <div className="mb-8 overflow-hidden bg-blue-600 rounded-xl shadow-lg shadow-blue-200 border border-blue-700 transition-colors">
          <div className="bg-blue-700 px-6 py-3 flex justify-between items-center text-white">
            <div className="flex items-center gap-2">
              <Truck className="w-5 h-5 text-blue-200" />
              <h3 className="font-black uppercase tracking-wider text-sm">Detail Distribusi Dalam Perjalanan</h3>
            </div>
            <span className="bg-blue-500 text-white text-[10px] font-black px-2 py-1 rounded-full uppercase">
              {distributions.filter(d => d.status === 'LOADING_SELESAI').length} Lokasi
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="bg-blue-800 text-blue-100 uppercase text-[10px] font-black tracking-widest">
                  <th className="px-6 py-3 border-b border-blue-700">Nama Sekolah</th>
                  <th className="px-6 py-3 border-b border-blue-700 text-center">Porsi Bersih (K/B)</th>
                  <th className="px-6 py-3 border-b border-blue-700">PIC Sekolah / 3B</th>
                  <th className="px-6 py-3 border-b border-blue-700 text-center">Estimasi Tiba</th>
                  <th className="px-6 py-3 border-b border-blue-700 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="text-white divide-y divide-blue-500">
                {distributions.filter(d => d.status === 'LOADING_SELESAI').map((item) => (
                  <tr key={item.id} className="hover:bg-blue-700/50 transition-colors">
                    <td className="px-6 py-4 font-black">
                      {item.sekolah}
                      {isLate(item.updatedAt) && (
                        <span className="ml-2 bg-red-600 text-white text-[8px] px-1.5 py-0.5 rounded animate-pulse">LATE</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="flex flex-col">
                        <span className="text-lg font-black leading-none">
                          {Number(item.porsiKecil) - (Number(item.alergiKecil) || 0)} / {Number(item.porsiBesar) - (Number(item.alergiBesar) || 0)}
                        </span>
                        {((item.alergiKecil ?? 0) > 0 || (item.alergiBesar ?? 0) > 0) && (
                          <span className="text-[9px] text-blue-200 mt-1">Alergi: {item.alergiKecil || 0}/{item.alergiBesar || 0}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-xs">
                        <span className="font-bold">{item.picSekolah || '-'}</span>
                        <span className="text-blue-200 opacity-80">{item.pic3B || '-'}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center font-black text-blue-100">
                      {item.estimasiPengiriman || '-'}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => setSelectedDetail(item)}
                        className="bg-white/20 hover:bg-white/30 text-white p-2 rounded-lg transition-colors inline-block"
                        title="Lihat Detail Lengkap"
                      >
                        <Info className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="flex gap-4 mb-6">
        <input
          type="text"
          placeholder="Cari sekolah..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border p-2 rounded-lg w-full bg-white text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        />
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value as DistributionStatus | 'ALL')}
          className="border p-2 rounded-lg bg-white text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
        >
          <option value="ALL">Semua Status</option>
          <option value="PEMORSIAN_SELESAI">Pemorsian Selesai</option>
          <option value="PENGEMASAN_SELESAI">Pengemasan Selesai</option>
          <option value="LOADING_SELESAI">Loading Selesai</option>
          <option value="RETUR_SELESAI">Retur Selesai</option>
        </select>
      </div>

      {distributions.filter(item => 
        (filterStatus === 'ALL' || item.status === filterStatus) &&
        (searchQuery === '' || item.sekolah.toLowerCase().includes(searchQuery.toLowerCase()))
      ).length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg border border-dashed border-gray-300 transition-colors">
          <p className="text-gray-500 italic">Belum ada data distribusi untuk dipantau.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {distributions.filter(item => 
            (filterStatus === 'ALL' || item.status === filterStatus) &&
            (searchQuery === '' || item.sekolah.toLowerCase().includes(searchQuery.toLowerCase()))
          ).map((item) => (
            <div key={item.id} className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-all">
              <div className="bg-gray-50 px-5 py-3 border-b border-gray-200 flex justify-between items-center transition-colors">
                <div>
                  <h3 className="text-lg font-bold text-blue-700">{item.sekolah}</h3>
                  <p className="text-xs text-gray-500">PIC: {item.picSekolah || '-'} / {item.pic3B || '-'}</p>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setSelectedDetail(item)}
                    className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                    title="Detail"
                  >
                    <Info className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="p-5">
          {/* Progress Stepper */}
          <div className="relative flex justify-between items-center mb-8">
            {/* Line Background */}
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-200 -translate-y-1/2 z-0 transition-colors" />
            
            {/* Step 1: Pemorsian */}
            <div className="relative z-10 flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                ['PEMORSIAN_SELESAI', 'PENGEMASAN_SELESAI', 'LOADING_SELESAI', 'SAMPAI_LOKASI', 'RETUR_SELESAI'].includes(item.status) 
                ? 'bg-green-600 text-white shadow-lg shadow-green-200' : 'bg-gray-200 text-gray-500'
              }`}>
                1
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-600">Dapur</span>
            </div>

            {/* Step 2: Pengemasan */}
            <div className="relative z-10 flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                ['PENGEMASAN_SELESAI', 'LOADING_SELESAI', 'SAMPAI_LOKASI', 'RETUR_SELESAI'].includes(item.status) 
                ? 'bg-green-600 text-white shadow-lg shadow-green-200' : 'bg-gray-200 text-gray-500'
              }`}>
                2
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-600">Kemas</span>
            </div>

            {/* Step 3: Loading */}
            <div className="relative z-10 flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                ['LOADING_SELESAI', 'SAMPAI_LOKASI', 'RETUR_SELESAI'].includes(item.status) 
                ? 'bg-green-600 text-white shadow-lg shadow-green-200' : 'bg-gray-200 text-gray-500'
              }`}>
                3
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-600">Mobil</span>
            </div>

            {/* Step 4: Sampai */}
            <div className="relative z-10 flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                ['SAMPAI_LOKASI', 'RETUR_SELESAI'].includes(item.status) 
                ? 'bg-green-600 text-white shadow-lg shadow-green-200' : (item.status === 'LOADING_SELESAI' ? 'bg-blue-600 text-white animate-pulse' : 'bg-gray-200 text-gray-500')
              }`}>
                4
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-600">Sampai</span>
            </div>

            {/* Step 5: Retur */}
            <div className="relative z-10 flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                item.status === 'RETUR_SELESAI' 
                ? 'bg-green-600 text-white shadow-lg shadow-green-200' : (item.status === 'SAMPAI_LOKASI' ? 'bg-orange-600 text-white animate-pulse' : 'bg-gray-200 text-gray-500')
              }`}>
                5
              </div>
              <span className="text-[10px] mt-1 font-bold text-gray-600">Retur</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-4 mb-4">
            {item.status === 'LOADING_SELESAI' && hasPermission('manage_loading') && (
              <button
                onClick={() => handleProsesSampaiLokasi(item.id, item.sekolah)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-sm"
              >
                <MapPin className="w-4 h-4" /> Konfirmasi Sampai di Lokasi
              </button>
            )}
          </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 text-center">
                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 transition-colors">
                    <p className="text-[10px] text-gray-500 uppercase font-bold">Status Pemorsian</p>
                    <p className="text-xs font-bold text-blue-700 mt-1">
                      {(() => {
                        const asisten = asistenLapanganList.find(a => a.nama_lokasi === item.sekolah);
                        if (asisten) {
                          const pemorsian = pemorsianList.find(p => p.lokasi_id === asisten.id);
                          return pemorsian?.status === 'selesai' ? 'Selesai' : 'Belum';
                        }
                        return ['PEMORSIAN_SELESAI', 'PENGEMASAN_SELESAI', 'LOADING_SELESAI', 'RETUR_SELESAI'].includes(item.status) ? 'Selesai' : 'Belum';
                      })()}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 transition-colors">
                    <p className="text-[10px] text-gray-500 uppercase font-bold">Status Saat Ini</p>
                    <div className="mt-1">
                      {isLate(item.updatedAt) && item.status !== 'RETUR_SELESAI' ? (
                        <span className="inline-flex items-center gap-1 bg-red-600 text-white px-2 py-0.5 rounded text-[10px] font-black animate-pulse">
                          <Clock className="w-3 h-3" /> TERLAMBAT
                        </span>
                      ) : (
                        <p className="text-xs font-bold text-blue-700">
                          {item.status === 'PEMORSIAN_SELESAI' ? 'Sedang Dikemas' :
                           item.status === 'PENGEMASAN_SELESAI' ? 'Siap Loading' :
                           item.status === 'LOADING_SELESAI' ? 'Dalam Perjalanan' :
                           item.status === 'SAMPAI_LOKASI' ? 'Sampai di Lokasi' : 'Selesai'}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 transition-colors">
                    <p className="text-[10px] text-gray-500 uppercase font-bold">Estimasi Tiba</p>
                    <p className="text-xs font-bold text-gray-800 mt-1">{item.estimasiPengiriman || '-'}</p>
                  </div>
                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 transition-colors">
                    <p className="text-[10px] text-gray-500 uppercase font-bold">Porsi Bersih (K/B)</p>
                    <p className="text-xs font-bold text-gray-800 mt-1">
                      {Number(item.porsiKecil) - (Number(item.alergiKecil) || 0)} / {Number(item.porsiBesar) - (Number(item.alergiBesar) || 0)}
                      {((item.alergiKecil ?? 0) > 0 || (item.alergiBesar ?? 0) > 0) && (
                        <span className="text-red-600 block text-[9px]">Alergi: {item.alergiKecil || 0}/{item.alergiBesar || 0}</span>
                      )}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-2 rounded-lg border border-gray-100 transition-colors">
                    <p className="text-[10px] text-gray-500 uppercase font-bold">Update Terakhir</p>
                    <p className="text-xs font-bold text-gray-800 mt-1">
                      {item.updatedAt?.toDate ? item.updatedAt.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                    </p>
                  </div>
                </div>
                
                {/* WhatsApp Notification & Quick Actions */}
                <div className="mt-4 flex flex-wrap justify-between items-center gap-4">
                  <div className="flex flex-wrap gap-2">
                    {item.status === 'PENDING' && hasPermission('manage_pemorsian') && setActiveTab && (
                      <button
                        onClick={() => setActiveTab('pemorsian')}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 px-3 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Input Porsi
                      </button>
                    )}
                    {item.status === 'PENGEMASAN_SELESAI' && hasPermission('manage_loading') && (
                      <button
                        onClick={() => handleUpdateStatus(item.id, 'LOADING_SELESAI', 'Proses Loading')}
                        className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-2 px-3 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                      >
                        <Truck className="w-3 h-3" /> Proses Loading
                      </button>
                    )}
                    {item.status === 'LOADING_SELESAI' && hasPermission('manage_loading') && (
                      <button
                        onClick={() => handleProsesSampaiLokasi(item.id, item.sekolah)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold py-2 px-3 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                      >
                        <MapPin className="w-3 h-3" /> Sampai Lokasi
                      </button>
                    )}
                    {item.status === 'SAMPAI_LOKASI' && hasPermission('manage_retur') && (
                      <button
                        onClick={() => handleUpdateStatus(item.id, 'RETUR_SELESAI', 'Proses Retur')}
                        className="bg-orange-600 hover:bg-orange-700 text-white text-[10px] font-bold py-2 px-3 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                      >
                        <RotateCcw className="w-3 h-3" /> Proses Retur
                      </button>
                    )}
                  </div>
                  
                  <div className="flex flex-wrap gap-2">
                    {(item.status === 'PEMORSIAN_SELESAI' || item.status === 'PENGEMASAN_SELESAI') && (
                    <button
                      onClick={() => {
                        const text = `Halo Tim Distribusi, tugas pengiriman baru untuk ${item.sekolah} telah siap. Total: ${item.porsiKecil} porsi kecil, ${item.porsiBesar} porsi besar. Mohon segera diproses.`;
                        window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
                      }}
                      className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                    >
                      <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                      Tugaskan via WA
                    </button>
                  )}

                  {item.status === 'LOADING_SELESAI' && (
                    <>
                      <button
                        onClick={() => {
                          const text = `Halo PIC ${item.picSekolah || ''}, paket makanan sejumlah ${item.porsiKecil} porsi kecil and ${item.porsiBesar} porsi besar sedang dalam pengiriman. Estimasi tiba: ${item.estimasiPengiriman || '-'}. Terima kasih.`;
                          const phone = item.picPhone ? item.picPhone.replace(/^0/, '62') : '';
                          const url = phone 
                            ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
                            : `https://wa.me/?text=${encodeURIComponent(text)}`;
                          window.open(url, '_blank');
                        }}
                        className="bg-green-500 hover:bg-green-600 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                        Konfirmasi via WA
                      </button>
                      
                      <button
                        onClick={() => {
                          const text = `Halo PIC ${item.picSekolah || ''}, mengingatkan untuk proses retur ompreng dari ${item.sekolah}. Mohon segera disiapkan agar tim distribusi kami dapat mengambilnya tepat waktu. Terima kasih.`;
                          const phone = item.picPhone ? item.picPhone.replace(/^0/, '62') : '';
                          const url = phone 
                            ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
                            : `https://wa.me/?text=${encodeURIComponent(text)}`;
                          window.open(url, '_blank');
                        }}
                        className="bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                      >
                        <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"></path></svg>
                        Ingatkan Retur
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
          ))}
        </div>
      )}
    </div>
  );
}
