'use client';

import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp, query, orderBy, limit } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { Package, Plus, Edit, Trash2, Search, AlertTriangle, ArrowDown, ArrowUp, BarChart3, Loader2, Save, XCircle, CheckCircle2, FileDown, Printer } from 'lucide-react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

interface PenjualanLimbah {
  id: string;
  tanggal: string;
  jenis: 'MINYAK' | 'KARDUS';
  jumlah: number; 
  harga_satuan: number;
  pengeluaran: number;
  total_penjualan: number;
  hasil_bersih: number;
  pembeli: string;
  keterangan: string;
  petugas_uid?: string;
  created_at?: any;
  updated_at?: any;
}

export default function MinyakManagement() {
  const [limbahList, setLimbahList] = useState<PenjualanLimbah[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const [minyakModalOpen, setMinyakModalOpen] = useState(false);
  const [minyakPengeluaranModalOpen, setMinyakPengeluaranModalOpen] = useState(false);
  const [editingMinyakId, setEditingMinyakId] = useState<string | null>(null);
  
  const [minyakForm, setMinyakForm] = useState({
    tanggal: new Date().toISOString().split('T')[0],
    jenis: 'MINYAK' as 'MINYAK' | 'KARDUS',
    jumlah: '' as string | number,
    harga_satuan: '' as string | number,
    pengeluaran: '' as string | number,
    pembeli: '',
    keterangan: ''
  });

  const [minyakPengeluaranForm, setMinyakPengeluaranForm] = useState({
    tanggal: new Date().toISOString().split('T')[0],
    pengeluaran: '' as string | number,
    keterangan: ''
  });

  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);

  const formatDate = (date: any) => {
    if (!date) return '';
    if (typeof date === 'string') return date;
    if (date && typeof date === 'object' && 'toDate' in date) {
      return date.toDate().toISOString().split('T')[0];
    }
    return '';
  };

  useEffect(() => {
    const unsubMinyak = onSnapshot(query(collection(db, 'penjualan_minyak'), orderBy('tanggal', 'desc'), limit(100)), snapshot => {
      setLimbahList(snapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id, 
          jenis: data.jenis || 'MINYAK',
          jumlah: data.jumlah !== undefined ? data.jumlah : (data.jumlah_liter || 0),
          harga_satuan: data.harga_satuan !== undefined ? data.harga_satuan : (data.harga_per_liter || 0),
          ...data 
        } as PenjualanLimbah;
      }));
      setLoading(false);
    }, (error) => {
      console.error(error);
      toast.error('Gagal memuat data penjualan minyak');
      setLoading(false);
    });

    return () => unsubMinyak();
  }, []);

  const handleSaveMinyak = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const jumlahNum = parseFloat(minyakForm.jumlah as string);
      const hargaNum = parseFloat(minyakForm.harga_satuan as string);
      const pengeluaranNum = parseFloat(minyakForm.pengeluaran as string) || 0;
      const total = jumlahNum * hargaNum;
      
      const payload = {
        ...minyakForm,
        jumlah: jumlahNum,
        harga_satuan: hargaNum,
        pengeluaran: pengeluaranNum,
        total_penjualan: total,
        hasil_bersih: total - pengeluaranNum,
        petugas_uid: auth.currentUser?.uid,
        updated_at: serverTimestamp()
      };

      if (editingMinyakId) {
        await updateDoc(doc(db, 'penjualan_minyak', editingMinyakId), payload);
        toast.success('Data penjualan berhasil diperbarui');
      } else {
        await addDoc(collection(db, 'penjualan_minyak'), {
          ...payload,
          created_at: serverTimestamp()
        });
        toast.success('Data penjualan berhasil ditambahkan');
      }
      setMinyakModalOpen(false);
      setEditingMinyakId(null);
    } catch (error) {
      console.error(error);
      toast.error('Gagal menyimpan data');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveMinyakPengeluaran = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const pengeluaranNum = parseFloat(minyakPengeluaranForm.pengeluaran as string);
      const payload = {
        tanggal: minyakPengeluaranForm.tanggal,
        jenis: 'MINYAK', // Default to minyak for operational expenses
        jumlah: 0,
        harga_satuan: 0,
        total_penjualan: 0,
        pengeluaran: pengeluaranNum,
        hasil_bersih: -pengeluaranNum,
        pembeli: 'BIAYA OPERASIONAL',
        keterangan: minyakPengeluaranForm.keterangan,
        petugas_uid: auth.currentUser?.uid,
        updated_at: serverTimestamp()
      };

      await addDoc(collection(db, 'penjualan_minyak'), {
        ...payload,
        created_at: serverTimestamp()
      });
      toast.success('Pengeluaran berhasil dicatat');
      setMinyakPengeluaranModalOpen(false);
    } catch (error) {
      console.error(error);
      toast.error('Gagal mencatat pengeluaran');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditMinyak = (item: PenjualanLimbah) => {
    setEditingMinyakId(item.id);
    setMinyakForm({
      tanggal: formatDate(item.tanggal),
      jenis: item.jenis || 'MINYAK',
      jumlah: item.jumlah,
      harga_satuan: item.harga_satuan,
      pengeluaran: item.pengeluaran || 0,
      pembeli: item.pembeli || '',
      keterangan: item.keterangan || ''
    });
    setMinyakModalOpen(true);
  };

  const handleDeleteMinyak = (id: string) => {
    setItemToDelete(id);
    setDeleteConfirmOpen(true);
  };

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      await deleteDoc(doc(db, 'penjualan_minyak', itemToDelete));
      toast.success('Data berhasil dihapus');
    } catch (error) {
      console.error(error);
      toast.error('Gagal menghapus data');
    } finally {
      setDeleteConfirmOpen(false);
      setItemToDelete(null);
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

  const exportMonthlyOilReport = () => {
    const doc = new jsPDF();
    const now = new Date();
    const monthTitle = now.toLocaleString('id-ID', { month: 'long', year: 'numeric' });
    
    doc.setFontSize(18);
    doc.text('LAPORAN PENJUALAN LIMBAH (MINYAK & KARDUS)', 14, 20);
    doc.setFontSize(12);
    doc.text(`Periode: ${monthTitle}`, 14, 30);

    const summary = [
      ['Total Penjualan Minyak', `Rp ${limbahList.filter(l => l.jenis === 'MINYAK').reduce((s, i) => s + (i.total_penjualan || 0), 0).toLocaleString('id-ID')}`],
      ['Volume Minyak', `${limbahList.filter(l => l.jenis === 'MINYAK').reduce((s, i) => s + (i.jumlah || 0), 0).toLocaleString('id-ID')} Liter`],
      ['Total Penjualan Kardus', `Rp ${limbahList.filter(l => l.jenis === 'KARDUS').reduce((s, i) => s + (i.total_penjualan || 0), 0).toLocaleString('id-ID')}`],
      ['Total Hasil Bersih', `Rp ${limbahList.reduce((s, i) => s + (i.hasil_bersih || 0), 0).toLocaleString('id-ID')}`]
    ];

    autoTable(doc, {
      body: summary,
      startY: 35,
      theme: 'plain',
      styles: { cellPadding: 1, fontSize: 10, fontStyle: 'bold' }
    });

    autoTable(doc, {
      head: [['Tanggal', 'Jenis', 'Volume', 'Penjualan', 'Pengeluaran', 'Bersih', 'Pembeli']],
      body: limbahList.map(item => [
        formatDate(item.tanggal),
        item.jenis || 'MINYAK',
        `${item.jumlah} ${item.jenis === 'KARDUS' ? 'kg' : 'L'}`,
        `Rp ${item.total_penjualan.toLocaleString('id-ID')}`,
        `Rp ${item.pengeluaran.toLocaleString('id-ID')}`,
        `Rp ${item.hasil_bersih.toLocaleString('id-ID')}`,
        item.pembeli
      ]),
      startY: (doc as any).lastAutoTable.finalY + 10,
      theme: 'grid',
      headStyles: { fillColor: [59, 130, 246] },
      styles: { fontSize: 8 }
    });

    doc.save(`Laporan_Minyak_${monthTitle.replace(' ', '_')}.pdf`);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center p-12 min-h-[400px] bg-gray-50/50 rounded-xl border border-gray-100/50 transition-colors">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">Memuat laporan minyak...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 transition-colors">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-blue-600" />
            Laporan Penjualan Minyak & Limbah
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <button onClick={() => exportToExcel(limbahList, 'Laporan_Minyak', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Jenis', key: 'jenis'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Total Penjualan', key: 'total_penjualan'}, {header: 'Pengeluaran', key: 'pengeluaran'}, {header: 'Hasil Bersih', key: 'hasil_bersih'}])} className="bg-green-100 text-green-700 px-3 py-2 rounded-lg flex items-center gap-2 font-bold transition-colors hover:bg-green-200"><FileDown className="w-4 h-4" /> Excel</button>
            <button onClick={exportMonthlyOilReport} className="bg-blue-100 text-blue-700 px-3 py-2 rounded-lg flex items-center gap-2 font-bold transition-colors hover:bg-blue-200"><Printer className="w-4 h-4" /> Laporan Bulanan</button>
            <button onClick={() => exportToPDF(limbahList, 'Laporan_Minyak', [{header: 'Tanggal', key: 'tanggal'}, {header: 'Jenis', key: 'jenis'}, {header: 'Jumlah', key: 'jumlah'}, {header: 'Total Penjualan', key: 'total_penjualan'}, {header: 'Pengeluaran', key: 'pengeluaran'}, {header: 'Hasil Bersih', key: 'hasil_bersih'}])} className="bg-red-100 text-red-700 px-3 py-2 rounded-lg flex items-center gap-2 font-bold transition-colors hover:bg-red-200"><FileDown className="w-4 h-4" /> PDF</button>
            <button onClick={() => { setEditingMinyakId(null); setMinyakPengeluaranForm({ tanggal: new Date().toISOString().split('T')[0], pengeluaran: '', keterangan: '' }); setMinyakPengeluaranModalOpen(true); }} className="bg-orange-600 hover:bg-orange-700 text-white px-3 py-2 rounded-lg flex items-center gap-2 font-bold transition-transform active:scale-95">
              <ArrowUp className="w-4 h-4" /> Input Pengeluaran
            </button>
            <button onClick={() => { setEditingMinyakId(null); setMinyakForm({ tanggal: new Date().toISOString().split('T')[0], jenis: 'MINYAK', jumlah: '', harga_satuan: '', pengeluaran: '', pembeli: '', keterangan: '' }); setMinyakModalOpen(true); }} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg flex items-center gap-2 font-bold transition-transform active:scale-95">
              <Plus className="w-4 h-4" /> Input Penjualan
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-white p-4 rounded-xl border border-blue-100 shadow-sm transition-colors">
            <span className="text-[10px] font-black text-blue-800 uppercase tracking-widest block mb-1">Minyak Goreng</span>
            <div className="text-2xl font-black text-blue-900 leading-none">
              Rp {limbahList.filter(l => l.jenis === 'MINYAK').reduce((sum, item) => sum + (item.total_penjualan || 0), 0).toLocaleString('id-ID')}
            </div>
            <p className="text-[10px] text-blue-700 mt-2 font-bold">{limbahList.filter(l => l.jenis === 'MINYAK').reduce((sum, item) => sum + (item.jumlah || 0), 0).toLocaleString('id-ID')} Liter Terjual</p>
          </div>
          <div className="bg-gradient-to-br from-amber-50 to-white p-4 rounded-xl border border-amber-100 shadow-sm transition-colors">
            <span className="text-[10px] font-black text-amber-800 uppercase tracking-widest block mb-1">Kardus / Box</span>
            <div className="text-2xl font-black text-amber-900 leading-none">
              Rp {limbahList.filter(l => l.jenis === 'KARDUS').reduce((sum, item) => sum + (item.total_penjualan || 0), 0).toLocaleString('id-ID')}
            </div>
            <p className="text-[10px] text-amber-700 mt-2 font-bold">{limbahList.filter(l => l.jenis === 'KARDUS').reduce((sum, item) => sum + (item.jumlah || 0), 0).toLocaleString('id-ID')} KG Terjual</p>
          </div>
          <div className="bg-gradient-to-br from-red-50 to-white p-4 rounded-xl border border-red-100 shadow-sm transition-colors">
            <span className="text-[10px] font-black text-red-800 uppercase tracking-widest block mb-1">Pengeluaran</span>
            <div className="text-2xl font-black text-red-900 leading-none">
              Rp {limbahList.reduce((sum, item) => sum + (item.pengeluaran || 0), 0).toLocaleString('id-ID')}
            </div>
            <p className="text-[10px] text-red-600 mt-2 font-bold italic">Biaya operasional & logistik</p>
          </div>
          <div className="bg-gradient-to-br from-green-50 to-white p-4 rounded-xl border border-green-100 shadow-sm transition-colors">
            <span className="text-[10px] font-black text-green-800 uppercase tracking-widest block mb-1">Kas Bersih</span>
            <div className="text-2xl font-black text-green-900 leading-none">
              Rp {limbahList.reduce((sum, item) => sum + (item.hasil_bersih || 0), 0).toLocaleString('id-ID')}
            </div>
            <p className="text-[10px] text-green-700 mt-2 font-bold italic">Total saldo masuk</p>
          </div>
        </div>
        
        <div className="overflow-x-auto rounded-xl border border-gray-100 transition-colors">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-50 text-gray-600 font-bold border-b border-gray-200 transition-colors">
              <tr>
                <th className="p-4">Tanggal</th>
                <th className="p-4">Jenis</th>
                <th className="p-4">Volume</th>
                <th className="p-4">Penjualan</th>
                <th className="p-4">Biaya</th>
                <th className="p-4">Bersih</th>
                <th className="p-4">Keterangan</th>
                <th className="p-4 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 transition-colors">
              {limbahList.map(item => (
                <tr key={item.id} className="hover:bg-blue-50/50 transition-colors group">
                  <td className="p-4 whitespace-nowrap font-medium text-gray-700">{formatDate(item.tanggal)}</td>
                  <td className="p-4">
                    <span className={`px-2 py-1 rounded text-[10px] font-black uppercase tracking-tight ${item.jenis === 'KARDUS' ? 'bg-amber-100 text-amber-800 border border-amber-200' : 'bg-blue-100 text-blue-800 border border-blue-200 transition-colors'}`}>
                      {item.jenis || 'MINYAK'}
                    </span>
                  </td>
                  <td className="p-4 font-bold text-gray-900">{item.jumlah > 0 ? `${item.jumlah} ${item.jenis === 'KARDUS' ? 'kg' : 'L'}` : '-'}</td>
                  <td className="p-4 text-blue-600 font-black">{item.total_penjualan > 0 ? `Rp ${item.total_penjualan.toLocaleString('id-ID')}` : '-'}</td>
                  <td className="p-4 text-red-600 font-bold">{item.pengeluaran > 0 ? `Rp ${item.pengeluaran.toLocaleString('id-ID')}` : '-'}</td>
                  <td className={`p-4 font-black transition-colors ${item.hasil_bersih < 0 ? 'text-red-700 bg-red-50' : 'text-emerald-700 bg-emerald-50'}`}>
                    {item.hasil_bersih < 0 ? '-' : ''}Rp {Math.abs(item.hasil_bersih || 0).toLocaleString('id-ID')}
                  </td>
                  <td className="p-4 text-gray-500 max-w-[200px]">
                    <div className="font-bold text-gray-800">{item.pembeli}</div>
                    {item.keterangan && <div className="text-[11px] italic text-gray-400 mt-0.5 line-clamp-1">{item.keterangan}</div>}
                  </td>
                  <td className="p-4 text-center">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleEditMinyak(item)} className="p-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg transition-all shadow-sm" title="Edit">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDeleteMinyak(item.id)} className="p-2 bg-red-50 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-all shadow-sm" title="Hapus">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {limbahList.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-gray-400">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    <p className="font-medium italic">Belum ada data penjualan limbah atau minyak bekas</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {minyakModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 max-h-[90vh] overflow-y-auto transform transition-all scale-100 border border-transparent">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900 tracking-tight uppercase">{editingMinyakId ? 'Sunting Data' : 'Input Baru'} Penjualan</h3>
              <button onClick={() => setMinyakModalOpen(false)} className="text-gray-400 hover:text-gray-600"><XCircle className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSaveMinyak} className="space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tanggal</label>
                  <input type="date" value={minyakForm.tanggal} onChange={e => setMinyakForm({...minyakForm, tanggal: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold transition-all text-gray-800" required />
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Jenis Limbah</label>
                  <select value={minyakForm.jenis} onChange={e => setMinyakForm({...minyakForm, jenis: e.target.value as any})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold transition-all text-gray-800">
                    <option value="MINYAK">Minyak Bekas</option>
                    <option value="KARDUS">Kardus / Box</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Jumlah ({minyakForm.jenis === 'KARDUS' ? 'KG' : 'Liter'})</label>
                  <input type="number" min="0.1" step="0.1" value={minyakForm.jumlah} onChange={e => setMinyakForm({...minyakForm, jumlah: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold transition-all text-gray-800" placeholder="0.0" required />
                </div>
                <div>
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Harga Satuan</label>
                  <input type="number" min="0" value={minyakForm.harga_satuan} onChange={e => setMinyakForm({...minyakForm, harga_satuan: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold transition-all text-gray-800" placeholder="Rp" required />
                </div>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 flex justify-between items-center transition-colors">
                <span className="text-xs font-black text-blue-800 uppercase tracking-widest">Estimasi Penjualan:</span>
                <span className="text-xl font-black text-blue-900">Rp {(parseFloat(minyakForm.jumlah as any || 0) * parseFloat(minyakForm.harga_satuan as any || 0)).toLocaleString('id-ID')}</span>
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Potongan / Biaya</label>
                <input type="number" min="0" value={minyakForm.pengeluaran} onChange={e => setMinyakForm({...minyakForm, pengeluaran: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-red-500 focus:bg-white outline-none font-bold transition-all text-gray-800" placeholder="0" />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Pembeli / Pengepul</label>
                <input type="text" value={minyakForm.pembeli} onChange={e => setMinyakForm({...minyakForm, pembeli: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold transition-all text-gray-800" placeholder="Nama pihak pembeli" required />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Catatan Tambahan</label>
                <input type="text" value={minyakForm.keterangan} onChange={e => setMinyakForm({...minyakForm, keterangan: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:bg-white outline-none font-bold transition-all text-gray-800" />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setMinyakModalOpen(false)} className="flex-1 px-4 py-3 text-gray-500 font-bold hover:bg-gray-100 rounded-xl transition-all uppercase tracking-widest text-xs">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-[2] bg-blue-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-blue-700 shadow-lg shadow-blue-200 transition-all active:scale-95 disabled:bg-blue-300">
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {editingMinyakId ? 'Update Data' : 'Simpan Transaksi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {minyakPengeluaranModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 transform transition-all scale-100 border border-transparent">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-black text-gray-900 tracking-tight uppercase">Input Biaya Operasional</h3>
              <button onClick={() => setMinyakPengeluaranModalOpen(false)} className="text-gray-400 hover:text-gray-600"><XCircle className="w-6 h-6" /></button>
            </div>
            <form onSubmit={handleSaveMinyakPengeluaran} className="space-y-5">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tanggal Biaya</label>
                <input type="date" value={minyakPengeluaranForm.tanggal} onChange={e => setMinyakPengeluaranForm({...minyakPengeluaranForm, tanggal: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold transition-all text-gray-800" required />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Nominal Pengeluaran (Rp)</label>
                <input type="number" min="1" value={minyakPengeluaranForm.pengeluaran} onChange={e => setMinyakPengeluaranForm({...minyakPengeluaranForm, pengeluaran: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold transition-all text-gray-800" placeholder="Contoh: 50000" required />
              </div>
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1.5">Tujuan / Keperluan</label>
                <textarea value={minyakPengeluaranForm.keterangan} onChange={e => setMinyakPengeluaranForm({...minyakPengeluaranForm, keterangan: e.target.value})} className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-orange-500 focus:bg-white outline-none font-bold transition-all text-gray-800 h-24" placeholder="Contoh: Pembelian jerigen baru atau biaya angkut limbah" required />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setMinyakPengeluaranModalOpen(false)} className="flex-1 px-4 py-3 text-gray-500 font-bold hover:bg-gray-100 rounded-xl transition-all uppercase tracking-widest text-xs">Batal</button>
                <button type="submit" disabled={isSubmitting} className="flex-[2] bg-orange-600 text-white py-3 rounded-xl font-bold flex items-center justify-center gap-2 hover:bg-orange-700 shadow-lg shadow-orange-200 transition-all active:scale-95 disabled:bg-orange-300">
                  {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} Simpan Biaya
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteConfirmOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all">
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-8 text-center border border-transparent">
            <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 transition-colors">
              <AlertTriangle className="w-8 h-8" />
            </div>
            <h3 className="text-xl font-black text-gray-900 mb-2 uppercase tracking-tight">Hapus Data?</h3>
            <p className="text-gray-500 mb-8 font-medium">Data transaksi yang dihapus tidak dapat dipulihkan kembali. Lanjutkan?</p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirmOpen(false)} className="flex-1 px-4 py-3 bg-gray-100 text-gray-600 font-bold rounded-xl hover:bg-gray-200 transition-all uppercase tracking-widest text-xs">Batal</button>
              <button onClick={confirmDelete} className="flex-1 bg-red-600 text-white px-4 py-3 rounded-xl font-bold hover:bg-red-700 shadow-lg shadow-red-200 transition-all active:scale-95">Hapus Data</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
