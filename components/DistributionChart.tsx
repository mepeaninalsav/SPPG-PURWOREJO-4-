'use client'

import React from 'react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts'
import { Distribution } from '@/types'

interface DistributionChartProps {
  distributions: Distribution[]
}

const DistributionChart: React.FC<DistributionChartProps> = ({ distributions }) => {
  const chartData = Object.values(distributions.reduce((acc, curr) => {
    const date = curr.updatedAt?.toDate ? curr.updatedAt.toDate() : new Date();
    const week = `${date.getFullYear()}-W${Math.ceil(date.getDate() / 7)}`;
    const key = `${curr.sekolah}-${week}`;
    if (!acc[key]) acc[key] = { sekolah: curr.sekolah, week, porsiKecil: 0, porsiBesar: 0 };
    acc[key].porsiKecil += (Number(curr.porsiKecil) || 0) - (Number(curr.alergiKecil) || 0);
    acc[key].porsiBesar += (Number(curr.porsiBesar) || 0) - (Number(curr.alergiBesar) || 0);
    return acc;
  }, {} as Record<string, any>));

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 col-span-1 md:col-span-3">
      <h3 className="text-lg font-bold text-gray-800 mb-6">Distribusi Porsi per Sekolah (Mingguan)</h3>
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="sekolah" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="porsiKecil" fill="#3b82f6" name="Porsi Kecil" />
            <Bar dataKey="porsiBesar" fill="#ef4444" name="Porsi Besar" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}

export default DistributionChart
