import { Outlet } from 'react-router-dom';

/**
 * Full-screen 16:9 layout for the auction projector/display view.
 * No admin navigation — just the content.
 */
export default function ProjectorLayout() {
  return (
    <div
      className="bg-background text-white overflow-hidden"
      style={{ width: '100vw', height: '100vh' }}
    >
      <Outlet />
    </div>
  );
}
