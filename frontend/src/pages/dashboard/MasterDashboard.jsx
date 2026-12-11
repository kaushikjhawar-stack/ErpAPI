import { useAuth } from '../../context/AuthContext';

export default function MasterDashboard() {
  const { user } = useAuth();

  return (
    <div className="workspace-page">
      <div className="workspace-header">
        <h1 className="workspace-title">Analytical Dashboard</h1>
        <p className="workspace-subtitle">
          Welcome, {user?.name || 'Admin User'}. Select a module from the top navigation bar to begin.
        </p>
      </div>
    </div>
  );
}