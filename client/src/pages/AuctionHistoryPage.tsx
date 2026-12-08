import { ExternalLink, History, RefreshCw } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import EmptyState from '@/components/ui/EmptyState';
import ErrorState from '@/components/ui/ErrorState';
import Badge from '@/components/ui/Badge';
import { PointsValue } from '@/components/ui/GoldCoin';
import Skeleton from '@/components/ui/Skeleton';
import { useAsync } from '@/hooks/useAsync';
import { auctionService } from '@/services';

export default function AuctionHistoryPage() {
  const history = useAsync(auctionService.getHistory);

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fade-in">
      <PageHeader
        title="Auction History"
        subtitle="Audit log of completed sales, unsold players, and undo transactions"
        actions={
          <button
            type="button"
            onClick={history.reload}
            disabled={history.loading}
            className="btn-secondary"
          >
            <RefreshCw className={history.loading ? 'w-4 h-4 animate-spin' : 'w-4 h-4'} />
            Refresh
          </button>
        }
      />

      {history.error ? (
        <ErrorState message={history.error} onRetry={history.reload} />
      ) : history.loading ? (
        <div className="card space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !history.data || history.data.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={History}
            title="No auction history yet"
            description="Completed sales, unsold records, and signing posters will appear here once the live auction runs."
          />
        </div>
      ) : (
        <div className="bg-bg-card border border-white/5 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/5 bg-white/[0.02] text-left text-[11px] uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Points</th>
                  <th className="px-4 py-3">Poster</th>
                  <th className="px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {history.data.map((tx) => (
                  <tr key={tx._id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3 whitespace-nowrap">
                      {tx.type === 'sold' ? (
                        <Badge variant={tx.undone ? 'muted' : 'success'}>
                          {tx.undone ? 'SOLD (Undone)' : 'SOLD'}
                        </Badge>
                      ) : tx.type === 'unsold' ? (
                        <Badge variant="danger">UNSOLD</Badge>
                      ) : (
                        <Badge variant="gold">UNDO</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-display font-bold text-gold mr-2">
                        #{String(tx.serialNumber).padStart(3, '0')}
                      </span>
                      <span className="text-white font-medium">{tx.playerName}</span>
                      <span className="text-xs text-muted ml-2">({tx.playerRole})</span>
                    </td>
                    <td className="px-4 py-3 text-white whitespace-nowrap">
                      {tx.teamName ? `${tx.teamName} (${tx.teamShortName})` : '—'}
                    </td>
                    <td className="px-4 py-3 font-semibold text-gold tabular-nums whitespace-nowrap">
                      {tx.amount > 0 ? (
                        <PointsValue amount={tx.amount} coinClassName="w-3.5 h-3.5" />
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {tx.posterUrl ? (
                        <a
                          href={tx.posterUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-gold hover:underline"
                        >
                          View Poster <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-muted text-xs">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-muted whitespace-nowrap">
                      {new Date(tx.createdAt).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
