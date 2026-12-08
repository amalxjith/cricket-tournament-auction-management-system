import Modal from '@/components/ui/Modal';

interface ConfirmActionModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant?: 'primary' | 'danger';
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export default function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel,
  variant = 'primary',
  busy = false,
  onCancel,
  onConfirm,
}: ConfirmActionModalProps) {
  return (
    <Modal open={open} onClose={() => !busy && onCancel()} title={title} size="sm">
      <div className="space-y-5">
        <p className="text-sm text-muted leading-relaxed">{description}</p>
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
          <button type="button" onClick={onCancel} disabled={busy} className="btn-ghost">
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={variant === 'danger' ? 'btn-danger' : 'btn-primary'}
          >
            {busy ? 'Processing…' : confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
}
