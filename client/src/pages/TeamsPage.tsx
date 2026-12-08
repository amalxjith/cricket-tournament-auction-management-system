import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import PageHeader from '@/components/ui/PageHeader';
import TeamGrid from '@/components/teams/TeamGrid';
import TeamFormModal from '@/components/teams/TeamFormModal';
import TeamDetailModal from '@/components/teams/TeamDetailModal';
import { IS_PREVIEW } from '@/config/dataSource';
import { useAsync } from '@/hooks/useAsync';
import { getSocket } from '@/lib/socket';
import { teamService } from '@/services';
import type { Team } from '@/types';

export default function TeamsPage() {
  const teams = useAsync(teamService.list);

  useEffect(() => {
    const socket = getSocket();
    const onUpdated = () => teams.reload();
    socket.on('auction:team-updated', onUpdated);
    socket.on('auction:player-sold', onUpdated);
    return () => {
      socket.off('auction:team-updated', onUpdated);
      socket.off('auction:player-sold', onUpdated);
    };
  }, [teams.reload]);

  const [formOpen, setFormOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState<Team | null>(null);
  const [inspectingTeam, setInspectingTeam] = useState<Team | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const openAdd = () => {
    setEditingTeam(null);
    setFormOpen(true);
  };

  const openEdit = (team: Team) => {
    setEditingTeam(team);
    setFormOpen(true);
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fade-in">
      <PageHeader
        title="Teams"
        subtitle={
          teams.data
            ? `${teams.data.length} franchises configured for the auction`
            : 'Configure franchises, logos, budgets, and squad limits'
        }
        actions={
          !IS_PREVIEW && (
            <button type="button" onClick={openAdd} className="btn-primary">
              <Plus className="w-4 h-4" />
              Add Team
            </button>
          )
        }
      />

      {feedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-success/10 border border-success/30 text-success text-sm flex items-center justify-between"
        >
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs underline opacity-80 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <TeamGrid
        teams={teams.data}
        loading={teams.loading}
        error={teams.error}
        onRetry={teams.reload}
        onEdit={IS_PREVIEW ? undefined : openEdit}
        onInspect={setInspectingTeam}
      />

      <TeamFormModal
        open={formOpen}
        team={editingTeam}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFeedback(editingTeam ? 'Team updated successfully.' : 'Team created successfully.');
          teams.reload();
        }}
      />

      <TeamDetailModal
        team={inspectingTeam}
        onClose={() => setInspectingTeam(null)}
      />
    </div>
  );
}
