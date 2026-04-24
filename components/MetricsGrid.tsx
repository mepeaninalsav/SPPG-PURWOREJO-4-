'use client';

import React from 'react';
import { Truck, Users, CalendarCheck, Heart, AlertTriangle, TrendingUp } from 'lucide-react';
import { Distribution, AbsensiMasuk, RelawanSPPG, AbsensiSholat, InventoryItem } from '@/types';

interface MetricsGridProps {
  distributions: Distribution[];
  absensiMasukList: AbsensiMasuk[];
  relawanSPPGList: RelawanSPPG[];
  absensiSholatList: AbsensiSholat[];
  inventoryItems: InventoryItem[];
  hasPermission: (p: string) => boolean;
  calculateDailyIncentive: (penerima: number, foodtrays: number) => number;
}

export default function MetricsGrid({
  distributions,
  absensiMasukList,
  relawanSPPGList,
  absensiSholatList,
  inventoryItems,
  hasPermission,
  calculateDailyIncentive
}: MetricsGridProps) {
  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Distribusi Card */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-blue-100 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-700">Distribusi Hari Ini</h3>
          <div className="bg-blue-100 p-3 rounded-full text-blue-600">
            <Truck className="w-6 h-6" />
          </div>
        </div>
        <div>
          <p className="text-3xl font-black text-gray-900">{distributions.length}</p>
          <p className="text-sm text-gray-500 mt-1">Total Sekolah/Instansi</p>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-600">
              Total Porsi Bersih: <span className="font-bold text-gray-900">{distributions.reduce((acc, d) => acc + (Number(d.porsiKecil) || 0) + (Number(d.porsiBesar) || 0) - ((Number(d.alergiKecil) || 0) + (Number(d.alergiBesar) || 0)), 0).toLocaleString('id-ID')}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Relawan Card */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-emerald-100 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-700">Kehadiran Relawan</h3>
          <div className="bg-emerald-100 p-3 rounded-full text-emerald-600">
            <Users className="w-6 h-6" />
          </div>
        </div>
        <div>
          <p className="text-3xl font-black text-gray-900">
            {absensiMasukList.filter(a => a.tanggal === todayStr && (a.status === 'hadir' || a.status === 'terlambat')).length}
          </p>
          <p className="text-sm text-gray-500 mt-1">Relawan Hadir Hari Ini</p>
          <div className="mt-4 pt-4 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-600">
              Total Aktif: <span className="font-bold text-gray-900">{relawanSPPGList.filter(r => r.status === 'aktif').length}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Rekap Absensi Card */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-purple-100 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-700">Rekap Absensi Harian</h3>
          <div className="bg-purple-100 p-3 rounded-full text-purple-600">
            <CalendarCheck className="w-6 h-6" />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-gray-600">Hadir: <span className="font-bold text-gray-900">{absensiMasukList.filter(a => a.tanggal === todayStr && a.status === 'hadir').length}</span></p>
          <p className="text-sm text-gray-600">Terlambat: <span className="font-bold text-gray-900">{absensiMasukList.filter(a => a.tanggal === todayStr && a.status === 'terlambat').length}</span></p>
          <p className="text-sm text-gray-600">Alpha/Izin: <span className="font-bold text-gray-900">{absensiMasukList.filter(a => a.tanggal === todayStr && (a.status === 'alpha' || a.status === 'izin')).length}</span></p>
        </div>
      </div>

      {/* Sholat Card */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-orange-100 flex flex-col justify-between transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-700">Rekap Absensi Sholat</h3>
          <div className="bg-orange-100 p-3 rounded-full text-orange-600">
            <Heart className="w-6 h-6" />
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-gray-600">Berjamaah: <span className="font-bold text-gray-900">{absensiSholatList.filter(a => a.tanggal === todayStr && a.status_sholat === 'Sholat Berjamaah').length}</span></p>
          <p className="text-sm text-gray-600">Sendiri: <span className="font-bold text-gray-900">{absensiSholatList.filter(a => a.tanggal === todayStr && a.status_sholat === 'Sholat Sendiri').length}</span></p>
          <p className="text-sm text-gray-600">Tidak Sholat/Berhalangan: <span className="font-bold text-gray-900">{absensiSholatList.filter(a => a.tanggal === todayStr && (a.status_sholat === 'Tidak Sholat' || a.status_sholat === 'Berhalangan')).length}</span></p>
        </div>
      </div>

      {/* Inventory Card */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-yellow-100 flex flex-col justify-between col-span-1 md:col-span-3 transition-colors">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-700">Monitoring Stok Inventory (Kritis)</h3>
          <div className="bg-yellow-100 p-3 rounded-full text-yellow-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {inventoryItems.filter(item => item.stok_sekarang <= item.min_stok).map(item => (
            <div key={item.id} className="bg-red-50 p-3 rounded-lg border border-red-100 text-gray-900">
              <p className="text-sm font-bold text-red-800">{item.nama_barang}</p>
              <p className="text-xs text-red-600">Stok: {item.stok_sekarang} {item.satuan} (Min: {item.min_stok})</p>
            </div>
          ))}
          {inventoryItems.filter(item => item.stok_sekarang <= item.min_stok).length === 0 && (
            <p className="text-sm text-green-600 font-medium">Semua stok aman.</p>
          )}
        </div>
      </div>
    </div>
  );
}
