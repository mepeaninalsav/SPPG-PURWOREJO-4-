'use client';

import { useState, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDocFromServer } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

export default function Auth({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      // Add custom parameters if needed to force account selection
      provider.setCustomParameters({
        prompt: 'select_account'
      });
      await signInWithPopup(auth, provider);
    } catch (error: any) {
      if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        console.log('Login dibatalkan oleh pengguna.');
      } else if (error.code === 'auth/network-request-failed') {
        console.error('Network error during sign-in:', error);
        alert('Gagal login: Masalah jaringan. Pastikan koneksi internet stabil dan coba muat ulang halaman.');
      } else {
        console.error('Error signing in:', error);
        alert(`Gagal login: ${error.message || 'Silakan coba lagi.'}`);
      }
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4" />
        <p className="text-gray-500 font-medium animate-pulse">Memuat aplikasi...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 p-4">
        <div className="max-w-md w-full bg-white rounded-lg shadow-md p-8 text-center">
          <h1 className="text-2xl font-black text-gray-900 mb-1 tracking-tighter">SPPG PURWOREJO 4</h1>
          <p className="text-sm font-bold text-blue-600 mb-6 uppercase tracking-widest">YAYASAN AMANAH MULIA BERSERI</p>
          <p className="text-gray-600 mb-8">Silakan login untuk mengakses sistem manajemen.</p>
          <button
            onClick={handleSignIn}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
          >
            Login dengan Google
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
