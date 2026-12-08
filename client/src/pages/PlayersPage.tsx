import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import Modal from '@/components/ui/Modal';
import PlayerOverview from '@/components/players/PlayerOverview';
import PlayerFormModal from '@/components/players/PlayerFormModal';
import AssignIconPlayerModal from '@/components/players/AssignIconPlayerModal';
import { IS_PREVIEW } from '@/config/dataSource';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/api';
import { auctionService, playerService, teamService } from '@/services';
import type { Player } from '@/types';

export default function PlayersPage() {
  const players = useAsync(playerService.list);
  const teams = useAsync(teamService.list);
  const auctionStatus = useAsync(auctionService.getStatus);

  const [formOpen, setFormOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<Player | null>(null);
  const [iconTargetPlayer, setIconTargetPlayer] = useState<Player | null>(null);
  const [deletingPlayer, setDeletingPlayer] = useState<Player | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null
  );

  const auctionStarted = Boolean(
    auctionStatus.data && auctionStatus.data.status !== 'idle'
  );

  const openAdd = () => {
    setEditingPlayer(null);
    setFormOpen(true);
  };

  const openEdit = (player: Player) => {
    setEditingPlayer(player);
    setFormOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!deletingPlayer) return;
    setDeleteBusy(true);
    setFeedback(null);
    try {
      await playerService.remove(deletingPlayer._id);
      setFeedback({
        type: 'success',
        message: `Deleted ${deletingPlayer.name} (#${deletingPlayer.serialNumber}).`,
      });
      setDeletingPlayer(null);
      players.reload();
    } catch (err) {
      setFeedback({ type: 'error', message: getErrorMessage(err) });
      setDeletingPlayer(null);
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fade-in">
      <PageHeader
        title="Players"
        subtitle="Add, edit, search, and filter registered players"
        actions={
          !IS_PREVIEW && (
            <button type="button" onClick={openAdd} className="btn-primary">
              <Plus className="w-4 h-4" />
              Add Player
            </button>
          )
        }
      />

      {feedback && (
        <div
          role="status"
          className={
            feedback.type === 'success'
              ? 'px-4 py-3 rounded-xl bg-success/10 border border-success/30 text-success text-sm flex items-center justify-between'
              : 'px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm flex items-center justify-between'
          }
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <PlayerOverview
        players={players.data}
        loading={players.loading}
        error={players.error}
        auctionStarted={auctionStarted}
        onRetry={players.reload}
        onEdit={IS_PREVIEW ? undefined : openEdit}
        onDelete={IS_PREVIEW ? undefined : setDeletingPlayer}
        onMakeIcon={IS_PREVIEW ? undefined : setIconTargetPlayer}
      />

      <AssignIconPlayerModal
        open={Boolean(iconTargetPlayer)}
        player={iconTargetPlayer}
        teams={teams.data ?? []}
        auctionStarted={auctionStarted}
        onClose={() => setIconTargetPlayer(null)}
        onAssigned={(message) => {
          setFeedback({ type: 'success', message });
          players.reload();
          teams.reload();
        }}
      />

      <PlayerFormModal
        open={formOpen}
        player={editingPlayer}
        existingPlayers={players.data ?? []}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFeedback({
            type: 'success',
            message: editingPlayer ? 'Player updated successfully.' : 'Player added successfully.',
          });
          players.reload();
        }}
      />

      <Modal
        open={Boolean(deletingPlayer)}
        onClose={() => !deleteBusy && setDeletingPlayer(null)}
        title="Delete Player"
        subtitle="Only pending or unsold players can be safely removed"
        size="sm"
      >
        {deletingPlayer && (
          <div className="space-y-5">
            <p className="text-sm text-muted">
              Are you sure you want to delete{' '}
              <strong className="text-white">
                #{deletingPlayer.serialNumber} {deletingPlayer.name}
              </strong>
              ? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/5">
              <button
                type="button"
                onClick={() => setDeletingPlayer(null)}
                disabled={deleteBusy}
                className="btn-ghost"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleteBusy}
                className="btn-danger"
              >
                <Trash2 className="w-4 h-4" />
                {deleteBusy ? 'Deleting…' : 'Delete Player'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
