'use client';

import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  LineChart, Line, PieChart, Pie, Cell
} from 'recharts';
import { 
  Clock, Truck, RotateCcw, Calendar, TrendingUp, AlertTriangle, 
  MapPin, CheckCircle2, Filter, Download, FileText
} from 'lucide-react';

interface Distribution {
  id: string;
  sekolah: string;
  porsiKecil: number;
  porsiBesar: number;
  alergiKecil?: number;
  alergiBesar?: number;
  status: string;
  returKecil?: number;
  returBesar?: number;
  selisihKecil?: number;
  selisihBesar?: number;
  estimasiPengiriman?: string;
  waktuLoadingSelesai?: any;
  waktuTiba?: any;
  waktuReturSelesai?: any;
  createdAt: any;
}

interface ReportingModuleProps {
  distributions: Distribution[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

export default function ReportingModule({ distributions }: ReportingModuleProps) {
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 7);
    return d.toISOString().split('T')[0];
  });
  const [dateTo, setDateTo] = useState(() => new Date().toISOString().split('T')[0]);
  const [selectedSekolah, setSelectedSekolah] = useState<string>('ALL');

  // Filtered Data
  const filteredData = useMemo(() => {
    return distributions.filter(d => {
      const date = d.createdAt?.toDate ? d.createdAt.toDate().toISOString().split('T')[0] : '';
      const matchDate = date >= dateFrom && date <= dateTo;
      const matchSekolah = selectedSekolah === 'ALL' || d.sekolah === selectedSekolah;
      return matchDate && matchSekolah;
    });
  }, [distributions, dateFrom, dateTo, selectedSekolah]);

  // Unique list of schools for filter
  const schoolList = useMemo(() => {
    const set = new Set(distributions.map(d => d.sekolah));
    return Array.from(set).sort();
  }, [distributions]);

  // Metrics Calculations
  const metrics = useMemo(() => {
    const total = filteredData.length;
    if (total === 0) return null;

    const completed = filteredData.filter(d => d.status === 'RETUR_SELESAI');
    const arrived = filteredData.filter(d => d.status === 'SAMPAI_LOKASI' || d.status === 'RETUR_SELESAI');

    // 1. On-time Delivery
    // We compare waktuTiba with estimasiPengiriman (assuming 30-45 mins buffer)
    let onTimeCount = 0;
    let lateCount = 0;
    let totalCycleTimeMinutes = 0;
    let cycleTimePoints = 0;

    arrived.forEach(d => {
      if (d.waktuTiba && d.estimasiPengiriman) {
        const arrival = d.waktuTiba.toDate();
        const [h, m] = d.estimasiPengiriman.split(':').map(Number);
        const target = new Date(arrival);
        target.setHours(h, m, 0, 0);
        
        // Assume arrival should be within 45 mins of dispatch estimation
        const bufferMinutes = 45;
        const deadline = new Date(target.getTime() + bufferMinutes * 60000);
        
        if (arrival <= deadline) {
          onTimeCount++;
        } else {
          lateCount++;
        }

        // Cycle Time: Mobil -> Retur
        if (d.waktuLoadingSelesai && d.waktuReturSelesai) {
          const loading = d.waktuLoadingSelesai.toDate();
          const retur = d.waktuReturSelesai.toDate();
          const diffMin = Math.floor((retur.getTime() - loading.getTime()) / 60000);
          if (diffMin > 0) {
            totalCycleTimeMinutes += diffMin;
            cycleTimePoints++;
          }
        }
      }
    });

    // 2. Tray Return Rates
    let totalSent = 0;
    let totalReturned = 0;
    
    completed.forEach(d => {
      const sent = (d.porsiKecil || 0) + (d.porsiBesar || 0);
      const returned = (d.returKecil || 0) + (d.returBesar || 0);
      totalSent += sent;
      totalReturned += returned;
    });

    const returnRate = totalSent > 0 ? (totalReturned / totalSent) * 100 : 0;
    const avgCycleTime = cycleTimePoints > 0 ? Math.round(totalCycleTimeMinutes / cycleTimePoints) : 0;
    const onTimeRate = arrived.length > 0 ? (onTimeCount / arrived.length) * 100 : 0;

    return {
      onTimeRate,
      onTimeCount,
      lateCount,
      returnRate,
      totalSent,
      totalReturned,
      avgCycleTime,
      totalArrived: arrived.length
    };
  }, [filteredData]);

  // Chart Data: Return Rate by Day
  const chartDataByDay = useMemo(() => {
    const days: Record<string, { date: string, sent: number, returned: number }> = {};
    
    filteredData.forEach(d => {
      if (d.status !== 'RETUR_SELESAI') return;
      const date = d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : '';
      if (!days[date]) days[date] = { date, sent: 0, returned: 0 };
      days[date].sent += (d.porsiKecil || 0) + (d.porsiBesar || 0);
      days[date].returned += (d.returKecil || 0) + (d.returBesar || 0);
    });

    return Object.values(days);
  }, [filteredData]);

  const onTimePieData = [
    { name: 'Tepat Waktu', value: metrics?.onTimeCount || 0 },
    { name: 'Terlambat', value: metrics?.lateCount || 0 }
  ];

  const handleExportCSV = () => {
    const headers = ["Tanggal", "Sekolah", "Status", "Porsi Kirim", "Porsi Kembali", "Selisih", "Waktu Loading", "Waktu Tiba", "Waktu Retur"];
    const rows = filteredData.map(d => [
      d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString() : '',
      d.sekolah,
      d.status,
      (d.porsiKecil || 0) + (d.porsiBesar || 0),
      (d.returKecil || 0) + (d.returBesar || 0),
      ((d.returKecil || 0) + (d.returBesar || 0)) - ((d.porsiKecil || 0) + (d.porsiBesar || 0)),
      d.waktuLoadingSelesai?.toDate ? d.waktuLoadingSelesai.toDate().toLocaleTimeString() : '',
      d.waktuTiba?.toDate ? d.waktuTiba.toDate().toLocaleTimeString() : '',
      d.waktuReturSelesai?.toDate ? d.waktuReturSelesai.toDate().toLocaleTimeString() : ''
    ]);

    const csvContent = [headers, ...rows].map(row => row.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan_Performance_${dateFrom}_to_${dateTo}.csv`;
    link.click();
  };

  return (
    <div className="space-y-6 transition-colors">
      {/* Filters */}
      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 transition-colors">
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Rentang Tanggal</label>
            <div className="flex gap-2">
              <input 
                type="date" 
                value={dateFrom} 
                onChange={(e) => setDateFrom(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm bg-gray-50 text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              />
              <span className="self-center text-gray-400">s/d</span>
              <input 
                type="date" 
                value={dateTo} 
                onChange={(e) => setDateTo(e.target.value)}
                className="flex-1 px-3 py-2 border rounded-lg text-sm bg-gray-50 text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
              />
            </div>
          </div>
          <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Filter Sekolah</label>
            <select 
              value={selectedSekolah}
              onChange={(e) => setSelectedSekolah(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg text-sm bg-gray-50 text-gray-800 outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              <option value="ALL">Semua Sekolah</option>
              {schoolList.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button 
            onClick={handleExportCSV}
            className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-bold transition-colors text-sm"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
        </div>
      </div>

      {!metrics ? (
        <div className="text-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-300 transition-colors">
          <p className="text-gray-500">Tidak ada data untuk periode ini.</p>
        </div>
      ) : (
        <>
          {/* Metrics Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-blue-100 shadow-sm transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                  <Clock className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${metrics.onTimeRate > 90 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                   {metrics.onTimeRate.toFixed(1)}% Rate
                </span>
              </div>
              <p className="text-2xl font-black text-gray-800">{metrics.onTimeCount}</p>
              <p className="text-xs text-gray-500 font-medium">Pengiriman Tepat Waktu</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-emerald-100 shadow-sm transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-emerald-100 rounded-lg text-emerald-600">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${metrics.returnRate > 98 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                   {metrics.returnRate.toFixed(1)}% Rate
                </span>
              </div>
              <p className="text-2xl font-black text-gray-800">{metrics.totalReturned} <span className="text-sm font-normal text-gray-400">/ {metrics.totalSent}</span></p>
              <p className="text-xs text-gray-500 font-medium">Total Tray Kembali</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-orange-100 shadow-sm transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-orange-100 rounded-lg text-orange-600">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-100 text-red-700">
                  {metrics.totalSent - metrics.totalReturned} Tray
                </span>
              </div>
              <p className="text-2xl font-black text-gray-800">{(metrics.totalSent - metrics.totalReturned).toLocaleString()}</p>
              <p className="text-xs text-gray-500 font-medium">Total Selisih (Hilang)</p>
            </div>

            <div className="bg-white p-5 rounded-xl border border-purple-100 shadow-sm transition-colors">
              <div className="flex justify-between items-start mb-2">
                <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700">
                  Avg Cycle
                </span>
              </div>
              <p className="text-2xl font-black text-gray-800">{metrics.avgCycleTime} <span className="text-sm font-normal text-gray-400">Min</span></p>
              <p className="text-xs text-gray-500 font-medium">Waktu Siklus (Mobil-Retur)</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Return Rate Chart */}
            <div className="lg:col-span-2 bg-white p-6 rounded-xl border border-gray-200 shadow-sm transition-colors">
              <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                <BarChart className="w-5 h-5 text-blue-600" /> Tren Tray Kembali Per Hari
              </h3>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartDataByDay}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" opacity={0.5} />
                    <XAxis dataKey="date" stroke="#9ca3af" fontSize={12} />
                    <YAxis stroke="#9ca3af" fontSize={12} />
                    <Tooltip 
                      contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', backgroundColor: '#fff', color: '#1f2937' }}
                      cursor={{ fill: '#f3f4f6', opacity: 1 }}
                    />
                    <Legend />
                    <Bar name="Tray Dikirim" dataKey="sent" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                    <Bar name="Tray Kembali" dataKey="returned" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* On-Time Pie Chart */}
            <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm transition-colors">
              <h3 className="text-lg font-bold text-gray-800 mb-6 flex items-center gap-2">
                <PieChart className="w-5 h-5 text-blue-600" /> Akurasi Waktu Tiba
              </h3>
              <div className="h-[300px] flex items-center justify-center relative">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={onTimePieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {onTimePieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#ef4444'} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#fff', border: 'none', borderRadius: '8px', color: '#1f2937', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-2xl font-black text-gray-800">{metrics.onTimeRate.toFixed(0)}%</span>
                  <span className="text-[10px] text-gray-500 font-bold uppercase">On-Time</span>
                </div>
              </div>
            </div>
          </div>

          {/* Performance Table */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden transition-colors">
            <div className="p-6 border-b flex justify-between items-center">
              <h3 className="text-lg font-bold text-gray-800">Detail Laporan Per Titik Lokasi</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 text-[10px] font-bold text-gray-500 uppercase tracking-wider">
                    <th className="px-6 py-4 border-b">Sekolah/Lokasi</th>
                    <th className="px-6 py-4 border-b text-center">Status</th>
                    <th className="px-6 py-4 border-b text-center">Tray (K/R)</th>
                    <th className="px-6 py-4 border-b text-center">Rate Retur</th>
                    <th className="px-6 py-4 border-b text-center">Waktu Tiba</th>
                    <th className="px-6 py-4 border-b text-center">Siklus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredData.map(d => {
                    const returRate = ((d.returKecil || 0) + (d.returBesar || 0)) / ((d.porsiKecil || 0) + (d.porsiBesar || 0)) * 100;
                    const diffMin = d.waktuLoadingSelesai && d.waktuReturSelesai 
                      ? Math.floor((d.waktuReturSelesai.toDate().getTime() - d.waktuLoadingSelesai.toDate().getTime()) / 60000)
                      : null;

                    return (
                      <tr key={d.id} className="text-sm hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <p className="font-bold text-gray-800">{d.sekolah}</p>
                          <p className="text-[10px] text-gray-500">{d.createdAt?.toDate ? d.createdAt.toDate().toLocaleDateString() : ''}</p>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            d.status === 'RETUR_SELESAI' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                          }`}>
                            {d.status.replace('_SELESAI', '').replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-xs text-gray-700">
                          {(d.porsiKecil || 0) + (d.porsiBesar || 0)} / {(d.returKecil || 0) + (d.returBesar || 0)}
                        </td>
                        <td className="px-6 py-4 text-center">
                          <div className="w-full bg-gray-100 rounded-full h-1.5 mb-1 max-w-[80px] mx-auto">
                            <div 
                              className={`h-1.5 rounded-full ${returRate > 98 ? 'bg-green-500' : 'bg-red-500'}`} 
                              style={{ width: `${Math.min(100, returRate)}%` }} 
                            />
                          </div>
                          <span className="text-[10px] font-bold text-gray-600">{isNaN(returRate) ? '0%' : `${returRate.toFixed(1)}%`}</span>
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-xs text-gray-600">
                          {d.waktuTiba?.toDate ? d.waktuTiba.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                        </td>
                        <td className="px-6 py-4 text-center font-mono text-xs text-gray-600 font-bold">
                          {diffMin ? `${diffMin}m` : '-'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
