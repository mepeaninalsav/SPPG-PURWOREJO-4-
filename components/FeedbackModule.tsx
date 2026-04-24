'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { Feedback } from '@/types';

interface FeedbackModuleProps {
  handleFeedbackSubmit: (e: React.FormEvent) => void;
  feedbackMessage: string;
  setFeedbackMessage: (val: string) => void;
  isSubmittingFeedback: boolean;
  userRole: string | null;
  feedbacksList: Feedback[];
}

export default function FeedbackModule({
  handleFeedbackSubmit,
  feedbackMessage,
  setFeedbackMessage,
  isSubmittingFeedback,
  userRole,
  feedbacksList
}: FeedbackModuleProps) {
  return (
    <>
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-800 mb-2">Kotak Saran & Masukan</h2>
        <p className="text-gray-600 mb-4">Silakan kirimkan saran, masukan, atau keluhan terkait distribusi hari ini.</p>
        <form onSubmit={handleFeedbackSubmit} className="space-y-4">
          <textarea
            value={feedbackMessage}
            onChange={(e) => setFeedbackMessage(e.target.value)}
            required
            minLength={5}
            maxLength={1000}
            rows={4}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none"
            placeholder="Tulis pesan Anda di sini..."
          ></textarea>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmittingFeedback}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 px-6 rounded-lg transition-colors disabled:bg-blue-400 flex items-center gap-2"
            >
              {isSubmittingFeedback ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {isSubmittingFeedback ? 'Mengirim...' : 'Kirim Pesan'}
            </button>
          </div>
        </form>
      </div>

      {/* Feedback List for specific roles */}
      {['admin', 'asisten_lapangan', 'ahli_gizi', 'kepala_sppg', 'mitra_sppg', 'pic_sekolah'].includes(userRole as string) && (
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-800 mb-4">Daftar Saran & Masukan</h2>
          {feedbacksList.length === 0 ? (
            <p className="text-gray-500 italic">Belum ada saran dan masukan.</p>
          ) : (
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-2">
              {feedbacksList.map(fb => (
                <div key={fb.id} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-bold text-blue-700">{fb.authorName || 'Anonim'}</span>
                    <span className="text-xs text-gray-500">
                      {fb.createdAt?.toDate ? fb.createdAt.toDate().toLocaleString('id-ID') : ''}
                    </span>
                  </div>
                  <p className="text-gray-700 text-sm whitespace-pre-wrap">{fb.message}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}
