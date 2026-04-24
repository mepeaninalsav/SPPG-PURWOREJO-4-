'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronRight, ChevronLeft, Lightbulb, Sparkles, Navigation, CheckCircle2 } from 'lucide-react';

interface TourStep {
  title: string;
  description: string;
  elementId?: string;
  icon: React.ReactNode;
}

export default function OnboardingTour() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    const hasSeenTour = localStorage.getItem('hasSeenOnboardingTour');
    if (!hasSeenTour) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const steps: TourStep[] = [
    {
      title: "Selamat Datang!",
      description: "Aplikasi SPPG PURWOREJO 4 kini lebih lengkap untuk memantau seluruh proses operasional harian Anda dalam satu dashboard.",
      icon: <Sparkles className="w-8 h-8 text-blue-500" />
    },
    {
      title: "Dashboard Monitoring",
      description: "Pantau status porsi, pengemasan, hingga pengiriman secara real-time dari satu tempat.",
      elementId: "tab-monitoring",
      icon: <Navigation className="w-8 h-8 text-indigo-500" />
    },
    {
      title: "Manajemen Pemorsian",
      description: "Tim dapur dapat menginput porsi bersih dan porsi alergi untuk setiap sekolah dengan akurat.",
      elementId: "tab-pemorsian",
      icon: <Lightbulb className="w-8 h-8 text-amber-500" />
    },
    {
      title: "Loading & Pengiriman",
      description: "Kelola muatan armada dan pantau estimasi tiba di lokasi tujuan dengan lebih mudah.",
      elementId: "tab-loading",
      icon: <CheckCircle2 className="w-8 h-8 text-green-500" />
    },
    {
      title: "Integrasi Inventory",
      description: "Pantau stok bahan baku secara real-time dan dapatkan peringatan otomatis untuk stok kritis.",
      elementId: "tab-inventory",
      icon: <Sparkles className="w-8 h-8 text-purple-500" />
    },
    {
      title: "Siap Beraksi!",
      description: "Gunakan menu navigasi di atas untuk berpindah antar modul. Selamat bekerja!",
      icon: <CheckCircle2 className="w-8 h-8 text-blue-600" />
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
      // Optional: Scrol to element if elementId exists
      const elId = steps[currentStep + 1].elementId;
      if (elId) {
        document.getElementById(elId)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else {
      handleClose();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    localStorage.setItem('hasSeenOnboardingTour', 'true');
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden border border-gray-100"
        >
          {/* Header */}
          <div className="p-6 pb-0 flex justify-between items-start">
            <div className="bg-blue-50 p-3 rounded-2xl">
              {steps[currentStep].icon}
            </div>
            <button
              onClick={handleClose}
              className="p-2 hover:bg-gray-100 rounded-full transition-colors text-gray-400 hover:text-gray-600"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Content */}
          <div className="p-8">
            <h3 className="text-2xl font-black text-gray-900 mb-3 tracking-tight">
              {steps[currentStep].title}
            </h3>
            <p className="text-gray-600 leading-relaxed font-medium">
              {steps[currentStep].description}
            </p>
          </div>

          {/* Footer / Nav */}
          <div className="p-6 bg-gray-50 flex items-center justify-between border-t border-gray-100">
            <div className="flex gap-1">
              {steps.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === currentStep ? 'w-6 bg-blue-600' : 'w-2 bg-gray-300'
                  }`}
                />
              ))}
            </div>

            <div className="flex gap-2">
              {currentStep > 0 && (
                <button
                  onClick={handlePrev}
                  className="p-2 hover:bg-gray-200 rounded-lg text-gray-600 transition-all font-bold text-sm flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Kembali
                </button>
              )}
              <button
                onClick={handleNext}
                className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2.5 rounded-xl font-bold text-sm flex items-center gap-2 shadow-lg shadow-blue-200 transition-all active:scale-95"
              >
                {currentStep === steps.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}
                {currentStep < steps.length - 1 && <ChevronRight className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
