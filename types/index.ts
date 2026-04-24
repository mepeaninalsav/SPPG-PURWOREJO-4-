export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export type DistributionStatus = 'PENDING' | 'PEMORSIAN_SELESAI' | 'PENGEMASAN_SELESAI' | 'LOADING_SELESAI' | 'SAMPAI_LOKASI' | 'RETUR_SELESAI';

export interface Distribution {
  id: string;
  sekolah: string;
  porsiKecil: number;
  porsiBesar: number;
  tendik?: number;
  tendikKecil?: number;
  tendikBesar?: number;
  balita?: number;
  bumil?: number;
  busui?: number;
  kader?: number;
  totalOmpreng?: number;
  alergiKecil?: number;
  alergiBesar?: number;
  status: DistributionStatus;
  returKecil?: number;
  returBesar?: number;
  selisihKecil?: number;
  selisihBesar?: number;
  estimasiKembali?: string;
  estimasiPengiriman?: string;
  picSekolah?: string;
  pic3B?: string;
  picPhone?: string;
  waktuTiba?: any;
  waktuLoadingSelesai?: any;
  waktuReturSelesai?: any;
  createdAt: any;
  updatedAt: any;
  authorUid: string;
  authorName?: string;
  isTertinggal?: boolean;
  tanggal?: string;
}

export interface Menu {
  id: string;
  date: string;
  regularMenu?: string;
  allergyMenu?: string;
  allergyNotes?: string;
  regularMenuPhotos?: string[];
  allergyMenuPhotos?: string[];
  createdAt?: any;
  updatedAt: any;
  regularAuthorUid?: string;
  regularAuthorName?: string;
  allergyAuthorUid?: string;
  allergyAuthorName?: string;
}

export interface MenuTemplate {
  id: string;
  name: string;
  content: string;
  type: 'regular' | 'allergy';
  createdAt: any;
  authorUid: string;
}

export interface Feedback {
  id: string;
  message: string;
  authorUid: string;
  authorName?: string;
  createdAt: any;
}

export interface PICRelawan {
  id: string;
  nama_pic: string;
  no_hp: string;
  divisi: string;
  created_at: any;
  updated_at: any;
}

export interface RelawanSPPG {
  id: string;
  nama_relawan: string;
  divisi: string;
  no_hp: string;
  status: 'aktif' | 'nonaktif';
  jenis_kelamin: 'L' | 'P';
  jabatan: string;
  created_at: any;
  updated_at: any;
}

export interface Divisi {
  id: string;
  nama_divisi: string;
  nama_pic: string;
  jam_masuk: string;
  created_at: any;
  updated_at: any;
}

export interface AbsensiMasuk {
  id: string;
  tanggal: string;
  id_relawan: string;
  nama_relawan: string;
  divisi: string;
  nama_pic_input: string;
  jam_masuk: any;
  status: 'hadir' | 'terlambat' | 'alpha' | 'izin';
  keterlambatan_menit: number;
  keterangan: string;
  pelanggaran_sop?: string;
  foto_face?: string;
  lokasi?: { lat: number; lng: number };
  created_at: any;
}

export interface AbsensiSholat {
  id: string;
  tanggal: string;
  id_relawan: string;
  nama_relawan: string;
  divisi: string;
  jenis_kelamin: 'L' | 'P';
  waktu_sholat?: 'Subuh' | 'Dhuhur' | 'Ashar' | 'Maghrib' | 'Isya';
  status_sholat: 'Sholat Berjamaah' | 'Sholat Sendiri' | 'Tidak Sholat' | 'Berhalangan';
  waktu_input: any;
  nama_pic_input: string;
  keterangan: string;
  foto_face?: string;
  lokasi?: { lat: number; lng: number };
  created_at: any;
}

export interface PICKaderData {
  id: string;
  nama_kader: string;
  no_hp: string;
  area_tugas: string;
  created_at: any;
  updated_at: any;
}

export interface PICSekolahData {
  id: string;
  nama_sekolah: string;
  nama_pic: string;
  no_hp: string;
  alamat: string;
  created_at: any;
  updated_at: any;
}

export interface PIC3BData {
  id: string;
  nama_kader: string;
  nama_pic: string;
  wilayah: string;
  no_hp: string;
  created_at: any;
  updated_at: any;
}

export interface InventoryItem {
  id: string;
  nama_barang: string;
  deskripsi?: string;
  kategori: 'Basah' | 'Kering';
  satuan: string;
  stok_sekarang: number;
  min_stok: number;
  harga_satuan_terakhir: number;
  created_at?: any;
  updated_at?: any;
}

export interface SOP {
  id: string;
  divisi: string;
  judul: string;
  deskripsi: string;
  poin_penilaian: string[];
  created_at: any;
  updated_at: any;
}

export interface EvaluasiKinerja {
  id: string;
  id_relawan: string;
  nama_relawan: string;
  divisi: string;
  periode: string;
  skor_kehadiran: number;
  skor_sop: number;
  skor_total: number;
  catatan: string;
  penilai_uid: string;
  created_at: any;
}

export interface PenjualanMinyak {
  id: string;
  tanggal: string;
  jumlah_liter: number;
  harga_per_liter: number;
  total_penjualan: number;
  pengeluaran: number;
  hasil_bersih: number;
  pembeli: string;
  keterangan: string;
  petugas_uid: string;
  created_at: any;
}
