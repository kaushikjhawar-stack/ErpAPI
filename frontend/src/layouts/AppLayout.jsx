
import { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';

import Topbar from '../components/navigation/Topbar';
import Sidebar from '../components/navigation/Sidebar';
import GlobalSearch from '../components/navigation/GlobalSearch';
import { useSidebar } from '../hooks/useSidebar';

export default function AppLayout() {
  const {
    isMobile,
    isOpen,
    width,
    isResizing,
    toggleSidebar,
    closeMobileSidebar,
    startResizing,
  } = useSidebar();

  const [isSearchOpen, setIsSearchOpen] = useState(false);

  useEffect(() => {
    function handleGlobalShortcut(event) {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === 'k'
      ) {
        event.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }

      if (event.key === 'Escape') {
        setIsSearchOpen(false);
      }
    }

    window.addEventListener('keydown', handleGlobalShortcut);

    return () => {
      window.removeEventListener('keydown', handleGlobalShortcut);
    };
  }, []);

  return (
    <div className="app-shell">
      <Topbar
        onToggleSidebar={toggleSidebar}
        onOpenSearch={() => setIsSearchOpen(true)}
      />

      <div className="app-body">
        <Sidebar
          isOpen={isOpen}
          isMobile={isMobile}
          width={width}
          isResizing={isResizing}
          onCloseMobile={closeMobileSidebar}
          onStartResizing={startResizing}
        />

        <main className="main-workspace">
          <div className="workspace-content">
            <Outlet />
          </div>
        </main>
      </div>

      <GlobalSearch
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
      />
    </div>
  );
}
