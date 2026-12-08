import { NavLink } from 'react-router-dom';
import { Monitor, Trophy, X } from 'lucide-react';
import { NAV_ITEMS } from '@/config/navigation';
import { cn } from '@/utils/cn';

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export default function Sidebar({ open, onClose }: SidebarProps) {
  return (
    <>
      {/* Mobile backdrop */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300',
          open ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
      />

      <aside
        aria-label="Main navigation"
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 flex flex-col bg-bg-secondary border-r border-white/5',
          'transition-transform duration-300 lg:static lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <div className="flex items-center gap-3 h-16 px-5 border-b border-white/5">
          <div className="w-9 h-9 rounded-lg bg-gold/15 border border-gold/30 flex items-center justify-center">
            <Trophy className="w-5 h-5 text-gold" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-display font-bold text-white leading-tight tracking-wide">AUCTION HQ</p>
            <p className="text-[11px] text-muted uppercase tracking-widest">Admin Console</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 rounded-md text-muted hover:text-white hover:bg-white/5"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          <p className="px-3 mb-2 text-[11px] font-semibold text-muted/70 uppercase tracking-widest">Menu</p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-200',
                  isActive
                    ? 'bg-gold/10 text-gold before:absolute before:left-0 before:top-2 before:bottom-2 before:w-0.5 before:rounded-full before:bg-gold'
                    : 'text-muted hover:text-white hover:bg-white/5'
                )
              }
            >
              <Icon className="w-[18px] h-[18px] flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/5">
          <a
            href="/auction/display"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-muted border border-white/5 hover:text-gold hover:border-gold/30 transition-colors duration-200"
          >
            <Monitor className="w-[18px] h-[18px] flex-shrink-0" />
            Open Projector View
          </a>
        </div>
      </aside>
    </>
  );
}
