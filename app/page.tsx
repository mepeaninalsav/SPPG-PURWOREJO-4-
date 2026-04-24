'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import NextImage from 'next/image';
import { db, auth, storage } from '@/lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, addDoc, updateDoc, doc, onSnapshot, serverTimestamp, query, orderBy, getDoc, setDoc, where, limit, getDocs } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import Auth from '@/components/Auth';
import { Shield, CheckCircle2, Truck, RotateCcw, LogOut, Loader2, XCircle, Download, Share2, Bell, Users, Trash2, UserPlus, Files, Info, Printer, Save, BookOpen, Activity, Building2, User, Package, Clock, Calendar, ClipboardList, Edit, CalendarCheck, Heart, BarChart3, LayoutGrid, FileText, AlertTriangle, Camera, MapPin, Star, X, ChevronRight, ChevronLeft, TrendingUp, Utensils } from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { QRCodeSVG } from 'qrcode.react';
import { Toaster, toast } from 'sonner';
import { OperationType, Distribution, DistributionStatus, Menu, MenuTemplate, Feedback, PICRelawan, RelawanSPPG, Divisi, AbsensiMasuk, AbsensiSholat, PICKaderData, PICSekolahData, PIC3BData, InventoryItem, SOP, EvaluasiKinerja, PenjualanMinyak } from '@/types';
import { deleteDoc } from 'firebase/firestore';
import dynamic from 'next/dynamic';
import Papa from 'papaparse';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import OnboardingTour from '@/components/OnboardingTour';

const SekolahManagement = dynamic(() => import('@/components/SekolahManagement'), { 
  ssr: false, 
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Master Sekolah...</p></div> 
});
const InventoryManagement = dynamic(() => import('@/components/InventoryManagement'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Inventaris...</p></div>
});
const AsistenLapanganTab = dynamic(() => import('@/components/AsistenLapanganTab'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Data Lapangan...</p></div>
});
const DataAlergiTab = dynamic(() => import('@/components/DataAlergiTab'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Data Alergi...</p></div>
});
const ReportingModule = dynamic(() => import('@/components/ReportingModule'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Laporan...</p></div>
});
const PemorsianTab = dynamic(() => import('@/components/PemorsianTab'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Modul Dapur...</p></div>
});
const MetricsGrid = dynamic(() => import('@/components/MetricsGrid'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Dashboard...</p></div>
});
const IncentiveEstimates = dynamic(() => import('@/components/IncentiveEstimates'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Estimasi...</p></div>
});
const MonitoringSummary = dynamic(() => import('../components/MonitoringSummary'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Ringkasan...</p></div>
});
const MonitoringDashboard = dynamic(() => import('../components/MonitoringDashboard'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Dashboard Monitoring...</p></div>
});
const FeedbackModule = dynamic(() => import('@/components/FeedbackModule'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Modul Feedback...</p></div>
});
const RelawanAttendanceTable = dynamic(() => import('@/components/RelawanAttendanceTable'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Data Kehadiran...</p></div>
});
const DistributionChart = dynamic(() => import('@/components/DistributionChart'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Grafik...</p></div>
});
const PayrollEstimate = dynamic(() => import('@/components/PayrollEstimate'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Estimasi Payroll...</p></div>
});
const DailyDistributionStatus = dynamic(() => import('@/components/DailyDistributionStatus'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Status Distribusi...</p></div>
});

const MinyakManagement = dynamic(() => import('@/components/MinyakManagement'), { 
  ssr: false,
  loading: () => <div className="p-8 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto mb-2" /><p>Memuat Laporan Minyak...</p></div>
});

const AVAILABLE_PERMISSIONS = [
  { id: 'view_monitoring', label: 'Lihat Monitoring', group: 'Monitoring', description: 'Melihat status distribusi' },
  { id: 'view_analytics', label: 'Lihat Analytics', group: 'Analytics', description: 'Melihat dashboard statistik' },
  { id: 'view_reporting', label: 'Lihat Laporan Performance', group: 'Analytics', description: 'Melihat laporan ketepatan waktu dan retur' },
  { id: 'manage_pemorsian', label: 'Kelola Pemorsian (Dapur)', group: 'Distribusi', description: 'Input data porsi awal' },
  { id: 'manage_loading', label: 'Kelola Loading (Distribusi)', group: 'Distribusi', description: 'Input status loading armada' },
  { id: 'manage_retur', label: 'Kelola Retur (Gudang)', group: 'Distribusi', description: 'Input data retur dan sisa' },
  { id: 'manage_gizi', label: 'Kelola Gizi', group: 'Gizi', description: 'Input data menu dan sampel gizi' },
  { id: 'manage_asisten', label: 'Kelola Laporan Asisten', group: 'Lapangan', description: 'Input laporan asisten lapangan' },
  { id: 'manage_pic_relawan', label: 'Kelola PIC & Relawan', group: 'Master Data', description: 'Mengelola data master orang' },
  { id: 'manage_absensi', label: 'Kelola Absensi', group: 'Absensi', description: 'Input kehadiran dan sholat' },
  { id: 'manage_payroll', label: 'Kelola Payroll', group: 'Keuangan', description: 'Generate honor relawan' },
  { id: 'manage_sekolah', label: 'Kelola Data Sekolah', group: 'Master Data', description: 'Mengelola data master sekolah' },
  { id: 'manage_users', label: 'Kelola Pengguna', group: 'Sistem', description: 'Mengelola akses sistem pengguna' },
  { id: 'manage_settings', label: 'Kelola Pengaturan', group: 'Sistem', description: 'Mengatur konfigurasi aplikasi' },
  { id: 'manage_roles', label: 'Kelola Peran & Izin', group: 'Sistem', description: 'Mengubah izin pada masing-masing peran' },
  { id: 'manage_inventory', label: 'Kelola Inventory', group: 'Gudang', description: 'Mengelola stok bahan baku' },
  { id: 'manage_sop', label: 'Kelola SOP', group: 'Master Data', description: 'Mengelola standar operasional divisi' },
  { id: 'manage_evaluasi', label: 'Kelola Evaluasi Kinerja', group: 'Lapangan', description: 'Input dan lihat evaluasi relawan' },
  { id: 'manage_minyak', label: 'Kelola Penjualan Minyak', group: 'Keuangan', description: 'Mencatat penjualan minyak jelantah' },
  { id: 'manage_akuntansi', label: 'Kelola Akuntansi', group: 'Keuangan', description: 'Melihat laporan dan neraca keuangan' },
  { id: 'delete_distribution', label: 'Hapus Data Distribusi', group: 'Distribusi', description: 'Akses khusus menghapus data' },
];

const DEFAULT_ROLES: Record<string, string[]> = {
  admin: ['view_monitoring', 'view_analytics', 'view_reporting', 'manage_pemorsian', 'manage_loading', 'manage_retur', 'manage_gizi', 'manage_asisten', 'manage_pic_relawan', 'manage_absensi', 'manage_payroll', 'manage_sekolah', 'manage_users', 'manage_settings', 'manage_roles', 'manage_inventory', 'manage_sop', 'manage_evaluasi', 'manage_minyak', 'manage_akuntansi', 'delete_distribution'],
  dapur: ['view_monitoring', 'manage_pemorsian', 'manage_absensi', 'manage_minyak', 'manage_inventory', 'manage_sekolah'],
  distribusi: ['view_monitoring', 'manage_loading', 'manage_retur', 'manage_absensi', 'manage_sekolah'],
  gudang: ['view_monitoring', 'manage_inventory', 'manage_absensi'],
  asisten_lapangan: ['view_monitoring', 'manage_asisten', 'manage_pic_relawan', 'manage_absensi', 'manage_evaluasi'],
  ahli_gizi: ['view_monitoring', 'manage_gizi', 'manage_absensi'],
  akuntansi: ['view_monitoring', 'view_analytics', 'view_reporting', 'manage_payroll', 'manage_minyak', 'manage_akuntansi'],
  kepala_sppg: ['view_monitoring', 'view_analytics'],
  pic_sekolah: ['view_monitoring'],
  pic_kader: ['view_monitoring'],
  pic_divisi: ['manage_absensi']
};

interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const message = error instanceof Error ? error.message : String(error);
  const isOfflineError = message.includes('client is offline') || message.includes('Could not reach Cloud Firestore backend');
  
  const errInfo: FirestoreErrorInfo = {
    error: message,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  };
  
  const logPrefix = `[Firestore ${operationType} Error]${path ? ` at ${path}` : ''}:`;
  console.error(logPrefix, message, errInfo);
  
  if (isOfflineError) {
    toast.error("Koneksi bermasalah. Pastikan internet Anda stabil.");
    return;
  }
  
  if (operationType === OperationType.UPDATE || operationType === OperationType.CREATE || operationType === OperationType.DELETE) {
    if (message.includes('permission-denied')) {
      toast.error(`Akses ditolak: Anda tidak memiliki izin untuk ${operationType.toLowerCase()} data ${path || ''}.`);
    } else {
      toast.error(`Terjadi kesalahan saat ${operationType.toLowerCase()}: ${message}`);
    }
  }
}

const SOP_VIOLATIONS: Record<string, string[]> = {
  'Dapur': ['Tidak pakai celemek', 'Tidak pakai masker', 'Rambut tidak tertutup', 'Kebersihan alat kurang', 'Makan di area masak'],
  'Distribusi 1': ['Terlambat kirim', 'Ompreng kotor', 'Tidak ramah', 'Kendaraan kotor', 'Salah rute'],
  'Distribusi 2': ['Terlambat kirim', 'Ompreng kotor', 'Tidak ramah', 'Kendaraan kotor', 'Salah rute'],
  'Gudang': ['Stok tidak update', 'Barang berantakan', 'Salah input stok', 'Tidak pakai sepatu safety'],
  'Umum': ['Tidak pakai seragam', 'Tidak sopan', 'Merokok di area kerja', 'Bermain HP saat kerja', 'Meninggalkan pos tanpa izin']
};

export default function App() {
  return (
    <Auth>
      <Toaster position="top-right" richColors />
      <Dashboard />
    </Auth>
  );
}

const PromptModal = ({
  isOpen,
  title,
  message,
  defaultValue = '',
  placeholder = '',
  onConfirm,
  onCancel,
  type = 'text',
  showInput = true
}: {
  isOpen: boolean;
  title: string;
  message: string;
  defaultValue?: string;
  placeholder?: string;
  onConfirm: (value: string) => void;
  onCancel: () => void;
  type?: string;
  showInput?: boolean;
}) => {
  const [value, setValue] = useState(defaultValue);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6">
        <h3 className="text-lg font-bold text-gray-800 mb-2">{title}</h3>
        <p className="text-sm text-gray-600 mb-4">{message}</p>
        {showInput && (
          <input
            type={type}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError('');
            }}
            placeholder={placeholder}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none mb-2"
            autoFocus
          />
        )}
        {error && <p className="text-xs text-red-500 mb-4">{error}</p>}
        <div className="flex justify-end gap-3 mt-4">
          <button onClick={onCancel} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Batal</button>
          <button 
            onClick={() => {
              if (showInput && title.includes('Jam') && !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(value)) {
                setError('Format jam tidak valid (HH:mm)');
                return;
              }
              onConfirm(value);
            }} 
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
          >
            Konfirmasi
          </button>
        </div>
      </div>
    </div>
  );
};

const QuickAbsensiModal = ({
  isOpen,
  onClose,
  type,
  divisiList,
  relawanSPPGList,
  onNext
}: {
  isOpen: boolean;
  onClose: () => void;
  type: 'masuk' | 'sholat';
  divisiList: any[];
  relawanSPPGList: RelawanSPPG[];
  onNext: (relawan: RelawanSPPG, status: string, sop: string, waktuSholat: string) => void;
}) => {
  const [selectedDivisi, setSelectedDivisi] = useState('');
  const [selectedRelawanId, setSelectedRelawanId] = useState('');
  const [statusMasuk, setStatusMasuk] = useState<'hadir' | 'terlambat' | 'izin' | 'alpha'>('hadir');
  const [waktuSholat, setWaktuSholat] = useState<'Subuh' | 'Dhuhur' | 'Ashar' | 'Maghrib' | 'Isya'>('Dhuhur');
  const [statusSholat, setStatusSholat] = useState<'Sholat Berjamaah' | 'Sholat Sendiri' | 'Tidak Sholat' | 'Berhalangan'>('Sholat Berjamaah');
  const [sop, setSop] = useState('');

  useEffect(() => {
    if (isOpen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedDivisi('');
      setSelectedRelawanId('');
      setStatusMasuk('hadir');
      setWaktuSholat('Dhuhur');
      setStatusSholat('Sholat Berjamaah');
      setSop('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const filteredRelawan = relawanSPPGList.filter(r => r.status === 'aktif' && (!selectedDivisi || r.divisi === selectedDivisi));
  const selectedRelawan = relawanSPPGList.find(r => r.id === selectedRelawanId);

  const handleNext = () => {
    if (!selectedRelawan) return;
    onNext(
      selectedRelawan,
      type === 'masuk' ? statusMasuk : statusSholat,
      sop,
      waktuSholat
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[200] p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-gray-800">
            {type === 'masuk' ? 'Absen Masuk Cepat' : 'Absen Sholat Cepat'}
          </h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Divisi</label>
            <select 
              value={selectedDivisi} 
              onChange={(e) => {
                setSelectedDivisi(e.target.value);
                setSelectedRelawanId('');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
            >
              <option value="">Pilih Divisi...</option>
              {divisiList.map(d => <option key={d.id} value={d.nama_divisi}>{d.nama_divisi}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-1">Nama Relawan</label>
            <select 
              value={selectedRelawanId} 
              onChange={(e) => setSelectedRelawanId(e.target.value)}
              disabled={!selectedDivisi}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
            >
              <option value="">Pilih Nama...</option>
              {filteredRelawan.map(r => <option key={r.id} value={r.id}>{r.nama_relawan}</option>)}
            </select>
          </div>

          {type === 'masuk' && (
            <>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Status Kehadiran</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'hadir', label: 'Hadir', color: 'green' },
                    { id: 'terlambat', label: 'Terlambat', color: 'yellow' },
                    { id: 'izin', label: 'Izin', color: 'blue' },
                    { id: 'alpha', label: 'Alpha', color: 'red' }
                  ].map(s => (
                    <button
                      key={s.id}
                      onClick={() => setStatusMasuk(s.id as any)}
                      className={`py-2 px-3 rounded-lg border text-sm font-bold transition-colors ${
                        statusMasuk === s.id 
                          ? `bg-${s.color}-100 border-${s.color}-500 text-${s.color}-700` 
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              
              {(statusMasuk === 'hadir' || statusMasuk === 'terlambat') && (
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Pelanggaran SOP (Opsional)</label>
                  <select 
                    value={sop} 
                    onChange={(e) => setSop(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  >
                    <option value="">Tidak ada pelanggaran</option>
                    {(SOP_VIOLATIONS[selectedDivisi] || SOP_VIOLATIONS['Umum']).map(opt => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              )}
            </>
          )}

          {type === 'sholat' && (
            <>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Waktu Sholat</label>
                <select 
                  value={waktuSholat} 
                  onChange={(e) => setWaktuSholat(e.target.value as any)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                >
                  <option value="Subuh">Subuh</option>
                  <option value="Dhuhur">Dhuhur</option>
                  <option value="Ashar">Ashar</option>
                  <option value="Maghrib">Maghrib</option>
                  <option value="Isya">Isya</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Status Sholat</label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'Sholat Berjamaah', label: 'Berjamaah', color: 'green' },
                    { id: 'Sholat Sendiri', label: 'Sendiri', color: 'yellow' },
                    { id: 'Tidak Sholat', label: 'Tidak Sholat', color: 'red' },
                    { id: 'Berhalangan', label: 'Berhalangan', color: 'blue' }
                  ].map(s => (
                    <button
                      key={s.id}
                      onClick={() => setStatusSholat(s.id as any)}
                      className={`py-2 px-3 rounded-lg border text-sm font-bold transition-colors ${
                        statusSholat === s.id 
                          ? `bg-${s.color}-100 border-${s.color}-500 text-${s.color}-700` 
                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <button
            onClick={handleNext}
            disabled={!selectedRelawanId}
            className="w-full py-3 mt-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-bold transition-colors disabled:bg-blue-300 flex items-center justify-center gap-2"
          >
            Lanjut Verifikasi <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

const VerificationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  relawanName,
  status,
  type
}: { 
  isOpen: boolean; 
  onClose: () => void; 
  onConfirm: (photoUrl?: string, location?: { lat: number; lng: number }, customTime?: string, keterangan?: string) => void;
  relawanName: string;
  status?: string;
  type?: string;
}) => {
  const [customTime, setCustomTime] = useState('');
  const [keterangan, setKeterangan] = useState('');
  const [timeError, setTimeError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      requestAnimationFrame(() => {
        setCustomTime(new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }));
        setKeterangan('');
        setTimeError('');
      });
    }
  }, [isOpen]);

  const handleConfirm = async () => {
    if (status === 'terlambat') {
      if (!/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(customTime)) {
        setTimeError('Format jam tidak valid (HH:mm)');
        return;
      }
    }
    setIsSubmitting(true);
    try {
      onConfirm(undefined, undefined, customTime, keterangan);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center">
          <h3 className="text-lg font-bold text-gray-800">Konfirmasi Absensi</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><XCircle className="w-6 h-6" /></button>
        </div>
        
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Konfirmasi absensi untuk: <span className="font-bold text-blue-700">{relawanName}</span></p>
          
          {status === 'terlambat' && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Jam Masuk (HH:mm)</label>
              <input 
                type="text" 
                value={customTime} 
                onChange={(e) => {
                  setCustomTime(e.target.value);
                  setTimeError('');
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                placeholder="Contoh: 08:15"
              />
              {timeError && <p className="text-xs text-red-500 mt-1">{timeError}</p>}
            </div>
          )}

          {(status === 'izin' || status === 'alpha') && (
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">Keterangan</label>
              <input 
                type="text" 
                value={keterangan} 
                onChange={(e) => setKeterangan(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none text-sm"
                placeholder="Masukkan keterangan..."
              />
            </div>
          )}

          <button 
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:bg-blue-300 flex items-center justify-center gap-2"
          >
            {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
            Konfirmasi Absensi
          </button>
        </div>
      </div>
    </div>
  );
};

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

function Dashboard() {
  const [activeTab, setActiveTab] = useState<'pemorsian' | 'loading' | 'retur' | 'users' | 'monitoring' | 'asisten' | 'gizi' | 'analytics' | 'payroll' | 'mgmt' | 'absensi' | 'sekolah' | 'akuntansi' | 'inventory' | 'roles' | 'reporting' | 'minyak'>('pemorsian');
  const [distributions, setDistributions] = useState<Distribution[]>([]);
  const [pemorsianList, setPemorsianList] = useState<any[]>([]);
  const [asistenLapanganList, setAsistenLapanganList] = useState<any[]>([]);
  const [sekolahList, setSekolahList] = useState<any[]>([]);
  const [menus, setMenus] = useState<Menu[]>([]);
  const [currentMenu, setCurrentMenu] = useState<Menu | null>(null);
  const [regularMenuInput, setRegularMenuInput] = useState('');
  const [allergyMenuInput, setAllergyMenuInput] = useState('');
  const [allergyNotesInput, setAllergyNotesInput] = useState('');
  const [regularMenuPhotos, setRegularMenuPhotos] = useState<string[]>([]);
  const [allergyMenuPhotos, setAllergyMenuPhotos] = useState<string[]>([]);
  const [isUploadingRegular, setIsUploadingRegular] = useState(false);
  const [isUploadingAllergy, setIsUploadingAllergy] = useState(false);
  const [lastSavedRegular, setLastSavedRegular] = useState('');
  const [lastSavedAllergy, setLastSavedAllergy] = useState('');
  const [lastSavedAllergyNotes, setLastSavedAllergyNotes] = useState('');
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  
  const [templates, setTemplates] = useState<MenuTemplate[]>([]);
  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const [templateType, setTemplateType] = useState<'regular' | 'allergy'>('regular');
  
  const [showManageTemplatesModal, setShowManageTemplatesModal] = useState(false);
  const [templateSearchQuery, setTemplateSearchQuery] = useState('');
  const [editingTemplate, setEditingTemplate] = useState<MenuTemplate | null>(null);
  const [editTemplateName, setEditTemplateName] = useState('');
  const [editTemplateContent, setEditTemplateContent] = useState('');

  const [isOffline, setIsOffline] = useState(false);
  const [verificationModal, setVerificationModal] = useState<{
    isOpen: boolean;
    relawan: RelawanSPPG | null;
    type: 'masuk' | 'sholat';
    status?: any;
    keterangan?: string;
    sop?: string;
    waktu_sholat?: any;
    customTime?: string;
  }>({ isOpen: false, relawan: null, type: 'masuk' });

  const [bulkPromptModal, setBulkPromptModal] = useState<{
    isOpen: boolean;
    status: any;
    type: 'masuk' | 'sholat';
    waktu_sholat?: any;
  }>({ isOpen: false, status: 'hadir', type: 'masuk' });

  const [quickAbsensiModal, setQuickAbsensiModal] = useState<{
    isOpen: boolean;
    type: 'masuk' | 'sholat';
  }>({ isOpen: false, type: 'masuk' });

  const [loading, setLoading] = useState(true);
  const [qrToPrint, setQrToPrint] = useState<Distribution | null>(null);
  const [selectedDistributionDetail, setSelectedDistributionDetail] = useState<Distribution | null>(null);
  const [isShowingDetailModal, setIsShowingDetailModal] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      toast.success('Koneksi internet kembali. Data akan disinkronkan.');
    };
    const handleOffline = () => {
      setIsOffline(true);
      toast.warning('Anda sedang offline. Perubahan akan disimpan secara lokal dan disinkronkan saat koneksi kembali.');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check
    if (!navigator.onLine) {
      requestAnimationFrame(() => {
        setIsOffline(true);
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Form state
  const [sekolah, setSekolah] = useState('SDN PURWOREJO 1');
  const [porsiKecil, setPorsiKecil] = useState('153');
  const [porsiBesar, setPorsiBesar] = useState('164');
  const [alergiKecil, setAlergiKecil] = useState('0');
  const [alergiBesar, setAlergiBesar] = useState('0');
  const [picSekolah, setPicSekolah] = useState('');
  const [pic3B, setPic3B] = useState('');
  const [picPhone, setPicPhone] = useState('');
  const [cekUlang, setCekUlang] = useState(false);
  
  // Asisten Lapangan form state
  const [asistenSekolah, setAsistenSekolah] = useState('');
  const [asistenPorsiKecil, setAsistenPorsiKecil] = useState('');
  const [asistenPorsiBesar, setAsistenPorsiBesar] = useState('');
  const [asistenTendik, setAsistenTendik] = useState('');
  const [editingAsistenId, setEditingAsistenId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pemorsianStatus, setPemorsianStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [pemorsianError, setPemorsianError] = useState<string | null>(null);
  const [pemorsianStartTime, setPemorsianStartTime] = useState('03:00');
  const [pemorsianEndTime, setPemorsianEndTime] = useState('10:00');
  const [distribusiWhatsApp, setDistribusiWhatsApp] = useState('');
  const [kepalaSppgWhatsApp, setKepalaSppgWhatsApp] = useState('');
  const [operationalDays, setOperationalDays] = useState(['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat']);
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  // Feedback state
  const [feedbackMessage, setFeedbackMessage] = useState('');
  const [isSubmittingFeedback, setIsSubmittingFeedback] = useState(false);
  const [feedbacksList, setFeedbacksList] = useState<Feedback[]>([]);

  // Retur state
  const [returInputs, setReturInputs] = useState<Record<string, { kecil: string; besar: string }>>({});
  const [returStatus, setReturStatus] = useState<Record<string, 'loading' | 'success' | 'error'>>({});
  const [tertinggalList, setTertinggalList] = useState<Distribution[]>([]);
  const [tertinggalInputs, setTertinggalInputs] = useState<Record<string, { kecil: string; besar: string }>>({});
  const [tertinggalStatus, setTertinggalStatus] = useState<Record<string, 'loading' | 'success' | 'error'>>({});

  // Users Management state
  const [usersList, setUsersList] = useState<{id: string, email: string, role: string, name?: string}[]>([]);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([]);

  // User Role state
  const [userRole, setUserRole] = useState<string | null>(null);
  const [customRoles, setCustomRoles] = useState<Record<string, string[]>>({});
  
  const hasPermission = useCallback((permission: string) => {
    if (!userRole) return false;
    const permissions = customRoles[userRole] || DEFAULT_ROLES[userRole] || [];
    return permissions.includes(permission);
  }, [userRole, customRoles]);

  // Payroll state
  const [payrollRates, setPayrollRates] = useState<{id: string, role: string, rate: number}[]>([]);
  const [editingPayrollId, setEditingPayrollId] = useState<string | null>(null);
  const [payrollRole, setPayrollRole] = useState('');
  const [payrollRate, setPayrollRate] = useState('');
  const [isSubmittingPayroll, setIsSubmittingPayroll] = useState(false);
  const [incentiveConfig, setIncentiveConfig] = useState({
    tier1: { max: 100, rate: 20000 },
    tier2: { max: 500, rate: 30000 },
    tier3: { max: 750, rate: 50000 },
    tier4: { rate: 60000 },
    foodtrayRate: 1000,
    fridayBonusPIC: 0,
    fridayBonusRelawan: 0
  });
  const [isSavingIncentive, setIsSavingIncentive] = useState(false);
  const [distributionsForPeriod, setDistributionsForPeriod] = useState<Distribution[]>([]);
  const [absensiMasukForPeriod, setAbsensiMasukForPeriod] = useState<AbsensiMasuk[]>([]);
  
  // PIC & Relawan Management state
  const [picRelawanList, setPicRelawanList] = useState<PICRelawan[]>([]);
  const [relawanSPPGList, setRelawanSPPGList] = useState<RelawanSPPG[]>([]);
  const [picSekolahList, setPicSekolahList] = useState<PICSekolahData[]>([]);
  const [picKaderList, setPicKaderList] = useState<PICKaderData[]>([]);
  const [pic3BList, setPic3BList] = useState<PIC3BData[]>([]);
  const [minyakList, setMinyakList] = useState<PenjualanMinyak[]>([]);

  const [activeMgmtSubTab, setActiveMgmtSubTab] = useState<'pic_relawan' | 'relawan_sppg' | 'pic_sekolah' | 'pic_kader' | 'pic_3b' | 'divisi' | 'sop' | 'evaluasi' | 'minyak'>('pic_relawan');
  const [activeAkuntansiSubTab, setActiveAkuntansiSubTab] = useState<'minyak' | 'payroll'>('minyak');
  const [picRelawanForm, setPicRelawanForm] = useState({ nama_pic: '', no_hp: '', divisi: '' });
  const [relawanSPPGForm, setRelawanSPPGForm] = useState({ nama_relawan: '', divisi: '', no_hp: '', status: 'aktif' as 'aktif' | 'nonaktif', jenis_kelamin: 'L' as 'L' | 'P', jabatan: 'Relawan' as 'Relawan' | 'PIC' | 'PIC Sekolah' | 'Kader 3B' });
  const [picSekolahForm, setPicSekolahForm] = useState({ nama_sekolah: '', nama_pic: '', no_hp: '', alamat: '' });
  const [picKaderForm, setPicKaderForm] = useState({ nama_kader: '', no_hp: '', area_tugas: '' });
  const [pic3BForm, setPic3BForm] = useState({ nama_3b: '', nama_pic: '', wilayah: '', no_hp: '' });
  const [divisiForm, setDivisiForm] = useState({ nama_divisi: '', nama_pic: '', jam_masuk: '' });
  const [sopForm, setSopForm] = useState({ divisi: '', judul: '', deskripsi: '', poin_penilaian: '' });
  const [evaluasiForm, setEvaluasiForm] = useState({ id_relawan: '', periode: '', skor_sop: 0, catatan: '' });
  const [minyakForm, setMinyakForm] = useState({ 
    tanggal: getWIBDate(), 
    jumlah_liter: '', 
    harga_per_liter: '', 
    pengeluaran: '', 
    pembeli: '', 
    keterangan: '' 
  });

  const [editingMgmtId, setEditingMgmtId] = useState<string | null>(null);
  const [isSubmittingMgmt, setIsSubmittingMgmt] = useState(false);
  const [mgmtSearchQuery, setMgmtSearchQuery] = useState('');
  const [isImportingCSV, setIsImportingCSV] = useState(false);
  const csvInputRef = useRef<HTMLInputElement>(null);

  // Absensi state
  const [divisiList, setDivisiList] = useState<Divisi[]>([]);
  const [sopList, setSopList] = useState<SOP[]>([]);
  const [evaluasiList, setEvaluasiList] = useState<EvaluasiKinerja[]>([]);
  const [absensiMasukList, setAbsensiMasukList] = useState<AbsensiMasuk[]>([]);
  const [absensiSholatList, setAbsensiSholatList] = useState<AbsensiSholat[]>([]);
  const [activeAbsensiSubTab, setActiveAbsensiSubTab] = useState<'masuk' | 'sholat' | 'rekap'>('masuk');
  const [selectedDivisiMasuk, setSelectedDivisiMasuk] = useState('');
  const [selectedDivisiSholat, setSelectedDivisiSholat] = useState('');
  const [selectedWaktuSholat, setSelectedWaktuSholat] = useState<'Subuh' | 'Dhuhur' | 'Ashar' | 'Maghrib' | 'Isya'>('Dhuhur');
  const [selectedWaktuSholatRekap, setSelectedWaktuSholatRekap] = useState<'Subuh' | 'Dhuhur' | 'Ashar' | 'Maghrib' | 'Isya'>('Dhuhur');
  const [selectedDivisiRekap, setSelectedDivisiRekap] = useState('');
  const [selectedDate, setSelectedDate] = useState(getWIBDate());
  const [payrollStartDate, setPayrollStartDate] = useState(getWIBDate());
  const [payrollEndDate, setPayrollEndDate] = useState(getWIBDate());
  const [isSubmittingAbsensi, setIsSubmittingAbsensi] = useState(false);
  const [selectedRelawanIds, setSelectedRelawanIds] = useState<string[]>([]);
  const [isAbsensiLoaded, setIsAbsensiLoaded] = useState(false);
  const notifiedAbsensiIds = useRef<Set<string>>(new Set());
  const isAbsensiInitialized = useRef(false);
  
  useEffect(() => {
    requestAnimationFrame(() => {
      setSelectedRelawanIds([]);
    });
  }, [selectedDivisiMasuk, selectedDivisiSholat, selectedDate, activeAbsensiSubTab]);
  
  useEffect(() => {
    if (userRole === 'pic_sekolah' || userRole === 'pic_3b' || userRole === 'kepala_sppg' || userRole === 'mitra_sppg') {
      requestAnimationFrame(() => {
        setActiveTab('monitoring');
      });
    } else if (userRole === 'akuntansi') {
      requestAnimationFrame(() => {
        setActiveTab('akuntansi');
      });
    } else if (userRole === 'distribusi') {
      requestAnimationFrame(() => {
        setActiveTab('loading');
      });
    } else if (userRole === 'dapur') {
      requestAnimationFrame(() => {
        setActiveTab('pemorsian');
      });
    } else if (userRole === 'gudang') {
      requestAnimationFrame(() => {
        setActiveTab('retur');
      });
    } else if (userRole === 'asisten_lapangan') {
      requestAnimationFrame(() => {
        setActiveTab('monitoring');
      });
    } else if (userRole === 'ahli_gizi') {
      requestAnimationFrame(() => {
        setActiveTab('gizi');
      });
    } else if (userRole === 'pic_divisi') {
      requestAnimationFrame(() => {
        setActiveTab('absensi');
        // Find the division for this PIC
        const currentUserData = usersList.find(u => u.email.toLowerCase() === auth.currentUser?.email?.toLowerCase());
        if (currentUserData && (currentUserData as any).divisi) {
          const div = (currentUserData as any).divisi;
          setSelectedDivisiMasuk(div);
          setSelectedDivisiSholat(div);
          setSelectedDivisiRekap(div);
        }
      });
    }
  }, [userRole, usersList]);

  // MIDNIGHT CLEANUP LOGIC
  useEffect(() => {
    if (userRole !== 'admin') return;

    const performDailyCleanup = async () => {
      const today = getWIBDate();
      const cleanupDocRef = doc(db, 'system_settings', 'daily_cleanup');
      
      try {
        const cleanupDoc = await getDoc(cleanupDocRef);
        if (!cleanupDoc.exists() || cleanupDoc.data().lastCleanupDate !== today) {
          console.log('[Cleanup] Starting daily data reset...');
          
          // 1. Reset realization in Pemorsian
          const qPemorsian = query(collection(db, 'pemorsian'), limit(500));
          const pemorsianSnap = await getDocs(qPemorsian);
          
          const batchPromises = pemorsianSnap.docs.map(async (d) => {
            const data = d.data();
            const updatedAt = data.updated_at || data.updatedAt;
            let shouldReset = false;
            
            if (updatedAt) {
              const lastUpdateDate = getWIBDate(updatedAt.toDate());
              if (lastUpdateDate !== today) shouldReset = true;
            } else {
              shouldReset = true;
            }

            if (shouldReset) {
              await updateDoc(d.ref, {
                total_keseluruhan: 0,
                total_selesai: 0,
                sisa_total: 0,
                realisasi_porsi_kecil: 0,
                realisasi_tendik_kecil: 0,
                realisasi_porsi_besar: 0,
                realisasi_tendik_besar: 0,
                realisasi_alergi_kecil: 0,
                realisasi_alergi_besar: 0,
                realisasi_balita: 0,
                realisasi_bumil: 0,
                realisasi_busui: 0,
                realisasi_kader: 0,
                status: 'BELUM MULAI',
                updated_at: serverTimestamp()
              });
            }
          });

          await Promise.all(batchPromises);
          await setDoc(cleanupDocRef, { lastCleanupDate: today });
          console.log('[Cleanup] Daily data reset completed.');
          toast.success('Sistem telah meriset data realisasi untuk hari baru.');
        }
      } catch (error: any) {
        const isOffline = error.message?.includes('client is offline');
        if (isOffline) {
          console.warn('[Firestore] App in offline mode: skipping daily cleanup check.');
          return;
        }
        console.error('[Cleanup Error]:', error);
      }
    };

    performDailyCleanup();
  }, [userRole]);

  // Users Management state
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserDivisi, setNewUserDivisi] = useState('');
  const [newUserRole, setNewUserRole] = useState<string>('distribusi');
  const [isSubmittingUser, setIsSubmittingUser] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<Distribution | null>(null);

  // Role Management state
  const [editingRole, setEditingRole] = useState<string | null>(null);
  const [rolePermissions, setRolePermissions] = useState<string[]>([]);
  const [isSavingRole, setIsSavingRole] = useState(false);

  const handleSaveRolePermissions = async () => {
    if (!editingRole) return;
    setIsSavingRole(true);
    try {
      await setDoc(doc(db, 'roles', editingRole), {
        permissions: rolePermissions,
        updatedAt: serverTimestamp()
      });
      toast.success(`Izin untuk peran ${editingRole} berhasil diperbarui`);
      setEditingRole(null);
    } catch (error) {
      console.error('[Firestore WRITE Error] roles:', error);
      toast.error('Gagal memperbarui izin peran');
      handleFirestoreError(error, OperationType.WRITE, `roles/${editingRole}`);
    } finally {
      setIsSavingRole(false);
    }
  };

  const togglePermission = (permissionId: string) => {
    setRolePermissions(prev => 
      prev.includes(permissionId) 
        ? prev.filter(p => p !== permissionId) 
        : [...prev, permissionId]
    );
  };
  
  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<DistributionStatus | 'ALL'>('ALL');

  const reportRef = useRef<HTMLDivElement>(null);
  const prevStatuses = useRef<Record<string, string>>({});
  const isInitialLoad = useRef(true);

  const notifyUser = (title: string, body: string) => {
    // In-app toast
    toast(title, { description: body });

    // Browser push notification
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        // Use ServiceWorker if available (safer in some environments)
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.ready.then(registration => {
            registration.showNotification(title, { body });
          });
        } else {
          // Fallback to plain Notification if possible
          new Notification(title, { body });
        }
      } catch (err) {
        console.warn('Browser notification failed:', err);
      }
    }
  };

  const requestNotificationPermission = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          toast.success('Notifikasi push diaktifkan!');
        } else {
          toast.error('Izin notifikasi ditolak.');
        }
      });
    } else {
      toast.error('Browser Anda tidak mendukung notifikasi.');
    }
  };

  const handleImageUpload = async (file: File, type: 'regular' | 'allergy') => {
    if (!auth.currentUser) return;
    const photos = type === 'regular' ? regularMenuPhotos : allergyMenuPhotos;
    if (photos.length >= 2) {
      toast.error('Maksimal 2 foto per menu.');
      return;
    }

    const setIsUploading = type === 'regular' ? setIsUploadingRegular : setIsUploadingAllergy;
    const setPhotos = type === 'regular' ? setRegularMenuPhotos : setAllergyMenuPhotos;

    setIsUploading(true);
    try {
      const storageRef = ref(storage, `menus/${getWIBDate()}/${type}/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setPhotos(prev => [...prev, url]);
      toast.success('Foto berhasil diunggah.');
    } catch (error) {
      console.error('[Storage UPLOAD Error]:', error);
      toast.error('Gagal mengunggah foto.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemovePhoto = (index: number, type: 'regular' | 'allergy') => {
    if (type === 'regular') {
      setRegularMenuPhotos(prev => prev.filter((_, i) => i !== index));
    } else {
      setAllergyMenuPhotos(prev => prev.filter((_, i) => i !== index));
    }
  };

  const handleMenuSubmit = useCallback(async (type: 'regular' | 'allergy', isAutoSave = false) => {
    if (!auth.currentUser) return;
    
    const content = type === 'regular' ? regularMenuInput : allergyMenuInput;
    if (content.length > 2000) {
      if (!isAutoSave) toast.error('Teks menu terlalu panjang (maksimal 2000 karakter).');
      return;
    }

    if (isAutoSave) setIsAutoSaving(true);
    
    const today = getWIBDate();
    const menuRef = doc(db, 'menus', today);
    
    try {
      const menuSnap = await getDoc(menuRef);
      const updateData: any = {
        date: today,
        updatedAt: serverTimestamp()
      };
      
      if (type === 'regular') {
        updateData.regularMenu = regularMenuInput;
        updateData.regularMenuPhotos = regularMenuPhotos;
        updateData.regularAuthorUid = auth.currentUser.uid;
        updateData.regularAuthorName = auth.currentUser.displayName || auth.currentUser.email;
      } else {
        updateData.allergyMenu = allergyMenuInput;
        updateData.allergyNotes = allergyNotesInput;
        updateData.allergyMenuPhotos = allergyMenuPhotos;
        updateData.allergyAuthorUid = auth.currentUser.uid;
        updateData.allergyAuthorName = auth.currentUser.displayName || auth.currentUser.email;
      }
      
      if (!menuSnap.exists()) {
        updateData.createdAt = serverTimestamp();
        await setDoc(menuRef, updateData);
        console.log(`[Firestore CREATE] Successfully created menu for today: ${today}`);
      } else {
        await updateDoc(menuRef, updateData);
        console.log(`[Firestore UPDATE] Successfully updated menu for today: ${today}`);
      }
      
      if (type === 'regular') setLastSavedRegular(regularMenuInput);
      else {
        setLastSavedAllergy(allergyMenuInput);
        setLastSavedAllergyNotes(allergyNotesInput);
      }
      
      if (!isAutoSave) toast.success(`Menu ${type === 'regular' ? 'Biasa' : 'Alergi'} berhasil disimpan.`);
    } catch (error) {
      console.error('[Firestore WRITE Error] menus:', error);
      if (!isAutoSave) handleFirestoreError(error, OperationType.WRITE, `menus/${today}`);
    } finally {
      if (isAutoSave) setIsAutoSaving(false);
    }
  }, [regularMenuInput, allergyMenuInput, allergyNotesInput, regularMenuPhotos, allergyMenuPhotos]);

  useEffect(() => {
    let unsubscribes: (() => void)[] = [];

    const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
      let currentRole: string | null = null;
      // Clean up previous listeners
      unsubscribes.forEach(u => u());
      unsubscribes = [];

      if (!user) {
        setUserRole(null);
        setLoading(false);
        return;
      }

      // Priority 1: Bootstrap Admin Email (Check before Firestore for resilience)
      if (user.email?.toLowerCase() === 'mepeaninalsav@gmail.com') {
        currentRole = 'admin';
        setUserRole('admin');
      }

      // Fetch user role from Firestore
      try {
        const userDocRef = doc(db, 'users', user.email!.toLowerCase());
        const userDoc = await getDoc(userDocRef);
        
        // Priority 1: Bootstrap Admin Email - Sync with DB if needed
        if (user.email?.toLowerCase() === 'mepeaninalsav@gmail.com') {
          // Update doc if it doesn't exist or has wrong role
          if (!userDoc.exists() || userDoc.data().role !== 'admin') {
            await setDoc(userDocRef, {
              email: user.email.toLowerCase(),
              role: 'admin'
            });
            console.log(`[Firestore WRITE] Successfully bootstrapped admin user: ${user.email.toLowerCase()}`);
          }
        } else if (userDoc.exists()) {
          currentRole = userDoc.data().role;
          setUserRole(currentRole);
          console.log(`[Firestore GET] Successfully fetched user role: ${currentRole}`);
        } else {
          setUserRole(null);
          console.log(`[Firestore GET] User document not found, role set to null`);
        }
      } catch (error: any) {
        const isOffline = error.message?.includes('client is offline');
        if (isOffline) {
          console.warn('[Firestore] App in offline mode: fetching user role from cache if possible.');
          // Even if offline, if we were already admin, keep it
          if (currentRole === 'admin') return;
        }
        
        console.error('[Firestore GET Error] users:', error);
        // If we already set admin role, we don't need to throw here
        if (currentRole !== 'admin') {
          handleFirestoreError(error, OperationType.GET, `users/${user.email?.toLowerCase()}`);
        }
      }

      // Start listeners
      const dateObj = new Date(selectedDate);
      const startOfDay = new Date(dateObj);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(dateObj);
      endOfDay.setHours(23, 59, 59, 999);

      const q = query(
        collection(db, 'distributions'), 
        where('createdAt', '>=', startOfDay),
        where('createdAt', '<=', endOfDay),
        orderBy('createdAt', 'desc')
      );
      const unsubscribeDistributions = onSnapshot(q, (snapshot) => {
        const data: Distribution[] = [];
        
        snapshot.docChanges().forEach((change) => {
          const docData = change.doc.data() as Distribution;
          const id = change.doc.id;
          const prevStatus = prevStatuses.current[id];

          if (!isInitialLoad.current) {
            // 1. Notify kitchen staff when a loading list is ready (Packaging completed)
            if (currentRole === 'dapur' && change.type === 'modified' && docData.status === 'PENGEMASAN_SELESAI' && prevStatus === 'PEMORSIAN_SELESAI') {
              notifyUser('Daftar Loading Siap! 🍳', `Daftar loading untuk ${docData.sekolah} sudah tersedia dan siap dimuat.`);
            }

            // 2. Notify distribution team when food trays are ready for loading
            const isDistributionTeam = ['distribusi', 'asisten_lapangan'].includes(currentRole || '');
            if (isDistributionTeam) {
              if (change.type === 'added' && docData.status === 'PEMORSIAN_SELESAI') {
                notifyUser('Batch Baru Siap Muat! 🚚', `Batch untuk ${docData.sekolah} baru saja dibuat dan siap untuk proses loading.`);
              } else if (change.type === 'modified' && docData.status === 'PEMORSIAN_SELESAI' && prevStatus && prevStatus !== 'PEMORSIAN_SELESAI') {
                notifyUser('Status Batch Diperbarui! 🚚', `Batch untuk ${docData.sekolah} kini telah siap untuk proses loading.`);
              }
            }

            // 3. Notify admin & supervisors when a return is completed
            const isSupervisor = ['admin', 'kepala_sppg', 'asisten_lapangan'].includes(currentRole || '');
            if (isSupervisor && change.type === 'modified' && docData.status === 'RETUR_SELESAI' && prevStatus !== 'RETUR_SELESAI') {
              const hasDiscrepancy = (docData.selisihKecil || 0) !== 0 || (docData.selisihBesar || 0) !== 0;
              if (hasDiscrepancy) {
                notifyUser('Peringatan Selisih Retur! ⚠️', `Ditemukan selisih pada retur ${docData.sekolah}. Segera periksa detailnya.`);
              } else {
                notifyUser('Laporan Retur Selesai ✅', `Data retur ${docData.sekolah} telah berhasil diintegrasikan.`);
              }
            }
          }

          prevStatuses.current[id] = docData.status;
        });

        snapshot.forEach((doc) => {
          data.push({ id: doc.id, ...doc.data() } as Distribution);
        });
        
        setDistributions(data);
        setLoading(false);
        isInitialLoad.current = false;
        console.log(`[Firestore LIST] Successfully fetched ${data.length} distributions.`);
      }, (error) => {
        setLoading(false);
        console.error('[Firestore LIST Error] distributions:', error);
        handleFirestoreError(error, OperationType.LIST, 'distributions');
      });
      unsubscribes.push(unsubscribeDistributions);

      const menuQuery = query(collection(db, 'menus'), orderBy('date', 'desc'), limit(31));
      const unsubscribeMenus = onSnapshot(menuQuery, (snapshot) => {
        const menuData: Menu[] = [];
        snapshot.forEach((doc) => {
          menuData.push({ id: doc.id, ...doc.data() } as Menu);
        });
        setMenus(menuData);
        
        const today = getWIBDate();
        const todayMenu = menuData.find(m => m.date === today);
        setCurrentMenu(todayMenu || null);
        if (todayMenu) {
          setRegularMenuInput(todayMenu.regularMenu || '');
          setAllergyMenuInput(todayMenu.allergyMenu || '');
          setAllergyNotesInput(todayMenu.allergyNotes || '');
          setRegularMenuPhotos(todayMenu.regularMenuPhotos || []);
          setAllergyMenuPhotos(todayMenu.allergyMenuPhotos || []);
          setLastSavedRegular(todayMenu.regularMenu || '');
          setLastSavedAllergy(todayMenu.allergyMenu || '');
          setLastSavedAllergyNotes(todayMenu.allergyNotes || '');
        } else {
          setRegularMenuInput('');
          setAllergyMenuInput('');
          setAllergyNotesInput('');
          setRegularMenuPhotos([]);
          setAllergyMenuPhotos([]);
          setLastSavedRegular('');
          setLastSavedAllergy('');
          setLastSavedAllergyNotes('');
        }
        console.log(`[Firestore LIST] Successfully fetched ${menuData.length} menus.`);
      }, (error) => {
        console.error('[Firestore LIST Error] menus:', error);
        handleFirestoreError(error, OperationType.LIST, 'menus');
      });
      unsubscribes.push(unsubscribeMenus);

      const templatesQuery = query(collection(db, 'menuTemplates'), orderBy('createdAt', 'desc'), limit(50));
      const unsubscribeTemplates = onSnapshot(templatesQuery, (snapshot) => {
        const templateData: MenuTemplate[] = [];
        snapshot.forEach((doc) => {
          templateData.push({ id: doc.id, ...doc.data() } as MenuTemplate);
        });
        setTemplates(templateData);
        console.log(`[Firestore LIST] Successfully fetched ${templateData.length} menu templates.`);
      }, (error) => {
        console.error('[Firestore LIST Error] menuTemplates:', error);
        handleFirestoreError(error, OperationType.LIST, 'menuTemplates');
      });
      unsubscribes.push(unsubscribeTemplates);

      const unsubscribeSekolah = onSnapshot(collection(db, 'sekolah'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setSekolahList(data);
      }, (error) => {
        console.error('Error fetching sekolah:', error);
      });
      unsubscribes.push(unsubscribeSekolah);

      const unsubscribeInventory = onSnapshot(collection(db, 'inventory_items'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem));
        setInventoryItems(data);
      }, (error) => {
        console.error('Error fetching inventory:', error);
      });
      unsubscribes.push(unsubscribeInventory);

      // Fetch SOP
      const unsubscribeSOP = onSnapshot(collection(db, 'sop'), (snapshot) => {
        const data: SOP[] = [];
        snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as SOP));
        setSopList(data);
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'sop'));
      unsubscribes.push(unsubscribeSOP);

      // Fetch Evaluasi Kinerja
      const unsubscribeEvaluasi = onSnapshot(collection(db, 'evaluasi_kinerja'), (snapshot) => {
        const data: EvaluasiKinerja[] = [];
        snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as EvaluasiKinerja));
        setEvaluasiList(data);
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'evaluasi_kinerja'));
      unsubscribes.push(unsubscribeEvaluasi);

    });
    
    return () => {
      unsubscribeAuth();
      unsubscribes.forEach(u => u());
    };
  }, [selectedDate, auth.currentUser]);

  useEffect(() => {
    if (!auth.currentUser || activeTab !== 'gizi') return;

    const timer = setInterval(() => {
      if (regularMenuInput !== lastSavedRegular && regularMenuInput.trim() !== '') {
        handleMenuSubmit('regular', true);
      }
      if (allergyMenuInput !== lastSavedAllergy || allergyNotesInput !== lastSavedAllergyNotes) {
        if (allergyMenuInput.trim() !== '' || allergyNotesInput.trim() !== '') {
          handleMenuSubmit('allergy', true);
        }
      }
    }, 10000);

    return () => clearInterval(timer);
  }, [regularMenuInput, allergyMenuInput, allergyNotesInput, lastSavedRegular, lastSavedAllergy, lastSavedAllergyNotes, activeTab, handleMenuSubmit]);

  useEffect(() => {
    if (userRole !== 'admin') return;
    
    // Fetch roles
    const unsubscribeRoles = onSnapshot(collection(db, 'roles'), (snapshot) => {
      const rolesData: Record<string, string[]> = {};
      snapshot.forEach((doc) => {
        rolesData[doc.id] = doc.data().permissions || [];
      });
      setCustomRoles(rolesData);
    }, (error) => {
      console.error('[Firestore READ Error] roles:', error);
      // Don't throw here, as it might fail if rules aren't updated yet or user is not admin
    });

    // Fetch users
    const unsubscribeUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
      const usersData: {id: string, email: string, role: string, name?: string}[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        usersData.push({ 
          id: doc.id, 
          email: data.email || doc.id, 
          role: data.role || 'distribusi',
          name: data.name || ''
        } as {id: string, email: string, role: string, name?: string});
      });
      setUsersList(usersData);
      console.log(`[Firestore LIST] Successfully fetched ${usersData.length} users.`);
    }, (error) => {
      console.error('[Firestore LIST Error] users:', error);
      handleFirestoreError(error, OperationType.LIST, 'users');
    });

    // Fetch payroll rates
    const unsubscribePayroll = onSnapshot(collection(db, 'payrollRates'), (snapshot) => {
      const rates: {id: string, role: string, rate: number}[] = [];
      snapshot.forEach((doc) => {
        rates.push({ id: doc.id, ...doc.data() } as {id: string, role: string, rate: number});
      });
      setPayrollRates(rates);
    }, (error) => {
      console.error('[Firestore LIST Error] payrollRates:', error);
      handleFirestoreError(error, OperationType.LIST, 'payrollRates');
    });
    
    return () => {
      unsubscribeRoles();
      unsubscribeUsers();
      unsubscribePayroll();
    };
  }, [userRole]);

  useEffect(() => {
    if (!auth.currentUser) return;
    
    // Fetch PIC Relawan
    const unsubscribePICRelawan = onSnapshot(collection(db, 'pic_relawan'), (snapshot) => {
      const data: PICRelawan[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as PICRelawan));
      setPicRelawanList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'pic_relawan'));

    // Fetch Relawan SPPG
    const unsubscribeRelawanSPPG = onSnapshot(collection(db, 'relawan_sppg'), (snapshot) => {
      const data: RelawanSPPG[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as RelawanSPPG));
      setRelawanSPPGList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'relawan_sppg'));

    // Fetch PIC Sekolah
    const unsubscribePICSekolah = onSnapshot(collection(db, 'pic_sekolah_data'), (snapshot) => {
      const data: PICSekolahData[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as PICSekolahData));
      setPicSekolahList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'pic_sekolah_data'));

    // Fetch PIC 3B
    const unsubscribePIC3B = onSnapshot(collection(db, 'pic_3b_data'), (snapshot) => {
      const data: PIC3BData[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as PIC3BData));
      setPic3BList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'pic_3b_data'));

    // Fetch Divisi
    const unsubscribeDivisi = onSnapshot(collection(db, 'divisi'), (snapshot) => {
      const data: Divisi[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as Divisi));
      setDivisiList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'divisi'));

    // Fetch Absensi Masuk (Optimized to selectedDate)
    const qAbsensiMasuk = query(
      collection(db, 'absensi_masuk'),
      where('tanggal', '==', selectedDate)
    );
    const unsubscribeAbsensiMasuk = onSnapshot(qAbsensiMasuk, (snapshot) => {
      const data: AbsensiMasuk[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as AbsensiMasuk));
      setAbsensiMasukList(data);
      setIsAbsensiLoaded(true);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'absensi_masuk'));

    // Fetch Absensi Sholat (Optimized to selectedDate)
    const qAbsensiSholat = query(
      collection(db, 'absensi_sholat'),
      where('tanggal', '==', selectedDate)
    );
    const unsubscribeAbsensiSholat = onSnapshot(qAbsensiSholat, (snapshot) => {
      const data: AbsensiSholat[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as AbsensiSholat));
      setAbsensiSholatList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'absensi_sholat'));

    // Fetch Pemorsian (Optimized by limit or date if possible, here using limit for overview)
    const qPemorsian = query(collection(db, 'pemorsian'), limit(300));
    const unsubscribePemorsian = onSnapshot(qPemorsian, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() }));
      setPemorsianList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'pemorsian'));

    // Fetch Asisten Lapangan (Filtered by selectedDate)
    const qAsisten = query(
      collection(db, 'asisten_lapangan'), 
      where('tanggal', '==', selectedDate),
      orderBy('created_at', 'desc'), 
      limit(200)
    );
    const unsubscribeAsistenLapangan = onSnapshot(qAsisten, (snapshot) => {
      const data: any[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() }));
      setAsistenLapanganList(data);
    }, (error) => {
      console.error('[Firestore LIST Error] asisten_lapangan:', error);
      // Fallback for indexing issues or missing data
      if (error.message.includes('requires an index')) {
        const fallbackQ = query(collection(db, 'asisten_lapangan'), orderBy('created_at', 'desc'), limit(200));
        getDocs(fallbackQ).then(snap => {
          const fetchedData = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any));
          setAsistenLapanganList(fetchedData.filter(d => !d.tanggal || d.tanggal === selectedDate));
        });
      }
    });

    // Fetch Tertinggal (Distributions that have missing trays)
    const qTertinggal = query(collection(db, 'distributions'), where('isTertinggal', '==', true));
    const unsubscribeTertinggal = onSnapshot(qTertinggal, (snapshot) => {
      const data: Distribution[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as Distribution));
      setTertinggalList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'distributions_tertinggal'));

    // Fetch Penjualan Minyak
    const unsubscribeMinyak = onSnapshot(query(collection(db, 'penjualan_minyak'), orderBy('tanggal', 'desc'), limit(100)), (snapshot) => {
      const data: PenjualanMinyak[] = [];
      snapshot.forEach((doc) => data.push({ id: doc.id, ...doc.data() } as PenjualanMinyak));
      setMinyakList(data);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'penjualan_minyak'));

    return () => {
      unsubscribePICRelawan();
      unsubscribeRelawanSPPG();
      unsubscribePICSekolah();
      unsubscribePIC3B();
      unsubscribeDivisi();
      unsubscribeAbsensiMasuk();
      unsubscribeAbsensiSholat();
      unsubscribePemorsian();
      unsubscribeAsistenLapangan();
      unsubscribeTertinggal();
      unsubscribeMinyak();
    };
  }, [selectedDate, auth.currentUser]);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'pemorsian_time'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.startTime) setPemorsianStartTime(data.startTime);
        if (data.endTime) setPemorsianEndTime(data.endTime);
        if (data.distribusiWhatsApp) setDistribusiWhatsApp(data.distribusiWhatsApp);
        if (data.kepalaSppgWhatsApp) setKepalaSppgWhatsApp(data.kepalaSppgWhatsApp);
        if (data.operationalDays) setOperationalDays(data.operationalDays);
        if (data.fridayBonusPIC !== undefined) setIncentiveConfig(prev => ({ ...prev, fridayBonusPIC: data.fridayBonusPIC }));
        if (data.fridayBonusRelawan !== undefined) setIncentiveConfig(prev => ({ ...prev, fridayBonusRelawan: data.fridayBonusRelawan }));
      }
    }, (error) => {
      console.error('[Firestore GET Error] settings/pemorsian_time:', error);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const unsubscribe = onSnapshot(doc(db, 'settings', 'incentive_config'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setIncentiveConfig(prev => ({
          ...prev,
          ...data,
          tier1: { ...prev.tier1, ...(data.tier1 || {}) },
          tier2: { ...prev.tier2, ...(data.tier2 || {}) },
          tier3: { ...prev.tier3, ...(data.tier3 || {}) },
          tier4: { ...prev.tier4, ...(data.tier4 || {}) },
          foodtrayRate: data.foodtrayRate ?? prev.foodtrayRate,
          fridayBonusPIC: data.fridayBonusPIC ?? prev.fridayBonusPIC,
          fridayBonusRelawan: data.fridayBonusRelawan ?? prev.fridayBonusRelawan
        }));
      }
    }, (error) => {
      console.error('[Firestore GET Error] settings/incentive_config:', error);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!payrollStartDate || !payrollEndDate) return;
    
    const start = new Date(payrollStartDate);
    start.setHours(0, 0, 0, 0);
    const end = new Date(payrollEndDate);
    end.setHours(23, 59, 59, 999);

    const q = query(
      collection(db, 'distributions'),
      where('createdAt', '>=', start),
      where('createdAt', '<=', end)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data: Distribution[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() } as Distribution);
      });
      setDistributionsForPeriod(data);
    }, (error) => {
      console.error('Error fetching period distributions:', error);
    });

    const qAbsensi = query(
      collection(db, 'absensi_masuk'),
      where('tanggal', '>=', payrollStartDate),
      where('tanggal', '<=', payrollEndDate)
    );

    const unsubscribeAbsensi = onSnapshot(qAbsensi, (snapshot) => {
      const data: AbsensiMasuk[] = [];
      snapshot.forEach(doc => {
        data.push({ id: doc.id, ...doc.data() } as AbsensiMasuk);
      });
      setAbsensiMasukForPeriod(data);
    }, (error) => {
      console.error('Error fetching period attendance:', error);
    });

    return () => {
      unsubscribe();
      unsubscribeAbsensi();
    };
  }, [payrollStartDate, payrollEndDate]);

  useEffect(() => {
    if (!['admin', 'asisten_lapangan', 'ahli_gizi', 'kepala_sppg', 'mitra_sppg', 'pic_sekolah'].includes(userRole as string)) return;
    
    const q = query(collection(db, 'feedbacks'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fbData: Feedback[] = [];
      snapshot.forEach((doc) => {
        fbData.push({ id: doc.id, ...doc.data() } as Feedback);
      });
      setFeedbacksList(fbData);
      console.log(`[Firestore LIST] Successfully fetched ${fbData.length} feedbacks.`);
    }, (error) => {
      console.error('[Firestore LIST Error] feedbacks:', error);
      handleFirestoreError(error, OperationType.LIST, 'feedbacks');
    });
    return () => unsubscribe();
  }, [userRole]);

  useEffect(() => {
    // Check for delayed returns every minute
    const interval = setInterval(() => {
      const now = new Date().getTime();
      distributions.forEach(d => {
        if (d.status === 'LOADING_SELESAI' && d.updatedAt?.toDate) {
          const updatedAt = d.updatedAt.toDate().getTime();
          const diffMinutes = (now - updatedAt) / (1000 * 60);
          
          // If more than 3 hours (180 mins) and not yet returned
          if (diffMinutes > 180) {
            // Only notify once per item per session to avoid spam
            const storageKey = `notified_delay_${d.id}`;
            if (!sessionStorage.getItem(storageKey)) {
              notifyUser('Peringatan Keterlambatan! ⚠️', `Paket ${d.sekolah} sudah lebih dari 3 jam belum kembali.`);
              sessionStorage.setItem(storageKey, 'true');
            }
          }
        }
      });
    }, 60000);
    return () => clearInterval(interval);
  }, [distributions]);

  useEffect(() => {
    if (isAbsensiLoaded && !isAbsensiInitialized.current) {
      // First time data is loaded: mark all existing as notified
      absensiMasukList.forEach(a => notifiedAbsensiIds.current.add(a.id));
      isAbsensiInitialized.current = true;
      return;
    }

    if (isAbsensiLoaded) {
      const today = getWIBDate();
      const newLateEntries = absensiMasukList.filter(a => 
        a.tanggal === today && 
        a.status === 'terlambat' && 
        !notifiedAbsensiIds.current.has(a.id)
      );

      newLateEntries.forEach(a => {
        toast.warning(`RELAWAN TERLAMBAT: ${a.nama_relawan}`, {
          description: `${a.divisi} - Terlambat ${a.keterlambatan_menit} menit. ${a.keterangan ? 'Ket: ' + a.keterangan : ''}`,
          duration: 8000,
          icon: <Clock className="w-5 h-5 text-yellow-500" />,
        });
        notifiedAbsensiIds.current.add(a.id);
      });
    }
  }, [absensiMasukList, isAbsensiLoaded]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!newUserEmail || !emailRegex.test(newUserEmail)) {
      toast.error('Format email tidak valid');
      return;
    }
    if (newUserEmail.toLowerCase() === auth.currentUser?.email?.toLowerCase()) {
      toast.error('Anda tidak dapat mengubah peran Anda sendiri');
      return;
    }
    setIsSubmittingUser(true);
    try {
      await setDoc(doc(db, 'users', newUserEmail.toLowerCase()), {
        email: newUserEmail.toLowerCase(),
        role: newUserRole,
        name: newUserName,
        divisi: newUserDivisi
      });
      console.log(`[Firestore WRITE] Successfully added/updated user: ${newUserEmail.toLowerCase()}`);
      toast.success(editingUserId ? 'Pengguna berhasil diperbarui' : 'Pengguna berhasil ditambahkan');
      setNewUserEmail('');
      setNewUserName('');
      setNewUserDivisi('');
      setNewUserRole('distribusi');
      setEditingUserId(null);
    } catch (error) {
      console.error('[Firestore WRITE Error] users:', error);
      toast.error('Gagal menambahkan pengguna');
      handleFirestoreError(error, OperationType.WRITE, 'users');
    } finally {
      setIsSubmittingUser(false);
    }
  };

  const handleDeleteUser = async (id: string, email: string) => {
    if (email === auth.currentUser?.email) {
      toast.error('Anda tidak dapat menghapus akun Anda sendiri');
      return;
    }
    if (confirm(`Apakah Anda yakin ingin menghapus akses untuk ${email}? Tindakan ini tidak dapat dibatalkan.`)) {
      try {
        await deleteDoc(doc(db, 'users', id));
        console.log(`[Firestore DELETE] Successfully deleted user: ${id}`);
        toast.success('Pengguna berhasil dihapus');
      } catch (error) {
        console.error('[Firestore DELETE Error] users:', error);
        toast.error('Gagal menghapus pengguna');
        handleFirestoreError(error, OperationType.DELETE, 'users');
      }
    }
  };

  const handlePayrollSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payrollRole || !payrollRate) {
      toast.error('Harap isi semua kolom');
      return;
    }
    setIsSubmittingPayroll(true);
    try {
      if (editingPayrollId) {
        await updateDoc(doc(db, 'payrollRates', editingPayrollId), {
          role: payrollRole,
          rate: parseInt(payrollRate),
          updatedAt: serverTimestamp()
        });
        toast.success('Data payroll berhasil diperbarui');
        setEditingPayrollId(null);
      } else {
        await addDoc(collection(db, 'payrollRates'), {
          role: payrollRole,
          rate: parseInt(payrollRate),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        toast.success('Data payroll berhasil disimpan');
      }
      setPayrollRole('');
      setPayrollRate('');
    } catch (error) {
      console.error('[Firestore WRITE Error] payrollRates:', error);
      toast.error('Gagal menyimpan data payroll');
      handleFirestoreError(error, OperationType.WRITE, 'payrollRates');
    } finally {
      setIsSubmittingPayroll(false);
    }
  };

  const handleDeletePayroll = async (id: string) => {
    if (confirm('Apakah Anda yakin ingin menghapus data payroll ini? Tindakan ini tidak dapat dibatalkan.')) {
      try {
        await deleteDoc(doc(db, 'payrollRates', id));
        toast.success('Data payroll berhasil dihapus');
      } catch (error) {
        console.error('[Firestore DELETE Error] payrollRates:', error);
        toast.error('Gagal menghapus data payroll');
        handleFirestoreError(error, OperationType.DELETE, 'payrollRates');
      }
    }
  };

  const calculateDailyIncentive = (beneficiaries: number, foodtrayCount?: number) => {
    if (beneficiaries === 0) return 0;
    
    // If foodtrayCount is provided and positive, use it for calculation
    if (foodtrayCount && foodtrayCount > 0) {
      return foodtrayCount * (incentiveConfig.foodtrayRate || 0);
    }

    if (beneficiaries < incentiveConfig.tier1.max) return incentiveConfig.tier1.rate;
    if (beneficiaries <= incentiveConfig.tier2.max) return incentiveConfig.tier2.rate;
    if (beneficiaries <= incentiveConfig.tier3.max) return incentiveConfig.tier3.rate;
    return incentiveConfig.tier4.rate;
  };

  const handleSaveIncentiveConfig = async () => {
    setIsSavingIncentive(true);
    try {
      await setDoc(doc(db, 'settings', 'incentive_config'), incentiveConfig);
      toast.success('Pengaturan insentif berhasil disimpan');
    } catch (error) {
      console.error('Error saving incentive config:', error);
      toast.error('Gagal menyimpan pengaturan insentif');
    } finally {
      setIsSavingIncentive(false);
    }
  };

  const sharePayrollWhatsApp = (data: any[]) => {
    const total = data.reduce((acc, r) => acc + r.total, 0);
    const details = data
      .map(r => {
        let line = `- ${r.nama}: Rp ${r.total.toLocaleString('id-ID')} (${r.days} hari)`;
        if (r.incentive > 0) {
          line += ` [Inc: Rp ${r.incentive.toLocaleString('id-ID')}]`;
        }
        return line;
      })
      .join('\n');

    const text = `*LAPORAN PAYROLL RELAWAN SPPG PURWOREJO 4*\n` +
                 `*YAYASAN AMANAH MULIA BERSERI*\n` +
                 `Periode: ${payrollStartDate} s/d ${payrollEndDate}\n\n` +
                 `*Rincian:*\n` +
                 details + `\n\n` +
                 `*TOTAL: Rp ${total.toLocaleString('id-ID')}*\n\n` +
                 `_Generated by Sistem SPPG PURWOREJO 4_`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const downloadPayrollExcel = (data: any[]) => {
    const headers = ['Nama Relawan', 'Jabatan', 'Hari Kerja', 'Rate Harian', 'Total Rate (Inc. Bonus)', 'Total Insentif', 'Grand Total'];
    const rows = data.map(r => ({
      'Nama Relawan': r.nama,
      'Jabatan': r.jabatan,
      'Hari Kerja': r.days,
      'Rate Harian': r.rate,
      'Total Rate (Inc. Bonus)': r.total - r.incentive,
      'Total Insentif': r.incentive,
      'Grand Total': r.total
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Payroll');
    XLSX.writeFile(workbook, `Payroll_SPPG_PURWOREJO_4_${payrollStartDate}_${payrollEndDate}.xlsx`);
  };

  const downloadPayrollPDF = async () => {
    const element = document.getElementById('payroll-report-content');
    if (!element) return;
    
    toast.info('Menyiapkan PDF...');
    try {
      const domtoimage = (await import('dom-to-image-more')).default;
      const dataUrl = await domtoimage.toPng(element, { bgcolor: '#ffffff' });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Payroll_SPPG_PURWOREJO_4_${payrollStartDate}_${payrollEndDate}.pdf`);
      toast.success('PDF berhasil diunduh');
    } catch (error) {
      toast.error('Gagal mengunduh PDF');
    }
  };

  // PIC & Relawan Management Functions
  const getIndonesianDay = (dateStr: string) => {
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const date = new Date(dateStr);
    return days[date.getDay()];
  };

  const generateAutoId = (prefix: string, list: any[]) => {
    if (list.length === 0) return `${prefix}-0001`;
    
    const ids = list.map(item => {
      const parts = item.id.split('-');
      return parts.length > 1 ? parseInt(parts[1]) : 0;
    }).filter(n => !isNaN(n));
    
    const maxId = ids.length > 0 ? Math.max(...ids) : 0;
    const nextId = maxId + 1;
    return `${prefix}-${nextId.toString().padStart(4, '0')}`;
  };

  const getWAUrl = (phone: string) => {
    if (!phone) return '';
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    }
    return `https://wa.me/${cleaned}`;
  };

  const handleMgmtReset = () => {
    setEditingMgmtId(null);
    setPicRelawanForm({ nama_pic: '', no_hp: '', divisi: '' });
    setRelawanSPPGForm({ nama_relawan: '', divisi: '', no_hp: '', status: 'aktif', jenis_kelamin: 'L', jabatan: 'Relawan' });
    setPicSekolahForm({ nama_sekolah: '', nama_pic: '', no_hp: '', alamat: '' });
    setPic3BForm({ nama_3b: '', nama_pic: '', wilayah: '', no_hp: '' });
    setDivisiForm({ nama_divisi: '', nama_pic: '', jam_masuk: '' });
    setSopForm({ divisi: '', judul: '', deskripsi: '', poin_penilaian: '' });
    setEvaluasiForm({ id_relawan: '', periode: '', skor_sop: 0, catatan: '' });
    setMinyakForm({ tanggal: getWIBDate(), jumlah_liter: '', harga_per_liter: '', pengeluaran: '', pembeli: '', keterangan: '' });
  };

  const handleMgmtSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    let collectionName = '';
    let formData: any = {};
    let prefix = '';
    let currentList: any[] = [];
    
    if (activeMgmtSubTab === 'pic_relawan') {
      if (!picRelawanForm.nama_pic || !picRelawanForm.no_hp || !picRelawanForm.divisi) {
        toast.error('Harap isi semua kolom');
        return;
      }
      collectionName = 'pic_relawan';
      formData = { ...picRelawanForm };
      prefix = 'PR';
      currentList = picRelawanList;
    } else if (activeMgmtSubTab === 'relawan_sppg') {
      if (!relawanSPPGForm.nama_relawan || !relawanSPPGForm.divisi || !relawanSPPGForm.no_hp) {
        toast.error('Harap isi semua kolom');
        return;
      }
      collectionName = 'relawan_sppg';
      formData = { ...relawanSPPGForm };
      prefix = 'RL';
      currentList = relawanSPPGList;
    } else if (activeMgmtSubTab === 'pic_sekolah') {
      if (!picSekolahForm.nama_sekolah || !picSekolahForm.nama_pic || !picSekolahForm.no_hp || !picSekolahForm.alamat) {
        toast.error('Harap isi semua kolom');
        return;
      }
      collectionName = 'pic_sekolah_data';
      formData = { ...picSekolahForm };
      prefix = 'PS';
      currentList = picSekolahList;
    } else if (activeMgmtSubTab === 'pic_3b') {
      if (!pic3BForm.nama_3b || !pic3BForm.nama_pic || !pic3BForm.wilayah || !pic3BForm.no_hp) {
        toast.error('Harap isi semua kolom');
        return;
      }
      collectionName = 'pic_3b_data';
      formData = { ...pic3BForm };
      prefix = 'PK';
      currentList = pic3BList;
    } else if (activeMgmtSubTab === 'divisi') {
      if (!divisiForm.nama_divisi || !divisiForm.nama_pic) {
        toast.error('Harap isi semua kolom');
        return;
      }
      collectionName = 'divisi';
      formData = { ...divisiForm };
      prefix = 'DV';
      currentList = divisiList;
    } else if (activeMgmtSubTab === 'sop') {
      if (!sopForm.divisi || !sopForm.judul || !sopForm.poin_penilaian) {
        toast.error('Harap isi semua kolom wajib');
        return;
      }
      collectionName = 'sop';
      formData = { 
        ...sopForm, 
        poin_penilaian: sopForm.poin_penilaian.split('\n').map(p => p.trim()).filter(p => p !== '') 
      };
      prefix = 'SOP';
      currentList = sopList;
    } else if (activeMgmtSubTab === 'evaluasi') {
      if (!evaluasiForm.id_relawan || !evaluasiForm.periode) {
        toast.error('Harap isi relawan dan periode');
        return;
      }
      collectionName = 'evaluasi_kinerja';
      
      const relawan = relawanSPPGList.find(r => r.id === evaluasiForm.id_relawan);
      if (!relawan) return;

      const relawanAbsensi = absensiMasukList.filter(a => a.id_relawan === relawan.id);
      const totalHadir = relawanAbsensi.filter(a => a.status === 'hadir').length;
      const totalTerlambat = relawanAbsensi.filter(a => a.status === 'terlambat').length;
      const totalAlpha = relawanAbsensi.filter(a => a.status === 'alpha').length;
      
      const scoreKehadiran = relawanAbsensi.length > 0 
        ? ((totalHadir * 100) + (totalTerlambat * 70)) / (totalHadir + totalTerlambat + totalAlpha)
        : 0;

      formData = { 
        ...evaluasiForm,
        nama_relawan: relawan.nama_relawan,
        divisi: relawan.divisi,
        skor_kehadiran: Math.round(scoreKehadiran),
        skor_total: Math.round((scoreKehadiran + evaluasiForm.skor_sop) / 2),
        penilai_uid: auth.currentUser?.uid
      };
      prefix = 'EV';
      currentList = evaluasiList;
    } else if (activeMgmtSubTab === 'minyak') {
      if (!minyakForm.tanggal || !minyakForm.jumlah_liter || !minyakForm.harga_per_liter || !minyakForm.pembeli) {
        toast.error('Harap isi kolom wajib');
        return;
      }
      collectionName = 'penjualan_minyak';
      formData = { 
        ...minyakForm,
        jumlah_liter: parseFloat(minyakForm.jumlah_liter) || 0,
        harga_per_liter: parseInt(minyakForm.harga_per_liter) || 0,
        pengeluaran: parseInt(minyakForm.pengeluaran) || 0
      };
      prefix = 'OIL';
      currentList = minyakList;
    }

    if (activeMgmtSubTab === 'pic_relawan' || activeMgmtSubTab === 'relawan_sppg' || activeMgmtSubTab === 'pic_sekolah' || activeMgmtSubTab === 'pic_kader') {
      const phone = formData.no_hp?.replace(/\s/g, '') || '';
      if (phone && !/^\+?[0-9]{9,15}$/.test(phone)) {
        toast.error('Nomor telepon tidak valid (9-15 digit angka)');
        return;
      }
    }

    setIsSubmittingMgmt(true);
    try {
      if (editingMgmtId) {
        await updateDoc(doc(db, collectionName, editingMgmtId), {
          ...formData,
          updated_at: serverTimestamp()
        });
        toast.success('Data berhasil diperbarui');
      } else {
        const newId = generateAutoId(prefix, currentList);
        await setDoc(doc(db, collectionName, newId), {
          ...formData,
          id: newId,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp()
        });
        toast.success('Data berhasil disimpan');
      }
      handleMgmtReset();
    } catch (error) {
      console.error(`[Firestore WRITE Error] ${collectionName}:`, error);
      toast.error('Gagal menyimpan data');
      handleFirestoreError(error, OperationType.WRITE, collectionName);
    } finally {
      setIsSubmittingMgmt(false);
    }
  };

  const handleMgmtEdit = (item: any) => {
    setEditingMgmtId(item.id);
    if (activeMgmtSubTab === 'pic_relawan') {
      setPicRelawanForm({ nama_pic: item.nama_pic || '', no_hp: item.no_hp || '', divisi: item.divisi || '' });
    } else if (activeMgmtSubTab === 'relawan_sppg') {
      setRelawanSPPGForm({ 
        nama_relawan: item.nama_relawan || '', 
        divisi: item.divisi || item.devisi || '', 
        no_hp: item.no_hp || '', 
        status: item.status || 'aktif',
        jenis_kelamin: item.jenis_kelamin || 'L',
        jabatan: item.jabatan || 'Relawan'
      });
    } else if (activeMgmtSubTab === 'pic_sekolah') {
      setPicSekolahForm({ nama_sekolah: item.nama_sekolah || '', nama_pic: item.nama_pic || '', no_hp: item.no_hp || '', alamat: item.alamat || '' });
    } else if (activeMgmtSubTab === 'pic_kader') {
      setPic3BForm({ nama_3b: item.nama_3b || '', nama_pic: item.nama_pic || '', wilayah: item.wilayah || item.divisi || '', no_hp: item.no_hp || '' });
    } else if (activeMgmtSubTab === 'divisi') {
      setDivisiForm({ nama_divisi: item.nama_divisi || '', nama_pic: item.nama_pic || '', jam_masuk: item.jam_masuk || '' });
    } else if (activeMgmtSubTab === 'sop') {
      setSopForm({ 
        divisi: item.divisi || '', 
        judul: item.judul || '', 
        deskripsi: item.deskripsi || '', 
        poin_penilaian: Array.isArray(item.poin_penilaian) ? item.poin_penilaian.join('\n') : '' 
      });
    } else if (activeMgmtSubTab === 'evaluasi') {
      setEvaluasiForm({ 
        id_relawan: item.id_relawan || '', 
        periode: item.periode || '', 
        skor_sop: item.skor_sop || 0, 
        catatan: item.catatan || '' 
      });
    } else if (activeMgmtSubTab === 'minyak') {
      setMinyakForm({
        tanggal: item.tanggal || getWIBDate(),
        jumlah_liter: item.jumlah_liter?.toString() || '',
        harga_per_liter: item.harga_per_liter?.toString() || '',
        pengeluaran: item.pengeluaran?.toString() || '',
        pembeli: item.pembeli || '',
        keterangan: item.keterangan || ''
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleMgmtDelete = async (id: string, name: string) => {
    if (!window.confirm(`Apakah Anda yakin ingin menghapus "${name}"? Tindakan ini tidak dapat dibatalkan.`)) return;
    
    let collectionName = '';
    if (activeMgmtSubTab === 'pic_relawan') collectionName = 'pic_relawan';
    else if (activeMgmtSubTab === 'relawan_sppg') collectionName = 'relawan_sppg';
    else if (activeMgmtSubTab === 'pic_sekolah') collectionName = 'pic_sekolah_data';
    else if (activeMgmtSubTab === 'pic_kader') collectionName = 'pic_kader_data';
    else if (activeMgmtSubTab === 'divisi') collectionName = 'divisi';
    else if (activeMgmtSubTab === 'sop') collectionName = 'sop';
    else if (activeMgmtSubTab === 'evaluasi') collectionName = 'evaluasi_kinerja';

    try {
      await deleteDoc(doc(db, collectionName, id));
      toast.success('Data berhasil dihapus');
    } catch (error) {
      console.error(`[Firestore DELETE Error] ${collectionName}:`, error);
      toast.error('Gagal menghapus data');
      handleFirestoreError(error, OperationType.DELETE, collectionName);
    }
  };

  // Absensi Functions
  const inputAbsensiMasuk = async (relawan: RelawanSPPG, status: 'hadir' | 'terlambat' | 'alpha' | 'izin', keterangan: string = '', pelanggaran: string = '', customTime?: string, isBulk: boolean = false) => {
    if (customTime && !/^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(customTime)) {
      toast.error('Format jam tidak valid (HH:mm)');
      return;
    }
    if (!auth.currentUser) return;
    
    const today = getWIBDate();
    const existing = absensiMasukList.find(a => a.id_relawan === relawan.id && a.tanggal === today);
    
    if (existing) {
      toast.error('Relawan ini sudah diabsen hari ini');
      return;
    }

    setIsSubmittingAbsensi(true);
    try {
      const now = getWIBNow();
      if (customTime) {
        const [h, m] = customTime.split(':').map(Number);
        now.setHours(h, m, 0, 0);
      }

      const divData = divisiList.find(d => d.nama_divisi === relawan.divisi);
      
      let jamMasukStandard = getWIBNow();
      jamMasukStandard.setHours(7, 0, 0, 0); // Default

      if (divData && divData.jam_masuk) {
        const shifts = divData.jam_masuk.split(',').map(s => s.trim());
        if (shifts.length > 0) {
          // Find the best shift: the one closest to current time
          // If multiple shifts, we pick the one that is closest to 'now'
          let bestShift = shifts[0];
          let minDiff = Infinity;
          
          shifts.forEach(s => {
            const [h, m] = s.split(':').map(Number);
            const shiftDate = getWIBNow();
            shiftDate.setHours(h, m, 0, 0);
            
            // Handle shifts around midnight (e.g. 24:00 or 00:00)
            // If shift is 00:00 and it's currently 23:00, it might be for the next day or today
            // But usually, we just compare the absolute difference in minutes
            const diff = Math.abs(now.getTime() - shiftDate.getTime());
            if (diff < minDiff) {
              minDiff = diff;
              bestShift = s;
            }
          });
          
          const [h, m] = bestShift.split(':').map(Number);
          jamMasukStandard.setHours(h, m, 0, 0);
        }
      }

      const toleransi = new Date(jamMasukStandard.getTime() + 15 * 60000); // 15 minutes tolerance

      let finalStatus = status;
      let keterlambatan = 0;

      if ((status === 'hadir' && now > toleransi) || status === 'terlambat') {
        finalStatus = 'terlambat';
        keterlambatan = Math.floor((now.getTime() - jamMasukStandard.getTime()) / (1000 * 60));
        if (keterlambatan < 0) keterlambatan = 0;
      }

      // Check for strict violations to trigger notifications
      const isSeverelyLate = keterlambatan > 15;
      const hasSopViolation = Boolean(pelanggaran);

      const newId = generateAutoId('ABS', absensiMasukList);
      const currentUserData = usersList.find(u => u.email.toLowerCase() === auth.currentUser?.email?.toLowerCase());
      
      await setDoc(doc(db, 'absensi_masuk', newId), {
        id: newId,
        tanggal: today,
        tanggal_masuk: today,
        id_relawan: relawan.id,
        nama_relawan: relawan.nama_relawan,
        divisi: relawan.divisi,
        nama_pic_input: currentUserData?.name || auth.currentUser.email,
        jam_masuk: serverTimestamp(),
        status: finalStatus,
        keterlambatan_menit: keterlambatan,
        keterangan: keterangan,
        pelanggaran_sop: pelanggaran,
        created_at: serverTimestamp()
      });
      
      if (finalStatus !== 'terlambat') {
        toast.success(`Absensi ${relawan.nama_relawan} berhasil disimpan sebagai ${finalStatus}`);
      } else {
        toast.success(`Absensi ${relawan.nama_relawan} berhasil disimpan sebagai Terlambat (${keterlambatan} menit)`);
      }

      // Trigger severity notifications
      if (isSeverelyLate && hasSopViolation) {
        toast.error(`Peringatan: ${relawan.nama_relawan} terlambat parah (${keterlambatan} menit) dan MELANGGAR SOP!`, { duration: 8000 });
      } else if (isSeverelyLate) {
        toast.warning(`Perhatian: ${relawan.nama_relawan} terlambat >15 menit (${keterlambatan} menit).`, { duration: 6000 });
      } else if (hasSopViolation) {
        toast.error(`Peringatan: ${relawan.nama_relawan} memiliki pelanggaran SOP!`, { duration: 6000 });
      }

      // Share to WhatsApp
      const jamStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
      const waText = `*NOTIFIKASI ABSENSI MASUK SPPG*\n\n` +
                     `Nama: *${relawan.nama_relawan}*\n` +
                     `Divisi: *${relawan.divisi}*\n` +
                     `Tanggal: ${today}\n` +
                     `Jam: ${jamStr}\n` +
                     `Status: *${finalStatus.toUpperCase()}*\n` +
                     (keterlambatan > 0 ? `Keterlambatan: ${keterlambatan} menit\n` : '') +
                     (pelanggaran ? `Pelanggaran SOP: ${pelanggaran}\n` : '') +
                     (keterangan ? `Keterangan: ${keterangan}\n` : '') +
                     `\n_Sistem Absensi SPPG Purworejo 4_`;
      
      const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
      
      if (!isBulk) {
        window.open(waUrl, '_blank');
        toast.info('Meluncur ke WhatsApp...');
      }
    } catch (error) {
      console.error('[Firestore WRITE Error] absensi_masuk:', error);
      toast.error('Gagal menyimpan absensi');
      handleFirestoreError(error, OperationType.WRITE, 'absensi_masuk');
    } finally {
      setIsSubmittingAbsensi(false);
    }
  };

  const bulkInputAbsensiMasuk = (status: 'hadir' | 'terlambat' | 'alpha' | 'izin') => {
    if (!auth.currentUser) return;
    
    const today = getWIBDate();
    let filteredRelawan = relawanSPPGList.filter(r => 
      r.status === 'aktif' && 
      (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk) &&
      !absensiMasukList.some(a => a.id_relawan === r.id && a.tanggal === today)
    );

    // If there are specific selections, use them
    if (selectedRelawanIds.length > 0) {
      filteredRelawan = filteredRelawan.filter(r => selectedRelawanIds.includes(r.id));
    }

    if (filteredRelawan.length === 0) {
      toast.info('Tidak ada relawan yang dipilih atau semua sudah diabsen');
      return;
    }

    setBulkPromptModal({ isOpen: true, status, type: 'masuk' });
  };

  const handleBulkPromptConfirm = async (value: string) => {
    const { status, type, waktu_sholat } = bulkPromptModal;
    setBulkPromptModal({ ...bulkPromptModal, isOpen: false });

    const today = getWIBDate();
    let filteredRelawan = relawanSPPGList.filter(r => 
      r.status === 'aktif' && 
      (type === 'masuk' ? (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk) : (!selectedDivisiSholat || r.divisi === selectedDivisiSholat)) &&
      (type === 'masuk' 
        ? !absensiMasukList.some(a => a.id_relawan === r.id && a.tanggal === today)
        : !absensiSholatList.some(a => a.id_relawan === r.id && a.tanggal === today && a.waktu_sholat === waktu_sholat)
      )
    );

    if (selectedRelawanIds.length > 0) {
      filteredRelawan = filteredRelawan.filter(r => selectedRelawanIds.includes(r.id));
    }

    setIsSubmittingAbsensi(true);
    let successCount = 0;
    
    try {
      if (type === 'masuk') {
        const bulkSop = (document.getElementById('bulk-sop-input') as HTMLInputElement)?.value || '';
        for (const relawan of filteredRelawan) {
          const individualSop = (document.getElementById(`sop-${relawan.id}`) as HTMLSelectElement)?.value || bulkSop;
          await inputAbsensiMasuk(relawan, status, status === 'izin' || status === 'alpha' ? value : '', individualSop, status === 'terlambat' ? value : undefined, true);
          successCount++;
        }
      } else {
        for (const relawan of filteredRelawan) {
          await inputAbsensiSholat(relawan, status as any, waktu_sholat, status === 'Berhalangan' ? value : '', true);
          successCount++;
        }
      }
      toast.success(`${successCount} absensi berhasil disimpan`);
      setSelectedRelawanIds([]);
    } catch (error) {
      toast.error('Beberapa absensi gagal disimpan');
    } finally {
      setIsSubmittingAbsensi(false);
    }
  };

  const shareAbsensiWhatsApp = () => {
    const today = selectedDate;
    const hadir = absensiMasukList.filter(a => a.tanggal === today && a.status === 'hadir' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const terlambat = absensiMasukList.filter(a => a.tanggal === today && a.status === 'terlambat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const alpha = absensiMasukList.filter(a => a.tanggal === today && a.status === 'alpha' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const izin = absensiMasukList.filter(a => a.tanggal === today && a.status === 'izin' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    
    const sopBreakdown = Object.entries(
      absensiMasukList
        .filter(a => a.tanggal === today && a.pelanggaran_sop && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap))
        .reduce((acc, curr) => {
          const sop = curr.pelanggaran_sop!;
          acc[sop] = (acc[sop] || 0) + 1;
          return acc;
        }, {} as Record<string, number>)
    )
    .sort((a, b) => b[1] - a[1])
    .map(([type, count]) => `- ${type}: ${count}`)
    .join('\n');

    const sholatBerjamaah = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Sholat Berjamaah' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const sholatSendiri = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Sholat Sendiri' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const tidakSholat = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Tidak Sholat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const berhalangan = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Berhalangan' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;

    // Detailed volunteer list
    const volunteerDetails = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap))
      .sort((a, b) => a.nama_relawan.localeCompare(b.nama_relawan))
      .map(r => {
        const absMasuk = absensiMasukList.find(a => a.id_relawan === r.id && a.tanggal === today);
        const absSholat = absensiSholatList.find(a => a.id_relawan === r.id && a.tanggal === today);
        const statusMasuk = absMasuk ? absMasuk.status.toUpperCase() : 'ALPHA';
        const statusSholat = absSholat ? absSholat.status_sholat : '-';
        return `- ${r.nama_relawan}: [Masuk: ${statusMasuk}] [Sholat: ${statusSholat}]`;
      })
      .join('\n');

    const text = `*REKAP ABSENSI HARIAN SPPG PURWOREJO 4*\n` +
                 `*YAYASAN AMANAH MULIA BERSERI*\n` +
                 `Tanggal: ${today}\n` +
                 `Divisi: ${selectedDivisiRekap || 'Semua Divisi'}\n\n` +
                 `*Daftar Relawan:*\n` +
                 volunteerDetails + `\n\n` +
                 `*Absensi Masuk:*\n` +
                 `Hadir: ${hadir}\n` +
                 `Terlambat: ${terlambat}\n` +
                 `Izin: ${izin}\n` +
                 `Alpha: ${alpha}\n` +
                 `Total: ${hadir + terlambat + izin + alpha}\n\n` +
                 `*Absensi Sholat:*\n` +
                 `Berjamaah: ${sholatBerjamaah}\n` +
                 `Sendiri: ${sholatSendiri}\n` +
                 `Tidak Sholat: ${tidakSholat}\n` +
                 `Berhalangan: ${berhalangan}\n\n` +
                 `*Analisis Pelanggaran SOP:*\n` +
                 (sopBreakdown || '- Tidak ada pelanggaran') +
                 `\n\n_Generated by Sistem Absensi SPPG PURWOREJO 4_`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const shareSholatWhatsApp = () => {
    const today = selectedDate;
    const sholatBerjamaah = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Sholat Berjamaah' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const sholatSendiri = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Sholat Sendiri' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const tidakSholat = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Tidak Sholat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
    const berhalangan = absensiSholatList.filter(a => a.tanggal === today && a.status_sholat === 'Berhalangan' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;

    const volunteerDetails = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap))
      .sort((a, b) => a.nama_relawan.localeCompare(b.nama_relawan))
      .map(r => {
        const absSholat = absensiSholatList.find(a => a.id_relawan === r.id && a.tanggal === today);
        return `- ${r.nama_relawan}: ${absSholat ? absSholat.status_sholat : 'BELUM ABSEN'}`;
      })
      .join('\n');

    const text = `*REKAP ABSENSI SHOLAT SPPG PURWOREJO 4*\n` +
                 `*YAYASAN AMANAH MULIA BERSERI*\n` +
                 `Tanggal: ${today}\n` +
                 `Divisi: ${selectedDivisiRekap || 'Semua Divisi'}\n\n` +
                 `*Ringkasan:*\n` +
                 `Berjamaah: ${sholatBerjamaah}\n` +
                 `Sendiri: ${sholatSendiri}\n` +
                 `Tidak Sholat: ${tidakSholat}\n` +
                 `Berhalangan: ${berhalangan}\n\n` +
                 `*Daftar Relawan:*\n` +
                 volunteerDetails + `\n\n` +
                 `_Generated by Sistem SPPG PURWOREJO 4_`;
    
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank');
  };

  const downloadSholatExcel = () => {
    const today = selectedDate;
    const data = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap))
      .map((r, index) => {
        const abs = absensiSholatList.find(a => a.id_relawan === r.id && a.tanggal === today);
        return {
          'No': index + 1,
          'Nama Relawan': r.nama_relawan,
          'Divisi': r.divisi,
          'JK': r.jenis_kelamin,
          'Status Sholat': abs ? abs.status_sholat : 'Belum Absen',
          'Waktu Input': abs?.waktu_input?.toDate ? abs.waktu_input.toDate().toLocaleString('id-ID') : '-',
          'PIC Input': abs?.nama_pic_input || '-',
          'Keterangan': abs?.keterangan || '-'
        };
      });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Absensi Sholat');
    
    // Add header info
    XLSX.utils.sheet_add_aoa(worksheet, [
      [`REKAP ABSENSI SHOLAT SPPG PURWOREJO 4 - ${today}`],
      [`Divisi: ${selectedDivisiRekap || 'Semua Divisi'}`],
      []
    ], { origin: 'A1' });
    
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    range.s.r = 3; 
    worksheet['!ref'] = XLSX.utils.encode_range(range);

    XLSX.writeFile(workbook, `Rekap_Sholat_${today}.xlsx`);
  };

  const downloadSholatPDF = async () => {
    const element = document.getElementById('rekap-sholat-content');
    if (!element) return;
    toast.info('Menyiapkan PDF Sholat...');
    try {
      const domtoimage = (await import('dom-to-image-more')).default;
      const dataUrl = await domtoimage.toPng(element, { bgcolor: '#ffffff' });
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(dataUrl);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`Rekap_Sholat_${selectedDate}.pdf`);
      toast.success('PDF Sholat berhasil diunduh');
    } catch (error) {
      toast.error('Gagal mengunduh PDF Sholat');
    }
  };

  const downloadAbsensiExcel = () => {
    const today = selectedDate;
    const data = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap))
      .map((r, index) => {
        const abs = absensiMasukList.find(a => a.id_relawan === r.id && a.tanggal === today);
        return {
          'No': index + 1,
          'Nama Relawan': r.nama_relawan,
          'Divisi': r.divisi,
          'Status Masuk': abs ? abs.status.toUpperCase() : 'ALPHA',
          'Jam Masuk': abs?.jam_masuk ? new Date(abs.jam_masuk.seconds * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-',
          'Terlambat (Menit)': abs?.keterlambatan_menit || 0,
          'Pelanggaran SOP': abs?.pelanggaran_sop || '-',
          'PIC Input': abs?.nama_pic_input || '-',
          'Keterangan': abs?.keterangan || '-'
        };
      });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Absensi');
    
    // Add header info
    XLSX.utils.sheet_add_aoa(worksheet, [
      [`REKAP ABSENSI HARIAN SPPG PURWOREJO 4 - ${today}`],
      [`Divisi: ${selectedDivisiRekap || 'Semua Divisi'}`],
      []
    ], { origin: 'A1' });
    
    // Shift data down to make room for headers
    const range = XLSX.utils.decode_range(worksheet['!ref'] || 'A1');
    range.s.r = 3; 
    worksheet['!ref'] = XLSX.utils.encode_range(range);

    XLSX.writeFile(workbook, `Rekap_Absensi_${today}.xlsx`);
  };

  const downloadAbsensiPDF = async () => {
    const element = document.getElementById('rekap-absensi-content');
    if (!element) {
      toast.error('Konten rekap tidak ditemukan');
      return;
    }
    
    toast.info('Sedang menyiapkan PDF...');
    try {
      const domtoimage = (await import('dom-to-image-more')).default;
      
      // Ensure element is visible and has a white background for capture
      const originalStyle = element.style.cssText;
      element.style.backgroundColor = '#ffffff';
      element.style.padding = '20px';
      element.style.width = '1200px'; // Fixed width for consistent capture
      
      const dataUrl = await domtoimage.toPng(element, {
        bgcolor: '#ffffff',
        quality: 1,
        width: 1200,
        style: {
          'color-scheme': 'light',
          'transform': 'scale(1)',
          'transform-origin': 'top left'
        }
      });

      // Restore original style
      element.style.cssText = originalStyle;

      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      
      const img = new Image();
      img.src = dataUrl;
      await new Promise((resolve) => {
        img.onload = resolve;
      });

      const imgWidth = pdfWidth - 20; // 10mm margin on each side
      const imgHeight = (img.height * imgWidth) / img.width;
      
      // Handle multi-page if height exceeds A4
      let heightLeft = imgHeight;
      let position = 10; // Start with 10mm top margin

      pdf.addImage(dataUrl, 'PNG', 10, position, imgWidth, imgHeight);
      heightLeft -= (pdfHeight - 20);

      while (heightLeft > 0) {
        position = heightLeft - imgHeight + 10;
        pdf.addPage();
        pdf.addImage(dataUrl, 'PNG', 10, position, imgWidth, imgHeight);
        heightLeft -= (pdfHeight - 20);
      }

      pdf.save(`Rekap_Absensi_${selectedDate}.pdf`);
      toast.success('PDF berhasil diunduh');
    } catch (error) {
      console.error('PDF Error:', error);
      toast.error('Gagal mengunduh PDF. Silakan coba lagi.');
    }
  };

  const inputAbsensiSholat = async (relawan: RelawanSPPG, status: 'Sholat Berjamaah' | 'Sholat Sendiri' | 'Tidak Sholat' | 'Berhalangan', waktuSholat: 'Subuh' | 'Dhuhur' | 'Ashar' | 'Maghrib' | 'Isya', keterangan: string = '', isBulk: boolean = false) => {
    if (!auth.currentUser) return;
    
    const today = getWIBDate();
    const existing = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === today && a.waktu_sholat === waktuSholat);
    
    if (existing) {
      toast.error(`Relawan ini sudah absen sholat ${waktuSholat} hari ini`);
      return;
    }

    if (relawan.jenis_kelamin === 'L' && status === 'Berhalangan') {
      toast.error('Status berhalangan hanya untuk wanita');
      return;
    }

    setIsSubmittingAbsensi(true);
    try {
      const newId = generateAutoId('SH', absensiSholatList);
      const currentUserData = usersList.find(u => u.email.toLowerCase() === auth.currentUser?.email?.toLowerCase());
      
      await setDoc(doc(db, 'absensi_sholat', newId), {
        id: newId,
        tanggal: today,
        id_relawan: relawan.id,
        nama_relawan: relawan.nama_relawan,
        divisi: relawan.divisi,
        jenis_kelamin: relawan.jenis_kelamin,
        waktu_sholat: waktuSholat,
        status_sholat: status,
        waktu_input: serverTimestamp(),
        nama_pic_input: currentUserData?.name || auth.currentUser.email,
        keterangan: keterangan,
        created_at: serverTimestamp()
      });
      
      toast.success(`Absensi sholat ${waktuSholat} ${relawan.nama_relawan} berhasil disimpan`);

      // Share to WhatsApp
      const now = getWIBNow();
      const jamStr = now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' });
      const waText = `*NOTIFIKASI ABSENSI SHOLAT SPPG*\n\n` +
                     `Nama: *${relawan.nama_relawan}*\n` +
                     `Divisi: *${relawan.divisi}*\n` +
                     `Waktu Sholat: *${waktuSholat}*\n` +
                     `Status: *${status}*\n` +
                     `Tanggal: ${today}\n` +
                     `Jam: ${jamStr}\n` +
                     (keterangan ? `Keterangan: ${keterangan}\n` : '') +
                     `\n_Sistem Absensi SPPG Purworejo 4_`;
      
      const waUrl = `https://wa.me/?text=${encodeURIComponent(waText)}`;
      
      if (!isBulk) {
        window.open(waUrl, '_blank');
        toast.info('Meluncur ke WhatsApp...');
      }
    } catch (error) {
      console.error('[Firestore WRITE Error] absensi_sholat:', error);
      toast.error('Gagal menyimpan absensi sholat');
      handleFirestoreError(error, OperationType.WRITE, 'absensi_sholat');
    } finally {
      setIsSubmittingAbsensi(false);
    }
  };

  const handleShareDistribution = async (item: Distribution) => {
    const shareData = {
      title: `Distribusi SPPG: ${item.sekolah}`,
      text: `Laporan Distribusi SPPG\n\n` +
            `Sekolah: ${item.sekolah}\n` +
            `Status: ${item.status.replace(/_/g, ' ')}\n` +
            `Porsi: ${(item.porsiKecil || 0) + (item.porsiBesar || 0)} porsi\n` +
            `PIC Sekolah: ${item.picSekolah || '-'}\n` +
            `PIC 3B: ${item.pic3B || '-'}\n` +
            `Waktu Update: ${item.updatedAt?.toDate ? item.updatedAt.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}\n\n` +
            `Dipantau melalui Sistem SPPG Purworejo 4`,
      url: window.location.href
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          toast.error('Gagal membagikan data');
        }
      }
    } else {
      // Fallback to clipboard
      try {
        await navigator.clipboard.writeText(`${shareData.text}\n\nLink: ${shareData.url}`);
        toast.success('Detail distribusi disalin ke clipboard');
      } catch (err) {
        toast.error('Gagal menyalin data');
      }
    }
  };

  const handleExportAbsensiMasukExcel = () => {
    const data = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk))
      .map((relawan, index) => {
        const absensi = absensiMasukList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
        return {
          No: index + 1,
          'Nama Relawan': relawan.nama_relawan,
          Divisi: relawan.divisi,
          'Jam Masuk': absensi?.jam_masuk ? new Date(absensi.jam_masuk.seconds * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-',
          Status: absensi?.status || 'alpha',
          Keterangan: absensi?.keterangan || '-',
        };
      });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Absensi Masuk');
    XLSX.writeFile(workbook, `Absensi_Masuk_${selectedDate}${selectedDivisiMasuk ? `_${selectedDivisiMasuk}` : ''}.xlsx`);
  };

  const handleExportAbsensiMasukPDF = () => {
    const doc = new jsPDF();
    doc.text(`Laporan Absensi Masuk - ${selectedDate}`, 14, 15);
    if (selectedDivisiMasuk) {
      doc.text(`Divisi: ${selectedDivisiMasuk}`, 14, 22);
    }

    const tableData = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk))
      .map((relawan, index) => {
        const absensi = absensiMasukList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
        return [
          index + 1,
          relawan.nama_relawan,
          relawan.divisi,
          absensi?.jam_masuk ? new Date(absensi.jam_masuk.seconds * 1000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-',
          absensi?.status || 'alpha',
          absensi?.keterangan || '-',
        ];
      });

    autoTable(doc, {
      startY: selectedDivisiMasuk ? 28 : 22,
      head: [['No', 'Nama Relawan', 'Divisi', 'Jam Masuk', 'Status', 'Keterangan']],
      body: tableData,
    });

    doc.save(`Absensi_Masuk_${selectedDate}${selectedDivisiMasuk ? `_${selectedDivisiMasuk}` : ''}.pdf`);
  };

  const handleExportAbsensiSholatExcel = () => {
    const data = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat))
      .map((relawan, index) => {
        const absensi = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
        return {
          No: index + 1,
          'Nama Relawan': relawan.nama_relawan,
          Divisi: relawan.divisi,
          'Jenis Kelamin': relawan.jenis_kelamin,
          Status: absensi?.status_sholat || '-',
          Keterangan: absensi?.keterangan || '-',
        };
      });

    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Absensi Sholat');
    XLSX.writeFile(workbook, `Absensi_Sholat_${selectedDate}${selectedDivisiSholat ? `_${selectedDivisiSholat}` : ''}.xlsx`);
  };

  const handleExportAbsensiSholatPDF = () => {
    const doc = new jsPDF();
    doc.text(`Laporan Absensi Sholat - ${selectedDate}`, 14, 15);
    if (selectedDivisiSholat) {
      doc.text(`Divisi: ${selectedDivisiSholat}`, 14, 22);
    }

    const tableData = relawanSPPGList
      .filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat))
      .map((relawan, index) => {
        const absensi = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
        return [
          index + 1,
          relawan.nama_relawan,
          relawan.divisi,
          relawan.jenis_kelamin,
          absensi?.status_sholat || '-',
          absensi?.keterangan || '-',
        ];
      });

    autoTable(doc, {
      startY: selectedDivisiSholat ? 28 : 22,
      head: [['No', 'Nama Relawan', 'Divisi', 'JK', 'Status', 'Keterangan']],
      body: tableData,
    });

    doc.save(`Absensi_Sholat_${selectedDate}${selectedDivisiSholat ? `_${selectedDivisiSholat}` : ''}.pdf`);
  };

  const handleDownloadTemplate = () => {
    let headers: string[] = [];
    let fileName = '';
    
    if (activeMgmtSubTab === 'pic_relawan') {
      headers = ['nama_pic', 'no_hp', 'divisi'];
      fileName = 'template_pic_relawan.csv';
    } else if (activeMgmtSubTab === 'relawan_sppg') {
      headers = ['nama_relawan', 'devisi', 'no_hp', 'status'];
      fileName = 'template_relawan_sppg.csv';
    } else if (activeMgmtSubTab === 'pic_sekolah') {
      headers = ['nama_sekolah', 'nama_pic', 'no_hp', 'alamat'];
      fileName = 'template_pic_sekolah.csv';
    } else if (activeMgmtSubTab === 'pic_kader') {
      headers = ['nama_kader', 'nama_pic', 'wilayah', 'no_hp'];
      fileName = 'template_pic_kader.csv';
    } else if (activeMgmtSubTab === 'divisi') {
      headers = ['nama_divisi', 'nama_pic', 'jam_masuk'];
      fileName = 'template_divisi.csv';
    } else if (activeMgmtSubTab === 'sop') {
      headers = ['divisi', 'judul', 'deskripsi', 'poin_penilaian'];
      fileName = 'template_sop.csv';
    }

    const csvContent = headers.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImportingCSV(true);
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: async (results) => {
        const data = results.data as any[];
        if (data.length === 0) {
          toast.error('File CSV kosong');
          setIsImportingCSV(false);
          return;
        }

        let collectionName = '';
        let prefix = '';
        let currentList: any[] = [];
        
        if (activeMgmtSubTab === 'pic_relawan') {
          collectionName = 'pic_relawan';
          prefix = 'PR';
          currentList = picRelawanList;
        } else if (activeMgmtSubTab === 'relawan_sppg') {
          collectionName = 'relawan_sppg';
          prefix = 'RL';
          currentList = relawanSPPGList;
        } else if (activeMgmtSubTab === 'pic_sekolah') {
          collectionName = 'pic_sekolah_data';
          prefix = 'PS';
          currentList = picSekolahList;
        } else if (activeMgmtSubTab === 'pic_kader') {
          collectionName = 'pic_kader_data';
          prefix = 'PK';
          currentList = picKaderList;
        } else if (activeMgmtSubTab === 'divisi') {
          collectionName = 'divisi';
          prefix = 'DV';
          currentList = divisiList;
        } else if (activeMgmtSubTab === 'sop') {
          collectionName = 'sop';
          prefix = 'SOP';
          currentList = sopList;
        }

        let successCount = 0;
        let errorCount = 0;
        let tempIdList = [...currentList];

        for (const row of data) {
          try {
            const newId = generateAutoId(prefix, tempIdList);
            const docData: any = {
              ...row,
              id: newId,
              created_at: serverTimestamp(),
              updated_at: serverTimestamp()
            };

            // Post-process specific fields
            if (activeMgmtSubTab === 'sop' && typeof row.poin_penilaian === 'string') {
              // Split by semicolon, newline, or pipe
              docData.poin_penilaian = row.poin_penilaian.split(/[;\n|]/).map((p: string) => p.trim()).filter((p: string) => p !== '');
            }

            await setDoc(doc(db, collectionName, newId), docData);
            tempIdList.push({ id: newId });
            successCount++;
          } catch (err) {
            console.error('Error importing row:', row, err);
            errorCount++;
          }
        }

        toast.success(`Berhasil mengimpor ${successCount} data. ${errorCount > 0 ? `Gagal: ${errorCount}` : ''}`);
        setIsImportingCSV(false);
        if (csvInputRef.current) csvInputRef.current.value = '';
      },
      error: (error) => {
        console.error('CSV Parse Error:', error);
        toast.error('Gagal membaca file CSV');
        setIsImportingCSV(false);
      }
    });
  };

  const handleSaveSettings = async () => {
    setIsSavingSettings(true);
    try {
      await setDoc(doc(db, 'settings', 'pemorsian_time'), {
        startTime: pemorsianStartTime,
        endTime: pemorsianEndTime,
        distribusiWhatsApp: distribusiWhatsApp,
        kepalaSppgWhatsApp: kepalaSppgWhatsApp,
        operationalDays: operationalDays,
        fridayBonusPIC: incentiveConfig.fridayBonusPIC,
        fridayBonusRelawan: incentiveConfig.fridayBonusRelawan,
        updatedAt: serverTimestamp()
      }, { merge: true });
      toast.success('Pengaturan waktu berhasil disimpan.');
    } catch (error) {
      console.error('[Firestore UPDATE Error] settings:', error);
      handleFirestoreError(error, OperationType.UPDATE, 'settings/pemorsian_time');
      toast.error('Gagal menyimpan pengaturan.');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const handlePemorsianSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Time validation
    const now = new Date();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();
    const currentTimeStr = `${currentHours.toString().padStart(2, '0')}:${currentMinutes.toString().padStart(2, '0')}`;
    
    if (currentTimeStr < pemorsianStartTime || currentTimeStr > pemorsianEndTime) {
      setPemorsianError(`Input pemorsian hanya diizinkan antara jam ${pemorsianStartTime} hingga ${pemorsianEndTime}.`);
      return;
    }

    if (!cekUlang) {
      setPemorsianError('Harap centang konfirmasi cek ulang sebelum menyimpan.');
      return;
    }

    const trimmedSekolah = sekolah.trim();
    if (trimmedSekolah.length < 3 || trimmedSekolah.length > 100) {
      setPemorsianError('Nama sekolah harus antara 3 hingga 100 karakter.');
      return;
    }

    const parsedKecil = parseInt(porsiKecil) || 0;
    const parsedBesar = parseInt(porsiBesar) || 0;
    const parsedAlergiKecil = parseInt(alergiKecil) || 0;
    const parsedAlergiBesar = parseInt(alergiBesar) || 0;

    // Total foodtray remains the same, allergy is just a subset
    const finalPorsiKecil = parsedKecil;
    const finalPorsiBesar = parsedBesar;

    if (isNaN(parsedKecil) || parsedKecil < 0 || parsedKecil > 10000 || isNaN(parsedBesar) || parsedBesar < 0 || parsedBesar > 10000) {
      setPemorsianError('Jumlah porsi harus berupa angka antara 0 hingga 10.000.');
      return;
    }

    if (parsedAlergiKecil > parsedKecil || parsedAlergiBesar > parsedBesar) {
      setPemorsianError('Jumlah porsi alergi tidak boleh melebihi jumlah total porsi.');
      return;
    }

    const trimmedPicSekolah = picSekolah.trim();
    if (trimmedPicSekolah.length < 3 || trimmedPicSekolah.length > 50) {
      setPemorsianError('Nama PIC Sekolah harus antara 3 hingga 50 karakter.');
      return;
    }

    const trimmedPic3B = pic3B.trim();
    if (trimmedPic3B.length < 3 || trimmedPic3B.length > 50) {
      setPemorsianError('Nama PIC 3B harus antara 3 hingga 50 karakter.');
      return;
    }

    const trimmedPicPhone = picPhone.replace(/\s/g, '');
    if (trimmedPicPhone && !/^\+?[0-9]{9,15}$/.test(trimmedPicPhone)) {
      setPemorsianError('Nomor telepon tidak valid (harus 9-15 digit angka).');
      return;
    }

    setPemorsianError(null);
    if (!auth.currentUser) return;

    setIsSubmitting(true);
    setPemorsianStatus('idle');
    try {
      const docRef = await addDoc(collection(db, 'distributions'), {
        sekolah,
        tanggal: selectedDate,
        porsiKecil: finalPorsiKecil,
        porsiBesar: finalPorsiBesar,
        alergiKecil: parsedAlergiKecil,
        alergiBesar: parsedAlergiBesar,
        picSekolah,
        pic3B,
        picPhone,
        status: 'PEMORSIAN_SELESAI',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        authorUid: auth.currentUser.uid
      });
      console.log(`[Firestore CREATE] Successfully created distribution: ${docRef.id}`);
      setPemorsianStatus('success');
      setTimeout(() => setPemorsianStatus('idle'), 3000);
      setSekolah('');
      setPorsiKecil('');
      setPorsiBesar('');
      setAlergiKecil('0');
      setAlergiBesar('0');
      setPicSekolah('');
      setPic3B('');
      setPicPhone('');
      setCekUlang(false);
    } catch (error) {
      setPemorsianStatus('error');
      setTimeout(() => setPemorsianStatus('idle'), 3000);
      handleFirestoreError(error, OperationType.CREATE, 'distributions');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleProsesLoading = async (id: string, namaSekolah: string, estimasiKembali?: string, estimasiPengiriman?: string) => {
    try {
      await updateDoc(doc(db, 'distributions', id), {
        status: 'LOADING_SELESAI',
        estimasiKembali: estimasiKembali || null,
        estimasiPengiriman: estimasiPengiriman || null,
        waktuLoadingSelesai: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      console.log(`[Firestore UPDATE] Successfully updated loading status for distribution: ${id}`);
      toast.success(`Paket ${namaSekolah} berhasil dimasukkan ke mobil.`);

      // Send Push Notification
      try {
        await fetch('/api/notify-drivers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            sekolah: namaSekolah, 
            status: 'LOADING_SELESAI' 
          })
        });
      } catch (e) { console.error('FCM trigger failed', e); }
    } catch (error) {
      console.error('[Firestore UPDATE Error] distributions loading:', error);
      handleFirestoreError(error, OperationType.UPDATE, `distributions/${id}`);
    }
  };

  const handleProsesPengemasan = async (id: string, namaSekolah: string) => {
    try {
      const item = distributions.find(d => d.id === id);
      if (!item) return;

      await updateDoc(doc(db, 'distributions', id), {
        status: 'PENGEMASAN_SELESAI',
        updatedAt: serverTimestamp()
      });
      console.log(`[Firestore UPDATE] Successfully updated pengemasan status for distribution: ${id}`);
      toast.success(`Paket ${namaSekolah} selesai dikemas.`);

      // Send WhatsApp message
      const text = `*📦 NOTIFIKASI PENGEMASAN SELESAI*\n\n` +
                   `Sekolah: *${namaSekolah}*\n` +
                   `Status: Selesai Dikemas ✅\n` +
                   `Jumlah: ${item.porsiKecil} Porsi Kecil, ${item.porsiBesar} Porsi Besar\n` +
                   `Waktu: ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })}\n\n` +
                   `_Mohon segera diproses untuk tahap Loading ke Mobil._\n\n` +
                   `_Generated by Sistem SPPG_`;
      
      const waNumber = distribusiWhatsApp.replace(/\D/g, '');
      const waUrl = waNumber ? `https://wa.me/${waNumber.startsWith('0') ? '62' + waNumber.slice(1) : waNumber}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
      window.open(waUrl, '_blank');
    } catch (error) {
      console.error('[Firestore UPDATE Error] distributions pengemasan:', error);
      handleFirestoreError(error, OperationType.UPDATE, `distributions/${id}`);
    }
  };

  const handleDeleteDistribution = async (id: string, namaSekolah: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus data distribusi untuk ${namaSekolah}? Tindakan ini tidak dapat dibatalkan.`)) {
      try {
        await deleteDoc(doc(db, 'distributions', id));
        console.log(`[Firestore DELETE] Successfully deleted distribution: ${id}`);
        toast.success(`Data ${namaSekolah} berhasil dihapus.`);
      } catch (error) {
        console.error('[Firestore DELETE Error] distributions:', error);
        toast.error('Gagal menghapus data.');
        handleFirestoreError(error, OperationType.DELETE, `distributions/${id}`);
      }
    }
  };

  const handleKembalikanTertinggal = async (item: Distribution) => {
    const inputs = tertinggalInputs[item.id] || { kecil: '', besar: '' };
    const tambahKecil = parseInt(inputs.kecil) || 0;
    const tambahBesar = parseInt(inputs.besar) || 0;

    if (tambahKecil < 0 || tambahBesar < 0) {
      toast.error('Jumlah pengembalian tidak valid.');
      return;
    }
    if (tambahKecil === 0 && tambahBesar === 0) {
      toast.error('Masukkan jumlah tray yang dikembalikan.');
      return;
    }

    const currentReturKecil = item.returKecil || 0;
    const currentReturBesar = item.returBesar || 0;
    const newReturKecil = currentReturKecil + tambahKecil;
    const newReturBesar = currentReturBesar + tambahBesar;
    
    const maxKecilTertinggal = item.porsiKecil - currentReturKecil;
    const maxBesarTertinggal = item.porsiBesar - currentReturBesar;
    
    if (tambahKecil > maxKecilTertinggal || tambahBesar > maxBesarTertinggal) {
       if (!confirm(`Peringatan: Pengembalian (Kecil: ${tambahKecil}, Besar: ${tambahBesar}) melebihi jumlah yang tertinggal. Lanjutkan?`)) return;
    }

    setTertinggalStatus(prev => ({ ...prev, [item.id]: 'loading' }));
    try {
      await updateDoc(doc(db, 'distributions', item.id), {
        returKecil: newReturKecil,
        returBesar: newReturBesar,
        selisihKecil: newReturKecil - item.porsiKecil,
        selisihBesar: newReturBesar - item.porsiBesar,
        isTertinggal: newReturKecil < item.porsiKecil || newReturBesar < item.porsiBesar,
        updatedAt: serverTimestamp()
      });
      setTertinggalStatus(prev => ({ ...prev, [item.id]: 'success' }));
      setTimeout(() => setTertinggalStatus(prev => {
        const newState = { ...prev };
        delete newState[item.id];
        return newState;
      }), 3000);
      setTertinggalInputs(prev => {
        const newState = { ...prev };
        delete newState[item.id];
        return newState;
      });
      toast.success('Food tray tertinggal berhasil dikembalikan.');
    } catch (error) {
      setTertinggalStatus(prev => ({ ...prev, [item.id]: 'error' }));
      setTimeout(() => setTertinggalStatus(prev => {
        const newState = { ...prev };
        delete newState[item.id];
        return newState;
      }), 3000);
      handleFirestoreError(error, OperationType.UPDATE, `distributions/${item.id}`);
    }
  };

  const handleProsesSampaiLokasi = async (id: string, namaSekolah: string) => {
    try {
      await updateDoc(doc(db, 'distributions', id), {
        status: 'SAMPAI_LOKASI',
        waktuTiba: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      toast.success(`Paket ${namaSekolah} terkonfirmasi sampai di lokasi.`);

      // Send Push Notification
      try {
        await fetch('/api/notify-drivers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            sekolah: namaSekolah, 
            status: 'SAMPAI_LOKASI' 
          })
        });
      } catch (e) { console.error('FCM trigger failed', e); }
    } catch (error) {
      console.error('[Firestore UPDATE Error] distributions arrival:', error);
      handleFirestoreError(error, OperationType.UPDATE, `distributions/${id}`);
    }
  };

  const handleProsesRetur = async (item: Distribution) => {
    const inputs = returInputs[item.id] || { kecil: '', besar: '' };
    const retKecil = parseInt(inputs.kecil);
    const retBesar = parseInt(inputs.besar);

    if (isNaN(retKecil) || retKecil < 0 || retKecil > 10000 || isNaN(retBesar) || retBesar < 0 || retBesar > 10000) {
      toast.error('Jumlah food tray kembali harus berupa angka antara 0 hingga 10.000.');
      return;
    }

    if (retKecil > item.porsiKecil || retBesar > item.porsiBesar) {
      if (!confirm(`Peringatan: Jumlah retur melebihi porsi yang dikirim (Kecil: ${item.porsiKecil}, Besar: ${item.porsiBesar}). Lanjutkan?`)) {
        return;
      }
    }

    setReturStatus(prev => ({ ...prev, [item.id]: 'loading' }));
    try {
      await updateDoc(doc(db, 'distributions', item.id), {
        returKecil: retKecil,
        returBesar: retBesar,
        selisihKecil: retKecil - item.porsiKecil,
        selisihBesar: retBesar - item.porsiBesar,
        status: 'RETUR_SELESAI',
        isTertinggal: retKecil < item.porsiKecil || retBesar < item.porsiBesar,
        waktuReturSelesai: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
      console.log(`[Firestore UPDATE] Successfully updated retur status for distribution: ${item.id}`);
      setReturStatus(prev => ({ ...prev, [item.id]: 'success' }));
      setTimeout(() => setReturStatus(prev => {
        const newState = { ...prev };
        delete newState[item.id];
        return newState;
      }), 3000);
      toast.success(`Data retur ${item.sekolah} berhasil diproses.`);

      // Send Push Notification
      try {
        await fetch('/api/notify-drivers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ 
            sekolah: item.sekolah, 
            status: 'RETUR_SELESAI' 
          })
        });
      } catch (e) { console.error('FCM trigger failed', e); }
    } catch (error) {
      setReturStatus(prev => ({ ...prev, [item.id]: 'error' }));
      setTimeout(() => setReturStatus(prev => {
        const newState = { ...prev };
        delete newState[item.id];
        return newState;
      }), 3000);
      handleFirestoreError(error, OperationType.UPDATE, `distributions/${item.id}`);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedMessage = feedbackMessage.trim();
    if (!trimmedMessage || !auth.currentUser) return;
    
    if (trimmedMessage.length < 5 || trimmedMessage.length > 1000) {
      toast.error('Pesan saran dan masukan harus antara 5 hingga 1000 karakter.');
      return;
    }

    setIsSubmittingFeedback(true);
    try {
      await addDoc(collection(db, 'feedbacks'), {
        message: trimmedMessage,
        authorUid: auth.currentUser.uid,
        authorName: auth.currentUser.displayName || auth.currentUser.email,
        createdAt: serverTimestamp()
      });
      console.log(`[Firestore CREATE] Successfully created feedback`);
      toast.success('Saran dan masukan berhasil dikirim.');
      setFeedbackMessage('');
    } catch (error) {
      console.error('[Firestore CREATE Error] feedbacks:', error);
      handleFirestoreError(error, OperationType.CREATE, 'feedbacks');
    } finally {
      setIsSubmittingFeedback(false);
    }
  };

  const handleSignOut = () => {
    auth.signOut();
  };

  const handleSaveTemplate = async () => {
    if (!auth.currentUser || !templateName) return;
    const content = templateType === 'regular' ? regularMenuInput : allergyMenuInput;
    if (!content) {
      toast.error('Konten menu kosong.');
      return;
    }

    try {
      const docRef = await addDoc(collection(db, 'menuTemplates'), {
        name: templateName,
        content: content,
        type: templateType,
        createdAt: serverTimestamp(),
        authorUid: auth.currentUser.uid
      });
      console.log(`[Firestore CREATE] Successfully created menu template: ${docRef.id}`);
      toast.success('Template berhasil disimpan.');
      setShowTemplateModal(false);
      setTemplateName('');
    } catch (error) {
      console.error('[Firestore CREATE Error] menuTemplates:', error);
      handleFirestoreError(error, OperationType.CREATE, 'menuTemplates');
    }
  };

  const handleLoadTemplate = (template: MenuTemplate) => {
    if (template.type === 'regular') {
      setRegularMenuInput(template.content);
    } else {
      setAllergyMenuInput(template.content);
    }
    toast.info(`Template "${template.name}" dimuat.`);
    setShowManageTemplatesModal(false);
  };

  const handleUpdateTemplate = async () => {
    if (!editingTemplate || !editTemplateName.trim() || !editTemplateContent.trim()) {
      toast.error('Nama dan konten template tidak boleh kosong.');
      return;
    }

    try {
      await updateDoc(doc(db, 'menuTemplates', editingTemplate.id), {
        name: editTemplateName,
        content: editTemplateContent,
        updatedAt: serverTimestamp()
      });
      console.log(`[Firestore UPDATE] Successfully updated menu template: ${editingTemplate.id}`);
      toast.success('Template berhasil diperbarui.');
      setEditingTemplate(null);
    } catch (error) {
      console.error('[Firestore UPDATE Error] menuTemplates:', error);
      handleFirestoreError(error, OperationType.UPDATE, `menuTemplates/${editingTemplate.id}`);
    }
  };

  const handleDeleteTemplate = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus template "${name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      try {
        await deleteDoc(doc(db, 'menuTemplates', id));
        console.log(`[Firestore DELETE] Successfully deleted menu template: ${id}`);
        toast.success('Template berhasil dihapus.');
      } catch (error) {
        console.error('[Firestore DELETE Error] menuTemplates:', error);
        handleFirestoreError(error, OperationType.DELETE, `menuTemplates/${id}`);
      }
    }
  };

  const handlePrintQR = (item: Distribution) => {
    setQrToPrint(item);
    // Give a small timeout for the print area to render before printing
    setTimeout(() => {
      window.print();
      setQrToPrint(null);
    }, 100);
  };

  const handleShareItem = async (item: any) => {
    const text = `Detail Distribusi:
Sekolah: ${item.sekolah}
Status: ${item.status}
Porsi Kecil: ${item.porsiKecil}
Porsi Besar: ${item.porsiBesar}
Estimasi Tiba: ${item.estimasiPengiriman || '-'}
Update Terakhir: ${item.updatedAt?.toDate ? item.updatedAt.toDate().toLocaleString('id-ID') : '-'}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `Detail Distribusi ${item.sekolah}`,
          text: text,
        });
      } catch (err) {
        console.error('Error sharing:', err);
        navigator.clipboard.writeText(text);
        alert('Gagal membagikan, detail telah disalin ke clipboard.');
      }
    } else {
      navigator.clipboard.writeText(text);
      alert('Detail distribusi telah disalin ke clipboard.');
    }
  };

  const pemorsianDistributions = distributions;
  const siapDikemasList = distributions.filter(d => d.status === 'PEMORSIAN_SELESAI');
  const siapLoadingList = distributions.filter(d => d.status === 'PENGEMASAN_SELESAI');
  const pengirimanList = distributions.filter(d => d.status === 'LOADING_SELESAI');
  const returList = distributions.filter(d => d.status === 'RETUR_SELESAI');

  const totalKecilKirim = returList.reduce((sum, item) => sum + (item.porsiKecil || 0) - (item.alergiKecil || 0), 0);
  const totalKecilKembali = returList.reduce((sum, item) => sum + (item.returKecil || 0), 0);
  const totalSelisihKecil = returList.reduce((sum, item) => sum + (item.selisihKecil || 0), 0);

  const totalBesarKirim = returList.reduce((sum, item) => sum + (item.porsiBesar || 0) - (item.alergiBesar || 0), 0);
  const totalBesarKembali = returList.reduce((sum, item) => sum + (item.returBesar || 0), 0);
  const totalSelisihBesar = returList.reduce((sum, item) => sum + (item.selisihBesar || 0), 0);

  const handleDownloadPDF = async () => {
    if (!reportRef.current) return;
    try {
      const canvas = await html2canvas(reportRef.current, { 
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          // Robust fix for html2canvas oklch error: 
          // 1. Replace oklch in all style tags with a safe fallback
          const styleTags = clonedDoc.getElementsByTagName('style');
          for (let i = 0; i < styleTags.length; i++) {
            try {
              if (styleTags[i].innerHTML.includes('oklch')) {
                styleTags[i].innerHTML = styleTags[i].innerHTML.replace(/oklch\([^)]+\)/g, '#888888');
              }
            } catch (e) {}
          }

          // 2. Add our own override styles using standard hex colors
          const style = clonedDoc.createElement('style');
          style.innerHTML = `
            * { 
              color-scheme: light !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            /* Force all common Tailwind background and text colors to hex to avoid oklch */
            .bg-blue-600 { background-color: #2563eb !important; }
            .bg-blue-500 { background-color: #3b82f6 !important; }
            .bg-blue-50 { background-color: #eff6ff !important; }
            .bg-blue-100 { background-color: #dbeafe !important; }
            .bg-gray-50 { background-color: #f9fafb !important; }
            .bg-gray-100 { background-color: #f3f4f6 !important; }
            .bg-white { background-color: #ffffff !important; }
            .text-blue-900 { color: #1e3a8a !important; }
            .text-blue-800 { color: #1e40af !important; }
            .text-blue-700 { color: #1d4ed8 !important; }
            .text-blue-600 { color: #2563eb !important; }
            .text-blue-500 { color: #3b82f6 !important; }
            .text-white { color: #ffffff !important; }
            .text-gray-900 { color: #111827 !important; }
            .text-gray-800 { color: #1f2937 !important; }
            .text-gray-700 { color: #374151 !important; }
            .text-gray-600 { color: #4b5563 !important; }
            .text-gray-500 { color: #6b7280 !important; }
            .text-green-600 { color: #16a34a !important; }
            .text-red-600 { color: #dc2626 !important; }
            .border-blue-200 { border-color: #bfdbfe !important; }
            .border-blue-700 { border-color: #1d4ed8 !important; }
            .border-gray-200 { border-color: #e5e7eb !important; }
            .border-gray-100 { border-color: #f3f4f6 !important; }
            .border { border-style: solid !important; }
            
            /* Generic fallbacks for any remaining oklch */
            [class*="bg-"] { background-color: #ffffff; }
            [class*="text-"] { color: #000000; }
            
            /* Re-apply specific ones after generic fallbacks */
            .bg-blue-600 { background-color: #2563eb !important; }
            .text-white { color: #ffffff !important; }
            .text-blue-700 { color: #1d4ed8 !important; }
          `;
          clonedDoc.head.appendChild(style);
        }
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save('Laporan_Distribusi_SPPG_PURWOREJO_4.pdf');
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Gagal menghasilkan PDF. Error: ' + (error instanceof Error ? error.message : String(error)));
    }
  };

  const handleDownloadDailySummary = () => {
    if (returList.length === 0) {
      toast.error('Tidak ada data untuk diunduh.');
      return;
    }

    try {
      const doc = new jsPDF();
      const today = new Date().toLocaleDateString('id-ID', { dateStyle: 'long', timeZone: 'Asia/Jakarta' });
      
      // Header
      doc.setFontSize(20);
      doc.setTextColor(30, 58, 138); // blue-900
      doc.text('Ringkasan Harian Distribusi SPPG PURWOREJO 4', 105, 20, { align: 'center' });
      
      doc.setFontSize(12);
      doc.setTextColor(75, 85, 99); // gray-600
      doc.text('YAYASAN AMANAH MULIA BERSERI', 105, 26, { align: 'center' });
      doc.text(`Tanggal: ${today}`, 105, 32, { align: 'center' });
      
      doc.setDrawColor(209, 213, 219); // gray-300
      doc.line(20, 35, 190, 35);
      
      // Summary Table
      doc.setFontSize(14);
      doc.setTextColor(31, 41, 55); // gray-800
      doc.text('Total Keseluruhan (Semua Sekolah)', 20, 45);
      
      // Table Header
      doc.setFillColor(239, 246, 255); // blue-50
      doc.rect(20, 50, 170, 10, 'F');
      doc.setFontSize(11);
      doc.setTextColor(30, 58, 138); // blue-900
      doc.text('Jenis Tray', 25, 56);
      doc.text('Total Kirim', 75, 56, { align: 'center' });
      doc.text('Total Kembali', 125, 56, { align: 'center' });
      doc.text('Total Selisih', 175, 56, { align: 'center' });
      
      // Porsi Kecil
      doc.setTextColor(31, 41, 55); // gray-800
      doc.text('Porsi Kecil (Bersih)', 25, 66);
      doc.text(String(totalKecilKirim), 75, 66, { align: 'center' });
      doc.text(String(totalKecilKembali), 125, 66, { align: 'center' });
      doc.text(String(totalSelisihKecil), 175, 66, { align: 'center' });
      doc.line(20, 70, 190, 70);
      
      // Porsi Besar
      doc.text('Porsi Besar (Bersih)', 25, 76);
      doc.text(String(totalBesarKirim), 75, 76, { align: 'center' });
      doc.text(String(totalBesarKembali), 125, 76, { align: 'center' });
      doc.text(String(totalSelisihBesar), 175, 76, { align: 'center' });
      doc.line(20, 80, 190, 80);

      // Total Keseluruhan Row
      doc.setFont('helvetica', 'bold');
      doc.text('Total Bersih Keseluruhan', 25, 86);
      doc.text(String(totalKecilKirim + totalBesarKirim), 75, 86, { align: 'center' });
      doc.text(String(totalKecilKembali + totalBesarKembali), 125, 86, { align: 'center' });
      doc.text(String(totalSelisihKecil + totalSelisihBesar), 175, 86, { align: 'center' });
      doc.line(20, 90, 190, 90);
      doc.setFont('helvetica', 'normal');
      
      // Footer
      doc.setFontSize(10);
      doc.setTextColor(107, 114, 128); // gray-500
      doc.text(`Dicetak pada: ${new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`, 20, 100);
      doc.text('Sistem SPPG PURWOREJO 4', 190, 100, { align: 'right' });
      
      doc.save(`Ringkasan_Harian_${getWIBDate()}.pdf`);
      toast.success('Ringkasan harian berhasil diunduh!');
    } catch (error) {
      console.error('Error generating daily summary PDF:', error);
      toast.error('Gagal menghasilkan ringkasan harian.');
    }
  };

  const handleDownloadAllIndividualPDFs = () => {
    if (returList.length === 0) {
      toast.error('Tidak ada data untuk diunduh.');
      return;
    }

    try {
      returList.forEach((item) => {
        const doc = new jsPDF();
        
        // Header
        doc.setFontSize(18);
        doc.text('Laporan Distribusi & Retur Food Tray SPPG PURWOREJO 4', 14, 20);
        
        doc.setFontSize(10);
        doc.text('YAYASAN AMANAH MULIA BERSERI', 14, 25);
        
        doc.setFontSize(12);
        doc.text(`Sekolah: ${item.sekolah}`, 14, 32);
        doc.text(`Tanggal: ${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString('id-ID', { dateStyle: 'medium' }) : '-'}`, 14, 40);
        
        // Table Header
        doc.setFontSize(11);
        doc.text('Jenis Porsi', 14, 50);
        doc.text('Kirim', 70, 50);
        doc.text('Kembali', 110, 50);
        doc.text('Selisih', 150, 50);
        
        doc.line(14, 52, 190, 52);
        
        // Porsi Kecil
        doc.text('Porsi Kecil (Bersih)', 14, 60);
        doc.text(String(item.porsiKecil - (item.alergiKecil || 0)), 70, 60);
        doc.text(String(item.returKecil), 110, 60);
        doc.text(String(item.selisihKecil), 150, 60);
        
        // Porsi Besar
        doc.text('Porsi Besar (Bersih)', 14, 70);
        doc.text(String(item.porsiBesar - (item.alergiBesar || 0)), 70, 70);
        doc.text(String(item.returBesar), 110, 70);
        doc.text(String(item.selisihBesar), 150, 70);
        
        doc.line(14, 75, 190, 75);
        
        // Footer
        doc.setFontSize(10);
        doc.text('Dicetak secara otomatis oleh Sistem SPPG PURWOREJO 4', 14, 90);
        
        // Save
        doc.save(`Laporan_Retur_${item.sekolah.replace(/\s+/g, '_')}.pdf`);
      });
      
      toast.success(`${returList.length} file PDF berhasil diunduh!`);
    } catch (error) {
      console.error('Error generating individual PDFs:', error);
      toast.error('Gagal menghasilkan file PDF.');
    }
  };

  const handleShare = async () => {
    const text = `Laporan Distribusi SPPG PURWOREJO 4\n\nTotal Kirim: ${totalKecilKirim} Kecil, ${totalBesarKirim} Besar\nTotal Kembali: ${totalKecilKembali} Kecil, ${totalBesarKembali} Besar\nSelisih: ${totalSelisihKecil} Kecil, ${totalSelisihBesar} Besar`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Laporan Distribusi SPPG',
          text: text,
        });
      } catch (error) {
        console.error('Error sharing:', error);
      }
    } else {
      navigator.clipboard.writeText(text);
      toast.success('Laporan disalin ke clipboard!');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 font-sans">
      <OnboardingTour />
      {/* Header */}
      <header className="bg-blue-600 text-white p-4 shadow-md">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div>
              <div className="flex items-center gap-2">
                <div>
                  <h1 className="text-xl md:text-2xl font-black tracking-tighter">SPPG PURWOREJO 4</h1>
                  <p className="text-[10px] font-bold text-blue-200 uppercase tracking-widest opacity-80">YAYASAN AMANAH MULIA BERSERI</p>
                </div>
                <span className="hidden sm:flex items-center gap-1.5 bg-blue-800 text-blue-100 text-xs px-2 py-1 rounded-full font-medium border border-blue-700">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                  Live Sync
                </span>
              </div>
              <p className="text-blue-100 text-sm md:text-base">
                Sistem Alur Distribusi Food Tray & Makan Bergizi
                <span className="hidden md:inline"> &bull; {new Date().toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta' })}</span>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {auth.currentUser && (
              <div className="hidden md:flex items-center gap-2 bg-blue-700 px-3 py-1.5 rounded-full">
                {auth.currentUser.photoURL ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <NextImage src={auth.currentUser.photoURL || ''} alt="Profile" width={24} height={24} className="w-6 h-6 rounded-full" />
                ) : (
                  <User className="w-5 h-5 text-blue-200" />
                )}
                <span className="text-sm font-medium text-blue-50">{auth.currentUser.displayName || auth.currentUser.email}</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <button 
                onClick={requestNotificationPermission}
                className="flex items-center justify-center bg-blue-700 hover:bg-blue-800 p-2 rounded-md transition-colors"
                title="Aktifkan Notifikasi"
              >
                <Bell className="w-5 h-5" />
              </button>
              <button 
                onClick={handleSignOut}
                className="flex items-center gap-2 bg-blue-700 hover:bg-blue-800 px-3 py-2 rounded-md text-sm font-medium transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Keluar</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="bg-white shadow-sm sticky top-0 z-10">
        {isOffline && (
          <div className="bg-yellow-500 text-white text-center py-1 px-4 text-sm font-medium flex items-center justify-center gap-2">
            <Activity className="w-4 h-4" />
            Mode Offline: Perubahan akan disinkronkan saat koneksi kembali
          </div>
        )}
        <div className="max-w-4xl mx-auto flex overflow-x-auto">
          {/* 1. Monitoring & Stats */}
          {hasPermission('view_monitoring') && (
            <button
              id="tab-monitoring"
              onClick={() => setActiveTab('monitoring')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'monitoring' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Files className="w-5 h-5" />
              Monitoring
            </button>
          )}
          {hasPermission('view_analytics') && (
            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'analytics' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Activity className="w-5 h-5" />
              Analytics
            </button>
          )}
          {hasPermission('view_reporting') && (
            <button
              onClick={() => setActiveTab('reporting')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'reporting' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <FileText className="w-5 h-5" />
              Pelaporan
            </button>
          )}

          {/* 2. Operations & Inventory */}
          {hasPermission('manage_absensi') && (
            <button
              onClick={() => setActiveTab('absensi')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'absensi' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <CalendarCheck className="w-5 h-5" />
              Absensi
            </button>
          )}
          {hasPermission('manage_inventory') && (
            <button
              id="tab-inventory"
              onClick={() => setActiveTab('inventory')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'inventory' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Package className="w-5 h-5" />
              Inventory
            </button>
          )}
          {hasPermission('manage_loading') && (
            <button
              id="tab-loading"
              onClick={() => setActiveTab('loading')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'loading' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Truck className="w-5 h-5" />
              Loading
            </button>
          )}
          {hasPermission('manage_retur') && (
            <button
              onClick={() => setActiveTab('retur')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'retur' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <RotateCcw className="w-5 h-5" />
              Food Tray
            </button>
          )}
          {hasPermission('manage_pemorsian') && (
            <button
              id="tab-pemorsian"
              onClick={() => setActiveTab('pemorsian')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'pemorsian' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              Dapur
            </button>
          )}

          {/* 3. Finance & Master Data */}
          {(hasPermission('manage_akuntansi') || hasPermission('manage_payroll')) && (
            <button
              onClick={() => setActiveTab('akuntansi')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'akuntansi' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
              Keuangan
            </button>
          )}
          {hasPermission('manage_pic_relawan') && (
            <button
              onClick={() => setActiveTab('mgmt')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'mgmt' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <LayoutGrid className="w-5 h-5" />
              Manajemen
            </button>
          )}
          {hasPermission('manage_sekolah') && (
            <button
              onClick={() => setActiveTab('sekolah')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'sekolah' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Building2 className="w-5 h-5" />
              Sekolah
            </button>
          )}
          {hasPermission('manage_gizi') && (
            <button
              onClick={() => setActiveTab('gizi')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'gizi' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Users className="w-5 h-5" />
              Ahli Gizi
            </button>
          )}
          {hasPermission('manage_minyak') && (
            <button
              onClick={() => setActiveTab('minyak')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'minyak' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Package className="w-5 h-5" />
              Limbah Minyak
            </button>
          )}
          {hasPermission('manage_asisten') && (
            <button
              onClick={() => setActiveTab('asisten')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'asisten' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <ClipboardList className="w-5 h-5" />
              Asisten
            </button>
          )}

          {/* 4. System Settings */}
          {(hasPermission('manage_users') || hasPermission('manage_settings')) && (
            <button
              onClick={() => setActiveTab('users')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'users' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Users className="w-5 h-5" />
              Pengguna
            </button>
          )}
          {hasPermission('manage_roles') && (
            <button
              onClick={() => setActiveTab('roles')}
              className={`flex-1 flex items-center justify-center gap-2 py-4 px-2 text-sm md:text-base font-semibold border-b-4 transition-colors whitespace-nowrap ${
                activeTab === 'roles' ? 'border-blue-600 text-blue-600' : 'border-transparent text-gray-500 hover:text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Shield className="w-5 h-5" />
              Peran
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto p-4 md:p-6">
        {userRole === null ? (
          <div className="flex flex-col justify-center items-center py-20">
            <XCircle className="w-12 h-12 text-red-500 mb-4" />
            <h2 className="text-xl font-bold text-gray-800">Akses Ditolak</h2>
            <p className="text-gray-600 mt-2 text-center">Akun Anda belum memiliki peran yang ditetapkan.<br/>Silakan hubungi administrator.</p>
          </div>
        ) : loading ? (
          <div className="flex flex-col justify-center items-center py-32 rounded-xl bg-gray-50/50">
            <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
            <p className="text-gray-500 font-medium animate-pulse">Memuat data...</p>
          </div>
        ) : (
          <>
            {/* Global Date Selection */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-100">
              <div>
                <h2 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">📅 Tanggal Operasional</h2>
                <div className="flex items-center gap-3">
                  <Calendar className="w-5 h-5 text-blue-600" />
                  <input 
                    type="date" 
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="text-lg font-bold text-gray-800 focus:outline-none bg-transparent border-b-2 border-transparent hover:border-blue-400 transition-colors cursor-pointer"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex bg-gray-100 p-1 rounded-lg border border-gray-200">
                  <button 
                    onClick={() => {
                      const d = new Date(selectedDate);
                      d.setDate(d.getDate() - 1);
                      setSelectedDate(d.toISOString().split('T')[0]);
                    }}
                    className="p-1.5 hover:bg-white hover:shadow-sm rounded-md text-gray-600 transition-all"
                    title="Hari Sebelumnya"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => setSelectedDate(getWIBDate())}
                    className="px-3 py-1.5 hover:bg-white hover:shadow-sm rounded-md text-xs font-bold text-gray-700 transition-all"
                  >
                    Hari Ini
                  </button>
                  <button 
                    onClick={() => {
                      const d = new Date(selectedDate);
                      d.setDate(d.getDate() + 1);
                      setSelectedDate(d.toISOString().split('T')[0]);
                    }}
                    className="p-1.5 hover:bg-white hover:shadow-sm rounded-md text-gray-600 transition-all"
                    title="Hari Berikutnya"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
            {/* TAB: ANALYTICS */}
            {activeTab === 'analytics' && hasPermission('view_analytics') && (
              <div className="space-y-6">
                <h2 className="text-2xl font-bold text-gray-800">Dashboard Ringkasan Harian</h2>
                
                <RelawanAttendanceTable 
                  relawanSPPGList={relawanSPPGList}
                  absensiMasukList={absensiMasukList}
                  absensiSholatList={absensiSholatList}
                  selectedDate={selectedDate}
                  selectedDivisiRekap={selectedDivisiRekap}
                />

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4 gap-4">
                  <h2 className="text-xl font-bold text-gray-800">Monitoring Distribusi & Menu Hari Ini</h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                    <h3 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
                      <Files className="w-4 h-4" /> Menu Penerima Manfaat Biasa
                    </h3>
                    <div className="bg-white p-3 rounded-lg border border-blue-200 min-h-[80px]">
                      {currentMenu?.regularMenu ? (
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{currentMenu.regularMenu}</p>
                      ) : (
                        <p className="text-sm text-gray-400 italic">Menu belum diinput oleh Ahli Gizi.</p>
                      )}
                    </div>
                  </div>
                  <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                    <h3 className="text-sm font-bold text-red-900 mb-2 flex items-center gap-2">
                      <Users className="w-4 h-4" /> Menu Penerima Manfaat Alergi
                    </h3>
                    <div className="bg-white p-3 rounded-lg border border-red-200 min-h-[80px]">
                      {currentMenu?.allergyMenu ? (
                        <p className="text-sm text-gray-700 whitespace-pre-wrap">{currentMenu.allergyMenu}</p>
                      ) : (
                        <p className="text-sm text-gray-400 italic">Menu belum diinput oleh Ahli Gizi.</p>
                      )}
                    </div>
                  </div>
                </div>

                <MonitoringSummary 
                  distributions={distributions}
                  handleDownloadDailySummary={handleDownloadDailySummary}
                  setSelectedDetail={setSelectedDetail}
                />

                <div className="space-y-6">
                  <MetricsGrid 
                    distributions={distributions}
                    absensiMasukList={absensiMasukList}
                    relawanSPPGList={relawanSPPGList}
                    absensiSholatList={absensiSholatList}
                    inventoryItems={inventoryItems}
                    hasPermission={hasPermission}
                    calculateDailyIncentive={calculateDailyIncentive}
                  />
                  {(hasPermission('manage_payroll') || hasPermission('manage_akuntansi') || hasPermission('view_monitoring')) && (
                    <IncentiveEstimates 
                      distributions={distributions}
                      relawanSPPGList={relawanSPPGList}
                      calculateDailyIncentive={calculateDailyIncentive}
                    />
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <DistributionChart distributions={distributions} />
                  <PayrollEstimate 
                    relawanSPPGList={relawanSPPGList}
                    absensiMasukList={absensiMasukList}
                    payrollRates={payrollRates}
                  />
                </div>

                <DailyDistributionStatus distributions={distributions} />
              </div>
            )}
            
            {/* TAB: ASISTEN LAPANGAN */}
            {activeTab === 'asisten' && hasPermission('manage_asisten') && (
              <AsistenLapanganTab 
                currentMenu={currentMenu} 
                selectedDate={selectedDate}
              />
            )}
            
            {/* TAB: AHLI GIZI */}
            {activeTab === 'gizi' && hasPermission('manage_gizi') && (
              <div className="space-y-6">
                <DataAlergiTab />
                
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex justify-between items-center mb-6 border-b pb-2">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                      <Files className="w-6 h-6 text-blue-600" />
                      Input Menu Penerima Manfaat Biasa
                    </h2>
                    <div className="flex items-center gap-2">
                      {isAutoSaving && (
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Auto-saving...
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setTemplateType('regular');
                          setShowTemplateModal(true);
                        }}
                        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                      >
                        <Save className="w-3 h-3" /> Simpan Template
                      </button>
                      <button
                        onClick={() => {
                          setTemplateType('regular');
                          setShowManageTemplatesModal(true);
                        }}
                        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                      >
                        <BookOpen className="w-3 h-3" /> Kelola Template
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Menu Hari Ini ({new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })})</label>
                      <textarea
                        value={regularMenuInput}
                        onChange={(e) => setRegularMenuInput(e.target.value)}
                        maxLength={2000}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[150px]"
                        placeholder="Masukkan rincian menu biasa hari ini..."
                      />
                      <div className="mt-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Foto Menu Biasa (Maks 2)</label>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingRegular || regularMenuPhotos.length >= 2}
                          onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'regular')}
                          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        {isUploadingRegular && <p className="text-xs text-blue-600 mt-1">Mengunggah...</p>}
                        <div className="flex gap-2 mt-2">
                          {regularMenuPhotos.map((url, idx) => (
                            <div key={idx} className="relative">
                              <NextImage src={url} alt="Menu" width={80} height={80} className="w-20 h-20 object-cover rounded" />
                              <button
                                onClick={() => handleRemovePhoto(idx, 'regular')}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-sm"
                                title="Hapus foto"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleMenuSubmit('regular')}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <Save className="w-4 h-4" /> Simpan Menu Biasa
                        </button>
                      </div>
                      
                      {currentMenu?.regularAuthorName && (
                        <div className="text-right">
                          <p className="text-[10px] text-gray-500 uppercase font-bold">Terakhir Diperbarui</p>
                          <p className="text-xs text-gray-700">
                            {currentMenu.regularAuthorName} &bull; {currentMenu.updatedAt?.toDate ? currentMenu.updatedAt.toDate().toLocaleString('id-ID') : '-'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex justify-between items-center mb-6 border-b pb-2">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                      <Users className="w-6 h-6 text-blue-600" />
                      Input Menu Penerima Manfaat Alergi
                    </h2>
                    <div className="flex items-center gap-2">
                      {isAutoSaving && (
                        <span className="text-xs text-gray-400 flex items-center gap-1">
                          <Loader2 className="w-3 h-3 animate-spin" /> Auto-saving...
                        </span>
                      )}
                      <button
                        onClick={() => {
                          setTemplateType('allergy');
                          setShowTemplateModal(true);
                        }}
                        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                      >
                        <Save className="w-3 h-3" /> Simpan Template
                      </button>
                      <button
                        onClick={() => {
                          setTemplateType('allergy');
                          setShowManageTemplatesModal(true);
                        }}
                        className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-2 py-1 rounded flex items-center gap-1 transition-colors"
                      >
                        <BookOpen className="w-3 h-3" /> Kelola Template
                      </button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Menu Alergi Hari Ini ({new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })})</label>
                      <textarea
                        value={allergyMenuInput}
                        onChange={(e) => setAllergyMenuInput(e.target.value)}
                        maxLength={2000}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[150px]"
                        placeholder="Masukkan rincian menu alergi hari ini..."
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Catatan Khusus Alergi</label>
                      <textarea
                        value={allergyNotesInput}
                        onChange={(e) => setAllergyNotesInput(e.target.value)}
                        maxLength={1000}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none min-h-[100px]"
                        placeholder="Masukkan catatan khusus, alergen yang harus dihindari, atau instruksi persiapan..."
                      />
                      <div className="mt-2">
                        <label className="block text-sm font-medium text-gray-700 mb-1">Foto Menu Alergi (Maks 2)</label>
                        <input
                          type="file"
                          accept="image/*"
                          disabled={isUploadingAllergy || allergyMenuPhotos.length >= 2}
                          onChange={(e) => e.target.files?.[0] && handleImageUpload(e.target.files[0], 'allergy')}
                          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                        />
                        {isUploadingAllergy && <p className="text-xs text-blue-600 mt-1">Mengunggah...</p>}
                        <div className="flex gap-2 mt-2">
                          {allergyMenuPhotos.map((url, idx) => (
                            <div key={idx} className="relative">
                              <NextImage src={url} alt="Menu" width={80} height={80} className="w-20 h-20 object-cover rounded" />
                              <button
                                onClick={() => handleRemovePhoto(idx, 'allergy')}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-sm"
                                title="Hapus foto"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleMenuSubmit('allergy')}
                          className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2"
                        >
                          <Save className="w-4 h-4" /> Simpan Menu Alergi
                        </button>
                      </div>

                      {currentMenu?.allergyAuthorName && (
                        <div className="text-right">
                          <p className="text-[10px] text-gray-500 uppercase font-bold">Terakhir Diperbarui</p>
                          <p className="text-xs text-gray-700">
                            {currentMenu.allergyAuthorName} &bull; {currentMenu.updatedAt?.toDate ? currentMenu.updatedAt.toDate().toLocaleString('id-ID') : '-'}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 1: PEMORSIAN */}
            {activeTab === 'pemorsian' && hasPermission('manage_pemorsian') && (
              <PemorsianTab currentMenu={currentMenu} />
            )}

            {/* TAB 2: LOADING */}
            {activeTab === 'loading' && hasPermission('manage_loading') && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-800 mb-2">Tahap 2: Ceklist Loading ke Mobil</h2>
                      <p className="text-gray-600">Daftar paket yang siap di-loading oleh Tim Distribusi:</p>
                    </div>
                    {('Notification' in window && Notification.permission !== 'granted') && (
                      <button
                        onClick={requestNotificationPermission}
                        className="text-sm bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-2 px-4 rounded-lg transition-colors border border-blue-200 flex items-center gap-2"
                      >
                        <Bell className="w-4 h-4" /> Aktifkan Notifikasi
                      </button>
                    )}
                  </div>
                  
                  <div className="space-y-8">
                    {/* Section 1: Sedang Dikemas */}
                    <div>
                      <h3 className="text-lg font-bold text-gray-800 mb-4">📍 Sedang Dikemas / Siap Dikemas</h3>
                      {siapDikemasList.length === 0 ? (
                        <div className="text-center py-4 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                          <p className="text-gray-500 italic text-sm">Tidak ada yang menunggu dikemas.</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {siapDikemasList.map((item) => (
                            <div 
                              key={item.id} 
                              className="bg-gray-50 border border-gray-200 rounded-lg p-5 hover:border-blue-300 transition-colors cursor-pointer group"
                              onClick={() => setSelectedDetail(item)}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h3 className="text-lg font-bold text-blue-700 group-hover:text-blue-800 transition-colors">{item.sekolah}</h3>
                                  <p className="text-xs text-gray-500 mt-1">
                                    {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    onClick={() => setSelectedDetail(item)}
                                    className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                                    title="Detail Informasi"
                                  >
                                    <Info className="w-4 h-4" />
                                  </button>
                                  {hasPermission('delete_distribution') && (
                                    <button
                                      onClick={() => handleDeleteDistribution(item.id, item.sekolah)}
                                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                      title="Hapus Data (Tindakan ini permanen)"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                  <span className="bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                    Menunggu Packaging
                                  </span>
                                </div>
                              </div>
                              <p className="text-gray-700 mb-2">
                                Target Kirim: <span className="font-bold">{item.porsiKecil} Porsi Kecil</span> | <span className="font-bold">{item.porsiBesar} Porsi Besar</span>
                              </p>
                              {((item.alergiKecil ?? 0) > 0 || (item.alergiBesar ?? 0) > 0) && (
                                <p className="text-sm text-red-600 font-bold mb-4">
                                  Alergi: {item.alergiKecil || 0} Kecil | {item.alergiBesar || 0} Besar
                                </p>
                              )}
                              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-3">
                                <button
                                  onClick={() => handlePrintQR(item)}
                                  className="bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                                  title="Print Label QR"
                                >
                                  <Printer className="w-4 h-4" /> Print Label
                                </button>
                                <div className="flex-1">
                                  <button
                                    onClick={() => handleProsesPengemasan(item.id, item.sekolah)}
                                    className="w-full bg-orange-600 hover:bg-orange-700 text-white font-bold py-2 px-4 rounded-lg transition-colors flex justify-center items-center gap-2 shadow-sm"
                                  >
                                    <CheckCircle2 className="w-4 h-4" /> Tandai Selesai Dikemas
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    {/* Section 2: Siap di-Loading */}
                    <div>
                      <h3 className="text-lg font-bold text-gray-800 mb-4">🚛 Siap di-Loading ke Mobil</h3>
                      {siapLoadingList.length === 0 ? (
                        <div className="text-center py-4 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                          <p className="text-gray-500 italic text-sm">Tidak ada yang menunggu loading.</p>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {siapLoadingList.map((item) => (
                            <div 
                              key={item.id} 
                              className="bg-gray-50 border border-gray-200 rounded-lg p-5 hover:border-blue-300 transition-colors cursor-pointer group"
                              onClick={() => setSelectedDetail(item)}
                            >
                              <div className="flex justify-between items-start mb-3">
                                <div>
                                  <h3 className="text-lg font-bold text-blue-700 group-hover:text-blue-800 transition-colors">{item.sekolah}</h3>
                                  <p className="text-xs text-gray-500 mt-1">
                                    {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                                  </p>
                                </div>
                                <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                                  <button
                                    onClick={() => setSelectedDetail(item)}
                                    className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                                    title="Detail Informasi"
                                  >
                                    <Info className="w-4 h-4" />
                                  </button>
                                  {hasPermission('delete_distribution') && (
                                    <button
                                      onClick={() => handleDeleteDistribution(item.id, item.sekolah)}
                                      className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                      title="Hapus Data (Tindakan ini permanen)"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                  <span className="bg-green-500 text-white text-xs font-bold px-2 py-1 rounded-full">
                                    Siap di-Loading
                                  </span>
                                </div>
                              </div>
                              <p className="text-gray-700 mb-2">
                                Target Kirim: <span className="font-bold">{item.porsiKecil} Porsi Kecil</span> | <span className="font-bold">{item.porsiBesar} Porsi Besar</span>
                              </p>
                              {((item.alergiKecil ?? 0) > 0 || (item.alergiBesar ?? 0) > 0) && (
                                <p className="text-sm text-red-600 font-bold mb-4">
                                  Alergi: {item.alergiKecil || 0} Kecil | {item.alergiBesar || 0} Besar
                                </p>
                              )}
                              <div onClick={(e) => e.stopPropagation()} className="flex items-center gap-3">
                                <button
                                  onClick={() => handlePrintQR(item)}
                                  className="bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                                  title="Print Label QR"
                                >
                                  <Printer className="w-4 h-4" /> Print Label
                                </button>
                                <div className="flex-1">
                                  <LoadingAction item={item} onLoading={handleProsesLoading} />
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: RETUR */}
            {activeTab === 'retur' && hasPermission('manage_retur') && (
              <div className="space-y-8">
                {/* Input Retur */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-gray-800 mb-2">Tahap 3: Pengambilan Food Tray Kembali</h2>
                      <p className="text-gray-600">Hitung kembali tray kotor dan integrasikan dengan data awal:</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {('Notification' in window && Notification.permission !== 'granted') && (
                        <button
                          onClick={requestNotificationPermission}
                          className="text-sm bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold py-2 px-4 rounded-lg transition-colors border border-blue-200 flex items-center gap-2"
                        >
                          <Bell className="w-4 h-4" /> Aktifkan Notifikasi
                        </button>
                      )}
                      {pengirimanList.length > 0 && (
                        <button
                          onClick={() => setReturInputs({})}
                          className="text-sm bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold py-2 px-4 rounded-lg transition-colors border border-gray-300 whitespace-nowrap"
                        >
                          Clear Input Food Tray Kembali
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {/* Late Returns Warning Section */}
                  {pengirimanList.some(item => {
                    if (!item.updatedAt?.toDate) return false;
                    const diff = (new Date().getTime() - item.updatedAt.toDate().getTime()) / (1000 * 60);
                    return diff > 180;
                  }) && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3 animate-pulse">
                      <Bell className="w-5 h-5 text-red-600 mt-0.5" />
                      <div>
                        <h4 className="text-sm font-bold text-red-800">Peringatan Keterlambatan!</h4>
                        <p className="text-xs text-red-700">Beberapa distribusi telah melebihi batas waktu 3 jam dan belum kembali.</p>
                      </div>
                    </div>
                  )}
                  
                  {pengirimanList.length === 0 ? (
                    <div className="text-center py-8 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                      <p className="text-gray-500 italic">Tidak ada data menunggu food tray kembali.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {pengirimanList.map((item) => (
                        <div 
                          key={item.id} 
                          className="bg-gray-50 border border-gray-200 rounded-lg p-5 hover:border-blue-300 transition-colors cursor-pointer group"
                          onClick={() => setSelectedDetail(item)}
                        >
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h3 className="text-lg font-bold text-blue-700 group-hover:text-blue-800 transition-colors">{item.sekolah}</h3>
                              <p className="text-xs text-gray-500 mt-1">
                                {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : ''}
                              </p>
                            </div>
                            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                              <button
                                onClick={() => setSelectedDetail(item)}
                                className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-md transition-colors"
                                title="Detail Informasi"
                              >
                                <Info className="w-4 h-4" />
                              </button>
                              {hasPermission('delete_distribution') && (
                                <button
                                  onClick={() => handleDeleteDistribution(item.id, item.sekolah)}
                                  className="p-1.5 text-red-500 hover:bg-red-50 rounded-md transition-colors"
                                  title="Hapus Data (Tindakan ini permanen)"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                onClick={() => handleProsesSampaiLokasi(item.id, item.sekolah)}
                                className="p-1.5 text-green-600 hover:bg-green-50 rounded-md transition-colors"
                                title="Tiba di Lokasi"
                              >
                                <MapPin className="w-4 h-4" />
                              </button>
                              {item.updatedAt?.toDate && (new Date().getTime() - item.updatedAt.toDate().getTime()) / (1000 * 60) > 180 && (
                                <div className="flex items-center gap-2">
                                  <span className="bg-red-600 text-white text-xs font-bold px-2 py-1 rounded-full animate-bounce">
                                    TERLAMBAT
                                  </span>
                                  <button
                                    onClick={() => {
                                      notifyUser('Pengingat Manual! 🔔', `Segera ambil food tray dari ${item.sekolah}. Sudah terlambat!`);
                                      toast.info(`Pengingat untuk ${item.sekolah} telah dikirim.`);
                                    }}
                                    className="p-1.5 bg-red-100 text-red-600 hover:bg-red-200 rounded-md transition-colors"
                                    title="Kirim Pengingat Manual"
                                  >
                                    <Bell className="w-4 h-4" />
                                  </button>
                                </div>
                              )}
                              <span className="bg-blue-600 text-white text-xs font-bold px-2 py-1 rounded-full">
                                Terkirim
                              </span>
                            </div>
                          </div>
                          <p className="text-gray-700 mb-2 text-sm">
                            Data Awal Terkirim: <span className="font-semibold">{item.porsiKecil} Kecil</span> | <span className="font-semibold">{item.porsiBesar} Besar</span>
                          </p>
                          {item.estimasiKembali && (
                            <p className="text-blue-700 mb-4 text-sm font-medium flex items-center gap-1">
                              <RotateCcw className="w-3.5 h-3.5" /> Estimasi Kembali: {item.estimasiKembali}
                            </p>
                          )}
                          
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4" onClick={(e) => e.stopPropagation()}>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Tray Kecil Kembali:</label>
                              <input
                                type="number"
                                min="0"
                                max="10000"
                                value={returInputs[item.id]?.kecil || ''}
                                onChange={(e) => setReturInputs(prev => ({ ...prev, [item.id]: { ...prev[item.id], kecil: e.target.value.replace(/[^0-9]/g, '') } }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Jumlah..."
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Tray Besar Food Tray Kembali:</label>
                              <input
                                type="number"
                                min="0"
                                max="10000"
                                value={returInputs[item.id]?.besar || ''}
                                onChange={(e) => setReturInputs(prev => ({ ...prev, [item.id]: { ...prev[item.id], besar: e.target.value.replace(/[^0-9]/g, '') } }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                placeholder="Jumlah..."
                              />
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => handleProsesRetur(item)}
                              disabled={returStatus[item.id] === 'loading'}
                              className="w-full sm:w-auto bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-bold py-2 px-4 rounded-lg transition-colors flex justify-center items-center gap-2"
                            >
                              {returStatus[item.id] === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                              {returStatus[item.id] === 'loading' ? 'Memproses...' : 'Hitung & Integrasikan Data'}
                            </button>
                            {returStatus[item.id] === 'success' && (
                              <span className="text-green-600 font-medium flex items-center gap-1 text-sm animate-in fade-in slide-in-from-left-2">
                                <CheckCircle2 className="w-4 h-4" /> Berhasil!
                              </span>
                            )}
                            {returStatus[item.id] === 'error' && (
                              <span className="text-red-600 font-medium flex items-center gap-1 text-sm animate-in fade-in slide-in-from-left-2">
                                <XCircle className="w-4 h-4" /> Gagal!
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Laporan Akhir */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
                    <h2 className="text-xl font-bold text-gray-800">Rekapitulasi Global & Food Tray Kembali</h2>
                    <div className="flex flex-wrap gap-2">
                      <button onClick={handleShare} className="flex items-center gap-2 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors shadow-sm">
                        <Share2 className="w-4 h-4" /> Bagikan
                      </button>
                      <button onClick={handleDownloadPDF} className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
                        <Download className="w-4 h-4" /> Cetak PDF
                      </button>
                      <button onClick={handleDownloadDailySummary} className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
                        <Download className="w-4 h-4" /> Ringkasan Harian
                      </button>
                      <button onClick={handleDownloadAllIndividualPDFs} className="flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors shadow-sm">
                        <Files className="w-4 h-4" /> Cetak PDF (Terpisah)
                      </button>
                    </div>
                  </div>
                  
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
                    <div className="bg-gradient-to-br from-indigo-600 to-blue-700 px-4 py-2 rounded-xl shadow-md text-white flex items-center gap-3">
                      <Files className="w-5 h-5 opacity-80" />
                      <div>
                        <p className="text-[10px] font-bold uppercase opacity-70">Total Bersih Keseluruhan (Non-Alergi)</p>
                        <p className="text-xl font-black">{distributions.reduce((acc, d) => 
                          acc + 
                          (Number(d.porsiKecil) || 0) + 
                          (Number(d.porsiBesar) || 0) + 
                          (Number(d.tendikKecil) || 0) + 
                          (Number(d.tendikBesar) || 0) + 
                          (Number(d.balita) || 0) + 
                          (Number(d.bumil) || 0) + 
                          (Number(d.busui) || 0) + 
                          (Number(d.kader) || 0) - 
                          ((Number(d.alergiKecil) || 0) + (Number(d.alergiBesar) || 0)), 0).toLocaleString('id-ID')}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
                    <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                      <p className="text-xs text-indigo-500 font-bold uppercase mb-1">Total Tray Dikirim (Bersih - Food Tray Kembali Selesai)</p>
                      <p className="text-sm font-semibold text-gray-700">Kecil: <span className="text-xl font-bold text-indigo-700">{distributions.filter(d => ['LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).reduce((acc, d) => acc + ((Number(d.porsiKecil) || 0) - ((Number(d.alergiKecil) || 0) || 0)), 0)}</span></p>
                      <p className="text-sm font-semibold text-gray-700">Besar: <span className="text-xl font-bold text-indigo-700">{distributions.filter(d => ['LOADING_SELESAI', 'RETUR_SELESAI'].includes(d.status)).reduce((acc, d) => acc + ((Number(d.porsiBesar) || 0) - ((Number(d.alergiBesar) || 0) || 0)), 0)}</span></p>
                    </div>
                    <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                      <p className="text-xs text-emerald-500 font-bold uppercase mb-1">Total Food Tray Kembali</p>
                      <p className="text-sm font-semibold text-gray-700">Kecil: <span className="text-xl font-bold text-emerald-700">{distributions.filter(d => d.status === 'RETUR_SELESAI').reduce((acc, d) => acc + (d.returKecil || 0), 0)}</span></p>
                      <p className="text-sm font-semibold text-gray-700">Besar: <span className="text-xl font-bold text-emerald-700">{distributions.filter(d => d.status === 'RETUR_SELESAI').reduce((acc, d) => acc + (d.returBesar || 0), 0)}</span></p>
                    </div>
                    <div className="bg-orange-50 p-4 rounded-xl border border-orange-100">
                      <p className="text-xs text-orange-500 font-bold uppercase mb-1">Selisih (Tertinggal)</p>
                      <p className="text-sm font-semibold text-gray-700 lg:flex items-center gap-2">
                        Kecil: <span className="text-xl font-bold text-orange-700">{Math.abs(distributions.filter(d => d.status === 'RETUR_SELESAI').reduce((acc, d) => acc + (d.selisihKecil || 0), 0))}</span>
                      </p>
                      <p className="text-sm font-semibold text-gray-700 lg:flex items-center gap-2">
                        Besar: <span className="text-xl font-bold text-orange-700">{Math.abs(distributions.filter(d => d.status === 'RETUR_SELESAI').reduce((acc, d) => acc + (d.selisihBesar || 0), 0))}</span>
                      </p>
                    </div>
                  </div>

                  <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                    <RotateCcw className="w-5 h-5 text-red-500" />
                    Daftar Tray Tertinggal (Membutuhkan Pengembalian Esok Hari)
                  </h3>
                  
                  {tertinggalList.length === 0 ? (
                    <div className="text-center py-6 bg-gray-50 rounded-lg border border-dashed border-gray-300">
                      <p className="text-gray-500 italic">Tidak ada catatan food tray tertinggal.</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {tertinggalList.map(item => (
                        <div key={item.id} className="bg-red-50 border border-red-200 rounded-lg p-5">
                          <div className="flex justify-between items-start mb-3">
                            <div>
                              <h3 className="text-md font-bold text-red-800">{item.sekolah}</h3>
                              <p className="text-xs text-red-600 mt-1">
                                Dikirim tanggal: {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString('id-ID') : '-'}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-bold text-gray-700">Sisa belum kembali:</p>
                              <p className="text-xs text-red-700 font-medium">{item.porsiKecil - (item.returKecil || 0)} Kecil | {item.porsiBesar - (item.returBesar || 0)} Besar</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-4">
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Tambah Tray Kecil Kembali:</label>
                              <input
                                type="number"
                                min="0"
                                max={item.porsiKecil - (item.returKecil || 0)}
                                value={tertinggalInputs[item.id]?.kecil || ''}
                                onChange={(e) => setTertinggalInputs(prev => ({ ...prev, [item.id]: { ...prev[item.id], kecil: e.target.value.replace(/[^0-9]/g, '') } }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                placeholder={`Maks: ${item.porsiKecil - (item.returKecil || 0)}`}
                              />
                            </div>
                            <div>
                              <label className="block text-sm font-medium text-gray-700 mb-1">Tambah Tray Besar Kembali:</label>
                              <input
                                type="number"
                                min="0"
                                max={item.porsiBesar - (item.returBesar || 0)}
                                value={tertinggalInputs[item.id]?.besar || ''}
                                onChange={(e) => setTertinggalInputs(prev => ({ ...prev, [item.id]: { ...prev[item.id], besar: e.target.value.replace(/[^0-9]/g, '') } }))}
                                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
                                placeholder={`Maks: ${item.porsiBesar - (item.returBesar || 0)}`}
                              />
                            </div>
                          </div>

                          <div className="flex items-center gap-4">
                            <button
                              onClick={() => handleKembalikanTertinggal(item)}
                              disabled={tertinggalStatus[item.id] === 'loading'}
                              className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-2 px-4 rounded-lg transition-colors flex justify-center items-center gap-2"
                            >
                              {tertinggalStatus[item.id] === 'loading' ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                              {tertinggalStatus[item.id] === 'loading' ? 'Memproses...' : 'Kembalikan Food Tray'}
                            </button>
                            {tertinggalStatus[item.id] === 'success' && (
                              <span className="text-green-600 font-medium flex items-center gap-1 text-sm animate-in fade-in slide-in-from-left-2">
                                <CheckCircle2 className="w-4 h-4" /> Berhasil!
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: REPORTING */}
            {activeTab === 'reporting' && hasPermission('view_reporting') && (
              <div className="space-y-6">
                <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                  <div>
                    <h2 className="text-2xl font-bold text-gray-800">Laporan Performance Distribusi</h2>
                    <p className="text-gray-500">Ketepatan waktu, tingkat retur, dan efisiensi siklus pengiriman</p>
                  </div>
                  <div className="bg-blue-100 p-3 rounded-full text-blue-600">
                    <FileText className="w-6 h-6" />
                  </div>
                </div>
                <ReportingModule distributions={distributions} />
              </div>
            )}

            {/* TAB 5: MONITORING */}
            {activeTab === 'monitoring' && (
              <div className="space-y-6">
                {/* Monitoring Distribusi & Menu Hari Ini */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 border-b pb-4 gap-4">
                    <h2 className="text-xl font-bold text-gray-800">Monitoring Distribusi & Menu Hari Ini</h2>
                    {/* Buttons moved to Tab 3 */}
                  </div>

                  {/* Menu Display */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                    <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                      <h3 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
                        <Files className="w-4 h-4" /> Menu Penerima Manfaat Biasa
                      </h3>
                      <div className="bg-white p-3 rounded-lg border border-blue-200 min-h-[80px]">
                        {currentMenu?.regularMenu ? (
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{currentMenu.regularMenu}</p>
                        ) : (
                          <p className="text-sm text-gray-400 italic">Menu belum diinput oleh Ahli Gizi.</p>
                        )}
                      </div>
                    </div>
                    <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                      <h3 className="text-sm font-bold text-red-900 mb-2 flex items-center gap-2">
                        <Users className="w-4 h-4" /> Menu Penerima Manfaat Alergi
                      </h3>
                      <div className="bg-white p-3 rounded-lg border border-red-200 min-h-[80px]">
                        {currentMenu?.allergyMenu ? (
                          <p className="text-sm text-gray-700 whitespace-pre-wrap">{currentMenu.allergyMenu}</p>
                        ) : (
                          <p className="text-sm text-gray-400 italic">Menu belum diinput oleh Ahli Gizi.</p>
                        )}
                      </div>
                    </div>
                  </div>
                <MonitoringDashboard 
                  distributions={distributions}
                  searchQuery={searchQuery}
                  setSearchQuery={setSearchQuery}
                  filterStatus={filterStatus}
                  setFilterStatus={setFilterStatus}
                  setSelectedDetail={setSelectedDetail}
                  hasPermission={hasPermission}
                  handleProsesSampaiLokasi={handleProsesSampaiLokasi}
                  asistenLapanganList={asistenLapanganList}
                  pemorsianList={pemorsianList}
                  setActiveTab={setActiveTab}
                />
                <FeedbackModule 
                  handleFeedbackSubmit={handleFeedbackSubmit}
                  feedbackMessage={feedbackMessage}
                  setFeedbackMessage={setFeedbackMessage}
                  isSubmittingFeedback={isSubmittingFeedback}
                  userRole={userRole}
                  feedbacksList={feedbacksList}
                />
              </div>
            </div>
          )}
            {/* TAB 4: USERS MANAGEMENT & SETTINGS */}
            {activeTab === 'users' && (hasPermission('manage_users') || hasPermission('manage_settings')) && (
              <div className="space-y-6">
                {hasPermission('manage_settings') && (
                  <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                    <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                      <Clock className="w-6 h-6 text-blue-600" />
                      Pengaturan Waktu Pemorsian
                    </h2>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Jam Mulai</label>
                          <input
                            type="time"
                            value={pemorsianStartTime}
                            onChange={(e) => setPemorsianStartTime(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-sm font-bold text-gray-700 mb-1">Jam Selesai</label>
                          <input
                            type="time"
                            value={pemorsianEndTime}
                            onChange={(e) => setPemorsianEndTime(e.target.value)}
                            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Hari Operasional</label>
                        <div className="flex flex-wrap gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                          {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'].map(day => (
                            <label key={day} className="flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={operationalDays.includes(day)}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setOperationalDays([...operationalDays, day]);
                                  } else {
                                    setOperationalDays(operationalDays.filter(d => d !== day));
                                  }
                                }}
                                className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                              />
                              <span className="text-sm font-medium text-gray-700">{day}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                        <h3 className="text-sm font-bold text-blue-800 mb-4 flex items-center gap-2">
                          <TrendingUp className="w-4 h-4" /> Bonus Payroll Khusus Hari Jumat
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Bonus Relawan (Rp)</label>
                            <input
                              type="number"
                              value={incentiveConfig.fridayBonusRelawan || ""}
                              onChange={(e) => setIncentiveConfig({ ...incentiveConfig, fridayBonusRelawan: parseInt(e.target.value) || 0 })}
                              className="w-full px-4 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="Contoh: 10000"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-blue-600 uppercase mb-1">Bonus PIC (Rp)</label>
                            <input
                              type="number"
                              value={incentiveConfig.fridayBonusPIC || ""}
                              onChange={(e) => setIncentiveConfig({ ...incentiveConfig, fridayBonusPIC: parseInt(e.target.value) || 0 })}
                              className="w-full px-4 py-2 border border-blue-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="Contoh: 15000"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-blue-500 mt-2 italic">Bonus ini akan otomatis ditambahkan ke relawan dengan jabatan &quot;Relawan&quot; atau &quot;PIC&quot; khusus pada hari Jumat.</p>
                      </div>

                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Nomor WhatsApp Tim Distribusi</label>
                        <input
                          type="text"
                          placeholder="Contoh: 628123456789"
                          value={distribusiWhatsApp}
                          onChange={(e) => setDistribusiWhatsApp(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                        <p className="text-xs text-gray-500 mt-1">Gunakan format internasional tanpa tanda + (contoh: 62812...)</p>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Nomor WhatsApp Kepala SPPG</label>
                        <input
                          type="text"
                          placeholder="Contoh: 628123456789"
                          value={kepalaSppgWhatsApp}
                          onChange={(e) => setKepalaSppgWhatsApp(e.target.value)}
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                        />
                      </div>
                      <button
                        onClick={handleSaveSettings}
                        disabled={isSavingSettings}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2 disabled:bg-blue-400"
                      >
                        {isSavingSettings ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Simpan Pengaturan
                      </button>
                    </div>
                  </div>
                )}

                {hasPermission('manage_users') && (
                  <>
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                        <UserPlus className="w-6 h-6 text-blue-600" />
                        {editingUserId ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
                      </h2>
                      <form onSubmit={handleAddUser} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama Lengkap</label>
                            <input
                              type="text"
                              value={newUserName}
                              onChange={(e) => setNewUserName(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                              placeholder="Nama Pengguna"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Email Pengguna</label>
                            <input
                              type="email"
                              value={newUserEmail}
                              onChange={(e) => setNewUserEmail(e.target.value)}
                              required
                              disabled={!!editingUserId}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none disabled:bg-gray-100"
                              placeholder="contoh@gmail.com"
                            />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Peran (Role)</label>
                            <select
                              value={newUserRole}
                              onChange={(e) => setNewUserRole(e.target.value)}
                              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                            >
                              {Object.keys(DEFAULT_ROLES).map(role => (
                                <option key={role} value={role}>{role === 'pic_kader' ? 'PIC 3B' : role.replace('_', ' ').toUpperCase()}</option>
                              ))}
                            </select>
                          </div>
                          {['pic_divisi', 'dapur', 'distribusi', 'gudang', 'asisten_lapangan', 'ahli_gizi'].includes(newUserRole) && (
                            <div>
                              <label className="block text-sm font-bold text-gray-700 mb-1">Divisi (Opsional)</label>
                              <select
                                value={newUserDivisi}
                                onChange={(e) => setNewUserDivisi(e.target.value)}
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                              >
                                <option value="">Pilih Divisi (Semua Divisi)</option>
                                {divisiList.map(d => <option key={d.id} value={d.nama_divisi}>{d.nama_divisi}</option>)}
                              </select>
                              <p className="text-[10px] text-gray-500 mt-1">Jika dipilih, pengguna hanya bisa input absensi untuk divisi ini.</p>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            disabled={isSubmittingUser}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors disabled:bg-blue-400"
                          >
                            {isSubmittingUser ? 'Memproses...' : editingUserId ? 'Update Pengguna' : 'Simpan Pengguna'}
                          </button>
                          {editingUserId && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUserId(null);
                                setNewUserEmail('');
                                setNewUserName('');
                                setNewUserRole('distribusi');
                                setNewUserDivisi('');
                              }}
                              className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                            >
                              Batal
                            </button>
                          )}
                        </div>
                      </form>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <h2 className="text-xl font-bold text-gray-800 mb-6">Daftar Pengguna Terdaftar</h2>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left border-collapse whitespace-nowrap">
                          <thead>
                            <tr className="bg-gray-50 text-gray-700 text-sm">
                              <th className="p-3 border-b font-semibold">Nama</th>
                              <th className="p-3 border-b font-semibold">Email</th>
                              <th className="p-3 border-b font-semibold">Peran</th>
                              <th className="p-3 border-b font-semibold text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {usersList.map((user) => (
                              <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                                <td className="p-3 border-b text-sm">{user.name || '-'}</td>
                                <td className="p-3 border-b text-sm">{user.email}</td>
                                <td className="p-3 border-b text-sm capitalize">
                                  <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                    user.role === 'admin' ? 'bg-purple-100 text-purple-700' :
                                    user.role === 'dapur' ? 'bg-orange-100 text-orange-700' :
                                    user.role === 'pic_sekolah' ? 'bg-green-100 text-green-700' :
                                    user.role === 'pic_kader' ? 'bg-teal-100 text-teal-700' :
                                    user.role === 'kepala_sppg' ? 'bg-indigo-100 text-indigo-700' :
                                    user.role === 'mitra_sppg' ? 'bg-pink-100 text-pink-700' :
                                    user.role === 'pic_divisi' ? 'bg-yellow-100 text-yellow-700' :
                                    'bg-blue-100 text-blue-700'
                                  }`}>
                                    {user.role === 'pic_kader' ? 'PIC 3B' : user.role.replace('_', ' ')}
                                  </span>
                                  {(user as any).divisi && (
                                    <span className="ml-2 text-xs text-gray-500">({(user as any).divisi})</span>
                                  )}
                                </td>
                                <td className="p-3 border-b text-center">
                                  <div className="flex justify-center gap-2">
                                    <button
                                      onClick={() => {
                                        setEditingUserId(user.id);
                                        setNewUserEmail(user.email);
                                        setNewUserName(user.name || '');
                                        setNewUserRole(user.role as any);
                                        setNewUserDivisi((user as any).divisi || '');
                                        window.scrollTo({ top: 0, behavior: 'smooth' });
                                      }}
                                      className="text-blue-500 hover:bg-blue-50 p-2 rounded-full transition-colors"
                                      title="Edit Pengguna"
                                    >
                                      <Edit className="w-4 h-4" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteUser(user.id, user.email)}
                                      className="text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors"
                                      title="Hapus Akses (Tindakan ini permanen)"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </>
                )}
              </div>
            )}
            {/* TAB: ABSENSI */}
            {activeTab === 'absensi' && hasPermission('manage_absensi') && (
              <div className="space-y-6">
                {/* QUICK ACCESS BUTTONS */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <button 
                    onClick={() => setQuickAbsensiModal({ isOpen: true, type: 'masuk' })}
                    className="bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white rounded-xl p-4 shadow-sm flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-white/20 p-3 rounded-lg">
                        <Clock className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-left">
                        <h3 className="font-bold text-lg">Absen Masuk Cepat</h3>
                        <p className="text-blue-100 text-sm">Pilih nama dan langsung absen</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-blue-200" />
                  </button>

                  <button 
                    onClick={() => setQuickAbsensiModal({ isOpen: true, type: 'sholat' })}
                    className="bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white rounded-xl p-4 shadow-sm flex items-center justify-between transition-all"
                  >
                    <div className="flex items-center gap-3">
                      <div className="bg-white/20 p-3 rounded-lg">
                        <Heart className="w-6 h-6 text-white" />
                      </div>
                      <div className="text-left">
                        <h3 className="font-bold text-lg">Absen Sholat Cepat</h3>
                        <p className="text-green-100 text-sm">Pilih nama dan langsung absen</p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-green-200" />
                  </button>
                </div>

                {/* SUB-TABS */}
                <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
                  {[
                    { id: 'masuk', label: 'Absen Masuk', icon: Clock },
                    { id: 'sholat', label: 'Absen Sholat', icon: Heart },
                    { id: 'rekap', label: 'Rekap Absensi', icon: BarChart3 }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => setActiveAbsensiSubTab(tab.id as any)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                        activeAbsensiSubTab === tab.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* FILTERS */}
                <div className="bg-white rounded-xl shadow-sm p-5 border border-gray-200 flex flex-col md:flex-row gap-4 items-end">
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">
                      Filter Divisi ({activeAbsensiSubTab === 'masuk' ? 'Absen Masuk' : activeAbsensiSubTab === 'sholat' ? 'Absen Sholat' : 'Rekap'})
                    </label>
                    <select 
                      value={activeAbsensiSubTab === 'masuk' ? selectedDivisiMasuk : activeAbsensiSubTab === 'sholat' ? selectedDivisiSholat : selectedDivisiRekap} 
                      onChange={(e) => {
                        if (activeAbsensiSubTab === 'masuk') setSelectedDivisiMasuk(e.target.value);
                        else if (activeAbsensiSubTab === 'sholat') setSelectedDivisiSholat(e.target.value);
                        else setSelectedDivisiRekap(e.target.value);
                      }}
                      disabled={userRole === 'pic_divisi'}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors outline-none disabled:bg-gray-100 disabled:text-gray-500"
                    >
                      <option value="">Semua Divisi</option>
                      {divisiList.map(d => <option key={d.id} value={d.nama_divisi}>{d.nama_divisi}</option>)}
                    </select>
                  </div>
                  <div className="flex-1 w-full">
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Tanggal</label>
                    <input 
                      type="date" 
                      value={selectedDate} 
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:bg-white transition-colors outline-none"
                    />
                  </div>
                </div>

                {/* CONTENT */}
                {activeAbsensiSubTab === 'masuk' && (
                  <div className="space-y-6">
                    {/* RINGKASAN DIVISI (QUICK VIEW) */}
                    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                      <div className="bg-gray-50 px-6 py-3 border-b border-gray-200 flex justify-between items-center">
                        <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">Ringkasan Divisi - {selectedDate}</h3>
                        <div className="flex gap-4 text-[10px] font-bold uppercase tracking-tighter">
                          <span className="text-green-600">H: Hadir</span>
                          <span className="text-yellow-600">T: Terlambat</span>
                          <span className="text-blue-600">I: Izin</span>
                          <span className="text-red-600">A: Alpha</span>
                          <span className="text-orange-600">S: SOP</span>
                        </div>
                      </div>
                      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {divisiList.map(divisi => {
                          const stats = {
                            hadir: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'hadir').length,
                            terlambat: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'terlambat').length,
                            izin: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'izin').length,
                            alpha: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'alpha').length,
                            sop: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.pelanggaran_sop).length,
                          };
                          
                          return (
                            <div key={divisi.id} className="bg-gray-50 rounded-lg p-3 border border-gray-100 flex flex-col gap-2">
                              <div className="flex justify-between items-center">
                                <span className="text-sm font-bold text-gray-800">{divisi.nama_divisi}</span>
                                <span className="text-[10px] text-gray-400 font-medium">{divisi.nama_pic}</span>
                              </div>
                              <div className="grid grid-cols-5 gap-1">
                                <div className="text-center">
                                  <div className="text-[9px] text-gray-400 font-bold">H</div>
                                  <div className="text-xs font-bold text-green-600">{stats.hadir}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-[9px] text-gray-400 font-bold">T</div>
                                  <div className="text-xs font-bold text-yellow-600">{stats.terlambat}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-[9px] text-gray-400 font-bold">I</div>
                                  <div className="text-xs font-bold text-blue-600">{stats.izin}</div>
                                </div>
                                <div className="text-center">
                                  <div className="text-[9px] text-gray-400 font-bold">A</div>
                                  <div className="text-xs font-bold text-red-600">{stats.alpha}</div>
                                </div>
                                <button 
                                  onClick={() => {
                                    setSelectedDivisiMasuk(divisi.nama_divisi);
                                  }}
                                  className="text-center hover:bg-orange-100 rounded transition-colors p-0.5"
                                >
                                  <div className="text-[9px] text-gray-400 font-bold">S</div>
                                  <div className="text-xs font-bold text-orange-600">{stats.sop}</div>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* BULK ACTIONS */}
                    {selectedDate === getWIBDate() && (
                      <div className={`p-4 rounded-xl border flex flex-wrap items-center gap-3 sticky top-0 z-10 shadow-sm transition-colors duration-300 ${selectedRelawanIds.length > 0 ? 'bg-indigo-50 border-indigo-200' : 'bg-blue-50 border-blue-200'}`}>
                        <div className="flex flex-col">
                          <span className={`text-sm font-bold ${selectedRelawanIds.length > 0 ? 'text-indigo-700' : 'text-blue-700'}`}>
                            {selectedRelawanIds.length > 0 
                              ? `${selectedRelawanIds.length} Relawan Terpilih:` 
                              : `Aksi Cepat (${selectedDivisiMasuk || 'Semua Divisi'}):`}
                          </span>
                        </div>

                        <div className="flex flex-wrap gap-2 items-center">
                          <button 
                            onClick={() => bulkInputAbsensiMasuk('hadir')}
                            disabled={isSubmittingAbsensi}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Hadir
                          </button>
                          <button 
                            onClick={() => bulkInputAbsensiMasuk('terlambat')}
                            disabled={isSubmittingAbsensi}
                            className="bg-yellow-600 hover:bg-yellow-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                          >
                            <Clock className="w-4 h-4" /> Terlambat
                          </button>
                          <button 
                            onClick={() => bulkInputAbsensiMasuk('izin')}
                            disabled={isSubmittingAbsensi}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                          >
                            <Info className="w-4 h-4" /> Izin
                          </button>
                          <button 
                            onClick={() => bulkInputAbsensiMasuk('alpha')}
                            disabled={isSubmittingAbsensi}
                            className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2 shadow-sm"
                          >
                            <XCircle className="w-4 h-4" /> Alpha
                          </button>
                        </div>

                        {selectedRelawanIds.length > 0 && (
                          <button 
                            onClick={() => setSelectedRelawanIds([])}
                            className="text-gray-500 hover:text-gray-700 hover:bg-gray-200 text-xs font-bold py-2 px-4 rounded-lg transition-colors ml-auto"
                          >
                            Batal Pilihan
                          </button>
                        )}
                      </div>
                    )}

                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      {/* Warning Callout Logic */}
                      {(() => {
                        const absensiHariIni = absensiMasukList.filter(a => a.tanggal === selectedDate);
                        const relawanBermasalahCount = relawanSPPGList
                          .filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk))
                          .filter(relawan => {
                            const absensi = absensiHariIni.find(a => a.id_relawan === relawan.id);
                            return absensi && ((absensi.status === 'terlambat' && absensi.keterlambatan_menit > 15) || absensi.pelanggaran_sop);
                          }).length;

                        if (relawanBermasalahCount > 0) {
                          return (
                            <div className="mb-4 bg-red-50 border border-red-200 shadow-sm rounded-xl p-4 flex items-start gap-3 animation-pulse">
                              <div className="bg-red-100 p-2 rounded-full">
                                <AlertTriangle className="w-5 h-5 text-red-600" />
                              </div>
                              <div>
                                <h4 className="font-bold text-red-800">Perhatian: {relawanBermasalahCount} Relawan Memiliki Catatan</h4>
                                <p className="text-sm text-red-700 mt-1">Terdapat relawan dengan keterlambatan parah (&gt; 15 menit) atau memiliki pelanggaran SOP pada tanggal yang Anda pilih.</p>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      })()}
                      <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-800">Absensi Masuk</h2>
                        <div className="flex items-center gap-2">
                          <button onClick={handleExportAbsensiMasukExcel} className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-bold hover:bg-green-200 transition-colors flex items-center gap-1">
                            <Download className="w-4 h-4" /> Excel
                          </button>
                          <button onClick={handleExportAbsensiMasukPDF} className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm font-bold hover:bg-red-200 transition-colors flex items-center gap-1">
                            <Download className="w-4 h-4" /> PDF
                          </button>
                          <span className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
                            Menampilkan {
                              relawanSPPGList
                                .filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk))
                                .length
                            } Relawan
                          </span>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[1000px] text-left border-collapse">
                          <thead>
                            <tr className="bg-gray-50 text-gray-700 text-sm">
                              <th className="p-3 border-b w-10">
                                <input 
                                  type="checkbox"
                                  checked={
                                    relawanSPPGList.filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk)).length > 0 &&
                                    relawanSPPGList.filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk)).every(r => selectedRelawanIds.includes(r.id))
                                  }
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      const ids = relawanSPPGList
                                        .filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk))
                                        .map(r => r.id);
                                      setSelectedRelawanIds(ids);
                                    } else {
                                      setSelectedRelawanIds([]);
                                    }
                                  }}
                                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                              </th>
                              <th className="p-3 border-b font-semibold">Relawan</th>
                              <th className="p-3 border-b font-semibold">Divisi</th>
                              <th className="p-3 border-b font-semibold">Status</th>
                              <th className="p-3 border-b font-semibold">Jam Masuk</th>
                              <th className="p-3 border-b font-semibold">Pelanggaran SOP</th>
                              <th className="p-3 border-b font-semibold text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {relawanSPPGList
                              .filter(r => r.status === 'aktif' && (!selectedDivisiMasuk || r.divisi === selectedDivisiMasuk))
                              .map(relawan => {
                                const absensi = absensiMasukList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
                                const sopOptions = SOP_VIOLATIONS[relawan.divisi] || SOP_VIOLATIONS['Umum'];
                                
                                return (
                                  <tr key={relawan.id} className={`hover:bg-gray-50 transition-colors ${selectedRelawanIds.includes(relawan.id) ? 'bg-blue-50' : ''}`}>
                                    <td className="p-3 border-b">
                                      <input 
                                        type="checkbox"
                                        checked={selectedRelawanIds.includes(relawan.id)}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedRelawanIds(prev => [...prev, relawan.id]);
                                          } else {
                                            setSelectedRelawanIds(prev => prev.filter(id => id !== relawan.id));
                                          }
                                        }}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                      />
                                    </td>
                                    <td className="p-3 border-b">
                                      <p className="font-bold text-gray-800 truncate max-w-[150px]">{relawan.nama_relawan}</p>
                                      <p className="text-xs text-gray-500">{relawan.id}</p>
                                    </td>
                                    <td className="p-3 border-b text-sm truncate max-w-[100px]">{relawan.divisi}</td>
                                    <td className="p-3 border-b">
                                      {absensi ? (
                                        <div className="flex flex-col gap-1">
                                          <div className="flex items-center gap-2">
                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                              absensi.status === 'hadir' ? 'bg-green-100 text-green-700' :
                                              absensi.status === 'terlambat' ? 'bg-yellow-100 text-yellow-700' :
                                              absensi.status === 'izin' ? 'bg-blue-100 text-blue-700' :
                                              'bg-red-100 text-red-700'
                                            }`}>
                                              {absensi.status.toUpperCase()}
                                              {absensi.keterlambatan_menit > 0 && ` (${absensi.keterlambatan_menit}m)`}
                                            </span>
                                            {absensi.foto_face && (
                                              <button 
                                                onClick={() => window.open(absensi.foto_face, '_blank')}
                                                className="p-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                                                title="Lihat Foto Verifikasi"
                                              >
                                                <Camera className="w-3 h-3" />
                                              </button>
                                            )}
                                            {absensi.lokasi && (
                                              <button 
                                                onClick={() => window.open(`https://www.google.com/maps?q=${absensi.lokasi?.lat},${absensi.lokasi?.lng}`, '_blank')}
                                                className="p-1 bg-green-50 text-green-600 rounded hover:bg-green-100 transition-colors"
                                                title="Lihat Lokasi Verifikasi"
                                              >
                                                <MapPin className="w-3 h-3" />
                                              </button>
                                            )}
                                          </div>
                                          {((absensi.status === 'terlambat' && absensi.keterlambatan_menit > 15) || absensi.pelanggaran_sop) && (
                                            <div className="flex items-center gap-1 mt-1 text-[10px] text-red-600 font-bold bg-red-50 px-2 py-1 rounded border border-red-100 w-fit">
                                              <AlertTriangle className="w-3 h-3" />
                                              {absensi.status === 'terlambat' && absensi.keterlambatan_menit > 15 && <span>Terlambat Parah</span>}
                                              {absensi.status === 'terlambat' && absensi.keterlambatan_menit > 15 && absensi.pelanggaran_sop && <span> &amp; </span>}
                                              {absensi.pelanggaran_sop && <span>Pelanggaran SOP</span>}
                                            </div>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="text-gray-400 italic text-xs">Belum Absen</span>
                                      )}
                                    </td>
                                    <td className="p-3 border-b text-sm">
                                      {absensi?.jam_masuk?.toDate ? absensi.jam_masuk.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                                    </td>
                                    <td className="p-3 border-b">
                                      {absensi?.pelanggaran_sop ? (
                                        <span className="text-xs text-red-600 font-medium bg-red-50 px-2 py-1 rounded border border-red-100 italic">
                                          {absensi.pelanggaran_sop}
                                        </span>
                                      ) : !absensi && selectedDate === getWIBDate() ? (
                                        <div className="flex flex-col gap-1">
                                          <select 
                                            id={`sop-${relawan.id}`}
                                            className="text-xs border border-gray-300 rounded px-2 py-1 outline-none w-full max-w-[180px] focus:ring-1 focus:ring-blue-400"
                                          >
                                            <option value="">Pilih Pelanggaran...</option>
                                            {sopOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                                          </select>
                                        </div>
                                      ) : '-'}
                                    </td>
                                    <td className="p-3 border-b text-center">
                                      {!absensi && selectedDate === getWIBDate() && (
                                        <div className="flex justify-center gap-1">
                                          <button 
                                            onClick={() => {
                                              const sop = (document.getElementById(`sop-${relawan.id}`) as HTMLSelectElement)?.value;
                                              setVerificationModal({ isOpen: true, relawan, type: 'masuk', status: 'hadir', sop });
                                            }}
                                            disabled={isSubmittingAbsensi}
                                            className="bg-green-600 hover:bg-green-700 text-white text-[10px] font-bold py-1 px-2 rounded transition-colors disabled:bg-green-400"
                                          >
                                            Hadir
                                          </button>
                                          <button 
                                            onClick={() => {
                                              const sop = (document.getElementById(`sop-${relawan.id}`) as HTMLSelectElement)?.value;
                                              setVerificationModal({ isOpen: true, relawan, type: 'masuk', status: 'terlambat', sop });
                                            }}
                                            disabled={isSubmittingAbsensi}
                                            className="bg-yellow-600 hover:bg-yellow-700 text-white text-[10px] font-bold py-1 px-2 rounded transition-colors disabled:bg-yellow-400"
                                          >
                                            Terlambat
                                          </button>
                                          <button 
                                            onClick={() => {
                                              const sop = (document.getElementById(`sop-${relawan.id}`) as HTMLSelectElement)?.value;
                                              setVerificationModal({ isOpen: true, relawan, type: 'masuk', status: 'izin', sop });
                                            }}
                                            disabled={isSubmittingAbsensi}
                                            className="bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold py-1 px-2 rounded transition-colors disabled:bg-blue-400"
                                          >
                                            Izin
                                          </button>
                                          <button 
                                            onClick={() => {
                                              const sop = (document.getElementById(`sop-${relawan.id}`) as HTMLSelectElement)?.value;
                                              setVerificationModal({ isOpen: true, relawan, type: 'masuk', status: 'alpha', sop });
                                            }}
                                            disabled={isSubmittingAbsensi}
                                            className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold py-1 px-2 rounded transition-colors disabled:bg-red-400"
                                          >
                                            Alpha
                                          </button>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {activeAbsensiSubTab === 'sholat' && (
                  <div className="space-y-4">
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold text-gray-800">Absensi Sholat</h2>
                        <div className="flex items-center gap-2">
                          <select 
                            value={selectedWaktuSholat} 
                            onChange={(e) => setSelectedWaktuSholat(e.target.value as any)}
                            className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-bold bg-white text-gray-700"
                          >
                            <option value="Subuh">Subuh</option>
                            <option value="Dhuhur">Dhuhur</option>
                            <option value="Ashar">Ashar</option>
                            <option value="Maghrib">Maghrib</option>
                            <option value="Isya">Isya</option>
                          </select>
                          <button onClick={handleExportAbsensiSholatExcel} className="px-3 py-1 bg-green-100 text-green-700 rounded-lg text-sm font-bold hover:bg-green-200 transition-colors flex items-center gap-1">
                            <Download className="w-4 h-4" /> Excel
                          </button>
                          <button onClick={handleExportAbsensiSholatPDF} className="px-3 py-1 bg-red-100 text-red-700 rounded-lg text-sm font-bold hover:bg-red-200 transition-colors flex items-center gap-1">
                            <Download className="w-4 h-4" /> PDF
                          </button>
                          <span className="text-sm text-gray-500 font-medium bg-gray-100 px-3 py-1 rounded-full">
                            Menampilkan {
                              relawanSPPGList
                                .filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat))
                                .length
                            } Relawan
                          </span>
                        </div>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[800px] text-left border-collapse">
                          <thead>
                            <tr className="bg-gray-50 text-gray-700 text-sm">
                              <th className="p-3 border-b w-10">
                                <input 
                                  type="checkbox"
                                  checked={
                                    relawanSPPGList.filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat)).length > 0 &&
                                    relawanSPPGList.filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat)).every(r => selectedRelawanIds.includes(r.id))
                                  }
                                  onChange={(e) => {
                                    if (e.target.checked) {
                                      const ids = relawanSPPGList
                                        .filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat))
                                        .map(r => r.id);
                                      setSelectedRelawanIds(ids);
                                    } else {
                                      setSelectedRelawanIds([]);
                                    }
                                  }}
                                  className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                />
                              </th>
                              <th className="p-3 border-b font-semibold">Relawan</th>
                              <th className="p-3 border-b font-semibold">Divisi</th>
                              <th className="p-3 border-b font-semibold">Shift</th>
                              <th className="p-3 border-b font-semibold">JK</th>
                              <th className="p-3 border-b font-semibold">Status Sholat ({selectedWaktuSholat})</th>
                              <th className="p-3 border-b font-semibold">Waktu Input</th>
                              <th className="p-3 border-b font-semibold text-center">Aksi</th>
                            </tr>
                          </thead>
                          <tbody>
                            {relawanSPPGList
                              .filter(r => r.status === 'aktif' && (!selectedDivisiSholat || r.divisi === selectedDivisiSholat))
                              .map(relawan => {
                                const absensi = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate && a.waktu_sholat === selectedWaktuSholat);
                                return (
                                  <tr key={relawan.id} className={`hover:bg-gray-50 transition-colors ${selectedRelawanIds.includes(relawan.id) ? 'bg-blue-50' : ''}`}>
                                    <td className="p-3 border-b">
                                      <input 
                                        type="checkbox"
                                        checked={selectedRelawanIds.includes(relawan.id)}
                                        onChange={(e) => {
                                          if (e.target.checked) {
                                            setSelectedRelawanIds(prev => [...prev, relawan.id]);
                                          } else {
                                            setSelectedRelawanIds(prev => prev.filter(id => id !== relawan.id));
                                          }
                                        }}
                                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                                      />
                                    </td>
                                    <td className="p-3 border-b">
                                      <p className="font-bold text-gray-800">{relawan.nama_relawan}</p>
                                      <p className="text-xs text-gray-500">{relawan.id}</p>
                                    </td>
                                    <td className="p-3 border-b text-sm">{relawan.divisi}</td>
                                    <td className="p-3 border-b text-xs font-mono text-blue-600">
                                      {divisiList.find(d => d.nama_divisi === relawan.divisi)?.jam_masuk || '-'}
                                    </td>
                                    <td className="p-3 border-b text-sm">{relawan.jenis_kelamin}</td>
                                    <td className="p-3 border-b">
                                      {absensi ? (
                                        <div className="flex items-center gap-2">
                                          <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                                            (absensi.status_sholat === 'Sholat Berjamaah' || absensi.status_sholat === 'Sholat Sendiri' || (absensi.status_sholat as string) === 'Sholat') ? 'bg-green-100 text-green-700' :
                                            absensi.status_sholat === 'Berhalangan' ? 'bg-blue-100 text-blue-700' :
                                            'bg-red-100 text-red-700'
                                          }`}>
                                            {absensi.status_sholat}
                                          </span>
                                          {absensi.foto_face && (
                                            <button 
                                              onClick={() => window.open(absensi.foto_face, '_blank')}
                                              className="p-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                                              title="Lihat Foto Verifikasi"
                                            >
                                              <Camera className="w-3 h-3" />
                                            </button>
                                          )}
                                          {absensi.lokasi && (
                                            <button 
                                              onClick={() => window.open(`https://www.google.com/maps?q=${absensi.lokasi?.lat},${absensi.lokasi?.lng}`, '_blank')}
                                              className="p-1 bg-green-50 text-green-600 rounded hover:bg-green-100 transition-colors"
                                              title="Lihat Lokasi Verifikasi"
                                            >
                                              <MapPin className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      ) : (
                                        <span className="text-gray-400 italic text-xs">Belum Absen</span>
                                      )}
                                    </td>
                                    <td className="p-3 border-b text-sm">
                                      {absensi?.waktu_input?.toDate ? absensi.waktu_input.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                                    </td>
                                    <td className="p-3 border-b text-center">
                                      {!absensi && selectedDate === getWIBDate() && (
                                        <div className="flex justify-center gap-2">
                                          <select 
                                            onChange={(e) => {
                                              if (e.target.value) {
                                                setVerificationModal({ isOpen: true, relawan, type: 'sholat', status: e.target.value as any, waktu_sholat: selectedWaktuSholat });
                                                e.target.value = '';
                                              }
                                            }}
                                            className="text-xs border border-gray-300 rounded px-2 py-1 outline-none"
                                          >
                                            <option value="">Pilih Status</option>
                                            <option value="Sholat Berjamaah">Sholat Berjamaah</option>
                                            <option value="Sholat Sendiri">Sholat Sendiri</option>
                                            <option value="Tidak Sholat">Tidak Sholat</option>
                                            {relawan.jenis_kelamin === 'P' && <option value="Berhalangan">Berhalangan</option>}
                                          </select>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}

                {activeAbsensiSubTab === 'rekap' && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <h3 className="text-lg font-bold text-gray-800 mb-4">Tren Kehadiran (7 Hari Terakhir) {selectedDivisiRekap ? `- ${selectedDivisiRekap}` : ''}</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={Array.from({ length: 7 }, (_, i) => {
                            const d = getWIBNow();
                            d.setDate(d.getDate() - (6 - i));
                            const dateStr = getWIBDate(d);
                            return {
                              date: dateStr.split('-')[2],
                              hadir: absensiMasukList.filter(a => a.tanggal === dateStr && a.status === 'hadir' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length,
                              terlambat: absensiMasukList.filter(a => a.tanggal === dateStr && a.status === 'terlambat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length,
                              absen: absensiMasukList.filter(a => a.tanggal === dateStr && (a.status === 'alpha' || a.status === 'izin') && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length,
                              sop: absensiMasukList.filter(a => a.tanggal === dateStr && a.pelanggaran_sop && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length
                            };
                          })}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="date" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Line type="monotone" dataKey="hadir" stroke="#16a34a" name="Hadir" />
                            <Line type="monotone" dataKey="terlambat" stroke="#ca8a04" name="Terlambat" />
                            <Line type="monotone" dataKey="absen" stroke="#dc2626" name="Absen (Alpha/Izin)" />
                            <Line type="monotone" dataKey="sop" stroke="#ea580c" name="Pelanggaran SOP" />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                        <h2 className="text-xl font-bold text-gray-800">Laporan Kehadiran Masuk</h2>
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={downloadAbsensiExcel}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Download className="w-3 h-3" /> Excel
                          </button>
                          <button 
                            onClick={shareAbsensiWhatsApp}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Share2 className="w-3 h-3" /> WhatsApp
                          </button>
                          <button 
                            onClick={downloadAbsensiPDF}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Download className="w-3 h-3" /> Cetak PDF
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                        <h2 className="text-xl font-bold text-gray-800">Laporan Kehadiran Sholat</h2>
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={downloadSholatExcel}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Download className="w-3 h-3" /> Excel
                          </button>
                          <button 
                            onClick={shareSholatWhatsApp}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Share2 className="w-3 h-3" /> WhatsApp
                          </button>
                          <button 
                            onClick={downloadSholatPDF}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2"
                          >
                            <Download className="w-3 h-3" /> Cetak PDF
                          </button>
                        </div>
                      </div>
                    </div>

                        <div id="rekap-absensi-content" className="space-y-6 p-4 bg-white rounded-xl">
                          <div className="text-center mb-6">
                            <h2 className="text-2xl font-bold text-gray-800 uppercase tracking-tight">REKAP ABSENSI HARIAN SPPG PURWOREJO 4</h2>
                            <p className="text-gray-500 font-bold text-xs uppercase tracking-widest mt-1">YAYASAN AMANAH MULIA BERSERI</p>
                            <p className="text-gray-400 font-medium text-sm mt-2">Tanggal: {selectedDate} | Divisi: {selectedDivisiRekap || 'Semua Divisi'}</p>
                          </div>

                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="bg-green-100 p-3 rounded-xl text-green-600">
                            <Users className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Hadir</p>
                            <p className="text-2xl font-black text-gray-900">
                              {absensiMasukList.filter(a => a.tanggal === selectedDate && a.status === 'hadir' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="bg-yellow-100 p-3 rounded-xl text-yellow-600">
                            <Clock className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Terlambat</p>
                            <p className="text-2xl font-black text-gray-900">
                              {absensiMasukList.filter(a => a.tanggal === selectedDate && a.status === 'terlambat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="bg-blue-100 p-3 rounded-xl text-blue-600">
                            <CalendarCheck className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Izin</p>
                            <p className="text-2xl font-black text-gray-900">
                              {absensiMasukList.filter(a => a.tanggal === selectedDate && a.status === 'izin' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                        </div>
                        <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4">
                          <div className="bg-red-100 p-3 rounded-xl text-red-600">
                            <XCircle className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 font-bold uppercase tracking-wider">Alpha</p>
                            <p className="text-2xl font-black text-gray-900">
                              {absensiMasukList.filter(a => a.tanggal === selectedDate && a.status === 'alpha' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* RINGKASAN PER DIVISI TABLE */}
                      {!selectedDivisiRekap && (
                        <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                          <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100">
                            <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                              <LayoutGrid className="w-5 h-5 text-blue-600" />
                              Ringkasan Kehadiran Per Divisi
                            </h2>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-gray-50/30 text-gray-500 text-[10px] uppercase font-bold tracking-widest">
                                  <th className="px-6 py-4 border-b">Divisi</th>
                                  <th className="px-6 py-4 border-b text-center">Hadir</th>
                                  <th className="px-6 py-4 border-b text-center">Terlambat</th>
                                  <th className="px-6 py-4 border-b text-center">Izin</th>
                                  <th className="px-6 py-4 border-b text-center">Alpha</th>
                                  <th className="px-6 py-4 border-b text-center">SOP</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-50">
                                {divisiList.map(divisi => {
                                  const stats = {
                                    hadir: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'hadir').length,
                                    terlambat: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'terlambat').length,
                                    izin: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'izin').length,
                                    alpha: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.status === 'alpha').length,
                                    sop: absensiMasukList.filter(a => a.tanggal === selectedDate && a.divisi === divisi.nama_divisi && a.pelanggaran_sop).length,
                                  };
                                  return (
                                    <tr key={divisi.id} className="text-sm hover:bg-blue-50/30 transition-colors">
                                      <td className="px-6 py-4 font-bold text-gray-700">{divisi.nama_divisi}</td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="bg-green-100 text-green-700 px-2 py-1 rounded-md font-bold text-xs">{stats.hadir}</span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="bg-yellow-100 text-yellow-700 px-2 py-1 rounded-md font-bold text-xs">{stats.terlambat}</span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded-md font-bold text-xs">{stats.izin}</span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="bg-red-100 text-red-700 px-2 py-1 rounded-md font-bold text-xs">{stats.alpha}</span>
                                      </td>
                                      <td className="px-6 py-4 text-center">
                                        <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded-md font-bold text-xs">{stats.sop}</span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                      
                      <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-gray-100">
                        <div className="bg-gray-50/50 px-6 py-4 border-b border-gray-100 flex justify-between items-center">
                          <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <Heart className="w-5 h-5 text-red-500" />
                            Rekap Sholat
                          </h2>
                          <select 
                            value={selectedWaktuSholatRekap} 
                            onChange={(e) => setSelectedWaktuSholatRekap(e.target.value as any)}
                            className="px-3 py-1 border border-gray-300 rounded-lg text-sm font-bold bg-white text-gray-700"
                          >
                            <option value="Subuh">Subuh</option>
                            <option value="Dhuhur">Dhuhur</option>
                            <option value="Ashar">Ashar</option>
                            <option value="Maghrib">Maghrib</option>
                            <option value="Isya">Isya</option>
                          </select>
                        </div>
                        <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                          <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                            <p className="text-[10px] text-green-600 font-bold uppercase tracking-wider mb-1">Berjamaah</p>
                            <p className="text-2xl font-black text-green-700">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.waktu_sholat === selectedWaktuSholatRekap && a.status_sholat === 'Sholat Berjamaah' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                          <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                            <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-wider mb-1">Sendiri</p>
                            <p className="text-2xl font-black text-emerald-700">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.waktu_sholat === selectedWaktuSholatRekap && a.status_sholat === 'Sholat Sendiri' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                          <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                            <p className="text-[10px] text-red-600 font-bold uppercase tracking-wider mb-1">Tidak Sholat</p>
                            <p className="text-2xl font-black text-red-700">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.waktu_sholat === selectedWaktuSholatRekap && a.status_sholat === 'Tidak Sholat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                            <p className="text-[10px] text-blue-600 font-bold uppercase tracking-wider mb-1">Berhalangan</p>
                            <p className="text-2xl font-black text-blue-700">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.waktu_sholat === selectedWaktuSholatRekap && a.status_sholat === 'Berhalangan' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* SEPARATE SHOLAT CONTENT FOR PDF */}
                      <div id="rekap-sholat-content" className="space-y-6 p-8 bg-white rounded-xl border border-emerald-100 mt-10">
                        <div className="text-center border-b-4 border-emerald-600 pb-6 mb-8">
                          <h2 className="text-3xl font-black text-emerald-900 tracking-tighter">REKAP ABSENSI SHOLAT SPPG PURWOREJO 4</h2>
                          <p className="text-emerald-600 font-bold uppercase tracking-widest text-xs mt-1">YAYASAN AMANAH MULIA BERSERI</p>
                          <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px] mt-1">Laporan Kehadiran Ibadah Relawan</p>
                          <div className="flex justify-center gap-4 mt-4 text-sm font-medium text-gray-600">
                            <span className="bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 text-emerald-700">Tanggal: {selectedDate}</span>
                            <span className="bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 text-emerald-700">Divisi: {selectedDivisiRekap || 'Semua Divisi'}</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-4 gap-4 mb-8">
                          <div className="bg-emerald-600 p-4 rounded-xl shadow-sm text-center">
                            <p className="text-[10px] text-emerald-100 font-black uppercase mb-1">Berjamaah</p>
                            <p className="text-2xl font-black text-white">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.status_sholat === 'Sholat Berjamaah' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                          <div className="bg-emerald-500 p-4 rounded-xl shadow-sm text-center">
                            <p className="text-[10px] text-emerald-50 font-black uppercase mb-1">Sendiri</p>
                            <p className="text-2xl font-black text-white">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.status_sholat === 'Sholat Sendiri' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                          <div className="bg-red-500 p-4 rounded-xl shadow-sm text-center">
                            <p className="text-[10px] text-red-50 font-black uppercase mb-1">Tidak Sholat</p>
                            <p className="text-2xl font-black text-white">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.status_sholat === 'Tidak Sholat' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                          <div className="bg-blue-500 p-4 rounded-xl shadow-sm text-center">
                            <p className="text-[10px] text-blue-50 font-black uppercase mb-1">Berhalangan</p>
                            <p className="text-2xl font-black text-white">
                              {absensiSholatList.filter(a => a.tanggal === selectedDate && a.status_sholat === 'Berhalangan' && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length}
                            </p>
                          </div>
                        </div>

                        {/* PAYROLL SUMMARY IN SHOLAT REPORT */}
                        <div className="bg-emerald-50 p-6 rounded-2xl border border-emerald-100 mb-8">
                          <h3 className="text-emerald-900 font-black text-sm uppercase tracking-widest mb-4 flex items-center gap-2">
                            <Activity className="w-4 h-4" /> Ringkasan Status Payroll Hari Ini
                          </h3>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                            {(() => {
                              const dailyRelawan = relawanSPPGList.filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap));
                              const dailyHadir = absensiMasukList.filter(a => a.tanggal === selectedDate && (a.status === 'hadir' || a.status === 'terlambat') && (!selectedDivisiRekap || a.divisi === selectedDivisiRekap)).length;
                              const dailyTotalPayroll = dailyRelawan.reduce((acc, r) => {
                                const abs = absensiMasukList.find(a => a.id_relawan === r.id && a.tanggal === selectedDate);
                                if (abs && (abs.status === 'hadir' || abs.status === 'terlambat')) {
                                  const rate = payrollRates.find(pr => pr.role.toLowerCase() === r.jabatan.toLowerCase())?.rate || 0;
                                  return acc + rate;
                                }
                                return acc;
                              }, 0);

                              return (
                                <>
                                  <div className="bg-white p-3 rounded-xl border border-emerald-100">
                                    <p className="text-[9px] text-emerald-600 font-bold uppercase">Relawan Aktif</p>
                                    <p className="text-lg font-black text-emerald-900">{dailyRelawan.length}</p>
                                  </div>
                                  <div className="bg-white p-3 rounded-xl border border-emerald-100">
                                    <p className="text-[9px] text-emerald-600 font-bold uppercase">Hadir Kerja</p>
                                    <p className="text-lg font-black text-emerald-900">{dailyHadir}</p>
                                  </div>
                                  <div className="bg-white p-3 rounded-xl border border-emerald-100">
                                    <p className="text-[9px] text-emerald-600 font-bold uppercase">Persentase</p>
                                    <p className="text-lg font-black text-emerald-900">{dailyRelawan.length > 0 ? Math.round((dailyHadir / dailyRelawan.length) * 100) : 0}%</p>
                                  </div>
                                  <div className="bg-emerald-600 p-3 rounded-xl text-white">
                                    <p className="text-[9px] text-emerald-100 font-bold uppercase">Total Payroll</p>
                                    <p className="text-lg font-black">Rp {dailyTotalPayroll.toLocaleString('id-ID')}</p>
                                  </div>
                                </>
                              );
                            })()}
                          </div>
                        </div>

                        <div className="border border-emerald-200 rounded-xl overflow-hidden shadow-sm">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-emerald-900 text-white text-[10px] uppercase tracking-wider">
                                <th className="p-4 font-bold">Nama Relawan</th>
                                <th className="p-4 font-bold">Divisi</th>
                                <th className="p-4 font-bold text-center">Status Sholat</th>
                                <th className="p-4 font-bold">Keterangan</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-emerald-50">
                              {relawanSPPGList
                                .filter(r => r.status === 'aktif' && (!selectedDivisiRekap || r.divisi === selectedDivisiRekap))
                                .sort((a, b) => a.nama_relawan.localeCompare(b.nama_relawan))
                                .map((relawan, idx) => {
                                  const absSholat = absensiSholatList.find(a => a.id_relawan === relawan.id && a.tanggal === selectedDate);
                                  return (
                                    <tr key={relawan.id} className={`text-xs ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                                      <td className="p-4 font-bold text-gray-800">{relawan.nama_relawan}</td>
                                      <td className="p-4 text-gray-500 font-medium">{relawan.divisi}</td>
                                      <td className="p-4 text-center">
                                        {absSholat ? (
                                          <span className={`px-3 py-1 rounded-full text-[9px] font-black ${
                                            (absSholat.status_sholat === 'Sholat Berjamaah' || absSholat.status_sholat === 'Sholat Sendiri' || (absSholat.status_sholat as string) === 'Sholat') ? 'bg-green-100 text-green-700' :
                                            absSholat.status_sholat === 'Tidak Sholat' ? 'bg-red-100 text-red-700' :
                                            'bg-blue-100 text-blue-700'
                                          }`}>
                                            {absSholat.status_sholat.toUpperCase()}
                                          </span>
                                        ) : (
                                          <span className="text-gray-300 italic font-medium">BELUM ABSEN</span>
                                        )}
                                      </td>
                                      <td className="p-4 text-gray-400 italic">
                                        {absSholat?.keterangan || '-'}
                                      </td>
                                    </tr>
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                        <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                          <p className="text-[10px] text-gray-400 italic">Laporan ini dihasilkan secara otomatis oleh Sistem SPPG PURWOREJO 4 pada {new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}</p>
                        </div>
                      </div>

                      {/* DAFTAR KEHADIRAN RELAWAN */}
                      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                        <h2 className="text-xl font-bold text-gray-800 mb-6">Daftar Kehadiran Relawan</h2>
                        <div className="overflow-x-auto">
                          <table className="w-full text-left border-collapse">
                            <thead>
                              <tr className="bg-gray-50 text-gray-700 text-sm">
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
                                  
                                  const renderSholatCell = (absSholat: AbsensiSholat | undefined) => (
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
                                  );

                                  return (
                                    <tr key={relawan.id} className="text-sm hover:bg-gray-50">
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
                                  );
                                })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: PIC & RELAWAN MANAGEMENT */}
            {activeTab === 'mgmt' && hasPermission('manage_pic_relawan') && (
              <div className="space-y-6">
                <input
                  type="file"
                  ref={csvInputRef}
                  onChange={handleCSVImport}
                  accept=".csv"
                  className="hidden"
                />
                {/* SUB-TABS */}
                <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
                  {[
                    { id: 'pic_relawan', label: 'PIC Relawan', icon: User },
                    { id: 'relawan_sppg', label: 'Relawan SPPG PURWOREJO 4', icon: Users },
                    { id: 'pic_sekolah', label: 'PIC Sekolah', icon: Building2 },
                    { id: 'pic_3b', label: 'PIC 3B', icon: UserPlus },
                    { id: 'divisi', label: 'Divisi', icon: LayoutGrid },
                    ...(hasPermission('manage_sop') ? [{ id: 'sop', label: 'SOP', icon: FileText }] : []),
                    ...(hasPermission('manage_evaluasi') ? [{ id: 'evaluasi', label: 'Evaluasi Kinerja', icon: Star }] : [])
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      onClick={() => { setActiveMgmtSubTab(tab.id as any); handleMgmtReset(); }}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold transition-colors ${
                        activeMgmtSubTab === tab.id ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      <tab.icon className="w-4 h-4" />
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* FORM */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    {editingMgmtId ? <Edit className="w-6 h-6 text-blue-600" /> : <Save className="w-6 h-6 text-blue-600" />}
                    {editingMgmtId ? 'Update Data' : 'Tambah Data Baru'}
                  </h2>
                  <form onSubmit={handleMgmtSubmit} className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      {activeMgmtSubTab === 'pic_relawan' && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama PIC</label>
                            <input type="text" value={picRelawanForm.nama_pic} onChange={(e) => setPicRelawanForm({...picRelawanForm, nama_pic: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama Lengkap" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">No. HP</label>
                            <input type="text" value={picRelawanForm.no_hp} onChange={(e) => setPicRelawanForm({...picRelawanForm, no_hp: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="08xxx" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Divisi</label>
                            <input type="text" value={picRelawanForm.divisi} onChange={(e) => setPicRelawanForm({...picRelawanForm, divisi: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Divisi Kerja" required />
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'relawan_sppg' && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama Relawan</label>
                            <input type="text" value={relawanSPPGForm.nama_relawan} onChange={(e) => setRelawanSPPGForm({...relawanSPPGForm, nama_relawan: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama Lengkap" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Divisi</label>
                            <select value={relawanSPPGForm.divisi} onChange={(e) => setRelawanSPPGForm({...relawanSPPGForm, divisi: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required>
                              <option value="">Pilih Divisi</option>
                              {divisiList.map(d => <option key={d.id} value={d.nama_divisi}>{d.nama_divisi}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">No. HP</label>
                            <input type="text" value={relawanSPPGForm.no_hp} onChange={(e) => setRelawanSPPGForm({...relawanSPPGForm, no_hp: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="08xxx" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Jenis Kelamin</label>
                            <select value={relawanSPPGForm.jenis_kelamin} onChange={(e) => setRelawanSPPGForm({...relawanSPPGForm, jenis_kelamin: e.target.value as any})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                              <option value="L">Laki-laki (L)</option>
                              <option value="P">Perempuan (P)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Jabatan</label>
                            <select value={relawanSPPGForm.jabatan} onChange={(e) => setRelawanSPPGForm({...relawanSPPGForm, jabatan: e.target.value as any})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                              <option value="Relawan">Relawan</option>
                              <option value="PIC">PIC</option>
                              <option value="PIC Sekolah">PIC Sekolah</option>
                              <option value="Kader 3B">Kader 3B</option>
                              <option value="PIC 3B">PIC 3B</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Status</label>
                            <select value={relawanSPPGForm.status} onChange={(e) => setRelawanSPPGForm({...relawanSPPGForm, status: e.target.value as any})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none">
                              <option value="aktif">Aktif</option>
                              <option value="nonaktif">Nonaktif</option>
                            </select>
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'divisi' && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama Divisi</label>
                            <input type="text" value={divisiForm.nama_divisi} onChange={(e) => setDivisiForm({...divisiForm, nama_divisi: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama Divisi" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama PIC</label>
                            <input type="text" value={divisiForm.nama_pic} onChange={(e) => setDivisiForm({...divisiForm, nama_pic: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama PIC" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Jam Masuk (Shift)</label>
                            <input type="text" value={divisiForm.jam_masuk} onChange={(e) => setDivisiForm({...divisiForm, jam_masuk: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Contoh: 07:00 atau 05:00, 19:00" required />
                            <p className="text-[10px] text-gray-500 mt-1 italic">Gunakan format HH:mm. Pisahkan dengan koma jika ada lebih dari satu shift.</p>
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'pic_sekolah' && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama Sekolah</label>
                            <input type="text" value={picSekolahForm.nama_sekolah} onChange={(e) => setPicSekolahForm({...picSekolahForm, nama_sekolah: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama Sekolah" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama PIC</label>
                            <input type="text" value={picSekolahForm.nama_pic} onChange={(e) => setPicSekolahForm({...picSekolahForm, nama_pic: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama PIC" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">No. HP</label>
                            <input type="text" value={picSekolahForm.no_hp} onChange={(e) => setPicSekolahForm({...picSekolahForm, no_hp: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="08xxx" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Alamat</label>
                            <input type="text" value={picSekolahForm.alamat} onChange={(e) => setPicSekolahForm({...picSekolahForm, alamat: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Alamat Sekolah" required />
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'pic_3b' && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama 3B</label>
                            <input type="text" value={pic3BForm.nama_3b} onChange={(e) => setPic3BForm({...pic3BForm, nama_3b: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama 3B" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama PIC</label>
                            <input type="text" value={pic3BForm.nama_pic} onChange={(e) => setPic3BForm({...pic3BForm, nama_pic: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama PIC" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Wilayah</label>
                            <input type="text" value={pic3BForm.wilayah} onChange={(e) => setPic3BForm({...pic3BForm, wilayah: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Wilayah" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">No. HP</label>
                            <input type="text" value={pic3BForm.no_hp} onChange={(e) => setPic3BForm({...pic3BForm, no_hp: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="08xxx" required />
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'pic_kader' && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Nama 3B</label>
                            <input type="text" value={picKaderForm.nama_kader} onChange={(e) => setPicKaderForm({...picKaderForm, nama_kader: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Nama 3B" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Area Tugas</label>
                            <input type="text" value={picKaderForm.area_tugas} onChange={(e) => setPicKaderForm({...picKaderForm, area_tugas: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Area Tugas" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">No. HP</label>
                            <input type="text" value={picKaderForm.no_hp} onChange={(e) => setPicKaderForm({...picKaderForm, no_hp: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="08xxx" required />
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'sop' && hasPermission('manage_sop') && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Divisi</label>
                            <select value={sopForm.divisi} onChange={(e) => setSopForm({...sopForm, divisi: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required>
                              <option value="">Pilih Divisi</option>
                              {divisiList.map(d => <option key={d.id} value={d.nama_divisi}>{d.nama_divisi}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Judul SOP</label>
                            <input type="text" value={sopForm.judul} onChange={(e) => setSopForm({...sopForm, judul: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Contoh: SOP Kebersihan Dapur" required />
                          </div>
                          <div className="md:col-span-2">
                            <label className="block text-sm font-bold text-gray-700 mb-1">Deskripsi</label>
                            <input type="text" value={sopForm.deskripsi} onChange={(e) => setSopForm({...sopForm, deskripsi: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Keterangan singkat" />
                          </div>
                          <div className="md:col-span-4">
                            <label className="block text-sm font-bold text-gray-700 mb-1">Poin Penilaian (Satu per baris)</label>
                            <textarea value={sopForm.poin_penilaian} onChange={(e) => setSopForm({...sopForm, poin_penilaian: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-32" placeholder="Contoh:&#10;Memakai celemek&#10;Mencuci tangan sebelum masak" required />
                          </div>
                        </>
                      )}
                      {activeMgmtSubTab === 'evaluasi' && hasPermission('manage_evaluasi') && (
                        <>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Relawan</label>
                            <select value={evaluasiForm.id_relawan} onChange={(e) => setEvaluasiForm({...evaluasiForm, id_relawan: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required>
                              <option value="">Pilih Relawan</option>
                              {relawanSPPGList.map(r => <option key={r.id} value={r.id}>{r.nama_relawan} ({r.divisi})</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Periode</label>
                            <input type="text" value={evaluasiForm.periode} onChange={(e) => setEvaluasiForm({...evaluasiForm, periode: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Contoh: April 2024" required />
                          </div>
                          <div>
                            <label className="block text-sm font-bold text-gray-700 mb-1">Skor SOP (0-100)</label>
                            <input type="number" min="0" max="100" value={evaluasiForm.skor_sop} onChange={(e) => setEvaluasiForm({...evaluasiForm, skor_sop: parseInt(e.target.value) || 0})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required />
                          </div>
                          <div className="md:col-span-1">
                            <label className="block text-sm font-bold text-gray-700 mb-1">Catatan</label>
                            <input type="text" value={evaluasiForm.catatan} onChange={(e) => setEvaluasiForm({...evaluasiForm, catatan: e.target.value})} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Catatan evaluasi" />
                          </div>
                        </>
                      )}
                    </div>
                    <div className="flex gap-2 pt-4">
                      <button type="submit" disabled={isSubmittingMgmt} className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-8 rounded-lg transition-colors flex items-center gap-2 disabled:bg-blue-400">
                        {isSubmittingMgmt ? <Loader2 className="w-4 h-4 animate-spin" /> : editingMgmtId ? <Edit className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                        {editingMgmtId ? 'Update' : 'Simpan'}
                      </button>
                      <button type="button" onClick={handleMgmtReset} className="bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-8 rounded-lg transition-colors">Reset</button>
                    </div>
                  </form>
                </div>

                {/* LIST / TABLE */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <h2 className="text-xl font-bold text-gray-800">Daftar Data</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={handleDownloadTemplate}
                        className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg font-bold hover:bg-gray-200 transition-colors text-sm"
                      >
                        <Download className="w-4 h-4" />
                        Template
                      </button>
                      <button
                        onClick={() => csvInputRef.current?.click()}
                        disabled={isImportingCSV}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 transition-colors text-sm disabled:bg-green-400"
                      >
                        {isImportingCSV ? <Loader2 className="w-4 h-4 animate-spin" /> : <Files className="w-4 h-4" />}
                        Import CSV
                      </button>
                      <div className="relative">
                        <input
                          type="text"
                          placeholder="Cari data..."
                          value={mgmtSearchQuery}
                          onChange={(e) => setMgmtSearchQuery(e.target.value)}
                          className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none w-full md:w-64"
                        />
                        <Users className="w-5 h-5 text-gray-400 absolute left-3 top-2.5" />
                      </div>
                    </div>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[800px] text-left border-collapse whitespace-nowrap">
                      <thead>
                        <tr className="bg-gray-50 text-gray-700 text-sm">
                          <th className="p-3 border-b font-semibold">ID</th>
                          {activeMgmtSubTab === 'pic_relawan' && (
                            <>
                              <th className="p-3 border-b font-semibold">Nama PIC</th>
                              <th className="p-3 border-b font-semibold">No. HP</th>
                              <th className="p-3 border-b font-semibold">Divisi</th>
                            </>
                          )}
                          {activeMgmtSubTab === 'relawan_sppg' && (
                            <>
                              <th className="p-3 border-b font-semibold">Nama Relawan</th>
                              <th className="p-3 border-b font-semibold">Divisi</th>
                              <th className="p-3 border-b font-semibold">No. HP</th>
                              <th className="p-3 border-b font-semibold">JK</th>
                              <th className="p-3 border-b font-semibold">Jabatan</th>
                              <th className="p-3 border-b font-semibold">Status</th>
                            </>
                          )}
                          {activeMgmtSubTab === 'divisi' && (
                            <>
                              <th className="p-3 border-b font-semibold">Nama Divisi</th>
                              <th className="p-3 border-b font-semibold">Nama PIC</th>
                            </>
                          )}
                          {activeMgmtSubTab === 'pic_sekolah' && (
                            <>
                              <th className="p-3 border-b font-semibold">Nama Sekolah</th>
                              <th className="p-3 border-b font-semibold">Nama PIC</th>
                              <th className="p-3 border-b font-semibold">No. HP</th>
                              <th className="p-3 border-b font-semibold">Alamat</th>
                            </>
                          )}
                          {activeMgmtSubTab === 'pic_kader' && (
                            <>
                              <th className="p-3 border-b font-semibold">Nama 3B</th>
                              <th className="p-3 border-b font-semibold">Nama PIC</th>
                              <th className="p-3 border-b font-semibold">Wilayah</th>
                              <th className="p-3 border-b font-semibold">No. HP</th>
                            </>
                          )}
                          {activeMgmtSubTab === 'sop' && hasPermission('manage_sop') && (
                            <>
                              <th className="p-3 border-b font-semibold">Divisi</th>
                              <th className="p-3 border-b font-semibold">Judul SOP</th>
                              <th className="p-3 border-b font-semibold">Poin Penilaian</th>
                            </>
                          )}
                          {activeMgmtSubTab === 'evaluasi' && hasPermission('manage_evaluasi') && (
                            <>
                              <th className="p-3 border-b font-semibold">Relawan</th>
                              <th className="p-3 border-b font-semibold">Divisi</th>
                              <th className="p-3 border-b font-semibold">Periode</th>
                              <th className="p-3 border-b font-semibold text-center">Skor Hadir</th>
                              <th className="p-3 border-b font-semibold text-center">Skor SOP</th>
                              <th className="p-3 border-b font-semibold text-center">Total</th>
                            </>
                          )}
                          <th className="p-3 border-b font-semibold text-center">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(activeMgmtSubTab === 'pic_relawan' ? picRelawanList : 
                          activeMgmtSubTab === 'relawan_sppg' ? relawanSPPGList : 
                          activeMgmtSubTab === 'pic_sekolah' ? picSekolahList : 
                          activeMgmtSubTab === 'divisi' ? divisiList : 
                          activeMgmtSubTab === 'sop' ? sopList :
                          activeMgmtSubTab === 'evaluasi' ? evaluasiList : pic3BList)
                          .filter(item => {
                            const search = mgmtSearchQuery.toLowerCase();
                            return Object.values(item).some(val => String(val).toLowerCase().includes(search));
                          })
                          .sort((a, b) => {
                            const nameA = (a as any).nama_pic || (a as any).nama_relawan || (a as any).nama_sekolah || (a as any).nama_kader || '';
                            const nameB = (b as any).nama_pic || (b as any).nama_relawan || (b as any).nama_sekolah || (b as any).nama_kader || '';
                            return nameA.localeCompare(nameB);
                          })
                          .map((item) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="p-3 border-b text-sm font-mono font-bold text-blue-600">{item.id}</td>
                              {activeMgmtSubTab === 'pic_relawan' && (
                                <>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_pic}</td>
                                  <td className="p-3 border-b text-sm">
                                    <div className="flex items-center gap-2">
                                      {(item as any).no_hp}
                                      {(item as any).no_hp && (
                                        <a 
                                          href={getWAUrl((item as any).no_hp)} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-emerald-600 hover:text-emerald-700 p-1 bg-emerald-50 rounded-full transition-colors"
                                          title="Hubungi via WA"
                                        >
                                          <Share2 className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-3 border-b text-sm">{(item as any).divisi}</td>
                                </>
                              )}
                              {activeMgmtSubTab === 'relawan_sppg' && (
                                <>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_relawan}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).divisi}</td>
                                  <td className="p-3 border-b text-sm">
                                    <div className="flex items-center gap-2">
                                      {(item as any).no_hp}
                                      {(item as any).no_hp && (
                                        <a 
                                          href={getWAUrl((item as any).no_hp)} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-emerald-600 hover:text-emerald-700 p-1 bg-emerald-50 rounded-full transition-colors"
                                          title="Hubungi via WA"
                                        >
                                          <Share2 className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-3 border-b text-sm">{(item as any).jenis_kelamin}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).jabatan}</td>
                                  <td className="p-3 border-b text-sm">
                                    <span className={`px-2 py-1 rounded-full text-xs font-bold ${(item as any).status === 'aktif' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                      {(item as any).status}
                                    </span>
                                  </td>
                                </>
                              )}
                              {activeMgmtSubTab === 'divisi' && (
                                <>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_divisi}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_pic}</td>
                                </>
                              )}
                              {activeMgmtSubTab === 'pic_sekolah' && (
                                <>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_sekolah}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_pic}</td>
                                  <td className="p-3 border-b text-sm">
                                    <div className="flex items-center gap-2">
                                      {(item as any).no_hp}
                                      {(item as any).no_hp && (
                                        <a 
                                          href={getWAUrl((item as any).no_hp)} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-emerald-600 hover:text-emerald-700 p-1 bg-emerald-50 rounded-full transition-colors"
                                          title="Hubungi via WA"
                                        >
                                          <Share2 className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-3 border-b text-sm truncate max-w-[200px]" title={(item as any).alamat}>{(item as any).alamat}</td>
                                </>
                              )}
                              {activeMgmtSubTab === 'pic_kader' && (
                                <>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_kader}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).nama_pic}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).wilayah}</td>
                                  <td className="p-3 border-b text-sm">
                                    <div className="flex items-center gap-2">
                                      {(item as any).no_hp}
                                      {(item as any).no_hp && (
                                        <a 
                                          href={getWAUrl((item as any).no_hp)} 
                                          target="_blank" 
                                          rel="noopener noreferrer"
                                          className="text-emerald-600 hover:text-emerald-700 p-1 bg-emerald-50 rounded-full transition-colors"
                                          title="Hubungi via WA"
                                        >
                                          <Share2 className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  </td>
                                </>
                              )}
                              {activeMgmtSubTab === 'sop' && hasPermission('manage_sop') && (
                                <>
                                  <td className="p-3 border-b text-sm">{(item as any).divisi}</td>
                                  <td className="p-3 border-b text-sm font-bold">{(item as any).judul}</td>
                                  <td className="p-3 border-b text-sm">
                                    <ul className="list-disc list-inside text-[10px] text-gray-600">
                                      {(item as any).poin_penilaian?.map((p: string, idx: number) => (
                                        <li key={idx}>{p}</li>
                                      ))}
                                    </ul>
                                  </td>
                                </>
                              )}
                              {activeMgmtSubTab === 'evaluasi' && hasPermission('manage_evaluasi') && (
                                <>
                                  <td className="p-3 border-b text-sm font-bold">{(item as any).nama_relawan}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).divisi}</td>
                                  <td className="p-3 border-b text-sm">{(item as any).periode}</td>
                                  <td className="p-3 border-b text-sm text-center">
                                    <span className={`font-bold ${(item as any).skor_kehadiran >= 80 ? 'text-green-600' : (item as any).skor_kehadiran >= 60 ? 'text-orange-600' : 'text-red-600'}`}>
                                      {(item as any).skor_kehadiran}
                                    </span>
                                  </td>
                                  <td className="p-3 border-b text-sm text-center">
                                    <span className={`font-bold ${(item as any).skor_sop >= 80 ? 'text-green-600' : (item as any).skor_sop >= 60 ? 'text-orange-600' : 'text-red-600'}`}>
                                      {(item as any).skor_sop}
                                    </span>
                                  </td>
                                  <td className="p-3 border-b text-sm text-center">
                                    <div className="flex flex-col items-center">
                                      <span className={`text-lg font-black ${(item as any).skor_total >= 80 ? 'text-green-600' : (item as any).skor_total >= 60 ? 'text-orange-600' : 'text-red-600'}`}>
                                        {(item as any).skor_total}
                                      </span>
                                      <span className="text-[10px] text-gray-400">{(item as any).catatan}</span>
                                    </div>
                                  </td>
                                </>
                              )}
                              <td className="p-3 border-b text-center">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => handleMgmtEdit(item)} className="text-blue-500 hover:bg-blue-50 p-2 rounded-full transition-colors" title="Edit"><Edit className="w-4 h-4" /></button>
                                  <button onClick={() => handleMgmtDelete(item.id, (item as any).nama_relawan || (item as any).nama_pic || (item as any).nama_sekolah || (item as any).nama_kader || (item as any).nama_divisi || 'data ini')} className="text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors" title="Hapus"><Trash2 className="w-4 h-4" /></button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
            {activeTab === 'sekolah' && hasPermission('manage_sekolah') && (
              <SekolahManagement setActiveTab={(tab) => setActiveTab(tab as any)} />
            )}

            {activeTab === 'inventory' && hasPermission('manage_inventory') && (
              <InventoryManagement />
            )}

            {activeTab === 'minyak' && hasPermission('manage_minyak') && (
              <MinyakManagement />
            )}

            {activeTab === 'akuntansi' && (hasPermission('manage_akuntansi') || hasPermission('manage_minyak') || hasPermission('manage_payroll')) && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 overflow-x-auto">
                  <div className="flex gap-2 min-w-max">
                    {[
                      ...(hasPermission('manage_payroll') || hasPermission('manage_akuntansi') ? [{ id: 'payroll', label: 'Payroll', icon: ClipboardList }] : [])
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveAkuntansiSubTab(tab.id as any)}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                          activeAkuntansiSubTab === tab.id ? 'bg-blue-600 text-white shadow-md' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {activeAkuntansiSubTab === 'payroll' && (hasPermission('manage_payroll') || hasPermission('manage_akuntansi')) && (
                  <div className="space-y-6">
                    <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                      <h2 className="text-xl font-bold text-gray-800 mb-2">Manajemen Payroll</h2>
                      <p className="text-gray-600 mb-6">Kelola tarif dan rekapitulasi gaji relawan.</p>
                      {/* Payroll content will be handled by the existing payroll tab logic if we want to integrate it here */}
                      <div className="p-8 text-center bg-gray-50 rounded-xl border border-dashed border-gray-300">
                        <p className="text-gray-500 italic">Gunakan tab &quot;Payroll&quot; utama untuk manajemen gaji lengkap, atau kami akan memindahkan fiturnya ke sini sepenuhnya jika diperlukan.</p>
                        <button onClick={() => setActiveTab('payroll')} className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg font-bold hover:bg-blue-700 transition-colors">
                          Buka Tab Payroll
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {/* TAB: ROLES & PERMISSIONS */}
            {activeTab === 'roles' && hasPermission('manage_roles') && (
              <div className="space-y-6">
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <Shield className="w-6 h-6 text-blue-600" />
                    Manajemen Peran & Izin
                  </h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 text-gray-600 border-b">
                          <th className="p-3 font-semibold">Peran</th>
                          <th className="p-3 font-semibold">Izin Akses</th>
                          <th className="p-3 font-semibold text-center w-24">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {Object.keys(DEFAULT_ROLES).map((role) => {
                          const permissions = customRoles[role] || DEFAULT_ROLES[role] || [];
                          return (
                            <tr key={role} className="border-b hover:bg-gray-50">
                              <td className="p-3 font-medium capitalize">{role.replace('_', ' ')}</td>
                              <td className="p-3">
                                <div className="flex flex-wrap gap-1">
                                  {permissions.map(p => {
                                    const permDef = AVAILABLE_PERMISSIONS.find(ap => ap.id === p);
                                    return (
                                      <span key={p} className="bg-blue-100 text-blue-700 text-[10px] px-2 py-0.5 rounded-full font-medium">
                                        {permDef ? permDef.label : p}
                                      </span>
                                    );
                                  })}
                                </div>
                              </td>
                              <td className="p-3 text-center">
                                <button
                                  onClick={() => {
                                    setEditingRole(role);
                                    setRolePermissions(permissions);
                                  }}
                                  className="p-1.5 text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                                  title="Edit Izin"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Edit Role Modal */}
                {editingRole && (
                  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full flex flex-col max-h-[90vh]">
                      <div className="p-6 border-b flex justify-between items-center">
                        <h3 className="text-lg font-bold text-gray-800">Edit Izin: <span className="capitalize">{editingRole.replace('_', ' ')}</span></h3>
                        <button onClick={() => setEditingRole(null)} className="text-gray-500 hover:text-gray-700">
                          <XCircle className="w-6 h-6" />
                        </button>
                      </div>
                      <div className="p-6 overflow-y-auto flex-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {AVAILABLE_PERMISSIONS.map((perm) => (
                            <label key={perm.id} className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                              rolePermissions.includes(perm.id) ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200 hover:bg-gray-50'
                            }`}>
                              <input
                                type="checkbox"
                                checked={rolePermissions.includes(perm.id)}
                                onChange={() => togglePermission(perm.id)}
                                className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                              />
                              <div>
                                <p className="text-sm font-bold text-gray-800">{perm.label}</p>
                                <p className="text-xs text-gray-500">{perm.description}</p>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                      <div className="p-6 border-t flex justify-end gap-3">
                        <button
                          onClick={() => setEditingRole(null)}
                          className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          Batal
                        </button>
                        <button
                          onClick={handleSaveRolePermissions}
                          disabled={isSavingRole}
                          className="px-6 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold rounded-lg transition-colors flex items-center gap-2"
                        >
                          {isSavingRole && <Loader2 className="w-4 h-4 animate-spin" />}
                          Simpan Perubahan
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TAB: PAYROLL */}
            {activeTab === 'payroll' && hasPermission('manage_payroll') && (
              <div className="space-y-6">
                {/* Integration Info */}
                <div className="bg-blue-50 p-4 rounded-xl border border-blue-200 flex items-center gap-3">
                  <Info className="w-5 h-5 text-blue-600" />
                  <p className="text-sm text-blue-700">
                    Payroll terintegrasi otomatis dengan absensi. Relawan yang berstatus <b>HADIR</b> atau <b>TERLAMBAT</b> akan dihitung 1 hari kerja sesuai rate jabatannya.
                  </p>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <ClipboardList className="w-6 h-6 text-blue-600" />
                    Pengaturan Payroll Rate/Hari
                  </h2>
                  <form onSubmit={handlePayrollSubmit} className="space-y-4 mb-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Peran/Jabatan</label>
                        <input
                          type="text"
                          value={payrollRole || ""}
                          onChange={(e) => setPayrollRole(e.target.value)}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          placeholder="Contoh: PIC, Relawan"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Rate per Hari (Rp)</label>
                        <input
                          type="number"
                          value={payrollRate || ""}
                          onChange={(e) => setPayrollRate(e.target.value)}
                          required
                          className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                          placeholder="Contoh: 150000"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isSubmittingPayroll}
                      className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2 disabled:bg-blue-400"
                    >
                      {isSubmittingPayroll ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      {editingPayrollId ? 'Update Rate' : 'Tambah Rate'}
                    </button>
                    {editingPayrollId && (
                      <button
                        type="button"
                        onClick={() => { setEditingPayrollId(null); setPayrollRole(''); setPayrollRate(''); }}
                        className="ml-2 bg-gray-500 hover:bg-gray-600 text-white font-bold py-2 px-6 rounded-lg transition-colors"
                      >
                        Batal
                      </button>
                    )}
                  </form>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b">
                          <th className="p-3">Peran</th>
                          <th className="p-3">Rate per Hari</th>
                          <th className="p-3">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {payrollRates.map((r) => (
                          <tr key={r.id} className="border-b hover:bg-gray-50">
                            <td className="p-3">{r.role}</td>
                            <td className="p-3">Rp {r.rate.toLocaleString('id-ID')}</td>
                            <td className="p-3">
                              <button onClick={() => { setEditingPayrollId(r.id); setPayrollRole(r.role); setPayrollRate(r.rate.toString()); }} className="text-blue-600 hover:bg-blue-50 p-2 rounded-full transition-colors mr-2" title="Edit"><Edit className="w-4 h-4" /></button>
                              <button onClick={() => handleDeletePayroll(r.id)} className="text-red-600 hover:bg-red-50 p-2 rounded-full transition-colors" title="Hapus"><Trash2 className="w-4 h-4" /></button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <TrendingUp className="w-6 h-6 text-emerald-600" />
                    Pengaturan Insentif (PIC Sekolah & PIC 3B)
                  </h2>
                  <p className="text-sm text-gray-500 mb-6">
                    Tentukan jumlah porsi (penerima manfaat) dan nilai insentif per hari. Data ini disinkronkan dengan hasil pemorsian.
                  </p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="font-bold text-blue-600 text-sm">Tier 1</p>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Max Porsi</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier1.max ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier1: {...incentiveConfig.tier1, max: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Insentif (Rp)</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier1.rate ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier1: {...incentiveConfig.tier1, rate: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="font-bold text-blue-600 text-sm">Tier 2</p>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Max Porsi</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier2.max ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier2: {...incentiveConfig.tier2, max: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Insentif (Rp)</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier2.rate ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier2: {...incentiveConfig.tier2, rate: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-4 p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="font-bold text-blue-600 text-sm">Tier 3</p>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Max Porsi</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier3.max ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier3: {...incentiveConfig.tier3, max: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Insentif (Rp)</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier3.rate ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier3: {...incentiveConfig.tier3, rate: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                      <p className="font-bold text-blue-600 text-sm">Tier 4 (Above Tier 3)</p>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Porsi</label>
                        <div className="px-3 py-2 bg-gray-200 text-gray-500 rounded-lg text-sm">&gt; {incentiveConfig.tier3.max}</div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Insentif (Rp)</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.tier4.rate ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, tier4: {...incentiveConfig.tier4, rate: parseInt(e.target.value) || 0}})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                        />
                      </div>
                    </div>

                    <div className="space-y-4 p-4 bg-emerald-50 rounded-xl border border-emerald-100">
                      <p className="font-bold text-emerald-600 text-sm">Insentif Per Foodtray</p>
                      <div>
                        <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Rate per Box/Foodtray</label>
                        <input 
                          type="number" 
                          value={incentiveConfig.foodtrayRate ?? 0} 
                          onChange={(e) => setIncentiveConfig({...incentiveConfig, foodtrayRate: parseInt(e.target.value) || 0})}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-emerald-500" 
                          placeholder="Contoh: 1000"
                        />
                      </div>
                      <p className="text-[10px] text-emerald-600 italic leading-tight">Jika porsi memiliki data box (foodtray), sistem otomatis menggunakan rate ini sebagai prioritas.</p>
                    </div>

                    <div className="space-y-4 p-4 bg-blue-50 rounded-xl border border-blue-100 lg:col-span-1">
                      <p className="font-bold text-blue-600 text-sm">Gaji Tambahan Hari Jumat (Relawan & PIC)</p>
                      <div className="grid grid-cols-1 gap-4">
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Gaji Tambahan Relawan (Rp)</label>
                          <input 
                            type="number" 
                            value={incentiveConfig.fridayBonusRelawan ?? 0} 
                            onChange={(e) => setIncentiveConfig({...incentiveConfig, fridayBonusRelawan: parseInt(e.target.value) || 0})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-gray-500 uppercase mb-1">Gaji Tambahan PIC (Rp)</label>
                          <input 
                            type="number" 
                            value={incentiveConfig.fridayBonusPIC ?? 0} 
                            onChange={(e) => setIncentiveConfig({...incentiveConfig, fridayBonusPIC: parseInt(e.target.value) || 0})}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-blue-500" 
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <button
                    onClick={handleSaveIncentiveConfig}
                    disabled={isSavingIncentive}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-6 rounded-lg transition-colors flex items-center gap-2 disabled:bg-emerald-400"
                  >
                    {isSavingIncentive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    Simpan Pengaturan Insentif
                  </button>
                </div>

                {/* CALCULATED PAYROLL FOR SELECTED DATE */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
                      <BarChart3 className="w-6 h-6 text-green-600" />
                      Estimasi Payroll Hari Ini ({selectedDate})
                    </h2>
                    <div className="bg-green-100 text-green-700 px-4 py-2 rounded-lg font-bold">
                      Total: Rp {
                        relawanSPPGList
                          .filter(r => r.status === 'aktif')
                          .reduce((acc, r) => {
                            const abs = absensiMasukList.find(a => a.id_relawan === r.id && a.tanggal === selectedDate);
                            const isWorking = abs && (abs.status === 'hadir' || abs.status === 'terlambat');
                            if (isWorking) {
                              const rate = payrollRates.find(pr => pr.role.toLowerCase() === r.jabatan.toLowerCase())?.rate || 0;
                              let bonus = 0;
                              if (getIndonesianDay(selectedDate) === 'Jumat') {
                                if (r.jabatan === 'PIC') bonus = incentiveConfig.fridayBonusPIC;
                                else if (r.jabatan === 'Relawan') bonus = incentiveConfig.fridayBonusRelawan;
                              }
                              
                              let dailyIncentive = 0;
                              if (r.jabatan === 'PIC Sekolah' || r.jabatan === 'Kader 3B' || r.jabatan === 'PIC 3B') {
                                const dayDists = distributions.filter(d => 
                                  (d.picSekolah === r.nama_relawan || d.pic3B === r.nama_relawan) && 
                                  d.status === 'PEMORSIAN_SELESAI'
                                );
                                const dailyBeneficiaries = dayDists.reduce((sum, d) => sum + (d.porsiKecil || 0) + (d.porsiBesar || 0), 0);
                                const totalFoodtrays = dayDists.reduce((sum, d) => sum + (d.totalOmpreng || 0), 0);
                                dailyIncentive = calculateDailyIncentive(dailyBeneficiaries, totalFoodtrays);
                              }
                              
                              return acc + rate + bonus + dailyIncentive;
                            }
                            return acc;
                          }, 0).toLocaleString('id-ID')
                      }
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-gray-50 text-gray-700 text-sm">
                          <th className="p-3 border-b font-semibold">Nama Relawan</th>
                          <th className="p-3 border-b font-semibold">Jabatan</th>
                          <th className="p-3 border-b font-semibold">Status Absen</th>
                          <th className="p-3 border-b font-semibold">Rate</th>
                          <th className="p-3 border-b font-semibold">Gaji Tambahan Hari Jumat</th>
                          <th className="p-3 border-b font-semibold">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {relawanSPPGList
                          .filter(r => r.status === 'aktif')
                          .sort((a, b) => a.nama_relawan.localeCompare(b.nama_relawan))
                          .map(r => {
                            const abs = absensiMasukList.find(a => a.id_relawan === r.id && a.tanggal === selectedDate);
                            const rate = payrollRates.find(pr => pr.role.toLowerCase() === r.jabatan.toLowerCase())?.rate || 0;
                            const isWorking = abs && (abs.status === 'hadir' || abs.status === 'terlambat');
                            
                            let bonus = 0;
                            if (isWorking && getIndonesianDay(selectedDate) === 'Jumat') {
                              if (r.jabatan === 'PIC') bonus = incentiveConfig.fridayBonusPIC;
                              else if (r.jabatan === 'Relawan') bonus = incentiveConfig.fridayBonusRelawan;
                            }
                            
                            let dailyIncentive = 0;
                            if (isWorking && (r.jabatan === 'PIC Sekolah' || r.jabatan === 'Kader 3B' || r.jabatan === 'PIC 3B')) {
                              const dayDists = distributions.filter(d => 
                                (d.picSekolah === r.nama_relawan || d.pic3B === r.nama_relawan) && 
                                d.status === 'PEMORSIAN_SELESAI'
                              );
                              const dailyBeneficiaries = dayDists.reduce((sum, d) => sum + (d.porsiKecil || 0) + (d.porsiBesar || 0), 0);
                              const totalFoodtrays = dayDists.reduce((sum, d) => sum + (d.totalOmpreng || 0), 0);
                              dailyIncentive = calculateDailyIncentive(dailyBeneficiaries, totalFoodtrays);
                            }
                            
                            const total = isWorking ? rate + bonus + dailyIncentive : 0;
                            
                            return (
                              <tr key={r.id} className="text-sm hover:bg-gray-50">
                                <td className="p-3 border-b font-bold">
                                  {r.nama_relawan}
                                  {bonus > 0 && <span className="ml-2 text-[8px] bg-blue-100 text-blue-600 px-1 rounded uppercase font-bold">Gaji Tambahan Jumat</span>}
                                  {dailyIncentive > 0 && <span className="ml-2 text-[8px] bg-emerald-100 text-emerald-600 px-1 rounded uppercase font-bold">Gaji Tambahan Hari Jumat</span>}
                                </td>
                                <td className="p-3 border-b">{r.jabatan}</td>
                                <td className="p-3 border-b">
                                  {abs ? (
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      abs.status === 'hadir' ? 'bg-green-100 text-green-700' :
                                      abs.status === 'terlambat' ? 'bg-yellow-100 text-yellow-700' :
                                      abs.status === 'izin' ? 'bg-blue-100 text-blue-700' :
                                      'bg-red-100 text-red-700'
                                    }`}>
                                      {abs.status.toUpperCase()}
                                    </span>
                                  ) : (
                                    <span className="text-gray-400 italic text-[10px]">Belum Absen</span>
                                  )}
                                </td>
                                <td className="p-3 border-b">Rp {rate.toLocaleString('id-ID')}</td>
                                <td className="p-3 border-b text-blue-600 font-semibold">Rp {dailyIncentive.toLocaleString('id-ID')}</td>
                                <td className="p-3 border-b font-bold text-green-600">Rp {total.toLocaleString('id-ID')}</td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* PERIODIC PAYROLL REPORT */}
                <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
                    <FileText className="w-6 h-6 text-blue-600" />
                    Laporan Payroll Per Periode
                  </h2>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Tanggal Mulai</label>
                      <input 
                        type="date" 
                        value={payrollStartDate} 
                        onChange={(e) => setPayrollStartDate(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Tanggal Selesai</label>
                      <input 
                        type="date" 
                        value={payrollEndDate} 
                        onChange={(e) => setPayrollEndDate(e.target.value)}
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    </div>
                  </div>

                  {(() => {
                    const periodData = relawanSPPGList
                      .filter(r => r.status === 'aktif')
                      .map(r => {
                        const relawanAttendance = absensiMasukForPeriod.filter(a => 
                          a.id_relawan === r.id && 
                          a.tanggal >= payrollStartDate && 
                          a.tanggal <= payrollEndDate &&
                          (a.status === 'hadir' || a.status === 'terlambat')
                        );

                        const workDays = relawanAttendance.length;
                        const rate = payrollRates.find(pr => pr.role.toLowerCase() === r.jabatan.toLowerCase())?.rate || 0;

                        const attendanceTotal = relawanAttendance.reduce((acc, curr) => {
                           let bonus = 0;
                           if (getIndonesianDay(curr.tanggal) === 'Jumat') {
                             if (r.jabatan === 'PIC') bonus = incentiveConfig.fridayBonusPIC;
                             else if (r.jabatan === 'Relawan') bonus = incentiveConfig.fridayBonusRelawan;
                           }
                           return acc + rate + bonus;
                        }, 0);
                        
                        // Calculate Incentives based on Daily Distributions
                        let totalIncentive = 0;
                        if (r.jabatan === 'PIC Sekolah' || r.jabatan === 'Kader 3B' || r.jabatan === 'PIC 3B') {
                          relawanAttendance.forEach(att => {
                            // Find all distributions completed by this relawan on this date
                            const dayDists = distributionsForPeriod.filter(d => {
                              const distDateStr = getWIBDate(d.createdAt?.toDate?.());
                              return distDateStr === att.tanggal && 
                                (d.picSekolah === r.nama_relawan || d.pic3B === r.nama_relawan) && 
                                d.status === 'PEMORSIAN_SELESAI';
                            });
                            const dailyBeneficiaries = dayDists.reduce((sum, d) => sum + (d.porsiKecil || 0) + (d.porsiBesar || 0), 0);
                            const totalFoodtrays = dayDists.reduce((sum, d) => sum + (d.totalOmpreng || 0), 0);
                            totalIncentive += calculateDailyIncentive(dailyBeneficiaries, totalFoodtrays);
                          });
                        }
                        
                        return {
                          id: r.id,
                          nama: r.nama_relawan,
                          jabatan: r.jabatan,
                          days: workDays,
                          rate: rate,
                          incentive: totalIncentive,
                          total: attendanceTotal + totalIncentive
                        };
                      })
                      .filter(r => r.days > 0 || r.incentive > 0)
                      .sort((a, b) => a.nama.localeCompare(b.nama));

                    const grandTotal = periodData.reduce((acc, r) => acc + r.total, 0);

                    return (
                      <div className="space-y-4">
                        <div className="flex flex-wrap gap-2">
                          <button 
                            onClick={() => downloadPayrollExcel(periodData)}
                            className="bg-green-600 hover:bg-green-700 text-white text-xs font-bold py-2 px-4 rounded flex items-center gap-2"
                          >
                            <Download className="w-3 h-3" /> Excel
                          </button>
                          <button 
                            onClick={downloadPayrollPDF}
                            className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold py-2 px-4 rounded flex items-center gap-2"
                          >
                            <FileText className="w-3 h-3" /> Cetak PDF
                          </button>
                          <button 
                            onClick={() => window.print()}
                            className="bg-gray-600 hover:bg-gray-700 text-white text-xs font-bold py-2 px-4 rounded flex items-center gap-2"
                          >
                            <Printer className="w-3 h-3" /> Print
                          </button>
                          <button 
                            onClick={() => sharePayrollWhatsApp(periodData)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold py-2 px-4 rounded flex items-center gap-2"
                          >
                            <Share2 className="w-3 h-3" /> WhatsApp
                          </button>
                        </div>

                        <div id="payroll-report-content" className="bg-white p-4 md:p-8 border border-gray-200 rounded-xl shadow-lg max-w-4xl mx-auto">
                          <div className="flex flex-col md:flex-row justify-between items-start border-b-2 border-blue-600 pb-6 mb-8 gap-4">
                            <div>
                              <h1 className="text-2xl md:text-3xl font-black text-blue-900 tracking-tighter">SPPG PURWOREJO 4 PAYROLL</h1>
                              <p className="text-blue-600 font-bold uppercase tracking-widest text-[10px] mt-1">YAYASAN AMANAH MULIA BERSERI</p>
                              <p className="text-gray-500 font-bold uppercase tracking-widest text-[10px] mt-1">Laporan Rekapitulasi Honor Relawan</p>
                            </div>
                            <div className="text-left md:text-right w-full md:w-auto">
                              <div className="bg-blue-600 text-white px-4 py-2 rounded-lg inline-block font-bold text-sm mb-2">
                                PERIODE LAPORAN
                              </div>
                              <p className="text-gray-700 font-bold">{payrollStartDate} s/d {payrollEndDate}</p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6 mb-8">
                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                              <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Total Relawan</p>
                              <p className="text-xl md:text-2xl font-black text-gray-800">{periodData.length}</p>
                            </div>
                            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                              <p className="text-[10px] text-gray-400 font-bold uppercase mb-1">Total Hari Kerja</p>
                              <p className="text-xl md:text-2xl font-black text-gray-800">{periodData.reduce((acc, r) => acc + r.days, 0)}</p>
                            </div>
                            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                              <p className="text-[10px] text-blue-400 font-bold uppercase mb-1">Total Insentif</p>
                              <p className="text-xl md:text-2xl font-black text-blue-700">Rp {periodData.reduce((acc, r) => acc + r.incentive, 0).toLocaleString('id-ID')}</p>
                            </div>
                            <div className="bg-emerald-50 p-4 rounded-xl border border-emerald-100">
                              <p className="text-[10px] text-emerald-400 font-bold uppercase mb-1">Total Pengeluaran</p>
                              <p className="text-xl md:text-2xl font-black text-emerald-700">Rp {grandTotal.toLocaleString('id-ID')}</p>
                            </div>
                          </div>

                          <div className="overflow-x-auto border border-gray-200 rounded-xl mb-8">
                            <table className="w-full text-left border-collapse">
                              <thead>
                                <tr className="bg-gray-800 text-white text-[10px] uppercase tracking-wider">
                                  <th className="p-4 font-bold">Nama Relawan</th>
                                  <th className="p-4 font-bold">Jabatan</th>
                                  <th className="p-4 font-bold text-center">Hari</th>
                                  <th className="p-4 font-bold text-right">Rate/Hari</th>
                                  <th className="p-4 font-bold text-right">Gaji Tambahan</th>
                                  <th className="p-4 font-bold text-right">Total Honor</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-100">
                                {periodData.map((r, idx) => (
                                  <tr key={r.id} className={`text-xs ${idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                                    <td className="p-4 font-bold text-gray-800">{r.nama}</td>
                                    <td className="p-4 text-gray-500 font-medium">{r.jabatan}</td>
                                    <td className="p-4 text-center font-black text-blue-600">{r.days}</td>
                                    <td className="p-4 text-right font-medium">Rp {r.rate.toLocaleString('id-ID')}</td>
                                    <td className="p-4 text-right text-blue-600 font-bold">Rp {r.incentive.toLocaleString('id-ID')}</td>
                                    <td className="p-4 text-right font-black text-gray-900">Rp {r.total.toLocaleString('id-ID')}</td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr className="bg-blue-900 text-white">
                                  <td colSpan={5} className="p-4 font-black text-right uppercase tracking-wider">Grand Total Keseluruhan</td>
                                  <td className="p-4 font-black text-right text-lg">Rp {grandTotal.toLocaleString('id-ID')}</td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>

                          <div className="flex justify-between items-end mt-12 pt-8 border-t border-gray-100">
                            <div className="text-[10px] text-gray-400 italic">
                              * Dokumen ini dihasilkan secara otomatis oleh Sistem SPPG PURWOREJO 4 pada {new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}
                            </div>
                            <div className="text-center w-48">
                              <p className="text-xs font-bold text-gray-800 mb-16">Mengetahui, PLO Akuntan SPPG PURWOREJO 4</p>
                              <div className="border-b border-gray-300 w-full mb-1"></div>
                              <p className="text-[10px] text-gray-400">(.........................................)</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      {/* Detail Modal */}
      {selectedDetail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full overflow-hidden animate-in zoom-in-95 duration-300 ring-1 ring-black/5">
            {/* Header */}
            <div className="bg-gradient-to-r from-blue-600 to-blue-800 p-5 text-white flex justify-between items-center relative">
              <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                <Truck className="w-32 h-32 -rotate-12 translate-x-12 translate-y-4" />
              </div>
              <div className="z-10">
                <div className="flex items-center gap-2 mb-1">
                  <div className="bg-white/20 p-1.5 rounded-lg">
                    <Info className="w-5 h-5 text-white" />
                  </div>
                  <span className="text-xs font-bold text-blue-100 uppercase tracking-widest">Detail Distribusi</span>
                </div>
                <h3 className="text-2xl font-black">{selectedDetail.sekolah}</h3>
              </div>
              <button 
                onClick={() => setSelectedDetail(null)}
                className="z-10 p-2 hover:bg-white/20 rounded-full transition-all group active:scale-95"
              >
                <X className="w-7 h-7" />
              </button>
            </div>

            <div className="p-0 overflow-y-auto max-h-[80vh]">
              {/* Status Timeline */}
              <div className="bg-gray-50 p-6 border-b border-gray-100">
                <div className="flex justify-between items-center mb-6">
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest">Status Perjalanan</h4>
                  <div className="flex items-center gap-2">
                    <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shadow-sm 
                      ${selectedDetail.status === 'RETUR_SELESAI' ? 'bg-green-100 text-green-700' : 
                        selectedDetail.status === 'PENDING' ? 'bg-gray-100 text-gray-600' : 'bg-blue-100 text-blue-700'}`}>
                      {selectedDetail.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>
                <div className="relative flex justify-between">
                  {/* Connector Line */}
                  <div className="absolute top-1/2 left-0 right-0 h-0.5 bg-gray-200 -translate-y-1/2 z-0"></div>
                  
                  {/* Steps */}
                  {[
                    { id: 'PEMORSIAN_SELESAI', icon: Utensils, label: 'Dapur', time: selectedDetail.createdAt },
                    { id: 'PENGEMASAN_SELESAI', icon: Package, label: 'Kemas', time: selectedDetail.waktuLoadingSelesai },
                    { id: 'LOADING_SELESAI', icon: Truck, label: 'Kirim', time: selectedDetail.waktuLoadingSelesai },
                    { id: 'SAMPAI_LOKASI', icon: MapPin, label: 'Tiba', time: selectedDetail.waktuTiba },
                    { id: 'RETUR_SELESAI', icon: RotateCcw, label: 'Retur', time: selectedDetail.waktuReturSelesai },
                  ].map((step, idx, arr) => {
                    const statuses = ['PENDING', 'PEMORSIAN_SELESAI', 'PENGEMASAN_SELESAI', 'LOADING_SELESAI', 'SAMPAI_LOKASI', 'RETUR_SELESAI'];
                    const currentIndex = statuses.indexOf(selectedDetail.status);
                    const stepIndex = statuses.indexOf(step.id);
                    const isCompleted = stepIndex <= currentIndex;
                    const isActive = stepIndex === currentIndex;
                    const Icon = step.icon;

                    return (
                      <div key={step.id} className="relative z-10 flex flex-col items-center gap-2 group">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-500
                          ${isCompleted ? 'bg-blue-600 border-blue-600 shadow-md shadow-blue-200' : 'bg-white border-gray-200'}
                          ${isActive ? 'ring-4 ring-blue-100' : ''}`}>
                          <Icon className={`w-5 h-5 ${isCompleted ? 'text-white' : 'text-gray-400'}`} />
                        </div>
                        <div className="text-center">
                          <p className={`text-[10px] font-bold uppercase transition-colors ${isCompleted ? 'text-gray-800' : 'text-gray-400'}`}>{step.label}</p>
                          {step.time && (
                            <p className="text-[9px] text-gray-500 font-mono">
                              {step.time?.toDate ? step.time.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="p-6 space-y-8">
                {/* Grid Info */}
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 group hover:border-blue-200 transition-all">
                    <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">PIC Sekolah</p>
                    <p className="text-sm font-bold text-gray-800 flex items-center gap-2">
                      <User className="w-4 h-4 text-blue-500" />
                      {selectedDetail.picSekolah || '-'}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 group hover:border-blue-200 transition-all">
                    <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Kader 3B</p>
                    <p className="text-sm font-bold text-gray-800 flex items-center gap-2">
                      <Users className="w-4 h-4 text-blue-500" />
                      {selectedDetail.pic3B || '-'}
                    </p>
                  </div>
                  <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 group hover:border-blue-200 transition-all col-span-2 md:col-span-1">
                    <p className="text-[10px] text-gray-500 font-bold uppercase mb-1">Dibuat Oleh</p>
                    <p className="text-[10px] font-mono text-gray-600 truncate">{selectedDetail.authorName || selectedDetail.authorUid}</p>
                  </div>
                </div>

                {/* Porsi Details */}
                <div>
                  <h4 className="text-xs font-black text-gray-800 uppercase tracking-widest mb-4 flex items-center gap-2">
                    <Package className="w-4 h-4 text-blue-600" /> Rincian Porsi Distribusi
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <div className="bg-blue-600 p-5 rounded-2xl shadow-lg relative overflow-hidden text-white group hover:scale-[1.02] transition-transform">
                        <div className="absolute top-0 right-0 p-4 opacity-20"><Files className="w-16 h-16" /></div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-blue-100 mb-1">Total Porsi Kecil</p>
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-black">{selectedDetail.porsiKecil}</span>
                          {(selectedDetail.alergiKecil ?? 0) > 0 && (
                            <span className="bg-red-500 px-2 py-0.5 rounded text-[10px] font-black uppercase">Alergi: {selectedDetail.alergiKecil}</span>
                          )}
                        </div>
                        <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 gap-2 text-xs font-bold text-blue-50">
                          <div className="flex justify-between"><span>SD:</span> <span>{Math.max(0, selectedDetail.porsiKecil - (selectedDetail.tendikKecil || 0) - (selectedDetail.alergiKecil || 0))}</span></div>
                          {selectedDetail.tendikKecil && <div className="flex justify-between"><span>Tendik:</span> <span>{selectedDetail.tendikKecil}</span></div>}
                        </div>
                      </div>

                      <div className="bg-indigo-600 p-5 rounded-2xl shadow-lg relative overflow-hidden text-white group hover:scale-[1.02] transition-transform">
                        <div className="absolute top-0 right-0 p-4 opacity-20"><Files className="w-16 h-16" /></div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-indigo-100 mb-1">Total Porsi Besar</p>
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-black">{selectedDetail.porsiBesar}</span>
                          {(selectedDetail.alergiBesar ?? 0) > 0 && (
                            <span className="bg-red-500 px-2 py-0.5 rounded text-[10px] font-black uppercase">Alergi: {selectedDetail.alergiBesar}</span>
                          )}
                        </div>
                        <div className="mt-4 pt-4 border-t border-white/20 grid grid-cols-2 gap-2 text-xs font-bold text-indigo-50">
                          <div className="flex justify-between"><span>SD:</span> <span>{Math.max(0, selectedDetail.porsiBesar - (selectedDetail.tendikBesar || 0) - (selectedDetail.alergiBesar || 0))}</span></div>
                          {selectedDetail.tendikBesar && <div className="flex justify-between"><span>Tendik:</span> <span>{selectedDetail.tendikBesar}</span></div>}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div className="bg-gray-50 border border-gray-100 p-5 rounded-2xl space-y-3">
                        <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Populasi Tambahan</p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex justify-between items-center text-sm border-b pb-2">
                            <span className="text-gray-500">Balita</span>
                            <span className="font-bold text-gray-800">{selectedDetail.balita || 0}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm border-b pb-2">
                            <span className="text-gray-500">Kader</span>
                            <span className="font-bold text-gray-800">{selectedDetail.kader || 0}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm border-b pb-2">
                            <span className="text-gray-500">Bumil</span>
                            <span className="font-bold text-gray-800">{selectedDetail.bumil || 0}</span>
                          </div>
                          <div className="flex justify-between items-center text-sm border-b pb-2">
                            <span className="text-gray-500">Busui</span>
                            <span className="font-bold text-gray-800">{selectedDetail.busui || 0}</span>
                          </div>
                        </div>
                        <div className="pt-2 flex justify-between items-center font-black text-gray-800 text-sm">
                          <span>Total Ompreng</span>
                          <span>{selectedDetail.totalOmpreng || 0}</span>
                        </div>
                      </div>

                      {selectedDetail.status === 'RETUR_SELESAI' && (
                        <div className="bg-emerald-50 border border-emerald-100 p-5 rounded-2xl relative overflow-hidden">
                          <div className="absolute top-0 right-0 p-4 opacity-10 text-emerald-600"><RotateCcw className="w-12 h-12" /></div>
                          <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3">Rekapitulasi Retur</p>
                          <div className="space-y-2">
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-emerald-700">Tray Kecil Kembali</span>
                              <span className="font-black text-emerald-900">{selectedDetail.returKecil || 0}</span>
                            </div>
                            <div className="flex justify-between items-center text-sm">
                              <span className="text-emerald-700">Tray Besar Kembali</span>
                              <span className="font-black text-emerald-900">{selectedDetail.returBesar || 0}</span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {selectedDetail.picPhone && (
                  <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100 flex flex-col sm:flex-row items-center justify-between gap-4 mt-6">
                    <div className="flex items-center gap-4">
                      <div className="bg-blue-600 p-3 rounded-xl text-white shadow-md">
                        <Share2 className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="text-[10px] text-blue-500 font-bold uppercase tracking-widest">Kontak PIC Lapangan</p>
                        <p className="text-lg font-bold text-blue-900">{selectedDetail.picPhone}</p>
                      </div>
                    </div>
                    <a 
                      href={getWAUrl(selectedDetail.picPhone)} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="w-full sm:w-auto bg-green-600 hover:bg-green-700 text-white font-black py-3 px-8 rounded-xl flex items-center justify-center gap-3 transition-all hover:shadow-lg active:scale-95 whitespace-nowrap"
                    >
                      Hubungi WhatsApp
                    </a>
                  </div>
                )}
              </div>
              
              {/* Footer */}
              <div className="bg-gray-100 p-6 flex items-center justify-between mt-auto">
                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  ID: {selectedDetail.id}
                </p>
                <button 
                  onClick={() => setSelectedDetail(null)}
                  className="bg-white hover:bg-gray-50 text-gray-800 font-black py-2.5 px-8 rounded-xl border border-gray-200 transition-all shadow-sm active:scale-95"
                >
                  Tutup Detail
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden Print Area for QR Code */}
      <div className="hidden print:block fixed inset-0 bg-white z-[9999] overflow-hidden">
        {qrToPrint && (
          <div className="flex flex-col items-center justify-center min-h-screen p-10 text-black">
            <div className="border-4 border-black p-12 flex flex-col items-center max-w-2xl w-full">
              <h1 className="text-5xl font-black mb-8 text-center uppercase tracking-tight">{qrToPrint.sekolah}</h1>
              
              <div className="bg-white p-6 border-2 border-black mb-8">
                <QRCodeSVG 
                  value={JSON.stringify({
                    s: qrToPrint.sekolah,
                    k: qrToPrint.porsiKecil,
                    b: qrToPrint.porsiBesar,
                    ak: qrToPrint.alergiKecil || 0,
                    ab: qrToPrint.alergiBesar || 0,
                    t: new Date().toLocaleDateString('id-ID', { timeZone: 'Asia/Jakarta' })
                  })}
                  size={350}
                  level="H"
                />
              </div>

              <div className="w-full space-y-4 text-3xl font-bold">
                <div className="flex justify-between border-b-2 border-gray-200 pb-2">
                  <span>Porsi Kecil:</span>
                  <div className="text-right">
                    <span>{qrToPrint.porsiKecil}</span>
                    {(qrToPrint.alergiKecil ?? 0) > 0 && (
                      <span className="text-red-600 ml-4">(Alergi: {qrToPrint.alergiKecil})</span>
                    )}
                  </div>
                </div>
                <div className="flex justify-between border-b-2 border-gray-200 pb-2">
                  <span>Porsi Besar:</span>
                  <div className="text-right">
                    <span>{qrToPrint.porsiBesar}</span>
                    {(qrToPrint.alergiBesar ?? 0) > 0 && (
                      <span className="text-red-600 ml-4">(Alergi: {qrToPrint.alergiBesar})</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-12 text-center">
                <p className="text-sm text-gray-500 font-medium">Sistem SPPG PURWOREJO 4 - YAYASAN AMANAH MULIA BERSERI</p>
                <p className="text-lg font-bold mt-1">{new Date().toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' })}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Template Modal */}
      {showTemplateModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-bold text-gray-800 mb-4">Simpan sebagai Template</h3>
            <p className="text-sm text-gray-600 mb-4">
              Simpan menu ini sebagai template untuk digunakan kembali di masa mendatang.
            </p>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Nama Template</label>
                <input
                  type="text"
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  placeholder="Contoh: Menu Senin - Nasi Goreng"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => setShowTemplateModal(false)}
                  className="px-4 py-2 text-gray-600 font-medium hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Batal
                </button>
                <button
                  onClick={handleSaveTemplate}
                  disabled={!templateName}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold rounded-lg transition-colors"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manage Templates Modal */}
      {showManageTemplatesModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6 max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-800">Kelola Template Menu {templateType === 'regular' ? 'Biasa' : 'Alergi'}</h3>
              <button onClick={() => { setShowManageTemplatesModal(false); setEditingTemplate(null); }} className="text-gray-500 hover:text-gray-700">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            {!editingTemplate ? (
              <>
                <div className="mb-4">
                  <input
                    type="text"
                    value={templateSearchQuery}
                    onChange={(e) => setTemplateSearchQuery(e.target.value)}
                    placeholder="Cari template..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div className="overflow-y-auto flex-1 space-y-2 pr-2">
                  {templates
                    .filter(t => t.type === templateType)
                    .filter(t => t.name.toLowerCase().includes(templateSearchQuery.toLowerCase()) || t.content.toLowerCase().includes(templateSearchQuery.toLowerCase()))
                    .map(t => (
                      <div key={t.id} className="border border-gray-200 rounded-lg p-3 hover:bg-gray-50 transition-colors">
                        <div className="flex justify-between items-start mb-2">
                          <h4 className="font-bold text-gray-800">{t.name}</h4>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handleLoadTemplate(t)}
                              className="text-xs bg-blue-100 hover:bg-blue-200 text-blue-700 px-2 py-1 rounded transition-colors"
                            >
                              Gunakan
                            </button>
                            <button
                              onClick={() => {
                                setEditingTemplate(t);
                                setEditTemplateName(t.name);
                                setEditTemplateContent(t.content);
                              }}
                              className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 px-2 py-1 rounded transition-colors"
                            >
                              Edit
                            </button>
                            <button
                              onClick={() => handleDeleteTemplate(t.id, t.name)}
                              className="text-red-500 hover:bg-red-50 p-2 rounded-full transition-colors"
                              title="Hapus Template"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-2">{t.content}</p>
                      </div>
                    ))}
                  {templates.filter(t => t.type === templateType).length === 0 && (
                    <p className="text-center text-gray-500 py-4">Belum ada template yang disimpan.</p>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-4 flex-1 overflow-y-auto pr-2">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Nama Template</label>
                  <input
                    type="text"
                    value={editTemplateName}
                    onChange={(e) => setEditTemplateName(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Konten Menu</label>
                  <textarea
                    value={editTemplateContent}
                    onChange={(e) => setEditTemplateContent(e.target.value)}
                    rows={8}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-4">
                  <button
                    onClick={() => setEditingTemplate(null)}
                    className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    onClick={handleUpdateTemplate}
                    disabled={!editTemplateName.trim() || !editTemplateContent.trim()}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:bg-blue-300"
                  >
                    Simpan Perubahan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Verification Modal */}
      <VerificationModal 
        isOpen={verificationModal.isOpen}
        onClose={() => setVerificationModal({ ...verificationModal, isOpen: false })}
        relawanName={verificationModal.relawan?.nama_relawan || ''}
        status={verificationModal.status}
        type={verificationModal.type}
        onConfirm={(photoUrl, location, customTime, keterangan) => {
          if (verificationModal.type === 'masuk') {
            inputAbsensiMasuk(
              verificationModal.relawan!, 
              verificationModal.status, 
              keterangan || verificationModal.keterangan || '', 
              verificationModal.sop || '', 
              customTime || verificationModal.customTime
            );
          } else {
            inputAbsensiSholat(
              verificationModal.relawan!, 
              verificationModal.status, 
              verificationModal.waktu_sholat,
              keterangan || verificationModal.keterangan || ''
            );
          }
          setVerificationModal({ ...verificationModal, isOpen: false });
        }}
      />

      {/* Bulk Prompt Modal */}
      <PromptModal
        key={bulkPromptModal.isOpen ? 'open' : 'closed'}
        isOpen={bulkPromptModal.isOpen}
        title={
          bulkPromptModal.status === 'terlambat' ? 'Jam Masuk (HH:mm)' :
          bulkPromptModal.status === 'izin' ? 'Keterangan Izin' :
          bulkPromptModal.status === 'alpha' ? 'Keterangan Alpha' :
          'Konfirmasi Absensi'
        }
        message={`Input ${bulkPromptModal.status.toUpperCase()} untuk relawan terpilih?`}
        defaultValue={bulkPromptModal.status === 'terlambat' ? new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' }) : ''}
        placeholder={
          bulkPromptModal.status === 'terlambat' ? 'Contoh: 08:15' :
          bulkPromptModal.status === 'izin' || bulkPromptModal.status === 'alpha' ? 'Masukkan keterangan...' :
          ''
        }
        showInput={bulkPromptModal.status !== 'hadir'}
        onConfirm={handleBulkPromptConfirm}
        onCancel={() => setBulkPromptModal({ ...bulkPromptModal, isOpen: false })}
      />

      {/* Quick Absensi Modal */}
      <QuickAbsensiModal
        isOpen={quickAbsensiModal.isOpen}
        onClose={() => setQuickAbsensiModal({ ...quickAbsensiModal, isOpen: false })}
        type={quickAbsensiModal.type}
        divisiList={divisiList}
        relawanSPPGList={relawanSPPGList}
        onNext={(relawan, status, sop, waktuSholat) => {
          setQuickAbsensiModal({ ...quickAbsensiModal, isOpen: false });
          if (quickAbsensiModal.type === 'masuk') {
            setVerificationModal({
              isOpen: true,
              relawan,
              type: 'masuk',
              status,
              sop
            });
          } else {
            setVerificationModal({
              isOpen: true,
              relawan,
              type: 'sholat',
              status,
              waktu_sholat: waktuSholat
            });
          }
        }}
      />

      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print\\:block, .print\\:block * {
            visibility: visible;
          }
          .print\\:block {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
          @page {
            size: auto;
            margin: 0mm;
          }
        }
      `}</style>
    </div>
  );
}

// Separate component for the loading action to manage its own checkbox state
function LoadingAction({ item, onLoading }: { item: Distribution, onLoading: (id: string, name: string, estimasiKembali: string, estimasiPengiriman: string) => Promise<void> }) {
  const [checked, setChecked] = useState(false);
  const [estimasiKembali, setEstimasiKembali] = useState('');
  const [estimasiPengiriman, setEstimasiPengiriman] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  return (
    <div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Estimasi Waktu Pengiriman:</label>
          <input
            type="time"
            value={estimasiPengiriman}
            onChange={(e) => setEstimasiPengiriman(e.target.value)}
            disabled={isProcessing}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Estimasi Waktu Kembali:</label>
          <input
            type="time"
            value={estimasiKembali}
            onChange={(e) => setEstimasiKembali(e.target.value)}
            disabled={isProcessing}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500 text-sm"
          />
        </div>
      </div>
      <div className="bg-blue-50 border-l-4 border-blue-500 p-3 rounded-r-md flex items-start gap-3 mb-4">
        <input
          type="checkbox"
          id={`cek_${item.id}`}
          checked={checked}
          onChange={(e) => {
            setChecked(e.target.checked);
            if (e.target.checked) setError(null);
          }}
          disabled={isProcessing}
          className="mt-1 w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-50"
        />
        <label htmlFor={`cek_${item.id}`} className="text-sm font-medium text-blue-900 cursor-pointer">
          Fisik sesuai dengan data, siap masuk mobil
        </label>
      </div>
      {error && (
        <div className="text-red-600 text-sm font-medium bg-red-50 p-2 rounded-md border border-red-200 mb-3">
          {error}
        </div>
      )}
      <button
        onClick={async () => {
          if (checked) {
            setIsProcessing(true);
            await onLoading(item.id, item.sekolah, estimasiKembali, estimasiPengiriman);
            // We don't need to set isProcessing to false because the component will unmount when status changes
          } else {
            setError('Centang ceklist terlebih dahulu!');
          }
        }}
        disabled={isProcessing}
        className="bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm flex items-center gap-2"
      >
        {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        {isProcessing ? 'Memproses...' : 'Ceklist & Masukkan ke Mobil'}
      </button>
    </div>
  );
}
