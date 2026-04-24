'use client'

import React from 'react'
import { RelawanSPPG, AbsensiMasuk, AbsensiSholat } from '@/types'

interface RelawanAttendanceTableProps {
  relawanSPPGList: RelawanSPPG[]
  absensiMasukList: AbsensiMasuk[]
  absensiSholatList: AbsensiSholat[]
  selectedDate: string
  selectedDivisiRekap: string
}

const RelawanAttendanceTable: React.FC<RelawanAttendanceTableProps> = ({
  relawanSPPGList,
  absensiMasukList,
  absensiSholatList,
  selectedDate,
  selectedDivisiRekap
}) => {
  const renderSholatCell = (absSholat: any) => (
    <td className="p-3 border-b text-center">
      {absSholat ? (
        <div className="flex flex-col items-center gap-1">
          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
            (absSholat.status_sholat === 'Sholat Berjamaah' || absSholat.status_sholat === 'Sholat Sendiri' || (absSholat.status_sholat as string) === 'Sholat') ? 'bg-green-100 text-green-700' :
            absSholat.status_sholat === 'Tidak Sholat' ? 'bg-red-100 text-red-700' :
            'bg-blue-100 text-blue-700'
          }`}>
            {absSholat.status_sholat.toUpperCase()}
          </span>
          <span className="text-[9px] text-gray-500 font-mono">
            {absSholat.waktu_input?.toDate ? absSholat.waktu_input.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
          </span>
        </div>
      ) : (
        <span className="text-gray-400 italic text-[10px]">-</span>
      )}
    </td>
  )

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-colors">
      <h2 className="text-xl font-bold text-gray-800 mb-6">Daftar Kehadiran Relawan</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 text-gray-700 text-sm transition-colors">
              <th className="p-3 border-b font-semibold">Nama Relawan</th>
              <th className="p-3 border-b font-semibold">Divisi</th>
              <th className="p-3 border-b font-semibold text-center">Status Masuk</th>
              <th className="p-3 border-b font-semibold text-center">Subuh</th>
              <th className="p-3 border-b font-semibold text-center">Dhuhur</th>
              <th className="p-3 border-b font-semibold text-center">Ashar</th>
              <th className="p-3 border-b font-semibold text-center">Maghrib</th>
              <th className="p-3 border-b font-semibold text-center">Isya</th>
              <th className="p-3 border-b font-semibold">Keterangan</th>
            </tr>
          </thead>
          <tbody>
            {relawanSPPGList
              .filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap))
              .sort((a, b) => a.nama_relawan.localeCompare(b.nama_relawan))
              .map(relawan => {
                const absMasuk = absensiMasukList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
                const sholatSubuh = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate && a.waktu_sholat === 'Subuh');
                const sholatDhuhur = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate && a.waktu_sholat === 'Dhuhur');
                const sholatAshar = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate && a.waktu_sholat === 'Ashar');
                const sholatMaghrib = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate && a.waktu_sholat === 'Maghrib');
                const sholatIsya = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate && a.waktu_sholat === 'Isya');
                
                return (
                  <tr key={relawan.id} className="text-sm hover:bg-gray-50 transition-colors">
                    <td className="p-3 border-b font-bold text-gray-800">{relawan.nama_relawan}</td>
                    <td className="p-3 border-b text-gray-600">{relawan.divisi}</td>
                    <td className="p-3 border-b text-center">
                      {absMasuk ? (
                        <div className="flex flex-col items-center gap-1">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            absMasuk.status === 'hadir' ? 'bg-green-100 text-green-700' :
                            absMasuk.status === 'terlambat' ? 'bg-yellow-100 text-yellow-700' :
                            absMasuk.status === 'izin' ? 'bg-blue-100 text-blue-700' :
                            'bg-red-100 text-red-700'
                          }`}>
                            {absMasuk.status.toUpperCase()}
                            {absMasuk.keterlambatan_menit > 0 && ` (${absMasuk.keterlambatan_menit}m)`}
                          </span>
                          <span className="text-[9px] text-gray-500 font-mono">
                            {absMasuk.jam_masuk?.toDate ? absMasuk.jam_masuk.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-[10px]">Tanpa Keterangan</span>
                      )}
                    </td>
                    {renderSholatCell(sholatSubuh)}
                    {renderSholatCell(sholatDhuhur)}
                    {renderSholatCell(sholatAshar)}
                    {renderSholatCell(sholatMaghrib)}
                    {renderSholatCell(sholatIsya)}
                    <td className="p-3 border-b text-xs text-gray-500 italic">
                      {absMasuk?.keterangan || sholatDhuhur?.keterangan || '-'}
                    </td>
                  </tr>
                )
              })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export default RelawanAttendanceTable
