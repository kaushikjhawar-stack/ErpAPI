import { Menu, Search } from 'lucide-react';
import MainNavigation from './MainNavigation';
import ThemeToggle from '../common/ThemeToggle';

export default function Topbar({ onToggleSidebar, onOpenSearch }) {
  return (
    <header className="topbar no-print">
      <div className="topbar-left">
        <button
          type="button"
          className="btn btn-ghost topbar-icon-btn"
          onClick={onToggleSidebar}
          aria-label="Toggle sidebar"
          title="Toggle sidebar"
        >
          <Menu size={18} />
        </button>
        <span className="topbar-title">Manufacturing ERP</span>
      </div>

      <div className="topbar-center">
        <MainNavigation />
      </div>

      <div className="topbar-right">
        <button
          type="button"
          className="btn btn-secondary btn-sm topbar-search-btn"
          onClick={onOpenSearch}
          aria-label="Global Search"
        >
          <Search size={15} />
          <span className="topbar-search-label">Search</span>
        </button>
        <ThemeToggle />
      </div>
    </header>
  );
}