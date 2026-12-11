import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { X } from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { getMainModuleByPathname } from '../../config/menuConfig';
import SidebarMenu from './SidebarMenu';
import SidebarAccount from './SidebarAccount';
import SidebarResizeHandle from './SidebarResizeHandle';

export default function Sidebar({
  isOpen,
  isMobile,
  width,
  isResizing,
  onCloseMobile,
  onStartResizing,
}) {
  const { pathname } = useLocation();
  const activeMainModule = getMainModuleByPathname(pathname);

  useEffect(() => {
    if (!isMobile || !isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMobile, isOpen, onCloseMobile]);

  if (!isOpen) {
    return null;
  }

  return (
    <>
      {isMobile && (
        <div
          className="sidebar-backdrop no-print"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`sidebar-shell no-print ${isMobile ? 'sidebar-drawer' : ''}`}
        style={isMobile ? undefined : { width: `${width}px` }}
        aria-label="Module Sidebar"
      >
        <div className="sidebar-header sidebar-header-row">
          <span className="sidebar-brand">{APP_CONFIG.appName}</span>
          {isMobile && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={onCloseMobile}
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="sidebar-content">
          <SidebarMenu
            activeMainModule={activeMainModule}
            onNavigate={onCloseMobile}
          />
        </div>

        <SidebarAccount />

        {!isMobile && (
          <SidebarResizeHandle
            onMouseDown={onStartResizing}
            isResizing={isResizing}
          />
        )}
      </aside>
    </>
  );
}