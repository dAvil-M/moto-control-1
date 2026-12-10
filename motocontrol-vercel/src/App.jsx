import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Layout } from './components/Layout';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { MotorcyclesPage } from './pages/MotorcyclesPage';
import { MaintenancePage } from './pages/MaintenancePage';
import { MaintenanceHistoryPage } from './pages/MaintenanceHistoryPage';
import { ProfilePage } from './pages/ProfilePage';
import { AdminPage } from './pages/AdminPage';

const AppContent = () => {
  const { currentUser, activeTab } = useApp();

  if (!currentUser) {
    return (
      <Layout>
        <AuthPage />
      </Layout>
    );
  }

  const isAdmin = currentUser.rol === 'Administrador';

  return (
    <Layout>
      {isAdmin ? (
        activeTab === 'profile' ? <ProfilePage /> : <AdminPage />
      ) : (
        <>
          {activeTab === 'dashboard' && <DashboardPage />}
          {activeTab === 'motorcycles' && <MotorcyclesPage />}
          {activeTab === 'maintenance' && <MaintenancePage />}
          {activeTab === 'history' && <MaintenanceHistoryPage />}
          {activeTab === 'profile' && <ProfilePage />}
        </>
      )}
    </Layout>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
