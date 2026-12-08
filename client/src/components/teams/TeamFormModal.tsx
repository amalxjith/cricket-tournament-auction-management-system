import { useEffect, useState, type FormEvent } from 'react';
import { Upload, X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import Avatar from '@/components/ui/Avatar';
import { PointsValue } from '@/components/ui/GoldCoin';
import { getErrorMessage } from '@/lib/api';
import { teamService } from '@/services';
import { formatPoints } from '@/utils/format';
import { isValidPhoneNumber } from '@/utils/phone';
import type { Team } from '@/types';

interface TeamFormModalProps {
  open: boolean;
  team: Team | null;
  onClose: () => void;
  onSaved: () => void;
}

const PRESET_COLORS = [
  '#DC2626',
  '#0EA5E9',
  '#F59E0B',
  '#3B82F6',
  '#10B981',
  '#8B5CF6',
  '#EAB308',
  '#6366F1',
];

export default function TeamFormModal({
  open,
  team,
  onClose,
  onSaved,
}: TeamFormModalProps) {
  const isEdit = Boolean(team);

  const [name, setName] = useState('');
  const [shortName, setShortName] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#F5B942');
  const [initialPurse, setInitialPurse] = useState('30000');
  const [maxSquadSize, setMaxSquadSize] = useState('11');
  const [contactNumber, setContactNumber] = useState('');
  const [selectedLogo, setSelectedLogo] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSelectedLogo(null);

    if (team) {
      setName(team.name);
      setShortName(team.shortName);
      setPrimaryColor(team.primaryColor);
      setInitialPurse(String(team.initialPurse));
      setMaxSquadSize(String(team.maxSquadSize));
      setContactNumber(team.contactNumber ?? '');
      setPreviewUrl(team.logoUrl);
    } else {
      setName('');
      setShortName('');
      setPrimaryColor('#F5B942');
      setInitialPurse('30000');
      setMaxSquadSize('11');
      setContactNumber('');
      setPreviewUrl(null);
    }
  }, [open, team]);

  useEffect(() => {
    if (!selectedLogo) return;
    const objectUrl = URL.createObjectURL(selectedLogo);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedLogo]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedPurse = Number(initialPurse);
    const parsedSquad = Number(maxSquadSize);

    if (!name.trim()) {
      setError('Team name is required.');
      return;
    }
    if (shortName.trim().length < 2 || shortName.trim().length > 5) {
      setError('Short code must be 2 to 5 characters.');
      return;
    }
    if (!Number.isFinite(parsedPurse) || parsedPurse < 0) {
      setError('Initial purse must be a valid non-negative amount.');
      return;
    }
    if (team && parsedPurse < team.spent) {
      setError(`Initial points cannot be less than already spent (${formatPoints(team.spent)} Points).`);
      return;
    }
    if (!Number.isInteger(parsedSquad) || parsedSquad < 1 || parsedSquad > 50) {
      setError('Maximum squad size must be a whole number between 1 and 50.');
      return;
    }
    if (!isValidPhoneNumber(contactNumber)) {
      setError(
        'Enter a valid team contact number (10-digit Indian mobile number with optional +91).'
      );
      return;
    }

    setSubmitting(true);
    try {
      let saved: Team;
      if (isEdit && team) {
        saved = await teamService.update(team._id, {
          name: name.trim(),
          shortName: shortName.trim().toUpperCase(),
          primaryColor,
          initialPurse: parsedPurse,
          maxSquadSize: parsedSquad,
          contactNumber: contactNumber.trim(),
        });
      } else {
        saved = await teamService.create({
          name: name.trim(),
          shortName: shortName.trim().toUpperCase(),
          primaryColor,
          initialPurse: parsedPurse,
          maxSquadSize: parsedSquad,
          contactNumber: contactNumber.trim(),
        });
      }

      if (selectedLogo) {
        await teamService.uploadLogo(saved._id, selectedLogo);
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
      title={isEdit ? `Edit ${team?.name}` : 'Add New Team'}
      subtitle="Configure franchise branding, budget, and squad limits"
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div role="alert" className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm">
            {error}
          </div>
        )}

        {/* Logo upload row */}
        <div className="flex items-center gap-4 p-4 rounded-xl bg-bg-secondary/60 border border-white/5">
          <div className="relative">
            <Avatar
              src={previewUrl}
              name={name || 'Team'}
              size="lg"
              shape="rounded"
              color={primaryColor}
            />
            {selectedLogo && (
              <button
                type="button"
                onClick={() => {
                  setSelectedLogo(null);
                  setPreviewUrl(team?.logoUrl ?? null);
                }}
                aria-label="Clear selected logo"
                className="absolute -top-2 -right-2 p-0.5 rounded-full bg-background border border-white/15 text-muted hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white">Team Logo</p>
            <p className="text-xs text-muted mt-0.5">JPG, PNG, or WEBP · Stored locally</p>
          </div>
          <label className="btn-secondary cursor-pointer text-xs flex-shrink-0">
            <Upload className="w-3.5 h-3.5" />
            {previewUrl ? 'Change' : 'Upload'}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => setSelectedLogo(e.target.files?.[0] ?? null)}
            />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="team-name">
              Team Name *
            </label>
            <input
              id="team-name"
              type="text"
              required
              maxLength={80}
              placeholder="e.g. Royal Strikers"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
          </div>

          <div>
            <label className="label" htmlFor="team-short">
              Short Code *
            </label>
            <input
              id="team-short"
              type="text"
              required
              minLength={2}
              maxLength={5}
              placeholder="RST"
              value={shortName}
              onChange={(e) => setShortName(e.target.value.toUpperCase())}
              className="input uppercase"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="team-purse">
              Initial Purse / Budget (Points) *
            </label>
            <input
              id="team-purse"
              type="number"
              min={team?.spent ?? 0}
              step="any"
              required
              value={initialPurse}
              onChange={(e) => setInitialPurse(e.target.value)}
              className="input"
            />
            {Number(initialPurse) > 0 && (
              <p className="text-xs text-muted mt-1 inline-flex items-center gap-1.5">
                Budget:{' '}
                <PointsValue
                  amount={Number(initialPurse)}
                  className="text-gold font-semibold"
                  coinClassName="w-3.5 h-3.5"
                  showLabel
                />
              </p>
            )}
          </div>

          <div>
            <label className="label" htmlFor="team-squad">
              Max Squad Size *
            </label>
            <input
              id="team-squad"
              type="number"
              min={Math.max(1, team?.playersCount ?? 1)}
              max={50}
              required
              value={maxSquadSize}
              onChange={(e) => setMaxSquadSize(e.target.value)}
              className="input"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label" htmlFor="team-contact-number">
              Team Contact Number
            </label>
            <input
              id="team-contact-number"
              type="tel"
              inputMode="tel"
              maxLength={20}
              placeholder="e.g. +91 9876543210 or 9876543210"
              value={contactNumber}
              onChange={(e) => setContactNumber(e.target.value)}
              className="input"
            />
            <p className="text-[11px] text-muted mt-1">
              Visible only in the admin dashboard (hidden from projector &amp; public screens).
            </p>
          </div>
        </div>

        {/* Team color */}
        <div>
          <label className="label" htmlFor="team-color">
            Team Color
          </label>
          <div className="flex flex-wrap items-center gap-2.5">
            <input
              id="team-color"
              type="color"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              className="w-10 h-9 rounded-lg bg-bg-secondary border border-white/10 cursor-pointer p-0.5"
            />
            <input
              type="text"
              value={primaryColor}
              onChange={(e) => setPrimaryColor(e.target.value)}
              pattern="^#[0-9A-Fa-f]{6}$"
              className="input w-28 font-mono text-xs uppercase"
              aria-label="Hex color code"
            />
            <div className="flex items-center gap-1.5 ml-auto">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setPrimaryColor(c)}
                  aria-label={`Select color ${c}`}
                  className="w-6 h-6 rounded-full border border-white/20 transition-transform hover:scale-110"
                  style={{
                    backgroundColor: c,
                    outline: primaryColor.toLowerCase() === c.toLowerCase() ? '2px solid #F5B942' : 'none',
                    outlineOffset: '2px',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/5">
          <button type="button" onClick={onClose} className="btn-ghost" disabled={submitting}>
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving…' : isEdit ? 'Save Changes' : 'Create Team'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
