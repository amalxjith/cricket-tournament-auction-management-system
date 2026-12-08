import { IS_PREVIEW } from '@/config/dataSource';
import api, { fetchData } from '@/lib/api';
import type {
  AdminSession,
  ApiResponse,
  AuctionSnapshot,
  AuctionStatusInfo,
  AuctionTransaction,
  DashboardStats,
  Player,
  PlayerPayload,
  ProjectorDisplayMode,
  Team,
  TeamDetail,
  TeamPayload,
  TournamentSettings,
} from '@/types';

const loadPreview = () => import('@/preview/previewRepository');

export const playerService = {
  list: async (): Promise<Player[]> =>
    IS_PREVIEW ? (await loadPreview()).getPreviewPlayers() : fetchData<Player[]>('/players'),

  getById: async (id: string): Promise<Player> => fetchData<Player>(`/players/${id}`),

  create: async (payload: PlayerPayload): Promise<Player> => {
    const res = await api.post<ApiResponse<Player>>('/players', payload);
    return res.data.data;
  },

  update: async (id: string, payload: Partial<PlayerPayload>): Promise<Player> => {
    const res = await api.put<ApiResponse<Player>>(`/players/${id}`, payload);
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/players/${id}`);
  },

  uploadImage: async (id: string, file: File): Promise<Player> => {
    const formData = new FormData();
    formData.append('image', file);
    const res = await api.post<ApiResponse<Player>>(`/players/${id}/image`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },

  assignIcon: async (
    id: string,
    payload: { teamId: string; replaceExisting?: boolean }
  ): Promise<Player> => {
    const res = await api.post<ApiResponse<Player>>(`/players/${id}/assign-icon`, payload);
    return res.data.data;
  },

  unassignIcon: async (id: string): Promise<Player> => {
    const res = await api.delete<ApiResponse<Player>>(`/players/${id}/assign-icon`);
    return res.data.data;
  },
};

export const teamService = {
  list: async (): Promise<Team[]> =>
    IS_PREVIEW ? (await loadPreview()).getPreviewTeams() : fetchData<Team[]>('/teams'),

  getById: async (id: string): Promise<TeamDetail> =>
    IS_PREVIEW
      ? (await loadPreview()).getPreviewTeamDetail(id)
      : fetchData<TeamDetail>(`/teams/${id}`),

  create: async (payload: TeamPayload): Promise<Team> => {
    const res = await api.post<ApiResponse<Team>>('/teams', payload);
    return res.data.data;
  },

  update: async (id: string, payload: Partial<TeamPayload>): Promise<Team> => {
    const res = await api.put<ApiResponse<Team>>(`/teams/${id}`, payload);
    return res.data.data;
  },

  remove: async (id: string): Promise<void> => {
    await api.delete(`/teams/${id}`);
  },

  uploadLogo: async (id: string, file: File): Promise<Team> => {
    const formData = new FormData();
    formData.append('logo', file);
    const res = await api.post<ApiResponse<Team>>(`/teams/${id}/logo`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
};

export const dashboardService = {
  getStats: async (): Promise<DashboardStats> =>
    IS_PREVIEW
      ? (await loadPreview()).getPreviewDashboardStats()
      : fetchData<DashboardStats>('/dashboard/stats'),
};

export const settingsService = {
  get: async (): Promise<TournamentSettings> =>
    IS_PREVIEW
      ? (await loadPreview()).getPreviewSettings()
      : fetchData<TournamentSettings>('/settings'),

  update: async (payload: Partial<TournamentSettings>): Promise<TournamentSettings> => {
    const res = await api.put<ApiResponse<TournamentSettings>>('/settings', payload);
    return res.data.data;
  },
};

export const auctionService = {
  getStatus: async (): Promise<AuctionStatusInfo> =>
    IS_PREVIEW
      ? (await loadPreview()).getPreviewAuctionStatus()
      : fetchData<AuctionStatusInfo>('/auction/status'),

  getState: async (): Promise<AuctionSnapshot> => fetchData<AuctionSnapshot>('/auction/state'),

  getHistory: async (): Promise<AuctionTransaction[]> =>
    fetchData<AuctionTransaction[]>('/auction/history'),

  start: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/start');
    return res.data.data;
  },

  searchBySerial: async (
    serialNumber: string
  ): Promise<{ player: Player; resolvedBasePrice: number }> =>
    fetchData<{ player: Player; resolvedBasePrice: number }>(
      `/auction/players/by-serial/${encodeURIComponent(serialNumber)}`
    ),

  selectPlayer: async (payload: {
    serialNumber?: number;
    playerId?: string;
  }): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/select-player', payload);
    return res.data.data;
  },

  selectNextPlayer: async (payload?: {
    playerId?: string;
    includeUnsold?: boolean;
  }): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>(
      '/auction/next-player',
      payload ?? {}
    );
    return res.data.data;
  },

  startBidding: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/start-bidding');
    return res.data.data;
  },

  placeBid: async (payload: { teamId: string; expectedNextBid?: number }): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/bid', payload);
    return res.data.data;
  },

  confirmSold: async (payload: { teamId: string; finalBid: number }): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/sold', payload);
    return res.data.data;
  },

  markUnsold: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/unsold');
    return res.data.data;
  },

  undoLastSale: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/undo-last-sale');
    return res.data.data;
  },

  pause: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/pause');
    return res.data.data;
  },

  resume: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/resume');
    return res.data.data;
  },

  end: async (): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/end');
    return res.data.data;
  },

  /** Switch the projector screen. Requires an authenticated admin session. */
  setPresentation: async (mode: ProjectorDisplayMode): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/presentation', { mode });
    return res.data.data;
  },

  /** Reset all auction activity back to initial pre-auction state. Requires admin auth. */
  reset: async (confirmation: string): Promise<AuctionSnapshot> => {
    const res = await api.post<ApiResponse<AuctionSnapshot>>('/auction/reset', { confirmation });
    return res.data.data;
  },
};

export const authService = {
  login: async (username: string, password: string): Promise<AdminSession> => {
    const res = await api.post<ApiResponse<AdminSession>>('/auth/login', { username, password });
    return res.data.data;
  },
};
