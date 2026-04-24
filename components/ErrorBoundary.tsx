'use client';

import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCcw } from 'lucide-react';

interface Props {
  children?: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      let parsedError = null;
      try {
        if (this.state.error?.message.startsWith('{')) {
          parsedError = JSON.parse(this.state.error.message);
        }
      } catch (e) {
        // Not a JSON error
      }

      // Check if it's a Firestore permissions error
      const isPermissionError = parsedError?.error?.includes('Missing or insufficient permissions') || 
                                this.state.error?.message.includes('Missing or insufficient permissions');

      return (
        <div className="flex flex-col items-center justify-center p-8 min-h-[300px] bg-red-50 rounded-xl border border-red-200">
          <AlertTriangle className="w-12 h-12 text-red-500 mb-4" />
          <h2 className="text-lg font-bold text-red-700 mb-2">Terjadi Kesalahan Sinkronisasi</h2>
          <p className="text-red-600 text-center mb-6 max-w-md">
            {isPermissionError 
              ? "Anda tidak memiliki izin (permission) untuk mengakses atau mengubah data ini berdasarkan aturan keamanan sistem."
              : "Terjadi kesalahan pada sistem saat memproses permintaan Anda. Silakan coba lagi."}
          </p>
          <button
            onClick={this.handleReset}
            className="flex items-center gap-2 px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium transition-colors"
          >
            <RefreshCcw className="w-4 h-4" />
            Coba Lagi
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
