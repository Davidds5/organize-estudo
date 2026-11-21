'use client';

import React, { useEffect, useState } from 'react';
import { ToastItem } from '@/types';
import { RotateCcw, X } from 'lucide-react';

interface ToastUndoProps {
  toast: ToastItem | null;
  onClose: () => void;
}

export function ToastUndo({ toast, onClose }: ToastUndoProps) {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!toast) return;

    setProgress(100);
    const duration = toast.durationMs || 5000;
    const intervalTime = 50;
    const step = 100 / (duration / intervalTime);

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          onClose();
          return 0;
        }
        return prev - step;
      });
    }, intervalTime);

    return () => clearInterval(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className="fixed bottom-[calc(76px+env(safe-area-inset-bottom,16px))] lg:bottom-8 right-4 left-4 sm:left-auto sm:w-96 z-50 animate-toast">
      <div className="bg-[#1F140E] text-[#FAF6F0] rounded-2xl p-4 shadow-2xl border border-white/10 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-xs sm:text-sm font-medium leading-tight">
            {toast.message}
          </p>

          <div className="flex items-center gap-2">
            {toast.onAction && (
              <button
                onClick={() => {
                  toast.onAction?.();
                  onClose();
                }}
                className="btn-tactile px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 bg-terracotta text-white whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {toast.actionLabel || 'Desfazer'}
              </button>
            )}

            <button
              onClick={onClose}
              className="p-1 rounded-lg hover:bg-white/10 text-white/70 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Barra de progresso dos 5 segundos */}
        <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
          <div
            className="h-full bg-terracotta transition-all duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
}

