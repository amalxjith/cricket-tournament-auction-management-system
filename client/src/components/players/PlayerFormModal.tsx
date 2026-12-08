import { useEffect, useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import { getErrorMessage } from '@/lib/api';
import { playerService } from '@/services';
import { isValidPhoneNumber } from '@/utils/phone';
import {
  BATTING_STYLES,
  BOWLING_STYLES,
  PLAYER_ROLES,
  type BattingStyle,
  type BowlingStyle,
  type Player,
  type PlayerRole,
} from '@/types';

interface PlayerFormModalProps {
  open: boolean;
  player: Player | null;
  existingPlayers: Player[];
  onClose: () => void;
  onSaved: () => void;
}

function safeBattingStyle(raw?: string): BattingStyle {
  return (BATTING_STYLES as readonly string[]).includes(raw ?? '')
    ? (raw as BattingStyle)
    : 'Right-hand bat';
}

function safeBowlingStyle(raw?: string): BowlingStyle {
  if ((BOWLING_STYLES as readonly string[]).includes(raw ?? '')) {
    return raw as BowlingStyle;
  }
  return (raw ?? '').trim().toLowerCase().startsWith('left') ? 'Left Arm' : 'Right Arm';
}

export default function PlayerFormModal({
  open,
  player,
  existingPlayers,
  onClose,
  onSaved,
}: PlayerFormModalProps) {
  const isEdit = Boolean(player);

  const [serialNumber, setSerialNumber] = useState('');
  const [name, setName] = useState('');
  const [playerRole, setPlayerRole] = useState<PlayerRole>('Batter');
  const [battingStyle, setBattingStyle] = useState<BattingStyle>('Right-hand bat');
  const [bowlingStyle, setBowlingStyle] = useState<BowlingStyle>('Right Arm');
  const [place, setPlace] = useState('');
  const [currentPlayingTeam, setCurrentPlayingTeam] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSelectedFile(null);

    if (player) {
      setSerialNumber(String(player.serialNumber));
      setName(player.name);
      setPlayerRole(player.playerRole);
      setBattingStyle(safeBattingStyle(player.battingStyle));
      setBowlingStyle(safeBowlingStyle(player.bowlingStyle));
      setPlace(player.place || '');
      setCurrentPlayingTeam(player.currentPlayingTeam || '');
      setContactNumber(player.contactNumber || '');
      setBasePrice(player.basePrice > 0 ? String(player.basePrice) : '');
      setPreviewUrl(player.imageUrl);
    } else {
      const maxNum = existingPlayers.reduce((max, p) => Math.max(max, p.serialNumber), 0);
      setSerialNumber(String(maxNum + 1));
      setName('');
      setPlayerRole('Batter');
      setBattingStyle('Right-hand bat');
      setBowlingStyle('Right Arm');
      setPlace('');
      setCurrentPlayingTeam('');
      setContactNumber('');
      setBasePrice('');
      setPreviewUrl(null);
    }
  }, [open, player, existingPlayers]);

  useEffect(() => {
    if (!selectedFile) return;
    const objectUrl = URL.createObjectURL(selectedFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedFile]);

  const parsedSerial = Number(serialNumber);
  const duplicatePlayer =
    Number.isInteger(parsedSerial) && parsedSerial > 0
      ? existingPlayers.find(
          (p) => p.serialNumber === parsedSerial && p._id !== player?._id
        )
      : undefined;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!Number.isInteger(parsedSerial) || parsedSerial < 1) {
      setError('Serial Number must be a positive whole number.');
      return;
    }
    if (duplicatePlayer) {
      setError(
        `Serial Number #${parsedSerial} is already assigned to ${duplicatePlayer.name}.`
      );
      return;
    }
    if (!name.trim()) {
      setError('Player Name is required.');
      return;
    }
    if (!isValidPhoneNumber(contactNumber)) {
      setError(
        'Enter a valid phone number (10-digit Indian mobile number with optional +91, or international format).'
      );
      return;
    }

    const trimmedBasePrice = basePrice.trim();
    const parsedBasePrice = trimmedBasePrice === '' ? 0 : Number(trimmedBasePrice);
    if (!Number.isFinite(parsedBasePrice) || parsedBasePrice < 0) {
      setError('Base Price must be a valid non-negative number (leave blank to use tournament default).');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        serialNumber: parsedSerial,
        name: name.trim(),
        playerRole,
        battingStyle,
        bowlingStyle,
        place: place.trim(),
        currentPlayingTeam: currentPlayingTeam.trim(),
        contactNumber: contactNumber.trim(),
        basePrice: parsedBasePrice,
      };

      const saved =
        isEdit && player
          ? await playerService.update(player._id, payload)
          : await playerService.create(payload);

      if (selectedFile) {
        await playerService.uploadImage(saved._id, selectedFile);
      }

      onSaved();
      onClose();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Player #${player?.serialNumber}` : 'Add Player'}
      subtitle="Enter player profile details and photo"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm"
          >
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 8. Player Photo */}
          <div className="space-y-2">
            <label className="label">Player Photo</label>
            <div className="relative rounded-xl border border-dashed border-white/15 bg-background/80 p-3 flex flex-col items-center justify-center min-h-[220px]">
              {previewUrl ? (
                <>
                  <img
                    src={previewUrl}
                    alt="Player preview"
                    className="max-h-48 w-full object-contain rounded-lg"
                  />
                  {selectedFile && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFile(null);
                        setPreviewUrl(player?.imageUrl ?? null);
                      }}
                      className="absolute top-2 right-2 p-1 rounded-full bg-background/90 text-muted hover:text-white border border-white/10"
                      aria-label="Clear selected photo"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </>
              ) : (
                <div className="text-center text-muted space-y-2 py-4">
                  <Upload className="w-7 h-7 mx-auto text-gold/70" />
                  <p className="text-xs">Original quality &amp; aspect ratio preserved</p>
                </div>
              )}
            </div>
            <label className="btn-secondary w-full justify-center cursor-pointer text-xs">
              <Upload className="w-3.5 h-3.5" />
              {previewUrl ? 'Replace Player Photo' : 'Upload Player Photo'}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          {/* 1–7. Basic Player Fields */}
          <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* 1. Serial Number */}
            <div>
              <label className="label" htmlFor="serial-number">
                Serial Number *
              </label>
              <input
                id="serial-number"
                type="number"
                min={1}
                required
                value={serialNumber}
                onChange={(e) => setSerialNumber(e.target.value)}
                className="input"
              />
              {duplicatePlayer && (
                <p className="text-danger text-xs mt-1">
                  Already assigned to {duplicatePlayer.name}
                </p>
              )}
            </div>

            {/* 3. Player Role */}
            <div>
              <label className="label" htmlFor="player-role">
                Player Role *
              </label>
              <select
                id="player-role"
                value={playerRole}
                onChange={(e) => setPlayerRole(e.target.value as PlayerRole)}
                className="input"
              >
                {PLAYER_ROLES.map((role) => (
                  <option key={role} value={role} className="bg-bg-secondary">
                    {role}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Player Name */}
            <div className="sm:col-span-2">
              <label className="label" htmlFor="player-name">
                Player Name *
              </label>
              <input
                id="player-name"
                type="text"
                required
                maxLength={100}
                placeholder="Enter full player name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input"
              />
            </div>

            {/* 4. Batting Style */}
            <div>
              <label className="label" htmlFor="batting-style">
                Batting Style *
              </label>
              <select
                id="batting-style"
                value={battingStyle}
                onChange={(e) => setBattingStyle(e.target.value as BattingStyle)}
                className="input"
              >
                {BATTING_STYLES.map((style) => (
                  <option key={style} value={style} className="bg-bg-secondary">
                    {style}
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Bowling Style */}
            <div>
              <label className="label" htmlFor="bowling-style">
                Bowling Style *
              </label>
              <select
                id="bowling-style"
                value={bowlingStyle}
                onChange={(e) => setBowlingStyle(e.target.value as BowlingStyle)}
                className="input"
              >
                {BOWLING_STYLES.map((style) => (
                  <option key={style} value={style} className="bg-bg-secondary">
                    {style}
                  </option>
                ))}
              </select>
            </div>

            {/* 6. Place */}
            <div>
              <label className="label" htmlFor="player-place">
                Place
              </label>
              <input
                id="player-place"
                type="text"
                maxLength={100}
                placeholder="e.g. Kochi"
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                className="input"
              />
            </div>

            {/* 7. Current Playing Team */}
            <div>
              <label className="label" htmlFor="current-playing-team">
                Current Playing Team
              </label>
              <input
                id="current-playing-team"
                type="text"
                maxLength={100}
                placeholder="e.g. Ernakulam XI"
                value={currentPlayingTeam}
                onChange={(e) => setCurrentPlayingTeam(e.target.value)}
                className="input"
              />
            </div>

            {/* 8. Contact Number */}
            <div>
              <label className="label" htmlFor="player-contact-number">
                Contact Number
              </label>
              <input
                id="player-contact-number"
                type="tel"
                inputMode="tel"
                maxLength={20}
                placeholder="e.g. +91 9876543210 or 9876543210"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
                className="input"
              />
              <p className="text-[11px] text-muted mt-1">
                Admin-only contact detail. Optional +91 supported.
              </p>
            </div>

            {/* Optional Custom Base Price */}
            <div>
              <label className="label" htmlFor="player-base-price">
                Base Points
              </label>
              <input
                id="player-base-price"
                type="number"
                min={0}
                step="any"
                placeholder="Tournament default"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="input"
              />
              <p className="text-[11px] text-muted mt-1">
                Leave blank for default, or enter any positive amount (e.g. 500, 1500).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
          <button type="button" onClick={onClose} className="btn-ghost" disabled={submitting}>
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || Boolean(duplicatePlayer)}
            className="btn-primary"
          >
            {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Player'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
