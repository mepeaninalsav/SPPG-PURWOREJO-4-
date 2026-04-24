'use client';

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, limit } from 'firebase/firestore';
import { db, auth, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Package, Plus, Edit, Trash2, Search, AlertTriangle, ArrowDown, ArrowUp, ClipboardCheck, BarChart3, Loader2, Save, XCircle, CheckCircle2, FileDown, Printer } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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

export default function InventoryManagement() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'master' | 'masuk' | 'keluar' | 'opname'>('dashboard');
  
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [inbound, setInbound] = useState<InventoryIn[]>([]);
  const [outbound, setOutbound] = useState<InventoryOut[]>([]);
  const [opname, setOpname] = useState<InventoryOpname[]>([]);
  
  const [loading, setLoading] = useState(true);

  const formatDate = (date: any) => {
    if (!date) return '';
    if (typeof date === 'string') return date;
    if (date && typeof date === 'object' && 'toDate' in date) {
      return date.toDate().toISOString().split('T')[0];
    }
    if (date instanceof Date) {
      return date.toISOString().split('T')[0];
    }
    return String(date);
  };

  useEffect(() => {
    const unsubItems = onSnapshot(collection(db, 'inventory_items'), snapshot => {
      setItems(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryItem)));
    });
    const unsubIn = onSnapshot(query(collection(db, 'inventory_in'), orderBy('tanggal_masuk', 'desc'), limit(100)), snapshot => {
      setInbound(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryIn)));
    });
    const unsubOut = onSnapshot(query(collection(db, 'inventory_out'), orderBy('tanggal_keluar', 'desc'), limit(100)), snapshot => {
      setOutbound(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryOut)));
    });
    const unsubOpname = onSnapshot(query(collection(db, 'inventory_opname'), orderBy('tanggal', 'desc'), limit(100)), snapshot => {
      setOpname(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InventoryOpname)));
      setLoading(false);
    });

    return () => {
      unsubItems();
      unsubIn();
      unsubOut();
      unsubOpname();
    };
  }, []);

  useEffect(() => {
    if (auth.currentUser && inbound.length > 0) {
      const migrate = async () => {
        for (const item of inbound) {
          let needsUpdate = false;
          const updates: any = {};
          if (item.expired_date && typeof item.expired_date !== 'string') {
            updates.expired_date = formatDate(item.expired_date);
            needsUpdate = true;
          }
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
  const [itemForm, setItemForm] = useState({ nama_barang: '', deskripsi: '', kategori: 'Basah' as any, satuan: 'kg', min_stok: 0 });
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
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
    if (!file.type.startsWith('image/')) {
      toast.error('Format file tidak didukung. Harap unggah file gambar (.jpg, .png, .jpeg)');
      return;
    }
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
      setIsUploading(true);
    }
  };

  const [outModalOpen, setOutModalOpen] = useState(false);
  const [outForm, setOutForm] = useState({ id_barang: '', jumlah: 0, kebutuhan_menu: '', pic_dapur: '' });

  const [opnameModalOpen, setOpnameModalOpen] = useState(false);
  const [opnameForm, setOpnameForm] = useState({ id_barang: '', tipe: 'Harian' as any, stok_fisik: 0, keterangan: '' });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ id: string, type: 'master' } | null>(null);

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      if (itemToDelete.type === 'master') {
        await deleteDoc(doc(db, 'inventory_items', itemToDelete.id));
        toast.success('Barang berhasil dihapus');
      }
      setDeleteConfirmOpen(false);
      setItemToDelete(null);
    } catch (error) {
      console.error(error);
      toast.error('Gagal menghapus data');
    }
  };

  const handleSaveInbound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting(true);
    try {
      const item = items.find(i => i.id === inForm.id_barang);
      if (!item) return;
      await addDoc(collection(db, 'inventory_in'), {
        ...inForm,
        nama_barang: item.nama_barang,
        kategori: item.kategori,
        tanggal_masuk: new Date().toISOString().split('T')[0],
        petugas: auth.currentUser.displayName || auth.currentUser.email || 'System',
        created_at: serverTimestamp()
      });
      await updateDoc(doc(db, 'inventory_items', item.id), {
        stok_sekarang: item.stok_sekarang + inForm.jumlah,
        updated_at: serverTimestamp()
      });
      toast.success('Barang masuk berhasil dicatat');
      setInModalOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('Gagal mencatat barang masuk');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveOutbound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) return;
    setIsSubmitting(true);
    try {
      const item = items.find(i => i.id === outForm.id_barang);
      if (!item) return;
      if (item.stok_sekarang < outForm.jumlah) {
        toast.error('Gagal! Stok tidak mencukupi');
        return;
      }
      await addDoc(collection(db, 'inventory_out'), {
        ...outForm,
        nama_barang: item.nama_barang,
        tanggal_keluar: new Date().toISOString().split('T')[0],
        petugas_gudang: auth.currentUser.displayName || auth.currentUser.email || 'System',
        created_at: serverTimestamp()
      });
      await updateDoc(doc(db, 'inventory_items', item.id), {
        stok_sekarang: item.stok_sekarang - outForm.jumlah,
        updated_at: serverTimestamp()
      });
      toast.success('Pengeluaran barang berhasil dicatat');
      setOutModalOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('Gagal mencatat pengeluaran barang');
    } finally {
      setIsSubmitting(false);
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
        ...opnameForm,
        nama_barang: selectedItem.nama_barang,
        stok_sistem: selectedItem.stok_sekarang,
        selisih: selisih,
        tanggal: new Date().toISOString().split('T')[0],
        status: 'approved',
        petugas: auth.currentUser.displayName || auth.currentUser.email || 'System',
        created_at: serverTimestamp()
      });
      await updateDoc(doc(db, 'inventory_items', selectedItem.id), {
        stok_sekarang: opnameForm.stok_fisik,
        updated_at: serverTimestamp()
      });
      toast.success('Stok opname berhasil disimpan & Inventory diperbarui');
      setOpnameModalOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan stok opname');
    } finally {
      setIsSubmitting(false);
    }
  };

  const exportToExcel = (data: any[], fileName: string, cols: {header: string, key: string}[]) => {
    const wsData = data.map(item => {
      const row: any = {};
      cols.forEach(col => {
        row[col.header] = item[col.key] !== undefined ? item[col.key] : '';
      });
      return row;
    });
    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
    XLSX.writeFile(wb, `${fileName}_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToPDF = (data: any[], title: string, cols: {header: string, key: string}[]) => {
    const doc = new jsPDF();
    doc.text(title, 14, 15);
    const tableData = data.map(item => cols.map(col => item[col.key] !== undefined ? item[col.key] : ''));
    autoTable(doc, {
      head: [cols.map(c => c.header)],
      body: tableData,
      startY: 20,
      theme: 'grid',
      headStyles: { fillColor: [59, 130, 246] }
    });
    doc.save(`${title}_${new Date().toISOString().split('T')[0]}.pdf`);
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

  const generateMonthlyPerformanceReport = async () => {
    setIsGeneratingReport(true);
    try {
      const now = new Date();
      const currentMonth = now.toISOString().slice(0, 7); // YYYY-MM
      
      const monthlyIn = inbound.filter(i => i.tanggal_masuk.startsWith(currentMonth));
      const monthlyOut = outbound.filter(i => i.tanggal_keluar.startsWith(currentMonth));
      const monthlyOpname = opname.filter(i => i.tanggal.startsWith(currentMonth));

      const doc = new jsPDF();
      
      // Header
      doc.setFontSize(20);
      doc.setTextColor(59, 130, 246);
      doc.text('LAPORAN PERFORMA INVENTORY', 14, 20);
      
      doc.setFontSize(12);
      doc.setTextColor(100, 116, 139);
      doc.text(`Periode: ${new Date().toLocaleString('id-ID', { month: 'long', year: 'numeric' })}`, 14, 28);
      
      // 1. Stock Summary Section
      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.text('1. Ringkasan Pergerakan Barang', 14, 40);
      
      const summaryData = items.map(item => {
        const itemIn = monthlyIn.filter(i => i.id_barang === item.id).reduce((sum, curr) => sum + curr.jumlah, 0);
        const itemOut = monthlyOut.filter(o => o.id_barang === item.id).reduce((sum, curr) => sum + curr.jumlah, 0);
        const itemAdj = monthlyOpname.filter(op => op.id_barang === item.id).reduce((sum, curr) => sum + curr.selisih, 0);
        
        return [
          item.nama_barang,
          item.kategori,
          `${itemIn} ${item.satuan}`,
          `${itemOut} ${item.satuan}`,
          `${itemAdj > 0 ? '+' : ''}${itemAdj} ${item.satuan}`,
          `${item.stok_sekarang} ${item.satuan}`
        ];
      });

      autoTable(doc, {
        head: [['Nama Barang', 'Kategori', 'Total Masuk', 'Total Keluar', 'Penyesuaian', 'Stok Akhir']],
        body: summaryData,
        startY: 45,
        theme: 'grid',
        headStyles: { fillColor: [59, 130, 246] }
      });

      // 2. High Usage/Distribution Items
      const nextY = (doc as any).lastAutoTable.finalY + 15;
      doc.text('2. Distribusi Dapur Terbesar', 14, nextY);
      
      const topOutbound = [...items].map(item => ({
        nama: item.nama_barang,
        total: monthlyOut.filter(o => o.id_barang === item.id).reduce((sum, curr) => sum + curr.jumlah, 0),
        satuan: item.satuan
      })).sort((a, b) => b.total - a.total).filter(i => i.total > 0).slice(0, 5);

      autoTable(doc, {
        head: [['Nama Barang', 'Total Distribusi']],
        body: topOutbound.map(i => [i.nama, `${i.total} ${i.satuan}`]),
        startY: nextY + 5,
        theme: 'striped',
        headStyles: { fillColor: [34, 197, 94] }
      });

      // 3. Inventory Accuracy (Opname Results)
      const nextY2 = (doc as any).lastAutoTable.finalY + 15;
      doc.text('3. Akurasi & Selisih Stok (Opname)', 14, nextY2);
      
      const opnameSummary = monthlyOpname.slice(0, 10).map(op => [
        op.tanggal,
        op.nama_barang,
        op.stok_sistem,
        op.stok_fisik,
        op.selisih
      ]);

      autoTable(doc, {
        head: [['Tanggal', 'Nama Barang', 'Stok Sistem', 'Stok Fisik', 'Selisih']],
        body: opnameSummary,
        startY: nextY2 + 5,
        theme: 'grid',
        headStyles: { fillColor: [147, 51, 234] }
      });

      doc.save(`Laporan_Inventory_${currentMonth}.pdf`);
      toast.success('Laporan performa berhasil di-generate');
    } catch (error) {
      console.error(error);
      toast.error('Gagal generate laporan');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px] bg-gray-50/50 rounded-xl border border-gray-100/50">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">Memuat data inventory...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-xl border border-gray-200 shadow-sm">
        {[
          { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
          { id: 'master', label: 'Master Barang', icon: Package },
          { id: 'masuk', label: 'Barang Masuk', icon: ArrowDown },
          { id: 'keluar', label: 'Distribusi Dapur', icon: ArrowUp },
          { id: 'opname', label: 'Stok Opname', icon: ClipboardCheck },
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
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Monitoring Stok Real-time</h2>
              <button 
                onClick={generateMonthlyPerformanceReport}
                disabled={isGeneratingReport}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold shadow-sm transition-all active:scale-95"
              >
                {isGeneratingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />}
                Export Performa Bulanan
              </button>
            </div>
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
                    <div key={item.id} className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                      <span className="text-sm font-medium">{item.nama_barang}</span>
                      <span className="text-sm font-black text-red-700">{item.stok_sekarang} {item.satuan}</span>
                    </div>
                  ))}
                  {items.filter(i => i.stok_sekarang <= i.min_stok).length === 0 && (
                    <p className="text-sm text-gray-500 italic text-center p-4">Stok dalam kondisi aman</p>
                  )}
                </div>
              </div>
              <div className="bg-white p-4 rounded-xl border border-gray-200">
                <h3 className="font-bold text-gray-700 mb-4 flex items-center gap-2">
                  <ArrowDown className="w-4 h-4 text-blue-500" /> Barang Masuk Terbaru
                </h3>
                <div className="space-y-3">
                  {inbound.slice(0, 5).map(item => (
                    <div key={item.id} className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium">{item.nama_barang}</span>
                        <span className="text-[10px] text-gray-400">{item.tanggal_masuk}</span>
                      </div>
                      <span className="text-sm font-black text-blue-700">+{item.jumlah}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'master' && (
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-xl font-bold text-gray-800">Master Data Barang</h2>
              <button onClick={() => { setEditingItem(null); setItemForm({ nama_barang: '', deskripsi: '', kategori: 'Basah', satuan: 'kg', min_stok: 0 }); setIsModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold">
                <Plus className="w-4 h-4" /> Tambah Barang
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-gray-600 font-medium border-b">
                  <tr>
                    <th className="p-3">Nama Barang</th>
                    <th className="p-3">Kategori</th>
                    <th className="p-3">Satuan</th>
                    <th className="p-3">Stok Min</th>
                    <th className="p-3">Stok Sekarang</th>
                    <th className="p-3 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {items.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-3 font-medium">{item.nama_barang}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.kategori === 'Basah' ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'}`}>{item.kategori}</span>
                      </td>
                      <td className="p-3 uppercase text-xs">{item.satuan}</td>
                      <td className="p-3">{item.min_stok}</td>
                      <td className="p-3">
                        <span className={`font-bold ${item.stok_sekarang <= item.min_stok ? 'text-red-600' : 'text-green-600'}`}>
                          {item.stok_sekarang}
                        </span>
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => { setEditingItem(item); setItemForm({ nama_barang: item.nama_barang, deskripsi: item.deskripsi || '', kategori: item.kategori, satuan: item.satuan, min_stok: item.min_stok }); setIsModalOpen(true); }} className="p-1.5 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-lg"><Edit className="w-4 h-4" /></button>
                          <button onClick={() => { setItemToDelete({ id: item.id, type: 'master' }); setDeleteConfirmOpen(true); }} className="p-1.5 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg"><Trash2 className="w-4 h-4" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {items.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-4 text-center text-gray-500">Belum ada data barang</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {isModalOpen && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
                  <h3 className="text-lg font-bold mb-4">{editingItem ? 'Edit Barang' : 'Tambah Barang Baru'}</h3>
                  <form onSubmit={handleSaveItem} className="space-y-4">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Nama Barang</label>
                      <input type="text" value={itemForm.nama_barang} onChange={e => setItemForm({...itemForm, nama_barang: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Kategori</label>
                        <select value={itemForm.kategori} onChange={e => setItemForm({...itemForm, kategori: e.target.value as any})} className="w-full px-4 py-2 border rounded-lg">
                          <option value="Basah">Basah/Segar</option>
                          <option value="Kering">Kering/Stok</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Satuan</label>
                        <input type="text" value={itemForm.satuan} onChange={e => setItemForm({...itemForm, satuan: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="kg, liter, pack" required />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Stok Minimum (Alert)</label>
                      <input type="number" value={itemForm.min_stok} onChange={e => setItemForm({...itemForm, min_stok: parseInt(e.target.value) || 0})} className="w-full px-4 py-2 border rounded-lg" required />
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
              <h2 className="text-xl font-bold text-gray-800">History Barang Masuk</h2>
              <div className="flex gap-2">
                <button onClick={() => exportToExcel(inbound, 'Barang_Masuk', [{header: 'Tanggal', key: 'tanggal_masuk'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Supplier', key: 'nama_supplier'}, {header: 'Expired', key: 'expired_date'}])} className="bg-green-100 text-green-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> Excel</button>
                <button onClick={() => exportToPDF(inbound, 'Barang_Masuk', [{header: 'Tanggal', key: 'tanggal_masuk'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Supplier', key: 'nama_supplier'}, {header: 'Expired', key: 'expired_date'}])} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><FileDown className="w-4 h-4" /> PDF</button>
                <button onClick={() => printData('Barang_Masuk', [{header: 'Tanggal', key: 'tanggal_masuk'}, {header: 'Barang', key: 'nama_barang'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Supplier', key: 'nama_supplier'}, {header: 'Expired', key: 'expired_date'}], inbound)} className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-bold"><Printer className="w-4 h-4" /> Print</button>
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
                    <th className="p-3">Jumlah</th>
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Expired</th>
                    <th className="p-3">Kondisi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {inbound.map(item => (
                    <tr key={item.id} className="hover:bg-gray-50">
                      <td className="p-3">{formatDate(item.tanggal_masuk)}</td>
                      <td className="p-3 font-medium">{item.nama_barang}</td>
                      <td className="p-3 font-bold text-green-600">+{item.jumlah}</td>
                      <td className="p-3 font-medium text-blue-600 underline">
                        {item.nama_supplier}
                        <div className="text-xs text-gray-400 no-underline font-normal">{item.kontak_supplier}</div>
                      </td>
                      <td className="p-3 text-orange-600 font-medium underline">{item.expired_date || '-'}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${item.kondisi === 'baik' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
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
                <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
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
                        <label className="block text-sm font-bold text-gray-700 mb-1">Jumlah</label>
                        <input type="number" min="0.1" step="0.1" value={inForm.jumlah || ''} onChange={e => setInForm({...inForm, jumlah: parseFloat(e.target.value) || 0})} className="w-full px-4 py-2 border rounded-lg" required />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Expired (Jika Ada)</label>
                        <input type="date" value={inForm.expired_date} onChange={e => setInForm({...inForm, expired_date: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Nama Supplier</label>
                        <input type="text" value={inForm.nama_supplier} onChange={e => setInForm({...inForm, nama_supplier: e.target.value})} className="w-full px-4 py-2 border rounded-lg" required />
                      </div>
                      <div>
                        <label className="block text-sm font-bold text-gray-700 mb-1">Kontak Supplier</label>
                        <input type="text" value={inForm.kontak_supplier} onChange={e => setInForm({...inForm, kontak_supplier: e.target.value})} className="w-full px-4 py-2 border rounded-lg" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1">Kondisi</label>
                      <select value={inForm.kondisi} onChange={e => setInForm({...inForm, kondisi: e.target.value as any})} className="w-full px-4 py-2 border rounded-lg">
                        <option value="baik">Baik / Utuh</option>
                        <option value="rusak">Rusak / Tidak Sesuai</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-1 text-center bg-blue-50 p-3 rounded-lg border border-dashed border-blue-300 cursor-pointer hover:bg-blue-100 transition-colors">
                        <input type="file" onChange={handleUploadFoto} className="hidden" />
                        {isUploading ? <Loader2 className="w-5 h-5 animate-spin mx-auto" /> : <span>{inForm.foto_bukti ? '✅ Foto Terupload' : '📸 Upload Bukti Foto'}</span>}
                      </label>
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
      </div>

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
  );
}
