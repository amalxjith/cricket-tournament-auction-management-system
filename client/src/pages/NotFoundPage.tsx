import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 animate-fade-in">
      <p className="text-gold font-display text-7xl font-bold">404</p>
      <h1 className="text-white text-xl font-semibold">Page not found</h1>
      <p className="text-muted text-sm">The page you're looking for doesn't exist.</p>
      <Link to="/dashboard" className="btn-primary mt-2">
        <Home className="w-4 h-4" />
        Go to Dashboard
      </Link>
    </div>
  );
}
