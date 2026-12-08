import {
  LayoutDashboard,
  Users,
  Shield,
  Gavel,
  History,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  /** Match the path exactly (prevents /auction matching /auction/history). */
  end?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/players', label: 'Players', icon: Users },
  { to: '/teams', label: 'Teams', icon: Shield },
  { to: '/auction', label: 'Live Auction', icon: Gavel, end: true },
  { to: '/auction/history', label: 'Auction History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];
