'use client';

import { useEffect, useState } from 'react';
import { auth, db } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { requestForToken, onMessageListener } from '../lib/messaging';
import { toast } from 'sonner';

export default function NotificationManager() {
  const [permission, setPermission] = useState<NotificationPermission>(
    typeof window !== 'undefined' ? Notification.permission : 'default'
  );

  const handleSubscription = async (email: string) => {
    const token = await requestForToken();
    if (token) {
      try {
        await updateDoc(doc(db, 'users', email), {
          fcmToken: token,
          updatedAt: new Date()
        });
        console.log('FCM Token updated for user');
      } catch (error) {
        console.error('Error updating FCM token:', error);
      }
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.email || ''));
          if (userDoc.exists()) {
            const userData = userDoc.data();
            if (userData.role === 'distribusi' || userData.role === 'admin') {
              handleSubscription(user.email!);
            }
          }
        } catch (error) {
          console.error('Error fetching user for notifications:', error);
        }
      }
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const listener = onMessageListener();
    if (listener) {
      listener.then((payload: any) => {
        if (payload) {
          toast.info(payload.notification.title, {
            description: payload.notification.body,
            duration: 10000,
          });
        }
      });
    }
  }, []);

  if (permission === 'default') {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <button
          onClick={async () => {
            const res = await Notification.requestPermission();
            setPermission(res);
            if (auth.currentUser) handleSubscription(auth.currentUser.email!);
          }}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg hover:bg-blue-700 transition-colors text-sm font-bold"
        >
          Aktifkan Notifikasi Distribusi
        </button>
      </div>
    );
  }

  return null;
}
