'use client';

import React from 'react';
import { TrendingUp } from 'lucide-react';
import { Distribution, RelawanSPPG } from '@/types';

interface IncentiveEstimatesProps {
  distributions: Distribution[];
  relawanSPPGList: RelawanSPPG[];
  calculateDailyIncentive: (penerima: number, foodtrays: number) => number;
}

export default function IncentiveEstimates({
  distributions,
  relawanSPPGList,
  calculateDailyIncentive
}: IncentiveEstimatesProps) {
  // Get relawans with relevant roles
  const targetRelawans = relawanSPPGList.filter(r => 
    (r.jabatan === 'PIC Sekolah' || r.jabatan === 'Kader 3B' || r.jabatan === 'PIC 3B') && r.status === 'aktif'
  );

  const estimates = targetRelawans.map(r => {
    const dailyDists = distributions.filter(d => (d.picSekolah === r.nama_relawan || d.pic3B === r.nama_relawan) && d.status === 'PEMORSIAN_SELESAI');
    const totalPenerima = dailyDists.reduce((sum, d) => sum + (Number(d.porsiKecil) || 0) + (Number(d.porsiBesar) || 0), 0);
    const totalFoodtrays = dailyDists.reduce((sum, d) => sum + (Number(d.totalOmpreng) || 0), 0);
    const estimation = calculateDailyIncentive(totalPenerima, totalFoodtrays);
    return {
      nama: r.nama_relawan,
      jabatan: r.jabatan,
      penerima: totalPenerima,
      foodtrays: totalFoodtrays,
      estimasi: estimation
    };
  }).filter(e => e.penerima > 0);

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-blue-100 flex flex-col justify-between transition-colors">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-6 h-6 text-blue-600" />
          <h3 className="text-lg font-bold text-gray-800 tracking-tight">Estimasi Insentif Harian (PIC Sekolah & PIC 3B)</h3>
        </div>
        <span className="text-[10px] font-bold bg-blue-100 text-blue-700 px-2 py-1 rounded-full uppercase">Real-time</span>
      </div>
      
      {estimates.length === 0 ? (
        <div className="bg-gray-50 p-4 rounded-xl border border-dashed border-gray-300 text-center">
          <p className="text-gray-500 italic text-sm">Belum ada pemorsian selesai untuk PIC Sekolah/3B hari ini.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {estimates.map((est, i) => (
            <div key={i} className="bg-blue-50/50 p-4 rounded-xl border border-blue-100/50 flex flex-col justify-between transition-colors">
              <div>
                <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">{est.jabatan}</p>
                <h4 className="font-bold text-gray-800 text-sm truncate">{est.nama}</h4>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <p className="text-[10px] text-gray-400 uppercase font-bold">Penerima & Box</p>
                  <p className="text-lg font-black text-gray-900">{est.penerima.toLocaleString('id-ID')} ({est.foodtrays} Box)</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] text-blue-400 uppercase font-bold">Estimasi</p>
                  <p className="text-xl font-black text-blue-600">Rp {est.estimasi.toLocaleString('id-ID')}</p>
                </div>
              </div>
            </div>
          ))}
          <div className="bg-blue-600 p-4 rounded-xl border border-blue-700 flex flex-col justify-center items-center text-white md:col-span-2 lg:col-span-1 transition-colors">
            <p className="text-xs font-bold opacity-80 uppercase mb-1">Total Estimasi Hari Ini</p>
            <p className="text-2xl font-black">Rp {estimates.reduce((acc, e) => acc + e.estimasi, 0).toLocaleString('id-ID')}</p>
          </div>
        </div>
      )}
    </div>
  );
}
