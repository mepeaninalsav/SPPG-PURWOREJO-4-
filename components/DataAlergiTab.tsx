'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { Loader2, Plus, Edit, Trash2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export interface DataAlergi {
  id: string;
  nama_lokasi: string;
  nama_penerima: string;
  jenis_alergi: string;
  jumlah: number;
  jenis_porsi: 'kecil' | 'besar';
  catatan: string;
  created_at: any;
}

export default function DataAlergiTab() {
  const [data, setData] = useState<DataAlergi[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Form state
  const [namaLokasi, setNamaLokasi] = useState('');
  const [namaPenerima, setNamaPenerima] = useState('');
  const [jenisAlergi, setJenisAlergi] = useState('');
  const [jumlah, setJumlah] = useState(1);
  const [jenisPorsi, setJenisPorsi] = useState<'kecil' | 'besar'>('kecil');
  const [catatan, setCatatan] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);

  const filteredData = data.filter(item => {
    if (!item.created_at) return true;
    const itemDate = item.created_at.toDate();
    itemDate.setHours(0, 0, 0, 0);

    if (startDate && new Date(startDate) > itemDate) return false;
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      if (end < itemDate) return false;
    }
    return true;
  });

  const chartData = useMemo(() => {
    const last7Days = Array.from({ length: 7 }).map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    const dataMap: Record<string, Record<string, number>> = {};
    last7Days.forEach(date => {
      dataMap[date] = {};
    });

    data.forEach(item => {
      if (!item.created_at) return;
      const dateStr = item.created_at.toDate().toISOString().split('T')[0];
      if (dataMap[dateStr]) {
        const type = item.jenis_alergi || 'Lainnya';
        if (!dataMap[dateStr][type]) {
          dataMap[dateStr][type] = 0;
        }
        dataMap[dateStr][type] += item.jumlah || 1;
      }
    });

    return last7Days.map(date => {
      return {
        date,
        ...dataMap[date]
      };
    });
  }, [data]);

  // Get unique allergy types for chart bars
  const allergyTypes = useMemo(() => {
    const types = new Set<string>();
    data.forEach(item => {
      if (item.jenis_alergi) types.add(item.jenis_alergi);
    });
    return Array.from(types);
  }, [data]);

  // Colors for chart
  const colors = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4'];

  useEffect(() => {
    const q = query(collection(db, 'data_alergi'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as DataAlergi[];
      setData(fetchedData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching data alergi:", error);
      toast.error("Gagal mengambil data alergi");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setNamaLokasi('');
    setNamaPenerima('');
    setJenisAlergi('');
    setJumlah(1);
    setJenisPorsi('kecil');
    setCatatan('');
    setEditingId(null);
  };

  const handleEdit = (item: DataAlergi) => {
    setNamaLokasi(item.nama_lokasi || '');
    setNamaPenerima(item.nama_penerima || '');
    setJenisAlergi(item.jenis_alergi || '');
    setJumlah(item.jumlah || 1);
    setJenisPorsi(item.jenis_porsi || 'kecil');
    setCatatan(item.catatan || '');
    setEditingId(item.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus data alergi ini?")) {
      try {
        await deleteDoc(doc(db, 'data_alergi', id));
        toast.success("Data alergi berhasil dihapus");
      } catch (error) {
        console.error("Error deleting data:", error);
        toast.error("Gagal menghapus data alergi");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLokasi.trim() || !jenisAlergi.trim() || jumlah <= 0) {
      toast.error("Mohon lengkapi semua field yang wajib");
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        nama_lokasi: namaLokasi,
        nama_penerima: namaPenerima,
        jenis_alergi: jenisAlergi,
        jumlah,
        jenis_porsi: jenisPorsi,
        catatan,
      };

      if (editingId) {
        await updateDoc(doc(db, 'data_alergi', editingId), payload);
        toast.success("Data alergi berhasil diperbarui");
      } else {
        await addDoc(collection(db, 'data_alergi'), {
          ...payload,
          created_at: serverTimestamp()
        });
        toast.success("Data alergi berhasil ditambahkan");
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving data:", error);
      toast.error("Gagal menyimpan data alergi");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-red-600" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2">
            <AlertTriangle className="w-6 h-6 text-red-500" />
            Data Alergi (Ahli Gizi)
          </h2>
          <p className="text-sm text-gray-500">Kelola data alergi dan porsi khusus</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            title="Tanggal Mulai"
          />
          <span className="text-gray-500">-</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
            title="Tanggal Selesai"
          />
          <button
            onClick={() => { resetForm(); setIsModalOpen(true); }}
            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus className="w-5 h-5" />
            Tambah Data
          </button>
        </div>
      </div>

      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <h3 className="text-lg font-bold text-gray-800 mb-4">Tren Kasus Alergi (7 Hari Terakhir)</h3>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              {allergyTypes.map((type, index) => (
                <Bar key={type} dataKey={type} stackId="a" fill={colors[index % colors.length]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredData.map((item) => (
          <div key={item.id} className="bg-white p-5 rounded-xl shadow-sm border border-red-100 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-lg font-bold text-gray-800">{item.nama_lokasi}</h3>
                <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                  item.jenis_porsi === 'kecil' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                }`}>
                  Porsi {item.jenis_porsi.toUpperCase()}
                </span>
              </div>
              
              <div className="bg-red-50 p-3 rounded-lg mb-3 border border-red-100">
                <div className="font-bold text-gray-800 mb-1">{item.nama_penerima}</div>
                <div className="flex items-center gap-2 text-red-700 font-bold mb-1">
                  <AlertTriangle className="w-4 h-4" />
                  {item.jumlah} Porsi Tanpa {item.jenis_alergi}
                </div>
                {item.catatan && (
                  <p className="text-sm text-gray-600 mt-2 italic">&quot;{item.catatan}&quot;</p>
                )}
              </div>
            </div>
            
            <div className="flex gap-2 justify-end mt-4 pt-4 border-t border-gray-100">
              <button onClick={() => handleEdit(item)} className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                <Edit className="w-4 h-4" /> Edit
              </button>
              <button onClick={() => handleDelete(item.id)} className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                <Trash2 className="w-4 h-4" /> Hapus
              </button>
            </div>
          </div>
        ))}
        {data.length === 0 && (
          <div className="col-span-full text-center py-12 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500">Belum ada data alergi</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">{editingId ? 'Edit Data Alergi' : 'Tambah Data Alergi'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6">
              <form id="alergi-form" onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Nama Lokasi</label>
                  <input 
                    type="text" 
                    value={namaLokasi} 
                    onChange={(e) => setNamaLokasi(e.target.value)}
                    placeholder="Contoh: SDN Purworejo 1"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Nama Penerima</label>
                  <input 
                    type="text" 
                    value={namaPenerima} 
                    onChange={(e) => setNamaPenerima(e.target.value)}
                    placeholder="Contoh: Budi Santoso"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Jenis Alergi</label>
                  <input 
                    type="text" 
                    value={jenisAlergi} 
                    onChange={(e) => setJenisAlergi(e.target.value)}
                    placeholder="Contoh: Telur, Ayam, Kacang"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Jumlah Porsi</label>
                    <input 
                      type="number" 
                      min="1"
                      value={jumlah} 
                      onChange={(e) => setJumlah(Number(e.target.value))}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Jenis Porsi</label>
                    <select 
                      value={jenisPorsi} 
                      onChange={(e) => setJenisPorsi(e.target.value as 'kecil' | 'besar')}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none"
                    >
                      <option value="kecil">Kecil</option>
                      <option value="besar">Besar</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Catatan Khusus (Opsional)</label>
                  <textarea 
                    value={catatan} 
                    onChange={(e) => setCatatan(e.target.value)}
                    placeholder="Contoh: Pisahkan kuah, dll"
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 outline-none resize-none"
                  />
                </div>
              </form>
            </div>
            
            <div className="p-6 border-t border-gray-100 flex justify-end gap-3 bg-gray-50">
              <button 
                onClick={() => setIsModalOpen(false)}
                className="px-6 py-2 text-gray-600 hover:bg-gray-200 rounded-xl font-medium transition-colors"
              >
                Batal
              </button>
              <button 
                type="submit"
                form="alergi-form"
                disabled={isSubmitting}
                className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold transition-colors disabled:bg-red-300 flex items-center gap-2"
              >
                {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : <CheckCircle2 className="w-5 h-5" />}
                Simpan Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
