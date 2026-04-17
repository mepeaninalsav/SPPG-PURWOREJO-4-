'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc, updateDoc, doc, onSnapshot, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { Building2, Plus, Edit, Trash2, Save, X, Loader2, ArrowLeft } from 'lucide-react';
import { toast } from 'sonner';

enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  console.error(`Firestore Error [${operationType}] at ${path}:`, error);
  toast.error('Terjadi kesalahan pada database. Silakan coba lagi.');
}

interface Sekolah {
  id: string;
  nama_sekolah: string;
  alamat: string;
  kepala_sekolah: string;
  no_hp: string;
  created_at?: any;
}

export default function SekolahManagement({ setActiveTab }: { setActiveTab?: (tab: string) => void }) {
  const [sekolahList, setSekolahList] = useState<Sekolah[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSekolah, setEditingSekolah] = useState<Sekolah | null>(null);
  const [formData, setFormData] = useState({ nama_sekolah: '', alamat: '', kepala_sekolah: '', no_hp: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const unsubscribe = onSnapshot(collection(db, 'sekolah'), (snapshot) => {
      const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Sekolah));
      setSekolahList(data);
      setLoading(false);
    }, (error) => {
      console.error('Error fetching sekolah:', error);
      handleFirestoreError(error, OperationType.LIST, 'sekolah');
    });
    return unsubscribe;
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const phone = formData.no_hp.replace(/\s/g, '');
    if (phone && !/^\+?[0-9]{9,15}$/.test(phone)) {
      toast.error('Nomor telepon tidak valid (9-15 digit angka)');
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingSekolah) {
        await updateDoc(doc(db, 'sekolah', editingSekolah.id), {
          ...formData,
          updated_at: serverTimestamp()
        });
        toast.success('Sekolah berhasil diperbarui');
      } else {
        await addDoc(collection(db, 'sekolah'), {
          ...formData,
          created_at: serverTimestamp()
        });
        toast.success('Sekolah berhasil ditambahkan');
      }
      setIsModalOpen(false);
      setFormData({ nama_sekolah: '', alamat: '', kepala_sekolah: '', no_hp: '' });
      setEditingSekolah(null);
    } catch (error) {
      console.error('Error saving sekolah:', error);
      toast.error('Gagal menyimpan data sekolah');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (confirm(`Apakah Anda yakin ingin menghapus sekolah "${name}"? Tindakan ini tidak dapat dibatalkan.`)) {
      try {
        await deleteDoc(doc(db, 'sekolah', id));
        toast.success('Sekolah berhasil dihapus');
      } catch (error) {
        console.error('Error deleting sekolah:', error);
        toast.error('Gagal menghapus sekolah');
      }
    }
  };

  return (
    <div className="space-y-6">
      {setActiveTab && (
        <button
          onClick={() => setActiveTab('monitoring')}
          className="flex items-center gap-2 text-gray-600 hover:text-blue-600 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Dashboard
        </button>
      )}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">Manajemen Sekolah</h2>
        <button 
          onClick={() => { setEditingSekolah(null); setFormData({ nama_sekolah: '', alamat: '', kepala_sekolah: '', no_hp: '' }); setIsModalOpen(true); }}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Tambah Sekolah
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center p-10"><Loader2 className="w-8 h-8 animate-spin text-blue-600" /></div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left">Nama Sekolah</th>
                <th className="p-3 text-left">Alamat</th>
                <th className="p-3 text-left">Kepala Sekolah</th>
                <th className="p-3 text-left">No HP</th>
                <th className="p-3 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {sekolahList.map(s => (
                <tr key={s.id} className="border-b hover:bg-gray-50">
                  <td className="p-3">{s.nama_sekolah}</td>
                  <td className="p-3">{s.alamat}</td>
                  <td className="p-3">{s.kepala_sekolah}</td>
                  <td className="p-3">{s.no_hp}</td>
                  <td className="p-3 text-center">
                    <div className="flex justify-center gap-2">
                      <button onClick={() => { setEditingSekolah(s); setFormData(s); setIsModalOpen(true); }} className="text-blue-500 hover:bg-blue-50 p-2 rounded-full"><Edit className="w-4 h-4" /></button>
                      <button onClick={() => handleDelete(s.id, s.nama_sekolah)} className="text-red-500 hover:bg-red-50 p-2 rounded-full"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl p-6 w-full max-w-md">
            <h3 className="text-lg font-bold mb-4">{editingSekolah ? 'Edit Sekolah' : 'Tambah Sekolah'}</h3>
            <form onSubmit={handleSubmit} className="space-y-4">
              <input type="text" value={formData.nama_sekolah} onChange={e => setFormData({...formData, nama_sekolah: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Nama Sekolah" required />
              <input type="text" value={formData.alamat} onChange={e => setFormData({...formData, alamat: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Alamat" required />
              <input type="text" value={formData.kepala_sekolah} onChange={e => setFormData({...formData, kepala_sekolah: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="Kepala Sekolah" required />
              <input type="tel" pattern="^\+?[0-9]{10,14}$" title="Nomor telepon harus berisi 10-14 digit angka, bisa diawali dengan +" value={formData.no_hp} onChange={e => setFormData({...formData, no_hp: e.target.value})} className="w-full px-4 py-2 border rounded-lg" placeholder="No HP" required />
              <div className="flex justify-end gap-2">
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
  );
}
