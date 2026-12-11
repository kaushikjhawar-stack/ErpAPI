
import { useEffect, useState } from 'react';

import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import AppRouter from './routes/AppRouter';
import api from './config/api';

export default function App() {
  const [backendStatus, setBackendStatus] = useState('checking');
  const [costingStatus, setCostingStatus] = useState('checking');

  useEffect(() => {
    let isMounted = true;

    const checkConnections = async () => {
      try {
        await api.get('/health');

        if (isMounted) {
          setBackendStatus('connected');
        }
      } catch (error) {
        console.error('Backend connection failed:', error.message);

        if (isMounted) {
          setBackendStatus('disconnected');
          setCostingStatus('disconnected');
        }
        return;
      }

      try {
        await api.get('/costing');

        if (isMounted) {
          setCostingStatus('connected');
        }
      } catch (error) {
        console.error(
          'Costing API connection failed:',
          error.response?.data || error.message
        );

        if (isMounted) {
          setCostingStatus('error');
        }
      }
    };

    checkConnections();

    return () => {
      isMounted = false;
    };
  }, []);

  const statusColor = (status) => {
    if (status === 'connected') return '#16a34a';
    if (status === 'checking') return '#d97706';
    return '#dc2626';
  };

  return (
    <ThemeProvider>
      <AuthProvider>
        <div className="app-root">
          <div
            style={{
              position: 'fixed',
              right: 12,
              bottom: 12,
              zIndex: 9999,
              background: '#ffffff',
              border: '1px solid #ddd',
              borderRadius: 8,
              padding: '8px 12px',
              fontSize: 12,
              boxShadow: '0 2px 8px rgba(0,0,0,0.12)',
            }}
          >
            <div style={{ color: statusColor(backendStatus) }}>
              ● Backend: {backendStatus}
            </div>

            <div style={{ color: statusColor(costingStatus) }}>
              ● Costing API: {costingStatus}
            </div>
          </div>

          <AppRouter />
        </div>
      </AuthProvider>
    </ThemeProvider>
  );
}
