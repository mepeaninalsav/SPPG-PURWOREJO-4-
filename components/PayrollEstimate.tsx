'use client'

import React from 'react'
import { Activity } from 'lucide-react'
import { RelawanSPPG, AbsensiMasuk } from '@/types'

interface PayrollEstimateProps {
  relawanSPPGList: RelawanSPPG[]
  absensiMasukList: AbsensiMasuk[]
  payrollRates: { id: string; role: string; rate: number }[]
}

const PayrollEstimate: React.FC<PayrollEstimateProps> = ({ 
  relawanSPPGList, 
  absensiMasukList, 
  payrollRates 
}) => {
  const currentTotal = relawanSPPGList.filter(r => r.status === 'aktif').reduce((acc, r) => {
    const abs = absensiMasukList.find(a => a.id_relawan === r.id && a.tanggal === new Date().toISOString().split('T')[0]);
    if (abs && (abs.status === 'hadir' || abs.status === 'terlambat')) {
      const rate = payrollRates.find(pr => pr.role.toLowerCase() === r.jabatan.toLowerCase())?.rate || 0;
      return acc + rate;
    }
    return acc;
  }, 0);

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-purple-100 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-gray-700">Estimasi Payroll</h3>
        <div className="bg-purple-100 p-3 rounded-full text-purple-600">
          <Activity className="w-6 h-6" />
        </div>
      </div>
      <div>
        <p className="text-3xl font-black text-gray-900">
          Rp {currentTotal.toLocaleString('id-ID')}
        </p>
        <p className="text-sm text-gray-500 mt-1">Beban Payroll Hari Ini</p>
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-sm font-medium text-gray-600">
            Berdasarkan kehadiran relawan
          </p>
        </div>
      </div>
    </div>
  )
}

export default PayrollEstimate
