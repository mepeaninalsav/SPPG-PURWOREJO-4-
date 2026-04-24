'use client'

import React from 'react'
import { Distribution } from '@/types'

interface DailyDistributionStatusProps {
  distributions: Distribution[]
}

const DailyDistributionStatus: React.FC<DailyDistributionStatusProps> = ({ distributions }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-colors">
      <h3 className="text-lg font-bold text-gray-800 mb-4">Status Distribusi Hari Ini</h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 bg-gray-50 rounded-lg border border-gray-100 transition-colors">
          <p className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Pemorsian Selesai</p>
          <p className="text-2xl font-black text-gray-800">{distributions.filter(d => d.status === 'PEMORSIAN_SELESAI').length}</p>
        </div>
        <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-100 transition-colors">
          <p className="text-xs text-yellow-600 font-bold uppercase tracking-wider mb-1">Pengemasan Selesai</p>
          <p className="text-2xl font-black text-yellow-800">{distributions.filter(d => d.status === 'PENGEMASAN_SELESAI').length}</p>
        </div>
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 transition-colors">
          <p className="text-xs text-blue-600 font-bold uppercase tracking-wider mb-1">Loading Selesai</p>
          <p className="text-2xl font-black text-blue-800">{distributions.filter(d => d.status === 'LOADING_SELESAI').length}</p>
        </div>
        <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100 transition-colors">
          <p className="text-xs text-emerald-600 font-bold uppercase tracking-wider mb-1">Retur Selesai</p>
          <p className="text-2xl font-black text-emerald-800">{distributions.filter(d => d.status === 'RETUR_SELESAI').length}</p>
        </div>
      </div>
    </div>
  )
}

export default DailyDistributionStatus
