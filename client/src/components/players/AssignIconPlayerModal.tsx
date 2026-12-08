import { useEffect, useState } from 'react';
import { AlertTriangle, Check, Crown } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Avatar from '@/components/ui/Avatar';
import Badge from '@/components/ui/Badge';
import { getErrorMessage } from '@/lib/api';
import { playerService } from '@/services';
import { cn } from '@/utils/cn';
import type { Player, Team } from '@/types';

interface AssignIconPlayerModalProps {
  open: boolean;
  player: Player | null;
  teams: Team[];
  auctionStarted: boolean;
  onClose: () => void;
  onAssigned: (message: string) => void;
}

/**
 * Two-step "Make Icon Player" modal:
 *   1. Select one of the 8 teams
 *   2. Confirm assignment (with explicit warning if replacing an existing icon player)
 */
export default function AssignIconPlayerModal({
  open,
  player,
  teams,
  auctionStarted,
  onClose,
  onAssigned,
}: AssignIconPlayerModalProps) {
  const [selectedTeamId, setSelectedTeamId] = useState<string>('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSelectedTeamId(player?.assignedTeamId ?? '');
    setConfirming(false);
    setError(null);
  }, [open, player]);

  if (!player) return null;

  const selectedTeam = teams.find((t) => t._id === selectedTeamId) ?? null;
  const replacingExisting =
    Boolean(selectedTeam?.iconPlayerId) && selectedTeam?.iconPlayerId !== player._id;
  const alreadyAssignedHere =
    player.isIconPlayer && player.assignedTeamId === selectedTeam?._id;

  const handleConfirm = async () => {
    if (!selectedTeam) return;
    setBusy(true);
    setError(null);
    try {
      await playerService.assignIcon(player._id, {
        teamId: selectedTeam._id,
        replaceExisting: replacingExisting,
      });
      onAssigned(`${player.name} assigned as Icon Player for ${selectedTeam.name}.`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleUnassign = async () => {
    setBusy(true);
    setError(null);
    try {
      await playerService.unassignIcon(player._id);
      onAssigned(`${player.name} removed from Icon Player role and returned to the auction pool.`);
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !busy && onClose()}
      title={confirming ? 'Confirm Icon Player Assignment' : 'Make Icon Player'}
      subtitle={`#${String(player.serialNumber).padStart(3, '0')} ${player.name} · ${player.playerRole}`}
      size="lg"
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm"
          >
            {error}
          </div>
        )}

        {auctionStarted ? (
          <div className="p-4 rounded-xl bg-danger/10 border border-danger/30 text-sm text-danger flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Auction has already started</p>
              <p className="text-xs text-danger/90 mt-1">
                Icon player assignments cannot be changed after the auction begins.
              </p>
            </div>
          </div>
        ) : !confirming ? (
          <>
            <p className="text-sm text-muted">
              Select the franchise that will retain <strong className="text-white">{player.name}</strong>{' '}
              as its Icon Player. Icon players count toward the 11-player squad limit and are excluded from the auction pool.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[360px] overflow-y-auto pr-1">
              {teams.map((team) => {
                const isSelected = selectedTeamId === team._id;
                const hasIcon = Boolean(team.iconPlayer);
                const isCurrentTeam = player.assignedTeamId === team._id;

                return (
                  <button
                    key={team._id}
                    type="button"
                    onClick={() => {
                      setSelectedTeamId(team._id);
                      setError(null);
                    }}
                    className={cn(
                      'text-left rounded-xl p-3.5 border transition-all duration-150 relative overflow-hidden',
                      isSelected
                        ? 'border-gold bg-gold/10 ring-2 ring-gold/40'
                        : 'border-white/10 bg-bg-secondary/60 hover:border-gold/40'
                    )}
                  >
                    <div
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ backgroundColor: team.primaryColor }}
                    />
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={team.logoUrl}
                        name={team.name}
                        size="sm"
                        shape="rounded"
                        color={team.primaryColor}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-display font-bold text-white truncate">{team.name}</p>
                          {isSelected && <Check className="w-4 h-4 text-gold flex-shrink-0" />}
                        </div>
                        <p className="text-[11px] text-muted">
                          {team.shortName} · Squad {team.playersCount}/{team.maxSquadSize}
                        </p>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-white/5 flex items-center justify-between text-xs">
                      {isCurrentTeam ? (
                        <Badge variant="gold">Current Icon Team</Badge>
                      ) : hasIcon ? (
                        <span className="text-muted truncate">
                          Icon: <strong className="text-white/90">{team.iconPlayer?.name}</strong>
                        </span>
                      ) : (
                        <span className="text-success font-medium">No icon assigned</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/5">
              <div>
                {player.isIconPlayer && (
                  <button
                    type="button"
                    onClick={handleUnassign}
                    disabled={busy}
                    className="btn-danger text-xs py-2"
                  >
                    Remove Icon Assignment
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={onClose} disabled={busy} className="btn-ghost">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!selectedTeam || alreadyAssignedHere || busy}
                  onClick={() => setConfirming(true)}
                  className="btn-primary"
                >
                  <Crown className="w-4 h-4" />
                  Continue
                </button>
              </div>
            </div>
          </>
        ) : (
          selectedTeam && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-bg-secondary border border-gold/30 space-y-2">
                <p className="text-sm text-white">
                  Assign{' '}
                  <strong className="text-gold">
                    #{String(player.serialNumber).padStart(3, '0')} {player.name}
                  </strong>{' '}
                  as the official Icon Player for <strong className="text-white">{selectedTeam.name}</strong>?
                </p>
                <ul className="text-xs text-muted space-y-1 list-disc list-inside">
                  <li>Player will be marked as ICON and excluded from the auction player pool.</li>
                  <li>Counts toward {selectedTeam.name}&apos;s {selectedTeam.maxSquadSize}-player squad limit.</li>
                  <li>Does not deduct from the team&apos;s auction purse.</li>
                </ul>
              </div>

              {replacingExisting && selectedTeam.iconPlayer && (
                <div className="p-3.5 rounded-xl bg-gold/10 border border-gold/40 text-xs text-gold flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>
                    <strong>{selectedTeam.name}</strong> currently has{' '}
                    <strong>{selectedTeam.iconPlayer.name}</strong> as its Icon Player. Confirming will
                    replace them and return <strong>{selectedTeam.iconPlayer.name}</strong> to the pending
                    auction pool.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-white/5">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  disabled={busy}
                  className="btn-ghost"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={busy}
                  className="btn-primary"
                >
                  <Crown className="w-4 h-4" />
                  {busy ? 'Assigning…' : 'Confirm Icon Assignment'}
                </button>
              </div>
            </div>
          )
        )}
      </div>
    </Modal>
  );
}
