import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { HisaabProvider } from './context/HisaabContext';
import { ToastProvider } from './context/ToastContext';
import { PublicLayout } from './layouts/PublicLayout';
import { AppLayout } from './layouts/AppLayout';
import { HomePage } from './pages/Home/HomePage';
import { LoginPage } from './pages/Auth/LoginPage';
import { SignupPage } from './pages/Auth/SignupPage';
import { DashboardPage } from './pages/Dashboard/DashboardPage';
import { SquadsPage } from './pages/Squads/SquadsPage';
import { SquadDetailsPage } from './pages/Squads/SquadDetailsPage';
import { ExpensesPage } from './pages/Expenses/ExpensesPage';
import { AddExpensePage } from './pages/Expenses/AddExpensePage';
import { SettlementsPage } from './pages/Settlements/SettlementsPage';
import { ActivityPage } from './pages/Activity/ActivityPage';
import { AnalyticsPage } from './pages/Analytics/AnalyticsPage';
import { SettingsPage } from './pages/Settings/SettingsPage';

export function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <HisaabProvider>
            <Routes>
              {/* Public Routes */}
              <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/signup" element={<SignupPage />} />
              </Route>

              {/* Authenticated Application Routes */}
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/squads" element={<SquadsPage />} />
                <Route path="/squads/:id" element={<SquadDetailsPage />} />
                <Route path="/expenses" element={<ExpensesPage />} />
                <Route path="/expenses/new" element={<AddExpensePage />} />
                <Route path="/settlements" element={<SettlementsPage />} />
                <Route path="/activity" element={<ActivityPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </HisaabProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}

export default App;
