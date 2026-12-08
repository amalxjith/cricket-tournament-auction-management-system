import { useEffect, useState, type FormEvent } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import AdminLoginModal from '@/components/auction/AdminLoginModal';
import { getErrorMessage, isUnauthorizedError } from '@/lib/api';
import { auctionService } from '@/services';
import type { AuctionSnapshot } from '@/types';

const CONFIRM_PHRASE = 'RESET AUCTION';

interface ResetAuctionModalProps {
  open: boolean;
  onClose: () => void;
  onResetSuccess: (snapshot: AuctionSnapshot) => void;
}

/**
 * High-impact confirmation modal for resetting the auction.
 * Requires typing "RESET AUCTION" and handles admin authentication if not yet signed in.
 */
export default function ResetAuctionModal({
  open,
  onClose,
  onResetSuccess,
}: ResetAuctionModalProps) {
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmText('');
    setError(null);
    setBusy(false);
    setAuthModalOpen(false);
  }, [open]);

  const isConfirmed = confirmText.trim() === CONFIRM_PHRASE;

  const executeReset = async () => {
    setBusy(true);
    setError(null);
    try {
      const snapshot = await auctionService.reset(confirmText.trim());
      onResetSuccess(snapshot);
    } catch (err) {
      if (isUnauthorizedError(err)) {
        setAuthModalOpen(true);
      } else {
        setError(getErrorMessage(err));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isConfirmed || busy) return;
    void executeReset();
  };

  return (
    <>
      <Modal
        open={open}
        onClose={() => !busy && onClose()}
        title="Reset Auction"
        subtitle="Reverse all auction activity and restore the pre-auction state"
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-danger flex-shrink-0 mt-0.5" />
            <p className="text-sm text-white font-medium leading-relaxed">
              Are you sure you want to reset the auction? This action will reverse all completed
              sales and restore the auction to its initial state.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-lg bg-bg-secondary/70 border border-white/5 space-y-1">
              <p className="font-semibold text-danger uppercase tracking-wider">Will be reset</p>
              <ul className="text-muted space-y-0.5 list-disc list-inside">
                <li>Sold &amp; unsold player statuses</li>
                <li>Team auction purchases &amp; spent purse</li>
                <li>Active bid, undo history &amp; announcements</li>
                <li>Projector returns to SCC Loading Screen</li>
              </ul>
            </div>
            <div className="p-3 rounded-lg bg-bg-secondary/70 border border-white/5 space-y-1">
              <p className="font-semibold text-success uppercase tracking-wider">Will be preserved</p>
              <ul className="text-muted space-y-0.5 list-disc list-inside">
                <li>All 8 teams, logos &amp; 30,000-point purse</li>
                <li>All player records, photos &amp; contacts</li>
                <li>All 8 pre-assigned Icon Players</li>
                <li>Tournament settings &amp; admin accounts</li>
              </ul>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm"
            >
              {error}
            </div>
          )}

          <div>
            <label className="label" htmlFor="reset-auction-confirm-input">
              Type <span className="text-danger font-bold tracking-wider">{CONFIRM_PHRASE}</span>{' '}
              to confirm
            </label>
            <input
              id="reset-auction-confirm-input"
              type="text"
              autoComplete="off"
              placeholder={CONFIRM_PHRASE}
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              disabled={busy}
              className="input border-danger/30 focus:ring-danger/50 focus:border-danger/50"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
            <button type="button" onClick={onClose} disabled={busy} className="btn-ghost">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isConfirmed || busy}
              className="btn-danger"
            >
              <RotateCcw className="w-4 h-4" />
              {busy ? 'Resetting…' : 'Confirm Reset'}
            </button>
          </div>
        </form>
      </Modal>

      <AdminLoginModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={() => {
          setAuthModalOpen(false);
          void executeReset();
        }}
      />
    </>
  );
}
