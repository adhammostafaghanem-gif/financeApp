import { X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'danger',
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  const confirmClass =
    tone === 'danger'
      ? 'bg-[#E68A8A] text-[#101B19] hover:bg-[#eba0a0]'
      : 'bg-[#69D99D] text-[#101B19] hover:bg-[#7de0ab]';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-black/65 animate-fade-in p-0 sm:p-4"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-[#1C2C27] border border-[#30453B] p-6 pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3
            id="confirm-dialog-title"
            className="text-lg font-semibold text-[#F0F7F1] leading-snug"
          >
            {title}
          </h3>
          <button
            type="button"
            onClick={onCancel}
            className="min-w-[40px] min-h-[40px] -mt-1.5 -mr-2 inline-flex items-center justify-center rounded-xl text-[#A7B7AE] hover:text-[#F0F7F1] hover:bg-[#253831] transition-colors"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="mt-2.5 text-sm text-[#A7B7AE] leading-relaxed">
          {description}
        </p>

        <div className="mt-6 grid grid-cols-2 gap-3 pb-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] px-4 rounded-xl bg-[#253831] border border-[#30453B] text-sm font-medium text-[#F0F7F1] hover:bg-[#2d433b] active:scale-[0.98] transition-all whitespace-nowrap"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[48px] px-4 rounded-xl text-sm font-semibold active:scale-[0.98] transition-all whitespace-nowrap ${confirmClass}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
