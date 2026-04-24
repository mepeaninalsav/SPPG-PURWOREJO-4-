'use client';

import React from 'react';
import { Download, Info, Clock, Truck, MapPin, RotateCcw } from 'lucide-react';
import { Distribution, DistributionStatus } from '@/types';
import { db } from '@/lib/firebase';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { toast } from 'sonner';

const getWIBDate = (date: Date = new Date()) => {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(date);
};

const getWIBNow = () => {
  const now = new Date();
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
  return new Date(utcTime + (3600000 * 7));
};

interface MonitoringSummaryProps {
  distributions: Distribution[];
  handleDownloadDailySummary: () => void;
  setSelectedDetail: (item: Distribution) => void;
}

export default function MonitoringSummary({
  distributions,
  handleDownloadDailySummary,
  setSelectedDetail
}: MonitoringSummaryProps) {
  const isLate = (updatedAt: any) => {
    if (!updatedAt || !updatedAt.toDate) return false;
    const now = getWIBNow().getTime();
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
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-800 mb-1">Rekapitulasi Produksi & Realisasi</h2>
          <p className="text-sm text-gray-500">Rekapitulasi total produksi and realisasi distribusi</p>
        </div>
        <button 
          onClick={handleDownloadDailySummary}
          className="text-xs bg-blue-50 text-blue-700 px-4 py-2 rounded-lg font-bold flex items-center gap-2 hover:bg-blue-100 transition-colors border border-blue-100"
        >
          <Download className="w-4 h-4" /> Unduh Laporan PDF
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
         <div className="bg-blue-50/50 p-4 rounded-xl border border-blue-100 transition-colors">
            <p className="text-[10px] text-blue-600 font-bold uppercase mb-1 tracking-wider">Total Porsi Bersih</p>
            <p className="text-2xl font-bold text-blue-900">
               {distributions.reduce((sum, d) => sum + (Number(d.porsiKecil) - (Number(d.alergiKecil) || 0)) + (Number(d.porsiBesar) - (Number(d.alergiBesar) || 0)), 0)}
            </p>
            <div className="flex justify-between items-center mt-1 text-[10px] text-blue-700 font-medium">
               <span>Kecil: {distributions.reduce((sum, d) => sum + (Number(d.porsiKecil) - (Number(d.alergiKecil) || 0)), 0)}</span>
               <span>Besar: {distributions.reduce((sum, d) => sum + (Number(d.porsiBesar) - (Number(d.alergiBesar) || 0)), 0)}</span>
            </div>
         </div>
         <div className="bg-green-50/50 p-4 rounded-xl border border-green-100 transition-colors">
            <p className="text-[10px] text-green-600 font-bold uppercase mb-1 tracking-wider">Realisasi (Kirim-Retur)</p>
            <p className="text-2xl font-bold text-green-700">
               {distributions.filter(d => ['LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).reduce((sum, d) => sum + (Number(d.porsiKecil) - (Number(d.alergiKecil) || 0) - (Number(d.returKecil) || 0)) + (Number(d.porsiBesar) - (Number(d.alergiBesar) || 0) - (Number(d.returBesar) || 0)), 0)}
            </p>
            <p className="text-[10px] text-green-600 mt-1 font-medium italic">Data dari {distributions.filter(d => ['LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).length} sekolah</p>
         </div>
         <div className="bg-orange-50/50 p-4 rounded-xl border border-orange-100 transition-colors">
            <p className="text-[10px] text-orange-600 font-bold uppercase mb-1 tracking-wider">Progres Pemorsian</p>
            <p className="text-2xl font-bold text-orange-600">
               {Math.round((distributions.filter(d => ['PEMORSIAN_SELESAI', 'PENGEMASAN_SELESAI', 'LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).length / (distributions.length || 1)) * 100)}%
            </p>
            <p className="text-[10px] text-orange-600 mt-1 font-medium">{distributions.filter(d => ['PEMORSIAN_SELESAI', 'PENGEMASAN_SELESAI', 'LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).length} dari {distributions.length} Lokasi</p>
         </div>
         <div className="bg-purple-50/50 p-4 rounded-xl border border-purple-100 transition-colors">
              <p className="text-[10px] text-purple-600 font-bold uppercase mb-1 tracking-wider">Tuntas Pengiriman</p>
              <p className="text-2xl font-bold text-purple-700">
                 {distributions.filter(d => ['LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).length} / {distributions.length}
              </p>
              <p className="text-[10px] text-purple-600 mt-1 font-medium">Lokasi dalam status kirim/selesai</p>
         </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-gray-100 transition-colors">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-700 text-[10px] uppercase font-bold tracking-wider transition-colors">
              <th className="p-3 border-b">Nama Sekolah</th>
              <th className="p-3 border-b text-center">Porsi Bersih (K/B)</th>
              <th className="p-3 border-b text-center">Realisasi (K/B)</th>
              <th className="p-3 border-b text-center">Food Tray Kembali (K/B)</th>
              <th className="p-3 border-b text-center">Status Akhir</th>
              <th className="p-3 border-b text-center">Aksi Cepat</th>
            </tr>
          </thead>
          <tbody>
            {distributions.map(item => {
              const netKecil = Number(item.porsiKecil) - (Number(item.alergiKecil) || 0);
              const netBesar = Number(item.porsiBesar) - (Number(item.alergiBesar) || 0);
              const isDone = item.status === 'RETUR_SELESAI';
              const realKecil = isDone ? netKecil - (Number(item.returKecil) || 0) : null;
              const realBesar = isDone ? netBesar - (Number(item.returBesar) || 0) : null;
              const late = isLate(item.updatedAt) && item.status !== 'RETUR_SELESAI';
              
              return (
                <tr key={item.id} className="text-xs hover:bg-gray-50 transition-colors">
                  <td className="p-3 border-b font-bold text-gray-800">{item.sekolah}</td>
                  <td className="p-3 border-b text-center font-mono text-gray-600">
                    {netKecil} / {netBesar}
                  </td>
                  <td className="p-3 border-b text-center font-mono">
                    {isDone ? (
                      <span className="text-green-700 font-bold">{realKecil} / {realBesar}</span>
                    ) : (
                      <span className="text-gray-400 italic">Menunggu...</span>
                    )}
                  </td>
                  <td className="p-3 border-b text-center font-mono">
                    {isDone ? (
                      <span className="text-red-500 font-medium">{(Number(item.returKecil) || 0)} / {(Number(item.returBesar) || 0)}</span>
                    ) : (
                      <span className="text-gray-400 italic">-</span>
                    )}
                  </td>
                  <td className="p-3 border-b text-center">
                    {late ? (
                      <span className="inline-flex items-center gap-1 bg-red-600 text-white px-2 py-0.5 rounded-full text-[8px] font-black uppercase animate-pulse">
                        <Clock className="w-2.5 h-2.5" /> TERLAMBAT
                      </span>
                    ) : (
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-bold uppercase ${
                        item.status === 'RETUR_SELESAI' ? 'bg-green-100 text-green-700' :
                        item.status === 'SAMPAI_LOKASI' ? 'bg-indigo-100 text-indigo-700' :
                        item.status === 'LOADING_SELESAI' ? 'bg-blue-100 text-blue-700' :
                        item.status === 'PENGEMASAN_SELESAI' ? 'bg-orange-100 text-orange-700' :
                        'bg-gray-100 text-gray-600'
                      }`}>
                        {item.status.replace('_SELESAI', '').replace('_', ' ')}
                      </span>
                    )}
                  </td>
                  <td className="p-3 border-b text-center">
                    <div className="flex justify-center gap-1">
                      {item.status === 'PENGEMASAN_SELESAI' && (
                        <button onClick={() => handleUpdateStatus(item.id, 'LOADING_SELESAI', 'Loading')} className="p-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors" title="Proses Loading">
                          <Truck className="w-3 h-3" />
                        </button>
                      )}
                      {item.status === 'LOADING_SELESAI' && (
                        <button onClick={() => handleUpdateStatus(item.id, 'SAMPAI_LOKASI', 'Sampai')} className="p-1 bg-indigo-50 text-indigo-600 rounded hover:bg-indigo-100 transition-colors" title="Sampai Lokasi">
                          <MapPin className="w-3 h-3" />
                        </button>
                      )}
                      {item.status === 'SAMPAI_LOKASI' && (
                        <button onClick={() => handleUpdateStatus(item.id, 'RETUR_SELESAI', 'Retur')} className="p-1 bg-orange-50 text-orange-600 rounded hover:bg-orange-100 transition-colors" title="Proses Retur">
                          <RotateCcw className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
