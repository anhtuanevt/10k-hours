import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import BottomNav from './BottomNav';

export default function Layout() {
  return (
    <div className="flex min-h-screen bg-[#f2e4c4]">
      <Sidebar />
      <main
        className="flex-1 lg:ml-64 min-h-screen overflow-y-auto"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6 lg:py-9 pb-24 lg:pb-9">
          <Outlet />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
