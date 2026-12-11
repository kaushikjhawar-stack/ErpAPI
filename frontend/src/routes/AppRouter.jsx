
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';

import SignIn from '../pages/auth/SignIn';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../layouts/AppLayout';

import MasterDashboard from '../pages/dashboard/MasterDashboard';
import MasterModule from '../modules/masters/MasterModule';
import TransactionsModule from '../modules/transactions/TransactionsModule';
import ReportsModule from '../modules/reports/ReportsModule';
import UtilitiesModule from '../modules/utilities/UtilitiesModule';

import LocationMaster from '../modules/masters/LocationMaster';
import CurrencyMaster from '../modules/masters/CurrencyMaster';
import TaxMaster from '../modules/masters/TaxMaster';

export default function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/signin" element={<SignIn />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>

            {/* Dashboard */}
            <Route path="/dashboard" element={<MasterDashboard />} />

            <Route
              path="/analytical-dashboard"
              element={<Navigate to="/dashboard" replace />}
            />

            {/* Master Routes */}
            <Route path="/master/location" element={<LocationMaster />} />
            <Route path="/master/currency" element={<CurrencyMaster />} />
            <Route path="/master/tax" element={<TaxMaster />} />

            <Route path="/master" element={<MasterModule />} />

            <Route
              path="/master/:subModuleSlug/:childSlug"
              element={<MasterModule />}
            />

            <Route
              path="/master/:subModuleSlug"
              element={<MasterModule />}
            />

            {/* Transaction Routes */}
            <Route
              path="/transaction/*"
              element={<TransactionsModule />}
            />

            {/* Reports */}
            <Route
              path="/reports/*"
              element={<ReportsModule />}
            />

            {/* Utilities */}
            <Route
              path="/utilities/*"
              element={<UtilitiesModule />}
            />

          </Route>
        </Route>

        {/* Default Routes */}
        <Route
          path="/"
          element={<Navigate to="/dashboard" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/dashboard" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}
