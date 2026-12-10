import React from 'react';
import { useApp } from '../context/AppContext';
import {
  IconMoto,
  IconDashboard,
  IconWrench,
  IconHistory,
  IconUser,
  IconShield,
  IconSun,
  IconMoon,
  IconWifiOff,
  IconLogout,
} from './Icons';
import { formatFechaHora } from '../utils/alertEngine';

export const Layout = ({ children }) => {
  const {
    currentUser,
    activeTab,
    setActiveTab,
    darkMode,
    setDarkMode,
    textScale,
    setTextScale,
    isOffline,
    setIsOffline,
    lastSyncAt,
    logout,
    toast,
  } = useApp();

  const isAdmin = currentUser?.rol === 'Administrador';

  const pasosTexto = [1, 1.1, 1.2, 1.3];
  const cicloTexto = () => {
    const idx = pasosTexto.indexOf(textScale);
    setTextScale(pasosTexto[(idx + 1) % pasosTexto.length]);
  };

  const navItems = isAdmin
    ? [
        { id: 'admin', label: 'Administración', icon: IconShield },
        { id: 'profile', label: 'Perfil', icon: IconUser },
      ]
    : [
        { id: 'dashboard', label: 'Resumen', icon: IconDashboard },
        { id: 'motorcycles', label: 'Garaje', icon: IconMoto },
        { id: 'maintenance', label: 'Agenda', icon: IconWrench },
        { id: 'history', label: 'Historial', icon: IconHistory },
        { id: 'profile', label: 'Perfil', icon: IconUser },
      ];

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] dark:bg-[#000000] dark:text-[#F5F5F7] flex flex-col">
      {/* Header Frosted Glass estilo Apple */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-[#1C1C1E]/80 backdrop-blur-xl border-b border-black/[0.06] dark:border-white/[0.08]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          {/* Logo MotoControl */}
          <button
            type="button"
            onClick={() => currentUser && setActiveTab(isAdmin ? 'admin' : 'dashboard')}
            className="flex items-center gap-2.5 text-left group focus:outline-none"
          >
            <img
              src="/brand/logo.png"
              alt="MotoControl"
              className="h-6 w-auto group-hover:scale-[1.03] transition-transform dark:hidden"
            />
            <img
              src="/brand/logo-dark.png"
              alt="MotoControl"
              className="h-6 w-auto group-hover:scale-[1.03] transition-transform hidden dark:block"
            />
            <span className="hidden sm:block text-[11px] text-[#86868B] font-medium border-l border-black/[0.1] dark:border-white/[0.12] pl-2.5 leading-tight">
              Mantenimiento
              <br />
              Preventivo
            </span>
          </button>

          {/* Navegación Central tipo Apple Segmented Pill (Escritorio) */}
          {currentUser && (
            <nav className="hidden md:flex items-center bg-[#E8E8ED]/80 dark:bg-[#2C2C2E]/90 p-1 rounded-full">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-[13px] font-medium transition-all duration-200 ${
                      active
                        ? 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white shadow-sm'
                        : 'text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-white'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          )}

          {/* Controles Rápidos de Entorno y Apariencia */}
          <div className="flex items-center gap-2">
            {/* Toggle Offline PWA */}
            <button
              type="button"
              onClick={() => setIsOffline(!isOffline)}
              className={`h-8 px-2.5 rounded-full text-[11px] font-medium inline-flex items-center gap-1.5 transition border ${
                isOffline
                  ? 'bg-[#FF9F0A]/15 border-[#FF9F0A]/40 text-[#B25E00] dark:text-[#FF9F0A]'
                  : 'bg-white/70 dark:bg-[#2C2C2E]/80 border-black/[0.06] dark:border-white/[0.08] text-[#6E6E73] dark:text-[#98989D]'
              }`}
              title="Simular modo sin conexión PWA"
            >
              <IconWifiOff className={`w-3.5 h-3.5 ${isOffline ? 'animate-offline' : ''}`} />
              <span className="hidden lg:inline">{isOffline ? 'Offline' : 'Online'}</span>
            </button>

            {/* Control de tamaño de letra (accesibilidad) */}
            <button
              type="button"
              onClick={cicloTexto}
              className="h-8 px-2.5 rounded-full bg-white/70 dark:bg-[#2C2C2E]/80 border border-black/[0.06] dark:border-white/[0.08] text-[12px] font-bold text-[#1D1D1F] dark:text-[#F5F5F7] hover:scale-105 transition"
              title={`Tamaño de letra: ${Math.round(textScale * 100)}% (toca para cambiar)`}
            >
              Aa
            </button>

            {/* Toggle Tema Claro / Oscuro */}
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              className="w-8 h-8 rounded-full bg-white/70 dark:bg-[#2C2C2E]/80 border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#1D1D1F] dark:text-[#F5F5F7] hover:scale-105 transition"
              title={darkMode ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {darkMode ? (
                <IconSun className="w-4 h-4 text-[#FF9F0A]" />
              ) : (
                <IconMoon className="w-4 h-4 text-[#6E6E73]" />
              )}
            </button>

            {currentUser && (
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className="w-8 h-8 rounded-full overflow-hidden bg-gradient-to-b from-[#0A84FF] to-[#0071E3] text-white flex items-center justify-center text-[12px] font-bold border border-black/[0.06] dark:border-white/[0.12] hover:scale-105 transition shrink-0"
                title="Mi perfil"
              >
                {currentUser.foto ? (
                  <img
                    src={currentUser.foto}
                    alt="Foto de perfil"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  currentUser.nombre?.charAt(0) || '?'
                )}
              </button>
            )}

            {currentUser && (
              <button
                type="button"
                onClick={logout}
                className="w-8 h-8 rounded-full bg-[#FF3B30]/10 text-[#FF3B30] flex items-center justify-center hover:bg-[#FF3B30] hover:text-white transition"
                title="Cerrar sesión"
              >
                <IconLogout className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Banner Offline PWA */}
      {isOffline && (
        <div className="bg-[#FF9F0A]/15 border-b border-[#FF9F0A]/30 px-4 py-2 text-xs font-medium text-center text-[#8A4800] dark:text-[#FF9F0A] flex items-center justify-center gap-2">
          <IconWifiOff className="w-3.5 h-3.5 shrink-0 animate-offline" />
          <span>
            Modo sin conexión (Solo lectura) • Sincronizado: {formatFechaHora(lastSyncAt)}
          </span>
        </div>
      )}

      {/* Notificación Flotante estilo Dynamic Island / Apple Banner */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md pointer-events-none">
          <div
            className={`px-4 py-3 rounded-2xl shadow-apple-lg backdrop-blur-xl border text-[13px] font-medium flex items-center gap-3 ${
              toast.type === 'error'
                ? 'bg-[#FF3B30]/95 text-white border-[#FF3B30]'
                : toast.type === 'warning'
                ? 'bg-[#FF9F0A]/95 text-black border-[#FF9F0A]'
                : 'bg-[#1D1D1F]/90 dark:bg-[#2C2C2E]/95 text-white border-white/10'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-current shrink-0" />
            <span className="flex-1">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Contenedor Principal */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-6 pb-28 md:pb-12">
        {children}
      </main>

      {/* Tab Bar Flotante Inferior en Móviles (iOS Style) */}
      {currentUser && (
        <nav className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/85 dark:bg-[#1C1C1E]/85 backdrop-blur-xl border-t border-black/[0.06] dark:border-white/[0.08] pb-safe">
          <div className="flex justify-around items-center h-16 px-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`flex-1 flex flex-col items-center justify-center gap-1 py-1 text-[11px] font-medium transition ${
                    active
                      ? 'text-[#0071E3] dark:text-[#0A84FF]'
                      : 'text-[#86868B]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
};
