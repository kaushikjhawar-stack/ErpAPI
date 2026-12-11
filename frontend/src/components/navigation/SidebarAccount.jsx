import { LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function SidebarAccount() {
  const { user, logout } = useAuth();

  const initials = (user?.name || 'AD')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="sidebar-account">
      <div className="sidebar-avatar">{initials}</div>
      <div className="sidebar-user-info">
        <div className="sidebar-user-name">{user?.name || 'Admin User'}</div>
        <div className="sidebar-user-role">{user?.role || 'Administrator'}</div>
      </div>
      <button
        type="button"
        className="btn btn-ghost btn-sm"
        onClick={logout}
        aria-label="Logout"
        title="Logout"
      >
        <LogOut size={16} />
      </button>
    </div>
  );
}