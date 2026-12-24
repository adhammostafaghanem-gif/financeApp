import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/finance';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const toneStyles =
    toast.tone === 'error'
      ? 'border-[#E68A8A]/45 text-[#F0F7F1]'
      : toast.tone === 'info'
        ? 'border-[#30453B] text-[#F0F7F1]'
        : 'border-[#69D99D]/45 text-[#F0F7F1]';

  const Icon =
    toast.tone === 'error'
      ? AlertCircle
      : toast.tone === 'info'
        ? Info
        : CheckCircle2;

  const iconColor =
    toast.tone === 'error'
      ? 'text-[#E68A8A]'
      : toast.tone === 'info'
        ? 'text-[#A7D9BA]'
        : 'text-[#69D99D]';

  return (
    <div
      className="fixed left-4 right-4 z-[80] flex justify-center pointer-events-none lg:left-64"
      style={{ bottom: 'calc(5.25rem + env(safe-area-inset-bottom, 0px))' }}
      role="status"
      aria-live="polite"
    >
      <div
        className={`pointer-events-auto animate-toast-in flex items-center gap-3 w-full max-w-md px-4 py-3 rounded-2xl bg-[#253831] border shadow-xl shadow-black/40 ${toneStyles}`}
      >
        <Icon className={`w-5 h-5 shrink-0 ${iconColor}`} strokeWidth={2} />
        <p className="text-sm font-medium leading-snug flex-1">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          className="min-w-[36px] min-h-[36px] -mr-1.5 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#1C2C27] transition-colors"
          aria-label="Dismiss message"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
