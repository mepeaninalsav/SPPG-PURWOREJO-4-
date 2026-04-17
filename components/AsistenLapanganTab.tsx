'use client';

import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { toast } from 'sonner';
import { Loader2, Plus, Edit, Trash2, CheckCircle2, Clock, XCircle } from 'lucide-react';

export interface AsistenLapangan {
  id: string;
  nama_lokasi: string;
  tipe: 'sekolah' | 'kader';
  porsi_kecil: number;
  porsi_besar: number;
  tendik_kecil: number;
  tendik_besar: number;
  bumil: number;
  busui: number;
  balita: number;
  tiga_b: number;
  total_kecil: number;
  total_besar: number;
  status: 'pending' | 'diproses' | 'selesai';
  created_at: any;
  updated_at: any;
}

export default function AsistenLapanganTab({ currentMenu }: { currentMenu?: any }) {
  const [data, setData] = useState<AsistenLapangan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Form state
  const [tipe, setTipe] = useState<'sekolah' | 'kader'>('sekolah');
  const [namaLokasi, setNamaLokasi] = useState('');
  
  // Sekolah state
  const [porsiKecil, setPorsiKecil] = useState(0);
  const [porsiBesar, setPorsiBesar] = useState(0);
  const [tendikKecil, setTendikKecil] = useState(0);
  const [tendikBesar, setTendikBesar] = useState(0);
  
  // Kader state
  const [bumil, setBumil] = useState(0);
  const [busui, setBusui] = useState(0);
  const [balita, setBalita] = useState(0);
  const [tigaB, setTigaB] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'asisten_lapangan'), orderBy('created_at', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const fetchedData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as AsistenLapangan[];
      setData(fetchedData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching asisten lapangan:", error);
      toast.error("Gagal mengambil data");
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const resetForm = () => {
    setTipe('sekolah');
    setNamaLokasi('');
    setPorsiKecil(0);
    setPorsiBesar(0);
    setTendikKecil(0);
    setTendikBesar(0);
    setBumil(0);
    setBusui(0);
    setBalita(0);
    setTigaB(0);
    setEditingId(null);
  };

  const handleEdit = (item: AsistenLapangan) => {
    setTipe(item.tipe);
    setNamaLokasi(item.nama_lokasi);
    if (item.tipe === 'sekolah') {
      setPorsiKecil(item.porsi_kecil);
      setPorsiBesar(item.porsi_besar);
      setTendikKecil(item.tendik_kecil);
      setTendikBesar(item.tendik_besar);
    } else {
      setBumil(item.bumil);
      setBusui(item.busui);
      setBalita(item.balita);
      setTigaB(item.tiga_b);
    }
    setEditingId(item.id);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Apakah Anda yakin ingin menghapus data ini?")) {
      try {
        await deleteDoc(doc(db, 'asisten_lapangan', id));
        toast.success("Data berhasil dihapus");
      } catch (error) {
        console.error("Error deleting data:", error);
        toast.error("Gagal menghapus data");
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaLokasi.trim()) {
      toast.error("Nama lokasi harus diisi");
      return;
    }

    setIsSubmitting(true);
    try {
      let totalKecil = 0;
      let totalBesar = 0;

      if (tipe === 'sekolah') {
        totalKecil = porsiKecil + tendikKecil;
        totalBesar = porsiBesar + tendikBesar;
      } else {
        totalKecil = balita;
        totalBesar = bumil + busui + tigaB;
      }

      const payload = {
        nama_lokasi: namaLokasi,
        tipe,
        porsi_kecil: porsiKecil,
        porsi_besar: porsiBesar,
        tendik_kecil: tendikKecil,
        tendik_besar: tendikBesar,
        bumil,
        busui,
        balita,
        tiga_b: tigaB,
        total_kecil: totalKecil,
        total_besar: totalBesar,
        status: editingId ? undefined : 'pending', // Keep existing status if editing
        updated_at: serverTimestamp(),
      };

      if (editingId) {
        await updateDoc(doc(db, 'asisten_lapangan', editingId), payload);
        toast.success("Data berhasil diperbarui");
      } else {
        await addDoc(collection(db, 'asisten_lapangan'), {
          ...payload,
          status: 'pending',
          created_at: serverTimestamp()
        });
        toast.success("Data berhasil ditambahkan");
      }
      setIsModalOpen(false);
      resetForm();
    } catch (error) {
      console.error("Error saving data:", error);
      toast.error("Gagal menyimpan data");
    } finally {
      setIsSubmitting(false);
    }
  };

  const updateStatus = async (id: string, newStatus: 'pending' | 'diproses' | 'selesai') => {
    try {
      await updateDoc(doc(db, 'asisten_lapangan', id), {
        status: newStatus,
        updated_at: serverTimestamp()
      });
      toast.success(`Status diubah menjadi ${newStatus}`);
    } catch (error) {
      console.error("Error updating status:", error);
      toast.error("Gagal mengubah status");
    }
  };

  if (loading) {
    return <div className="flex justify-center p-8"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>;
  }

  return (
    <div className="space-y-6">
      {/* Menu Display */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
          <h3 className="text-sm font-bold text-blue-900 mb-2 flex items-center gap-2">
            Menu Penerima Manfaat Biasa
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
            Menu Penerima Manfaat Alergi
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

      <div className="flex justify-between items-center bg-white p-6 rounded-xl shadow-sm border border-gray-200">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Data Asisten Lapangan</h2>
          <p className="text-sm text-gray-500">Kelola data porsi sekolah dan kader</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
        >
          <Plus className="w-5 h-5" />
          Tambah Data
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {data.map((item) => (
          <div key={item.id} className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 flex flex-col md:flex-row justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h3 className="text-lg font-bold text-gray-800">{item.nama_lokasi}</h3>
                <span className={`px-2 py-1 text-xs font-bold rounded-full ${
                  item.tipe === 'sekolah' ? 'bg-blue-100 text-blue-700' : 'bg-purple-100 text-purple-700'
                }`}>
                  {item.tipe.toUpperCase()}
                </span>
                <span className={`px-2 py-1 text-xs font-bold rounded-full flex items-center gap-1 ${
                  item.status === 'selesai' ? 'bg-green-100 text-green-700' :
                  item.status === 'diproses' ? 'bg-yellow-100 text-yellow-700' :
                  'bg-gray-100 text-gray-700'
                }`}>
                  {item.status === 'selesai' && <CheckCircle2 className="w-3 h-3" />}
                  {item.status === 'diproses' && <Loader2 className="w-3 h-3 animate-spin" />}
                  {item.status === 'pending' && <Clock className="w-3 h-3" />}
                  {item.status.toUpperCase()}
                </span>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 font-medium">Total Porsi Kecil</p>
                  <p className="text-xl font-bold text-gray-800">{item.total_kecil}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-lg">
                  <p className="text-xs text-gray-500 font-medium">Total Porsi Besar</p>
                  <p className="text-xl font-bold text-gray-800">{item.total_besar}</p>
                </div>
                
                {item.tipe === 'sekolah' ? (
                  <>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-medium">Detail Kecil</p>
                      <p className="text-sm text-gray-700">Siswa: {item.porsi_kecil} | Tendik: {item.tendik_kecil}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-medium">Detail Besar</p>
                      <p className="text-sm text-gray-700">Siswa: {item.porsi_besar} | Tendik: {item.tendik_besar}</p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-medium">Detail Kecil</p>
                      <p className="text-sm text-gray-700">Balita: {item.balita}</p>
                    </div>
                    <div className="bg-gray-50 p-3 rounded-lg">
                      <p className="text-xs text-gray-500 font-medium">Detail Besar</p>
                      <p className="text-sm text-gray-700">Bumil: {item.bumil} | Busui: {item.busui} | 3B: {item.tiga_b}</p>
                    </div>
                  </>
                )}
              </div>
            </div>
            
            <div className="flex flex-row md:flex-col gap-2 justify-end">
              <select 
                value={item.status}
                onChange={(e) => updateStatus(item.id, e.target.value as any)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm font-medium focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value="pending">Pending</option>
                <option value="diproses">Diproses</option>
                <option value="selesai">Selesai</option>
              </select>
              <button onClick={() => handleEdit(item)} className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
                <Edit className="w-4 h-4" /> Edit
              </button>
              <button onClick={() => handleDelete(item.id)} className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2">
                <Trash2 className="w-4 h-4" /> Hapus
              </button>
            </div>
          </div>
        ))}
        {data.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <p className="text-gray-500">Belum ada data asisten lapangan</p>
          </div>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-800">{editingId ? 'Edit Data' : 'Tambah Data'}</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-gray-600">
                <XCircle className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <form id="asisten-form" onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Tipe Lokasi</label>
                    <select 
                      value={tipe} 
                      onChange={(e) => setTipe(e.target.value as 'sekolah' | 'kader')}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                    >
                      <option value="sekolah">Sekolah</option>
                      <option value="kader">3B</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-1">Nama Lokasi</label>
                    <input 
                      type="text" 
                      value={namaLokasi} 
                      onChange={(e) => setNamaLokasi(e.target.value)}
                      placeholder="Contoh: SDN Purworejo 1"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none"
                      required
                    />
                  </div>
                </div>

                {tipe === 'sekolah' ? (
                  <div className="bg-blue-50 p-4 rounded-xl space-y-4 border border-blue-100">
                    <h4 className="font-bold text-blue-800">Data Porsi Sekolah</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Porsi Kecil (Siswa)</label>
                        <input type="number" min="0" value={porsiKecil} onChange={(e) => setPorsiKecil(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Porsi Besar (Siswa)</label>
                        <input type="number" min="0" value={porsiBesar} onChange={(e) => setPorsiBesar(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tendik Kecil</label>
                        <input type="number" min="0" value={tendikKecil} onChange={(e) => setTendikKecil(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Tendik Besar</label>
                        <input type="number" min="0" value={tendikBesar} onChange={(e) => setTendikBesar(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                    </div>
                    <div className="flex gap-4 pt-2 border-t border-blue-200">
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-blue-100">
                        <p className="text-xs text-gray-500">Total Kecil</p>
                        <p className="text-xl font-bold text-blue-700">{porsiKecil + tendikKecil}</p>
                      </div>
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-blue-100">
                        <p className="text-xs text-gray-500">Total Besar</p>
                        <p className="text-xl font-bold text-blue-700">{porsiBesar + tendikBesar}</p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-purple-50 p-4 rounded-xl space-y-4 border border-purple-100">
                    <h4 className="font-bold text-purple-800">Data Porsi 3B</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Balita (Kecil)</label>
                        <input type="number" min="0" value={balita} onChange={(e) => setBalita(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Ibu Hamil (Besar)</label>
                        <input type="number" min="0" value={bumil} onChange={(e) => setBumil(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Ibu Menyusui (Besar)</label>
                        <input type="number" min="0" value={busui} onChange={(e) => setBusui(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">3B (Besar)</label>
                        <input type="number" min="0" value={tigaB} onChange={(e) => setTigaB(Number(e.target.value))} className="w-full px-4 py-2 border border-gray-300 rounded-lg" />
                      </div>
                    </div>
                    <div className="flex gap-4 pt-2 border-t border-purple-200">
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-purple-100">
                        <p className="text-xs text-gray-500">Total Kecil</p>
                        <p className="text-xl font-bold text-purple-700">{balita}</p>
                      </div>
                      <div className="flex-1 bg-white p-3 rounded-lg text-center border border-purple-100">
                        <p className="text-xs text-gray-500">Total Besar</p>
                        <p className="text-xl font-bold text-purple-700">{bumil + busui + tigaB}</p>
                      </div>
                    </div>
                  </div>
                )}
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
                form="asisten-form"
                disabled={isSubmitting}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-colors disabled:bg-blue-300 flex items-center gap-2"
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
