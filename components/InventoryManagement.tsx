import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db, auth, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Package, Plus, Edit, Trash2, Search, AlertTriangle, ArrowDown, ArrowUp, ClipboardCheck, BarChart3, Loader2, Save, XCircle, CheckCircle2, FileDown, Printer } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

interface InventoryItem {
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

interface InventoryIn {
  id: string;
  tanggal_masuk: string;
  id_barang: string;
  nama_barang: string;
  kategori: string;
  nama_supplier: string;
  kontak_supplier?: string;
  jumlah: number;
  expired_date?: string;
  kondisi: 'baik' | 'rusak';
  catatan_kondisi?: string;
  petugas: string;
  created_at?: any;
}

interface InventoryOut {
  id: string;
  tanggal_keluar: string;
  id_barang: string;
  nama_barang: string;
  jumlah: number;
  kebutuhan_menu: string;
  pic_dapur: string;
  petugas_gudang: string;
  created_at?: any;
}

interface InventoryOpname {
  id: string;
  tanggal: string;
  tipe: 'Harian' | 'Mingguan' | 'Bulanan';
  id_barang: string;
  nama_barang: string;
  stok_sistem: number;
  stok_fisik: number;
  selisih: number;
  keterangan: string;
  status: 'pending' | 'approved';
  petugas: string;
  created_at?: any;
}

interface PenjualanMinyak {
  id: string;
  tanggal: string;
  jumlah_liter: number;
  harga_per_liter: number;
  pengeluaran: number;
  total_penjualan: number;
  hasil_bersih: number;
  pembeli: string;
  keterangan: string;
  petugas_uid?: string;
  created_at?: any;
  updated_at?: any;
}

export default function InventoryManagement() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'master' | 'masuk' | 'keluar' | 'opname' | 'laporan'>('dashboard');
  
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [inbound, setInbound] = useState<InventoryIn[]>([]);
  const [outbound, setOutbound] = useState<InventoryOut[]>([]);
  const [opname, setOpname] = useState<InventoryOpname[]>([]);
  const [minyakList, setMinyakList] = useState<PenjualanMinyak[]>([]);
  
  const [loading, setLoading] = useState(true);

  const formatDate = (date: any) => {
    if (!date) return '';
    if (typeof date === 'string') return date;
    // Handle Firebase Timestamp
    if (date && typeof date === 'object' && 'toDate' in date) {
      return date.toDate().toISOString().split('T')[0];
    }
    // Handle JS Date
    if (date instanceof Date) {
      return date.toISOString().split('T')[0];
    }
    return String(date);
  };

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'inventory_items'), snapshot => {
      setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem)));
    });
    const unsubIn = onSnapshot(query(collection(db, 'inventory_in'), orderBy('tanggal_masuk', 'desc')), snapshot => {
      setInbound(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryIn)));
    });
    const unsubOut = onSnapshot(query(collection(db, 'inventory_out'), orderBy('tanggal_keluar', 'desc')), snapshot => {
      setOutbound(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryOut)));
    });
    const unsubOpname = onSnapshot(query(collection(db, 'inventory_opname'), orderBy('tanggal', 'desc')), snapshot => {
      setOpname(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryOpname)));
    });
    const unsubMinyak = onSnapshot(query(collection(db, 'penjualan_minyak'), orderBy('tanggal', 'desc')), snapshot => {
      setMinyakList(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as PenjualanMinyak)));
      setLoading(false);
    });

    return () => {
      unsubItems();
      unsubIn();
      unsubOut();
      unsubOpname();
      unsubMinyak();
    };
  }, []);

  // Auto-migration for legacy date formats
  useEffect(() => {
    if (auth.currentUser && inbound.length > 0) {
      const migrate = async () => {
        for (const item of inbound) {
          let needsUpdate = false;
          const updates: any = {};
          
          // Check if expired_date is a Timestamp/Date instead of string
          if (item.expired_date && typeof item.expired_date !== 'string') {
            updates.expired_date = formatDate(item.expired_date);
            needsUpdate = true;
          }
          
          // Check if tanggal_masuk is a Timestamp/Date instead of string
          if (item.tanggal_masuk && typeof item.tanggal_masuk !== 'string') {
            updates.tanggal_masuk = formatDate(item.tanggal_masuk);
            needsUpdate = true;
          }
          
          if (needsUpdate) {
            try {
              await updateDoc(doc(db, 'inventory_in', item.id), updates);
            } catch (e) {
              console.error(`Migration failed for ${item.id}`, e);
            }
          }
        }
      };
      migrate();
    }
  }, [inbound]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [itemForm, setItemForm] = useState({ nama_barang: '', deskripsi: '', kategori: 'Basah', satuan: 'kg', min_stok: 0 });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting(true);
    try {
      if (editingItem) {
        await updateDoc(doc(db, 'inventory_items', editingItem.id), {
          ...itemForm,
          updated_at: serverTimestamp()
        });
        toast.success('Barang berhasil diupdate');
      } else {
        await addDoc(collection(db, 'inventory_items'), {
          ...itemForm,
          stok_sekarang: 0,
          harga_satuan_terakhir: 0,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp()
        });
        toast.success('Barang berhasil ditambahkan');
      }
      setIsModalOpen(false);
      setEditingItem(null);
      setItemForm({ nama_barang: '', deskripsi: '', kategori: 'Basah', satuan: 'kg', min_stok: 0 });
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan barang');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteItem = (id: string) => {
    setItemToDelete({ id, type: 'master' });
    setDeleteConfirmOpen(true);
  };

  const [inModalOpen, setInModalOpen] = useState(false);
  const [inForm, setInForm] = useState({
    id_barang: '',
    nama_supplier: '',
    kontak_supplier: '',
    jumlah: 0,
    expired_date: '',
    kondisi: 'baik' as 'baik' | 'rusak',
    catatan_kondisi: '',
    foto_bukti: ''
  });
  const [isUploading, setIsUploading] = useState(false);

  const handleUploadFoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !auth.currentUser) return;
    setIsUploading(true);
    try {
      const storageRef = ref(storage, `inventory_in/${Date.now()}_${file.name}`);
      await uploadBytes(storageRef, file);
      const url = await getDownloadURL(storageRef);
      setInForm(prev => ({ ...prev, foto_bukti: url }));
      toast.success('Foto berhasil diunggah');
    } catch (error) {
      console.error(error);
      toast.error('Gagal mengunggah foto');
    } finally {
      setIsUploading(false);
    }
  };

  const handleSaveInbound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    const selectedItem = items.find(i => i.id === inForm.id_barang);
    if (!selectedItem) {
      toast.error('Pilih barang terlebih dahulu');
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Add to inventory_in
      await addDoc(collection(db, 'inventory_in'), {
        tanggal_masuk: new Date().toISOString().split('T')[0],
        id_barang: selectedItem.id,
        nama_barang: selectedItem.nama_barang,
        kategori: selectedItem.kategori,
        nama_supplier: inForm.nama_supplier,
        kontak_supplier: inForm.kontak_supplier || null,
        jumlah: inForm.jumlah,
        expired_date: inForm.expired_date || null,
        kondisi: inForm.kondisi,
        catatan_kondisi: inForm.catatan_kondisi || null,
        foto_bukti: inForm.foto_bukti || null,
        petugas: auth.currentUser.email,
        created_at: serverTimestamp()
      });

      // 2. Update inventory_items stock
      if (inForm.kondisi === 'baik') {
        await updateDoc(doc(db, 'inventory_items', selectedItem.id), {
          stok_sekarang: selectedItem.stok_sekarang + inForm.jumlah,
          updated_at: serverTimestamp()
        });
      }

      toast.success('Barang masuk berhasil dicatat');
      setInModalOpen(false);
      setInForm({ id_barang: '', nama_supplier: '', kontak_supplier: '', jumlah: 0, expired_date: '', kondisi: 'baik', catatan_kondisi: '', foto_bukti: '' });
    } catch (error) {
      console.error(error);
      toast.error('Gagal mencatat barang masuk');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [outModalOpen, setOutModalOpen] = useState(false);
  const [outForm, setOutForm] = useState({
    id_barang: '',
    jumlah: 0,
    kebutuhan_menu: '',
    pic_dapur: ''
  });

  const handleSaveOutbound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    const selectedItem = items.find(i => i.id === outForm.id_barang);
    if (!selectedItem) {
      toast.error('Pilih barang terlebih dahulu');
      return;
    }

    if (outForm.jumlah > selectedItem.stok_sekarang) {
      toast.error(`Stok tidak mencukupi! Sisa stok: ${selectedItem.stok_sekarang}`);
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Add to inventory_out
      await addDoc(collection(db, 'inventory_out'), {
        tanggal_keluar: new Date().toISOString().split('T')[0],
        id_barang: selectedItem.id,
        nama_barang: selectedItem.nama_barang,
        jumlah: outForm.jumlah,
        kebutuhan_menu: outForm.kebutuhan_menu,
        pic_dapur: outForm.pic_dapur,
        petugas_gudang: auth.currentUser.email,
        created_at: serverTimestamp()
      });

      // 2. Update inventory_items stock
      await updateDoc(doc(db, 'inventory_items', selectedItem.id), {
        stok_sekarang: selectedItem.stok_sekarang - outForm.jumlah,
        updated_at: serverTimestamp()
      });

      toast.success('Barang keluar berhasil dicatat');
      setOutModalOpen(false);
      setOutForm({ id_barang: '', jumlah: 0, kebutuhan_menu: '', pic_dapur: '' });
    } catch (error) {
      console.error(error);
      toast.error('Gagal mencatat barang keluar');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [opnameModalOpen, setOpnameModalOpen] = useState(false);
  const [opnameForm, setOpnameForm] = useState({
    id_barang: '',
    tipe: 'Harian' as 'Harian' | 'Mingguan' | 'Bulanan',
    stok_fisik: 0,
    keterangan: ''
  });

  const [minyakModalOpen, setMinyakModalOpen] = useState(false);
  const [editingMinyakId, setEditingMinyakId] = useState<string | null>(null);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'master' | 'minyak' } | null>(null);
  const [minyakForm, setMinyakForm] = useState({
    tanggal: new Date().toISOString().split('T')[0],
    jumlah_liter: '',
    harga_per_liter: '',
    pengeluaran: '',
    pembeli: '',
    keterangan: ''
  });

  const [minyakPengeluaranModalOpen, setMinyakPengeluaranModalOpen] = useState(false);
  const [minyakPengeluaranForm, setMinyakPengeluaranForm] = useState({
    tanggal: new Date().toISOString().split('T')[0],
    pengeluaran: '',
    keterangan: ''
  });

  const handleSaveMinyakPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    const pengeluaran = parseFloat(minyakPengeluaranForm.pengeluaran);
    if (isNaN(pengeluaran) || pengeluaran <= 0) {
      toast.error('Harap isi nominal pengeluaran yang valid');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingMinyakId) {
        await updateDoc(doc(db, 'penjualan_minyak', editingMinyakId), {
          tanggal: minyakPengeluaranForm.tanggal,
          pengeluaran: pengeluaran,
          hasil_bersih: -pengeluaran,
          keterangan: minyakPengeluaranForm.keterangan,
          updated_at: serverTimestamp()
        });
        toast.success('Data pengeluaran berhasil diupdate');
      } else {
        await addDoc(collection(db, 'penjualan_minyak'), {
          tanggal: minyakPengeluaranForm.tanggal,
          jumlah_liter: 0,
          harga_per_liter: 0,
          pengeluaran: pengeluaran,
          total_penjualan: 0,
          hasil_bersih: -pengeluaran,
          pembeli: 'BIAYA OPERASIONAL',
          keterangan: minyakPengeluaranForm.keterangan,
          petugas_uid: auth.currentUser.uid,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp()
        });
        toast.success('Data pengeluaran berhasil disimpan');
      }
      setMinyakPengeluaranModalOpen(false);
      setEditingMinyakId(null);
      setMinyakPengeluaranForm({ tanggal: new Date().toISOString().split('T')[0], pengeluaran: '', keterangan: '' });
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan data pengeluaran');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveMinyak = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;

    const liter = parseFloat(minyakForm.jumlah_liter);
    const harga = parseFloat(minyakForm.harga_per_liter);
    const pengeluaran = parseFloat(minyakForm.pengeluaran) || 0;

    if (isNaN(liter) || isNaN(harga)) {
      toast.error('Harap isi angka yang valid untuk jumlah liter dan harga');
      return;
    }

    setIsSubmitting(true);
    try {
      const total = liter * harga;
      if (editingMinyakId) {
        await updateDoc(doc(db, 'penjualan_minyak', editingMinyakId), {
          tanggal: minyakForm.tanggal,
          jumlah_liter: liter,
          harga_per_liter: harga,
          pengeluaran: pengeluaran,
          total_penjualan: total,
          hasil_bersih: total - pengeluaran,
          pembeli: minyakForm.pembeli,
          keterangan: minyakForm.keterangan,
          updated_at: serverTimestamp()
        });
        toast.success('Data penjualan minyak berhasil diupdate');
      } else {
        await addDoc(collection(db, 'penjualan_minyak'), {
          tanggal: minyakForm.tanggal,
          jumlah_liter: liter,
          harga_per_liter: harga,
          pengeluaran: pengeluaran,
          total_penjualan: total,
          hasil_bersih: total - pengeluaran,
          pembeli: minyakForm.pembeli,
          keterangan: minyakForm.keterangan,
          petugas_uid: auth.currentUser.uid,
          created_at: serverTimestamp(),
          updated_at: serverTimestamp()
        });
        toast.success('Data penjualan minyak berhasil disimpan');
      }
      setMinyakModalOpen(false);
      setEditingMinyakId(null);
      setMinyakForm({ tanggal: new Date().toISOString().split('T')[0], jumlah_liter: '', harga_per_liter: '', pengeluaran: '', pembeli: '', keterangan: '' });
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan data penjualan minyak');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditMinyak = (item: PenjualanMinyak) => {
    setEditingMinyakId(item.id);
    if (item.pembeli === 'BIAYA OPERASIONAL') {
      setMinyakPengeluaranForm({
        tanggal: item.tanggal,
        pengeluaran: String(item.pengeluaran || ''),
        keterangan: item.keterangan || ''
      });
      setMinyakPengeluaranModalOpen(true);
    } else {
      setMinyakForm({
        tanggal: item.tanggal,
        jumlah_liter: String(item.jumlah_liter || ''),
        harga_per_liter: String(item.harga_per_liter || ''),
        pengeluaran: String(item.pengeluaran || ''),
        pembeli: item.pembeli || '',
        keterangan: item.keterangan || ''
      });
      setMinyakModalOpen(true);
    }
  };

  const handleDeleteMinyak = (id: string) => {
    setItemToDelete({ id, type: 'minyak' });
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      if (itemToDelete.type === 'master') {
        await deleteDoc(doc(db, 'inventory_items', itemToDelete.id));
        toast.success('Barang berhasil dihapus');
      } else if (itemToDelete.type === 'minyak') {
        await deleteDoc(doc(db, 'penjualan_minyak', itemToDelete.id));
        toast.success('Data berhasil dihapus');
      }
      setDeleteConfirmOpen(false);
      setItemToDelete(null);
    } catch (error) {
      console.error(error);
      toast.error('Gagal menghapus data');
    }
  };

  const handleSaveOpname = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    
    const selectedItem = items.find(i => i.id === opnameForm.id_barang);
    if (!selectedItem) {
      toast.error('Pilih barang terlebih dahulu');
      return;
    }

    setIsSubmitting(true);
    try {
      const selisih = opnameForm.stok_fisik - selectedItem.stok_sekarang;
      
      await addDoc(collection(db, 'inventory_opname'), {
        tanggal: new Date().toISOString().split('T')[0],
        tipe: opnameForm.tipe,
        id_barang: selectedItem.id,
        nama_barang: selectedItem.nama_barang,
        stok_sistem: selectedItem.stok_sekarang,
        stok_fisik: opnameForm.stok_fisik,
        selisih: selisih,
        keterangan: opnameForm.keterangan,
        status: 'approved', // Auto approve for now, or can be 'pending' for supervisor
        petugas: auth.currentUser.email,
        created_at: serverTimestamp()
      });

      // Update stock to match physical count
      await updateDoc(doc(db, 'inventory_items', selectedItem.id), {
        stok_sekarang: opnameForm.stok_fisik,
        updated_at: serverTimestamp()
      });

      toast.success('Stok opname berhasil disimpan');
      setOpnameModalOpen(false);
      setOpnameForm({ id_barang: '', tipe: 'Harian', stok_fisik: 0, keterangan: '' });
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan stok opname');
    } finally {
      setIsSubmitting(false);
    }
  };

  const exportToExcel = (data: any[], filename: string, columns: { header: string, key: string }[]) => {
    const worksheet = XLSX.utils.json_to_sheet(data.map(item => {
      const row: any = {};
      columns.forEach(col => row[col.header] = item[col.key]);
      return row;
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Data');
    XLSX.writeFile(workbook, `${filename}.xlsx`);
  };

  const exportToPDF = (data: any[], title: string, columns: { header: string, key: string }[]) => {
    const doc = new jsPDF();
    doc.text(title, 14, 15);
    (doc as any).autoTable({
      head: [columns.map(c => c.header)],
      body: data.map(item => columns.map(c => item[c.key])),
      startY: 20
    });
    doc.save(`${title}.pdf`);
  };

  const printData = (title: string, columns: { header: string, key: string }[], data: any[]) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    printWindow.document.write(`<html><head><title>${title}</title><style>table{width:100%;border-collapse:collapse;}th,td{border:1px solid #000;padding:8px;}</style></head><body>`);
    printWindow.document.write(`<h1>${title}</h1><table><thead><tr>${columns.map(c => `<th>${c.header}</th>`).join('')}</tr></thead><tbody>`);
    data.forEach(item => {
      printWindow.document.write(`<tr>${columns.map(c => `<td>${item[c.key]}</td>`).join('')}</tr>`);
    });
    printWindow.document.write('</tbody></table></body></html>');
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
          { id: 'master', label: 'Master Barang', icon: Package },
          { id: 'masuk', label: 'Barang Masuk', icon: ArrowDown },
          { id: 'keluar', label: 'Distribusi Dapur', icon: ArrowUp },
          { id: 'opname', label: 'Stok Opname', icon: ClipboardCheck },
          { id: 'laporan', label: 'Laporan Minyak', icon: FileDown },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <h2 className="text-xl font-bold text-gray-800">Monitoring Stok Real-time</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-blue-600 rounded-lg text-white">
                    <Package className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-bold text-blue-800">Total Jenis Barang</span>
                </div>
                <div className="text-3xl font-black text-blue-900">{items.length}</div>
              </div>
              
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-red-600 rounded-lg text-white">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-bold text-red-800">Stok Kritis</span>
                </div>
                <div className="text-3xl font-black text-red-900">
                  {items.filter(i => i.stok_sekarang <= i.min_stok).length}
                </div>
              </div>

              <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-green-600 rounded-lg text-white">
                    <ArrowDown className="w-5 h-5" />
                  </div>
                  <span className="text-sm font-bold text-green-800">Masuk (Bulan Ini)</span>
                </div>
                <div className="text-3xl font-black text-green-900">
                  {inbound.filter(i => i.tanggal_masuk.startsWith(new Date().toISOString().slice(0, 7))).length}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white p-4 rounded-xl border border-gray-200">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-500" /> Barang Hampir Habis
                </h3>
                <div className="space-y-3">
                  {items.filter(i => i.stok_sekarang <= i.min_stok).slice(0, 5).map(item => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <span className="font-medium">{item.nama_barang}</span>
                      <span className="text-red-600 font-bold">{item.stok_sekarang} {item.satuan}</span>
                    </div>
                  ))}
                  {items.filter(i => i.stok_sekarang <= i.min_stok).length === 0 && (
                    <div className="text-center py-4 text-gray-500 text-sm">Semua stok aman</div>
                  )}
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-gray-200">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <ArrowUp className="w-4 h-4 text-orange-500" /> Pengeluaran Terakhir
                </h3>
                <div className="space-y-3">
                  {outbound.slice(0, 5).map(item => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                      <div>
                        <div className="font-medium">{item.nama_barang}</div>
                        <div className="text-[10px] text-gray-400">{formatDate(item.tanggal_keluar)}</div>
                      </div>
                      <span className="text-orange-600 font-bold">-{item.jumlah}</span>
                    </div>
                  ))}
                  {outbound.length === 0 && (
                    <div className="text-center py-4 text-gray-500 text-sm">Belum ada pengeluaran</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'master' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Master Barang</h2>
              <button onClick={() => { setEditingItem(null); setItemForm({ nama_barang: '', deskripsi: '', kategori: 'Basah', satuan: 'kg', min_stok: 0 }); setIsModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                <Plus className="w-4 h-4" /> Tambah Barang
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                  <tr>
                    <th className="p-3">Nama Barang</th>
                    <th className="p-3">Deskripsi</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Satuan</th>
                    <th className="p-3">Stok Saat Ini</th>
                    <th className="p-3">Min Stok</th>
                    <th className="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3 font-medium">{item.nama_barang}</td>
                      <td className="p-3 text-gray-500 max-w-[200px] truncate" title={item.deskripsi}>{item.deskripsi || '-'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${item.kategori === 'Basah' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>
                          {item.kategori}
                        </span>
                      </td>
                      <td className="p-3 font-bold">
                        <span className={item.stok_sekarang <= item.min_stok ? 'text-red-600' : 'text-green-600'}>
                          {item.stok_sekarang}
                        </span>
                      </td>
                      <td className="p-3 text-gray-500">{item.min_stok}</td>
                      <td className="p-3 text-center">
                        <div className="flex justify-center gap-2">
                          <button onClick={() => { setEditingItem(item); setItemForm({ nama_barang: item.nama_barang, deskripsi: item.deskripsi || '', kategori: item.kategori, satuan: item.satuan, min_stok: item.min_stok }); setIsModalOpen(true); }} className="text-blue-500 hover:bg-blue-50 p-2 rounded-full"><Edit className="w-4 h-4" /></button>
                          <button onClick={() => handleDeleteItem(item.id)} className="text-red-500 hover:bg-red-50 p-2 rounded-full"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-gray-500">Belum ada data barang</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold mb-4">{editingItem ? 'Edit Barang' : 'Tambah Barang'}</h3>
                  <form onSubmit={handleSaveItem} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Nama Barang</label>
                      <input type="text" value={itemForm.nama_barang} onChange={e => setItemForm({...itemForm, nama_barang: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Deskripsi</label>
                      <textarea value={itemForm.deskripsi} onChange={e => setItemForm({...itemForm, deskripsi: e.target.value})} className="w-full px-4 py-2 border rounded-lg" rows={3} placeholder="Keterangan tambahan barang..." />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Kategori</label>
                        <select value={itemForm.kategori} onChange={e => setItemForm({...itemForm, kategori: e.target.value as any})} className="w-full px-4 py-2 border rounded-lg">
                          <option value="Basah">Basah</option>
                          <option value="Kering">Kering</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Satuan</label>
                        <input type="text" value={itemForm.satuan} onChange={e => setItemForm({...itemForm, satuan: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="kg, liter, pcs" required />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Minimum Stok (Alert)</label>
                      <input type="number" min="0" step="0.1" value={itemForm.min_stok} onChange={e => setItemForm({...itemForm, min_stok: parseFloat(e.target.value) || 0})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2 text-gray-600">Batal</button>
                      <button type="submit" disabled={isSubmitting} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
        {activeTab === 'masuk' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Barang Masuk (Supplier)</h2>
              <div className="flex gap-2">
                <button onClick={() => exportToExcel(inbound, 'Barang_Masuk', [{header: 'Tanggal', key: 'tanggal_masuk'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Supplier', key: 'nama_supplier'}, {header: 'Jumlah', key: 'jumlah'}])} className="bg-green-100 text-green-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> Excel</button>
                <button onClick={() => exportToPDF(inbound, 'Barang_Masuk', [{header: 'Tanggal', key: 'tanggal_masuk'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Supplier', key: 'nama_supplier'}, {header: 'Jumlah', key: 'jumlah'}])} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> PDF</button>
                <button onClick={() => printData('Barang_Masuk', [{header: 'Tanggal', key: 'tanggal_masuk'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Supplier', key: 'nama_supplier'}, {header: 'Jumlah', key: 'jumlah'}], inbound)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><Printer className="w-4 h-4" /> Print</button>
                <button onClick={() => { setInForm({ id_barang: '', nama_supplier: '', kontak_supplier: '', jumlah: 0, expired_date: '', kondisi: 'baik', catatan_kondisi: '', foto_bukti: '' }); setInModalOpen(true); }} className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                  <ArrowDown className="w-4 h-4" /> Input Barang Masuk
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Barang</th>
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Jumlah</th>
                    <th className="p-3">Kondisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {inbound.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3">{formatDate(item.tanggal_masuk)}</td>
                      <td className="p-3 font-medium">
                        {item.nama_barang}
                        {item.expired_date && <div className="text-[10px] text-red-500">Exp: {formatDate(item.expired_date)}</div>}
                      </td>
                      <td className="p-3">{item.nama_supplier}</td>
                      <td className="p-3 font-bold text-green-600">+{item.jumlah}</td>
                      <td className="p-3">
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold ${item.kondisi === 'baik' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {item.kondisi.toUpperCase()}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {inbound.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-gray-500">Belum ada riwayat barang masuk</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {inModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
                  <h3 className="text-lg font-bold mb-4">Input Barang Masuk</h3>
                  <form onSubmit={handleSaveInbound} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Pilih Barang</label>
                      <select value={inForm.id_barang} onChange={e => setInForm({...inForm, id_barang: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required>
                        <option value="">-- Pilih Barang --</option>
                        {items.map(item => (
                          <option key={item.id} value={item.id}>{item.nama_barang} ({item.satuan})</option>
                        ))}
                      </select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Nama Supplier</label>
                        <input type="text" value={inForm.nama_supplier} onChange={e => setInForm({...inForm, nama_supplier: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Contoh: PT. Sumber Makmur" required />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Kontak Supplier (Opsional)</label>
                        <input type="text" value={inForm.kontak_supplier} onChange={e => setInForm({...inForm, kontak_supplier: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="No. HP / Email" />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Jumlah Masuk</label>
                        <input type="number" min="0.1" step="0.1" value={inForm.jumlah || ''} onChange={e => setInForm({...inForm, jumlah: parseFloat(e.target.value) || 0})} className="w-full px-4 py-2 border rounded-lg" required />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Kondisi</label>
                        <select value={inForm.kondisi} onChange={e => setInForm({...inForm, kondisi: e.target.value as any})} className="w-full px-4 py-2 border rounded-lg">
                          <option value="baik">Baik (Masuk Stok)</option>
                          <option value="rusak">Rusak (Tidak Masuk Stok)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Catatan Kondisi (Opsional)</label>
                        <input type="text" value={inForm.catatan_kondisi} onChange={e => setInForm({...inForm, catatan_kondisi: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Contoh: Kemasan sobek" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Expired Date (Opsional)</label>
                      <input type="date" value={inForm.expired_date} onChange={e => setInForm({...inForm, expired_date: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Foto Bukti (Opsional)</label>
                      <input type="file" accept="image/*" onChange={handleUploadFoto} className="w-full px-4 py-2 border rounded-lg" />
                      {isUploading && <p className="text-xs text-blue-600 mt-1">Mengunggah foto...</p>}
                      {inForm.foto_bukti && <img src={inForm.foto_bukti} alt="Bukti" className="mt-2 h-20 w-auto rounded" />}
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <button type="button" onClick={() => setInModalOpen(false)} className="px-4 py-2 text-gray-600">Batal</button>
                      <button type="submit" disabled={isSubmitting} className="bg-green-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
        {activeTab === 'keluar' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Distribusi ke Dapur</h2>
              <div className="flex gap-2">
                <button onClick={() => exportToExcel(outbound, 'Distribusi_Dapur', [{header: 'Tanggal', key: 'tanggal_keluar'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Menu', key: 'kebutuhan_menu'}, {header: 'PIC Dapur', key: 'pic_dapur'}])} className="bg-orange-100 text-orange-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> Excel</button>
                <button onClick={() => exportToPDF(outbound, 'Distribusi_Dapur', [{header: 'Tanggal', key: 'tanggal_keluar'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Menu', key: 'kebutuhan_menu'}, {header: 'PIC Dapur', key: 'pic_dapur'}])} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> PDF</button>
                <button onClick={() => printData('Distribusi_Dapur', [{header: 'Tanggal', key: 'tanggal_keluar'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Menu', key: 'kebutuhan_menu'}, {header: 'PIC Dapur', key: 'pic_dapur'}], outbound)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><Printer className="w-4 h-4" /> Print</button>
                <button onClick={() => { setOutForm({ id_barang: '', jumlah: 0, kebutuhan_menu: '', pic_dapur: '' }); setOutModalOpen(true); }} className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                  <ArrowUp className="w-4 h-4" /> Input Pengeluaran
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Barang</th>
                    <th className="p-3">Jumlah</th>
                    <th className="p-3">Menu</th>
                    <th className="p-3">PIC Dapur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {outbound.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3">{formatDate(item.tanggal_keluar)}</td>
                      <td className="p-3 font-medium">{item.nama_barang}</td>
                      <td className="p-3 font-bold text-red-600">-{item.jumlah}</td>
                      <td className="p-3">{item.kebutuhan_menu}</td>
                      <td className="p-3">{item.pic_dapur}</td>
                    </tr>
                  ))}
                  {outbound.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-4 text-center text-gray-500">Belum ada riwayat pengeluaran</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {outModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold mb-4">Input Pengeluaran Barang</h3>
                  <form onSubmit={handleSaveOutbound} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Pilih Barang</label>
                      <select value={outForm.id_barang} onChange={e => setOutForm({...outForm, id_barang: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required>
                        <option value="">-- Pilih Barang --</option>
                        {items.map(item => (
                          <option key={item.id} value={item.id} disabled={item.stok_sekarang <= 0}>
                            {item.nama_barang} (Stok: {item.stok_sekarang} {item.satuan})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Jumlah Keluar</label>
                      <input type="number" min="0.1" step="0.1" value={outForm.jumlah || ''} onChange={e => setOutForm({...outForm, jumlah: parseFloat(e.target.value) || 0})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Kebutuhan Menu</label>
                      <input type="text" value={outForm.kebutuhan_menu} onChange={e => setOutForm({...outForm, kebutuhan_menu: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Contoh: Menu Makan Siang 13 April" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">PIC Dapur (Penerima)</label>
                      <input type="text" value={outForm.pic_dapur} onChange={e => setOutForm({...outForm, pic_dapur: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <button type="button" onClick={() => setOutModalOpen(false)} className="px-4 py-2 text-gray-600">Batal</button>
                      <button type="submit" disabled={isSubmitting} className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
        {activeTab === 'opname' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Stok Opname</h2>
              <div className="flex gap-2">
                <button onClick={() => exportToExcel(opname, 'Stok_Opname', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Tipe', key: 'tipe'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Sistem', key: 'stok_sistem'}, {header: 'Fisik', key: 'stok_fisik'}, {header: 'Selisih', key: 'selisih'}, {header: 'Keterangan', key: 'keterangan'}])} className="bg-purple-100 text-purple-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> Excel</button>
                <button onClick={() => exportToPDF(opname, 'Stok_Opname', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Tipe', key: 'tipe'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Sistem', key: 'stok_sistem'}, {header: 'Fisik', key: 'stok_fisik'}, {header: 'Selisih', key: 'selisih'}, {header: 'Keterangan', key: 'keterangan'}])} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> PDF</button>
                <button onClick={() => printData('Stok_Opname', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Tipe', key: 'tipe'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Sistem', key: 'stok_sistem'}, {header: 'Fisik', key: 'stok_fisik'}, {header: 'Selisih', key: 'selisih'}, {header: 'Keterangan', key: 'keterangan'}], opname)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><Printer className="w-4 h-4" /> Print</button>
                <button onClick={() => { setOpnameForm({ id_barang: '', tipe: 'Harian', stok_fisik: 0, keterangan: '' }); setOpnameModalOpen(true); }} className="bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                  <ClipboardCheck className="w-4 h-4" /> Input Opname
                </button>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Tipe</th>
                    <th className="p-3">Barang</th>
                    <th className="p-3">Sistem</th>
                    <th className="p-3">Fisik</th>
                    <th className="p-3">Selisih</th>
                    <th className="p-3">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {opname.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3">{formatDate(item.tanggal)}</td>
                      <td className="p-3">{item.tipe}</td>
                      <td className="p-3 font-medium">{item.nama_barang}</td>
                      <td className="p-3">{item.stok_sistem}</td>
                      <td className="p-3 font-bold">{item.stok_fisik}</td>
                      <td className="p-3">
                        <span className={`font-bold ${item.selisih === 0 ? 'text-gray-500' : item.selisih > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {item.selisih > 0 ? `+${item.selisih}` : item.selisih}
                        </span>
                      </td>
                      <td className="p-3 text-gray-500 italic">{item.keterangan || '-'}</td>
                    </tr>
                  ))}
                  {opname.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-gray-500">Belum ada riwayat stok opname</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {opnameModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold mb-4">Input Stok Opname</h3>
                  <form onSubmit={handleSaveOpname} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Tipe Opname</label>
                        <select value={opnameForm.tipe} onChange={e => setOpnameForm({...opnameForm, tipe: e.target.value as any})} className="w-full px-4 py-2 border rounded-lg">
                          <option value="Harian">Harian</option>
                          <option value="Mingguan">Mingguan</option>
                          <option value="Bulanan">Bulanan</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Pilih Barang</label>
                        <select value={opnameForm.id_barang} onChange={e => setOpnameForm({...opnameForm, id_barang: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required>
                          <option value="">-- Pilih Barang --</option>
                          {items.map(item => (
                            <option key={item.id} value={item.id}>{item.nama_barang} (Sistem: {item.stok_sekarang})</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Stok Fisik (Hasil Hitung)</label>
                      <input type="number" min="0" step="0.1" value={opnameForm.stok_fisik || ''} onChange={e => setOpnameForm({...opnameForm, stok_fisik: parseFloat(e.target.value) || 0})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Keterangan Selisih</label>
                      <textarea value={opnameForm.keterangan} onChange={e => setOpnameForm({...opnameForm, keterangan: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Contoh: Barang rusak, salah input, dll" rows={3} />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <button type="button" onClick={() => setOpnameModalOpen(false)} className="px-4 py-2 text-gray-600">Batal</button>
                      <button type="submit" disabled={isSubmitting} className="bg-purple-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        )}
        {activeTab === 'laporan' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Laporan Penjualan Minyak Goreng Bekas</h2>
              <div className="flex gap-2">
                <button onClick={() => exportToExcel(minyakList, 'Laporan_Penjualan_Minyak', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Liter', key: 'jumlah_liter'}, {header: 'Total Penjualan', key: 'total_penjualan'}, {header: 'Pengeluaran', key: 'pengeluaran'}, {header: 'Hasil Bersih', key: 'hasil_bersih'}])} className="bg-green-100 text-green-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> Excel</button>
                <button onClick={() => exportToPDF(minyakList, 'Laporan_Penjualan_Minyak', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Liter', key: 'jumlah_liter'}, {header: 'Total Penjualan', key: 'total_penjualan'}, {header: 'Pengeluaran', key: 'pengeluaran'}, {header: 'Hasil Bersih', key: 'hasil_bersih'}])} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> PDF</button>
                <button onClick={() => printData('Laporan_Penjualan_Minyak', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Liter', key: 'jumlah_liter'}, {header: 'Total Penjualan', key: 'total_penjualan'}, {header: 'Pengeluaran', key: 'pengeluaran'}, {header: 'Hasil Bersih', key: 'hasil_bersih'}], minyakList)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><Printer className="w-4 h-4" /> Print</button>
                <button onClick={() => { setEditingMinyakId(null); setMinyakPengeluaranForm({ tanggal: new Date().toISOString().split('T')[0], pengeluaran: '', keterangan: '' }); setMinyakPengeluaranModalOpen(true); }} className="bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                  <ArrowUp className="w-4 h-4" /> Input Pengeluaran
                </button>
                <button onClick={() => { setEditingMinyakId(null); setMinyakForm({ tanggal: new Date().toISOString().split('T')[0], jumlah_liter: '', harga_per_liter: '', pengeluaran: '', pembeli: '', keterangan: '' }); setMinyakModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                  <Plus className="w-4 h-4" /> Input Penjualan
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <span className="text-sm font-bold text-blue-800 block mb-1">Total Penjualan</span>
                <div className="text-2xl font-black text-blue-900">
                  Rp {minyakList.reduce((sum, item) => sum + (item.total_penjualan || 0), 0).toLocaleString('id-ID')}
                </div>
              </div>
              <div className="bg-red-50 p-4 rounded-xl border border-red-100">
                <span className="text-sm font-bold text-red-800 block mb-1">Total Pengeluaran</span>
                <div className="text-2xl font-black text-red-900">
                  Rp {minyakList.reduce((sum, item) => sum + (item.pengeluaran || 0), 0).toLocaleString('id-ID')}
                </div>
              </div>
              <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                <span className="text-sm font-bold text-green-800 block mb-1">Total Hasil Bersih</span>
                <div className="text-2xl font-black text-green-900">
                  Rp {minyakList.reduce((sum, item) => sum + (item.hasil_bersih || 0), 0).toLocaleString('id-ID')}
                </div>
              </div>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                  <tr>
                    <th className="p-3">Tanggal</th>
                    <th className="p-3">Jumlah (L)</th>
                    <th className="p-3">Total Penjualan</th>
                    <th className="p-3">Pengeluaran</th>
                    <th className="p-3">Hasil Bersih</th>
                    <th className="p-3">Pembeli</th>
                    <th className="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {minyakList.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3">{formatDate(item.tanggal)}</td>
                      <td className="p-3 font-medium">{item.jumlah_liter > 0 ? `${item.jumlah_liter} L` : '-'}</td>
                      <td className="p-3 text-blue-600 font-bold">{item.total_penjualan > 0 ? `Rp ${item.total_penjualan.toLocaleString('id-ID')}` : '-'}</td>
                      <td className="p-3 text-red-600">{item.pengeluaran > 0 ? `Rp ${item.pengeluaran.toLocaleString('id-ID')}` : '-'}</td>
                      <td className={`p-3 font-bold ${item.hasil_bersih < 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {item.hasil_bersih < 0 ? '-' : ''}Rp {Math.abs(item.hasil_bersih || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="p-3 text-gray-500">
                        {item.pembeli === 'BIAYA OPERASIONAL' ? (
                          <span className="bg-orange-100 text-orange-800 px-2 py-1 rounded text-xs font-bold">BIAYA OPERASIONAL</span>
                        ) : (
                          item.pembeli
                        )}
                        {item.keterangan && <div className="text-xs italic mt-1">{item.keterangan}</div>}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => handleEditMinyak(item)} className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors" title="Edit">
                            <Edit className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteMinyak(item.id)} className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg transition-colors" title="Hapus">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {minyakList.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-4 text-center text-gray-500">Belum ada data penjualan minyak</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {minyakModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
                  <h3 className="text-lg font-bold mb-4">Input Penjualan Minyak</h3>
                  <form onSubmit={handleSaveMinyak} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Tanggal</label>
                      <input type="date" value={minyakForm.tanggal} onChange={e => setMinyakForm({...minyakForm, tanggal: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Jumlah (Liter)</label>
                        <input type="number" min="0.1" step="0.1" value={minyakForm.jumlah_liter} onChange={e => setMinyakForm({...minyakForm, jumlah_liter: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Harga per Liter</label>
                        <input type="number" min="0" value={minyakForm.harga_per_liter} onChange={e => setMinyakForm({...minyakForm, harga_per_liter: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Pengeluaran (Opsional)</label>
                      <input type="number" min="0" value={minyakForm.pengeluaran} onChange={e => setMinyakForm({...minyakForm, pengeluaran: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="0" />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Pembeli</label>
                      <input type="text" value={minyakForm.pembeli} onChange={e => setMinyakForm({...minyakForm, pembeli: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Keterangan (Opsional)</label>
                      <input type="text" value={minyakForm.keterangan} onChange={e => setMinyakForm({...minyakForm, keterangan: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <button type="button" onClick={() => setMinyakModalOpen(false)} className="px-4 py-2 text-gray-600">Batal</button>
                      <button type="submit" disabled={isSubmitting} className="bg-blue-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {minyakPengeluaranModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold mb-4">Input Pengeluaran Minyak</h3>
                  <form onSubmit={handleSaveMinyakPengeluaran} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Tanggal</label>
                      <input type="date" value={minyakPengeluaranForm.tanggal} onChange={e => setMinyakPengeluaranForm({...minyakPengeluaranForm, tanggal: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Nominal Pengeluaran (Rp)</label>
                      <input type="number" min="1" value={minyakPengeluaranForm.pengeluaran} onChange={e => setMinyakPengeluaranForm({...minyakPengeluaranForm, pengeluaran: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Keterangan / Tujuan</label>
                      <input type="text" value={minyakPengeluaranForm.keterangan} onChange={e => setMinyakPengeluaranForm({...minyakPengeluaranForm, keterangan: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Contoh: Beli jerigen, ongkos angkut" required />
                    </div>
                    <div className="flex justify-end gap-2 pt-4">
                      <button type="button" onClick={() => setMinyakPengeluaranModalOpen(false)} className="px-4 py-2 text-gray-600">Batal</button>
                      <button type="submit" disabled={isSubmitting} className="bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2">
                        {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {deleteConfirmOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 text-center">
                  <AlertTriangle className="w-12 h-12 text-red-500 mx-auto mb-4" />
                  <h3 className="text-lg font-bold mb-2">Konfirmasi Hapus</h3>
                  <p className="text-gray-600 mb-6">Apakah Anda yakin ingin menghapus data ini? Tindakan ini tidak dapat dibatalkan.</p>
                  <div className="flex justify-center gap-3">
                    <button onClick={() => { setDeleteConfirmOpen(false); setItemToDelete(null); }} className="px-4 py-2 text-gray-600 bg-gray-100 hover:bg-gray-200 rounded-lg font-bold transition-colors">Batal</button>
                    <button onClick={confirmDelete} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-bold transition-colors">Ya, Hapus</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
