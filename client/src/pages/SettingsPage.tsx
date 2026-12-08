import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, Image as ImageIcon, RotateCcw, Save, Settings as SettingsIcon } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import ErrorState from '@/components/ui/ErrorState';
import Skeleton from '@/components/ui/Skeleton';
import ResetAuctionModal from '@/components/auction/ResetAuctionModal';
import { DEFAULT_PROJECTOR_BACKGROUND_URL, isLocalAssetPath } from '@/config/projector';
import { useAsync } from '@/hooks/useAsync';
import { getErrorMessage } from '@/lib/api';
import { settingsService } from '@/services';
import { IS_PREVIEW } from '@/config/dataSource';

export default function SettingsPage() {
  const navigate = useNavigate();
  const settings = useAsync(settingsService.get);
  const [resetModalOpen, setResetModalOpen] = useState(false);

  const [tournamentName, setTournamentName] = useState('SCC PREMIER LEAGUE');
  const [teamPurse, setTeamPurse] = useState('30000');
  const [maxSquadSize, setMaxSquadSize] = useState('11');
  const [defaultBasePrice, setDefaultBasePrice] = useState('1000');
  const [bidIncrement, setBidIncrement] = useState('500');
  const [allowUnsoldReauction, setAllowUnsoldReauction] = useState(true);
  const [projectorBackgroundUrl, setProjectorBackgroundUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!settings.data) return;
    setTournamentName(settings.data.tournamentName);
    setTeamPurse(String(settings.data.teamPurse));
    setMaxSquadSize(String(settings.data.maxSquadSize));
    setDefaultBasePrice(String(settings.data.defaultBasePrice));
    setBidIncrement(String(settings.data.bidIncrement));
    setAllowUnsoldReauction(settings.data.allowUnsoldReauction);
    setProjectorBackgroundUrl(settings.data.projectorBackgroundUrl ?? '');
  }, [settings.data]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setSaveError(null);

    const parsedPurse = Number(teamPurse);
    const parsedSquad = Number(maxSquadSize);
    const parsedBase = Number(defaultBasePrice);
    const parsedInc = Number(bidIncrement);

    if (!Number.isFinite(parsedPurse) || parsedPurse <= 0) {
      setSaving(false);
      setSaveError('Team purse must be a positive number greater than zero.');
      return;
    }
    if (!Number.isInteger(parsedSquad) || parsedSquad < 1 || parsedSquad > 50) {
      setSaving(false);
      setSaveError('Max squad size must be a whole number between 1 and 50.');
      return;
    }
    if (!Number.isFinite(parsedBase) || parsedBase <= 0) {
      setSaving(false);
      setSaveError('Default base price must be a positive number greater than zero.');
      return;
    }
    if (!Number.isFinite(parsedInc) || parsedInc <= 0) {
      setSaving(false);
      setSaveError('Bid increment must be a positive number greater than zero.');
      return;
    }

    const trimmedBg = projectorBackgroundUrl.trim();
    if (trimmedBg && !isLocalAssetPath(trimmedBg)) {
      setSaving(false);
      setSaveError(
        'Projector background must be a local image path starting with "/" (e.g. /assets/backgrounds/stadium-default.jpg). External URLs are not allowed.'
      );
      return;
    }
    try {
      await settingsService.update({
        tournamentName: tournamentName.trim(),
        teamPurse: parsedPurse,
        maxSquadSize: parsedSquad,
        defaultBasePrice: parsedBase,
        bidIncrement: parsedInc,
        allowUnsoldReauction,
        projectorBackgroundUrl: trimmedBg || null,
      });
      setMessage('Auction settings saved successfully.');
      settings.reload();
    } catch (err) {
      setSaveError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fade-in">
      <PageHeader
        title="Settings"
        subtitle="Configure tournament branding, base price, and bid increment rules"
      />

      {settings.error ? (
        <ErrorState
          title="Could not load settings"
          message={settings.error}
          onRetry={settings.reload}
        />
      ) : (
        <form onSubmit={handleSubmit} className="card space-y-6 max-w-2xl">
          <div className="flex items-center gap-3 pb-4 border-b border-white/5">
            <div className="w-10 h-10 rounded-lg bg-gold/10 border border-gold/20 flex items-center justify-center">
              <SettingsIcon className="w-5 h-5 text-gold" />
            </div>
            <div>
              <h2 className="section-title">Auction Configuration</h2>
              <p className="text-muted text-xs">
                Applied immediately to live bidding and projector branding
              </p>
            </div>
          </div>

          {message && (
            <div className="p-3 rounded-lg bg-success/10 border border-success/30 text-success text-sm">
              {message}
            </div>
          )}
          {saveError && (
            <div className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-sm">
              {saveError}
            </div>
          )}

          {settings.loading ? (
            <div className="space-y-4">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="label" htmlFor="tournament-name">
                  Tournament Name
                </label>
                <input
                  id="tournament-name"
                  type="text"
                  required
                  value={tournamentName}
                  onChange={(e) => setTournamentName(e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label className="label" htmlFor="team-purse">
                  Team Purse (Points)
                </label>
                <input
                  id="team-purse"
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={teamPurse}
                  onChange={(e) => setTeamPurse(e.target.value)}
                  className="input"
                />
                <p className="text-[11px] text-muted mt-1">Default: 30,000 points per franchise</p>
              </div>

              <div>
                <label className="label" htmlFor="max-squad-size">
                  Max Squad Size (incl. Icon)
                </label>
                <input
                  id="max-squad-size"
                  type="number"
                  min={1}
                  max={50}
                  step={1}
                  required
                  value={maxSquadSize}
                  onChange={(e) => setMaxSquadSize(e.target.value)}
                  className="input"
                />
                <p className="text-[11px] text-muted mt-1">Default: 11 (1 Icon + 10 Auction)</p>
              </div>

              <div>
                <label className="label" htmlFor="default-base-price">
                  Default Base Price (Points)
                </label>
                <input
                  id="default-base-price"
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={defaultBasePrice}
                  onChange={(e) => setDefaultBasePrice(e.target.value)}
                  className="input"
                />
                <p className="text-[11px] text-muted mt-1">Any custom positive points (e.g. 500, 1000, 1500)</p>
              </div>

              <div>
                <label className="label" htmlFor="bid-increment">
                  Bid Increment (Points)
                </label>
                <input
                  id="bid-increment"
                  type="number"
                  min={1}
                  step="any"
                  required
                  value={bidIncrement}
                  onChange={(e) => setBidIncrement(e.target.value)}
                  className="input"
                />
                <p className="text-[11px] text-muted mt-1">Any custom positive points (e.g. 500, 1000, 2500)</p>
              </div>

              <div className="sm:col-span-2 flex items-center gap-3 pt-2">
                <input
                  id="allow-unsold"
                  type="checkbox"
                  checked={allowUnsoldReauction}
                  onChange={(e) => setAllowUnsoldReauction(e.target.checked)}
                  className="w-4 h-4 accent-[#F5B942]"
                />
                <label htmlFor="allow-unsold" className="text-sm text-white">
                  Allow re-auctioning unsold players in a later round
                </label>
              </div>

              <div className="sm:col-span-2 pt-3 border-t border-white/5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="label mb-0 flex items-center gap-1.5" htmlFor="projector-bg-url">
                    <ImageIcon className="w-3.5 h-3.5 text-gold" />
                    Projector Background Image (Local Asset Path)
                  </label>
                  {projectorBackgroundUrl && (
                    <button
                      type="button"
                      onClick={() => setProjectorBackgroundUrl('')}
                      className="inline-flex items-center gap-1 text-xs text-gold hover:underline"
                    >
                      <RotateCcw className="w-3 h-3" />
                      Reset to default
                    </button>
                  )}
                </div>
                <input
                  id="projector-bg-url"
                  type="text"
                  placeholder={DEFAULT_PROJECTOR_BACKGROUND_URL}
                  value={projectorBackgroundUrl}
                  onChange={(e) => setProjectorBackgroundUrl(e.target.value)}
                  className="input"
                />
                <p className="text-xs text-muted">
                  Leave blank to use the built-in stadium photo ({DEFAULT_PROJECTOR_BACKGROUND_URL}). Only local paths starting with <code className="text-white/80">/</code> are permitted for offline reliability.
                </p>
              </div>
            </div>
          )}

          {!IS_PREVIEW && !settings.loading && (
            <div className="pt-4 border-t border-white/5 flex justify-end">
              <button type="submit" disabled={saving} className="btn-primary">
                <Save className="w-4 h-4" />
                {saving ? 'Saving…' : 'Save Settings'}
              </button>
            </div>
          )}
        </form>
      )}

      {!IS_PREVIEW && (
        <section className="card max-w-2xl border-danger/30 bg-danger/[0.04] space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-danger/15 border border-danger/30 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-danger" />
            </div>
            <div className="flex-1 min-w-0">
              <h2 className="font-display text-lg font-bold text-white">Reset Auction</h2>
              <p className="text-xs text-muted mt-0.5 leading-relaxed">
                Reverse all completed sales, restore every team&apos;s 30,000-point auction purse, return
                auctionable players to the pending pool, and switch the projector back to the SCC
                loading screen. Teams, player records, contact numbers, and all 8 Icon Players are
                preserved.
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-danger/20 flex justify-end">
            <button
              type="button"
              onClick={() => setResetModalOpen(true)}
              className="btn-danger"
            >
              <RotateCcw className="w-4 h-4" />
              Reset Auction
            </button>
          </div>
        </section>
      )}

      <ResetAuctionModal
        open={resetModalOpen}
        onClose={() => setResetModalOpen(false)}
        onResetSuccess={() => {
          setResetModalOpen(false);
          navigate('/auction', {
            state: { resetSuccess: 'Auction successfully reset. Ready to start again!' },
          });
        }}
      />
    </div>
  );
}
