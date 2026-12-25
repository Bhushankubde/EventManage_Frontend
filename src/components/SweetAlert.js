import React, { useEffect, useState } from 'react';
import { CheckCircle2, XCircle, X } from 'lucide-react';

export const SweetAlert = ({ alert, onClose, duration = 4000 }) => {
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    if (!alert) return;
    setIsLeaving(false);

    const fadeTimer = setTimeout(() => {
      setIsLeaving(true);
    }, Math.max(duration - 250, 300));

    const closeTimer = setTimeout(() => {
      onClose?.();
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(closeTimer);
    };
  }, [alert, duration, onClose]);

  if (!alert) return null;

  const isSuccess = alert.type === 'success';

  const handleDismiss = () => {
    setIsLeaving(true);
    setTimeout(() => {
      onClose?.();
    }, 200);
  };

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed inset-x-0 top-20 sm:top-24 z-50 flex justify-center px-4 pointer-events-none"
    >
      <div
        className={`pointer-events-auto relative w-full max-w-sm overflow-hidden rounded-2xl bg-[#0d122b]/95 backdrop-blur-xl border shadow-[0_20px_50px_rgba(0,0,0,0.45)] transition-all duration-300 ${
          isSuccess ? 'border-emerald-500/40' : 'border-rose-500/40'
        } ${
          isLeaving
            ? 'opacity-0 -translate-y-3 scale-95'
            : 'opacity-100 translate-y-0 scale-100 animate-in fade-in zoom-in-95 duration-300'
        }`}
      >
        <div className="flex items-center gap-3.5 p-4">
          {/* Animated Icon Badge */}
          <div
            className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              isSuccess
                ? 'bg-emerald-500/15 text-emerald-400 ring-2 ring-emerald-500/30'
                : 'bg-rose-500/15 text-rose-400 ring-2 ring-rose-500/30'
            }`}
          >
            <span
              className={`absolute inset-0 rounded-full animate-ping opacity-25 ${
                isSuccess ? 'bg-emerald-400' : 'bg-rose-400'
              }`}
            />
            {isSuccess ? (
              <CheckCircle2 className="relative w-6 h-6 animate-in zoom-in duration-300" />
            ) : (
              <XCircle className="relative w-6 h-6 animate-in zoom-in duration-300" />
            )}
          </div>

          {/* Text */}
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-bold text-white leading-tight">
              {alert.title}
            </h4>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-snug">
              {alert.message}
            </p>
          </div>

          {/* Close Button */}
          <button
            type="button"
            onClick={handleDismiss}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
            aria-label="Close alert"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-dismiss Progress Bar */}
        <div className="h-1 w-full bg-white/10">
          <div
            key={`${alert.title}-${alert.message}`}
            className={`h-full ${isSuccess ? 'bg-emerald-400' : 'bg-rose-500'}`}
            style={{
              animation: `shrinkProgress ${duration}ms linear forwards`,
            }}
          />
        </div>
      </div>
    </div>
  );
};
