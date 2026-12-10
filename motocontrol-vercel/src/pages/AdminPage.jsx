import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatFechaHora } from '../utils/alertEngine';
import { IconTransfer, IconPlus } from '../components/Icons';

export const AdminPage = () => {
  const {
    catalog,
    saveCatalogItem,
    alertParams,
    updateAlertThresholds,
    users,
    toggleUserStatus,
    motorcycles,
    transferMotorcycle,
    auditLogs,
    maintenances,
    isOffline,
  } = useApp();

  const [section, setSection] = useState('overview'); // 'overview' | 'catalog' | 'thresholds' | 'users' | 'audit'

  const [editingService, setEditingService] = useState(null);
  const [srvNombre, setSrvNombre] = useState('');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvKm, setSrvKm] = useState('');
  const [srvMeses, setSrvMeses] = useState('');
  const [catError, setCatError] = useState('');

  const [umbralKm, setUmbralKm] = useState(String(alertParams.umbralKm));
  const [umbralDias, setUmbralDias] = useState(String(alertParams.umbralDias));
  const [threshError, setThreshError] = useState('');

  const [motoTraspaso, setMotoTraspaso] = useState(
    motorcycles[0] ? String(motorcycles[0].idMotocicleta) : ''
  );
  const [nuevoPropietario, setNuevoPropietario] = useState('');
  const [transferError, setTransferError] = useState('');

  const [auditModulo, setAuditModulo] = useState('');
  const [auditUsuario, setAuditUsuario] = useState('');

  const handleEditService = (srv) => {
    setEditingService(srv);
    setSrvNombre(srv.nombreServicio);
    setSrvDesc(srv.descripcion);
    setSrvKm(srv.intervaloKm ? String(srv.intervaloKm) : '');
    setSrvMeses(srv.intervaloMeses ? String(srv.intervaloMeses) : '');
    setCatError('');
  };

  const handleSaveService = (e) => {
    e.preventDefault();
    setCatError('');
    const res = saveCatalogItem({
      idTipoMantenimiento: editingService?.idTipoMantenimiento || null,
      nombreServicio: srvNombre,
      descripcion: srvDesc,
      intervaloKm: srvKm,
      intervaloMeses: srvMeses,
      estado: editingService?.estado || 'Activo',
    });
    if (!res.ok) {
      setCatError(res.error);
    } else {
      setEditingService(null);
      setSrvNombre('');
      setSrvDesc('');
      setSrvKm('');
      setSrvMeses('');
    }
  };

  const handleSaveThresholds = (e) => {
    e.preventDefault();
    setThreshError('');
    const res = updateAlertThresholds(umbralKm, umbralDias);
    if (!res.ok) setThreshError(res.error);
  };

  const handleTransfer = (e) => {
    e.preventDefault();
    setTransferError('');
    const res = transferMotorcycle(motoTraspaso, nuevoPropietario);
    if (!res.ok) setTransferError(res.error);
  };

  const filteredAudits = useMemo(() => {
    return auditLogs.filter((log) => {
      const matchMod = auditModulo ? log.modulo === auditModulo : true;
      const matchUsr = auditUsuario
        ? log.usuarioNombre.toLowerCase().includes(auditUsuario.toLowerCase())
        : true;
      return matchMod && matchUsr;
    });
  }, [auditLogs, auditModulo, auditUsuario]);

  const propietariosActivos = users.filter(
    (u) => u.rol === 'Propietario' && u.estado === 'Activo'
  );

  // KPI del Dashboard Estadístico Global
  const kpis = useMemo(() => {
    const ahora = new Date();
    const usuariosActivos = users.filter((u) => u.estado === 'Activo').length;
    const motosActivas = motorcycles.filter((m) => m.estado === 'Activa').length;
    const mantenimientosMes = maintenances.filter((m) => {
      if (m.estado !== 'Completado' || !m.fechaRealizacion) return false;
      const f = new Date(m.fechaRealizacion);
      return f.getFullYear() === ahora.getFullYear() && f.getMonth() === ahora.getMonth();
    }).length;
    return {
      totalUsuarios: users.length,
      usuariosActivos,
      totalMotos: motorcycles.length,
      motosActivas,
      mantenimientosMes,
    };
  }, [users, motorcycles, maintenances]);

  const mantenimientosPorTipo = useMemo(
    () =>
      catalog
        .map((c) => ({
          nombre: c.nombreServicio,
          total: maintenances.filter(
            (m) =>
              m.estado === 'Completado' && m.idTipoMantenimiento === c.idTipoMantenimiento
          ).length,
        }))
        .sort((a, b) => b.total - a.total),
    [catalog, maintenances]
  );

  const maxPorTipo = Math.max(1, ...mantenimientosPorTipo.map((t) => t.total));
  const auditoriaReciente = auditLogs.slice(0, 8);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-[13px] font-medium text-[#86868B]">Consola de Gobierno</p>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5">
          Administración del Sistema
        </h1>
      </div>

      {/* Subnavegación estilo Apple Settings Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Dashboard Global' },
          { id: 'catalog', label: 'Catálogo Base' },
          { id: 'thresholds', label: 'Umbrales Globales' },
          { id: 'users', label: 'Usuarios y Traspasos' },
          { id: 'audit', label: 'Auditoría' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`h-10 px-4 rounded-full text-[13px] font-semibold transition ${
              section === tab.id
                ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] shadow-xs'
                : 'bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] text-[#6E6E73] dark:text-[#98989D]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 0. DASHBOARD ESTADÍSTICO GLOBAL */}
      {section === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#86868B]">
                Usuarios
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-[36px] font-bold tabular-nums leading-none text-[#0071E3] dark:text-[#0A84FF]">
                  {kpis.usuariosActivos}
                </span>
                <span className="text-[13px] text-[#86868B]">
                  activos / {kpis.totalUsuarios} total
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#86868B]">
                Motos Registradas
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-[36px] font-bold tabular-nums leading-none text-[#34C759]">
                  {kpis.motosActivas}
                </span>
                <span className="text-[13px] text-[#86868B]">
                  activas / {kpis.totalMotos} total
                </span>
              </div>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#86868B]">
                Mantenimientos del Mes
              </span>
              <div className="flex items-baseline gap-2 mt-2">
                <span className="text-[36px] font-bold tabular-nums leading-none text-[#FF9F0A]">
                  {kpis.mantenimientosMes}
                </span>
                <span className="text-[13px] text-[#86868B]">ejecutados</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
              <h3 className="font-bold text-[17px] mb-1">Mantenimientos por Tipo</h3>
              <p className="text-[12px] text-[#86868B] mb-5">
                Comparativo histórico de servicios ejecutados.
              </p>
              <div className="space-y-3.5">
                {mantenimientosPorTipo.map((t) => (
                  <div key={t.nombre}>
                    <div className="flex justify-between text-[12px] mb-1 gap-3">
                      <span className="font-medium truncate">{t.nombre}</span>
                      <span className="font-semibold tabular-nums text-[#86868B] shrink-0">
                        {t.total}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0A84FF] to-[#0071E3] transition-all duration-500"
                        style={{ width: `${(t.total / maxPorTipo) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
              <h3 className="font-bold text-[17px] mb-1">Auditoría en Tiempo Real</h3>
              <p className="text-[12px] text-[#86868B] mb-4">
                Últimas acciones críticas del sistema.
              </p>
              <div className="space-y-2.5">
                {auditoriaReciente.map((log) => (
                  <div
                    key={log.idAuditoria}
                    className="flex items-start justify-between gap-3 text-[12px] border-b border-black/[0.05] dark:border-white/[0.06] pb-2.5 last:border-0 last:pb-0"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold block truncate">{log.usuarioNombre}</span>
                      <span className="text-[#86868B] line-clamp-2">{log.descripcion}</span>
                    </div>
                    <span className="text-[10px] text-[#86868B] whitespace-nowrap font-mono shrink-0">
                      {formatFechaHora(log.fechaHora)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 1. CATÁLOGO DE SERVICIOS */}
      {section === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-3">
            {catalog.map((srv) => (
              <div
                key={srv.idTipoMantenimiento}
                className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[20px] p-5 shadow-apple flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-semibold text-[16px]">{srv.nombreServicio}</h3>
                  <p className="text-[13px] text-[#86868B] mt-0.5">{srv.descripcion}</p>
                  <div className="flex gap-3 mt-2 font-mono text-[12px] font-semibold text-[#0071E3] dark:text-[#0A84FF]">
                    {srv.intervaloKm && <span>Cada {srv.intervaloKm.toLocaleString('es-CO')} km</span>}
                    {srv.intervaloMeses && <span>Cada {srv.intervaloMeses} mes(es)</span>}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => handleEditService(srv)}
                  className="h-9 px-4 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-semibold shrink-0 disabled:opacity-40"
                >
                  Editar
                </button>
              </div>
            ))}
          </div>

          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple h-fit">
            <h3 className="font-bold text-[17px] mb-1">
              {editingService ? 'Editar Servicio' : 'Nuevo Servicio'}
            </h3>
            <p className="text-[12px] text-[#86868B] mb-4">
              Periodicidad obligatoria en km y/o meses.
            </p>

            {catError && (
              <div className="mb-3 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px]">
                {catError}
              </div>
            )}

            <form onSubmit={handleSaveService} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">Nombre *</label>
                <input
                  type="text"
                  required
                  value={srvNombre}
                  onChange={(e) => setSrvNombre(e.target.value)}
                  placeholder="Ej. Cambio líquido refrigerante"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Descripción
                </label>
                <input
                  type="text"
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                  placeholder="Alcance técnico del servicio"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    Intervalo Km
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={srvKm}
                    onChange={(e) => setSrvKm(e.target.value)}
                    placeholder="3000"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    Intervalo Meses
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={srvMeses}
                    onChange={(e) => setSrvMeses(e.target.value)}
                    placeholder="3"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px]"
                  />
                </div>
              </div>
              <div className="flex gap-2 pt-2">
                {editingService && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingService(null);
                      setSrvNombre('');
                      setSrvDesc('');
                      setSrvKm('');
                      setSrvMeses('');
                    }}
                    className="flex-1 h-10 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px] font-semibold"
                  >
                    Cancelar
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isOffline}
                  className="flex-1 h-10 rounded-[12px] bg-[#0071E3] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40"
                >
                  <IconPlus className="w-4 h-4" />
                  <span>{editingService ? 'Actualizar' : 'Agregar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. UMBRALES GLOBALES */}
      {section === 'thresholds' && (
        <div className="max-w-lg bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
          <h3 className="font-bold text-[18px] mb-1">Parámetros Globales de Alerta</h3>
          <p className="text-[13px] text-[#86868B] mb-5">
            Define cuándo un servicio pasa de <strong>Al Día</strong> a <strong>Próximo</strong>.
          </p>

          {threshError && (
            <div className="mb-3 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px]">
              {threshError}
            </div>
          )}

          <form onSubmit={handleSaveThresholds} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                Umbral de kilómetros (km) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={umbralKm}
                onChange={(e) => setUmbralKm(e.target.value)}
                className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[18px] font-bold"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                Umbral de días *
              </label>
              <input
                type="number"
                required
                min="1"
                value={umbralDias}
                onChange={(e) => setUmbralDias(e.target.value)}
                className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[18px] font-bold"
              />
            </div>
            <button
              type="submit"
              disabled={isOffline}
              className="w-full h-11 rounded-[14px] bg-[#0071E3] text-white font-semibold text-[14px] disabled:opacity-40"
            >
              Guardar Umbrales
            </button>
          </form>
        </div>
      )}

      {/* 3. USUARIOS Y TRASPASOS */}
      {section === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
            <h3 className="font-bold text-[17px] mb-4">Cuentas Registradas</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[14px]">
                <thead>
                  <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                    <th className="py-2.5 pr-3">Usuario</th>
                    <th className="py-2.5 pr-3">Rol</th>
                    <th className="py-2.5 pr-3">Estado</th>
                    <th className="py-2.5 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                  {users.map((u) => (
                    <tr key={u.idUsuario}>
                      <td className="py-3.5 pr-3">
                        <div className="flex items-center gap-2.5">
                          {u.foto ? (
                            <img
                              src={u.foto}
                              alt={`Foto de ${u.nombre}`}
                              className="w-8 h-8 rounded-full object-cover shrink-0 border border-black/[0.06] dark:border-white/[0.08]"
                            />
                          ) : (
                            <span className="w-8 h-8 rounded-full bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center text-[12px] font-bold shrink-0">
                              {u.nombre?.charAt(0) || '?'}
                            </span>
                          )}
                          <div>
                            <span className="font-semibold block">{u.nombre}</span>
                            <span className="text-[12px] text-[#86868B]">{u.correo}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 pr-3 text-[13px]">{u.rol}</td>
                      <td className="py-3.5 pr-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            u.estado === 'Activo'
                              ? 'bg-[#34C759]/12 text-[#1E7E34] dark:text-[#30D158]'
                              : 'bg-[#FF3B30]/12 text-[#FF3B30]'
                          }`}
                        >
                          {u.estado}
                        </span>
                      </td>
                      <td className="py-3.5 text-right">
                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => toggleUserStatus(u.idUsuario)}
                          className="h-8 px-3.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-semibold hover:bg-[#E8E8ED] disabled:opacity-40"
                        >
                          {u.estado === 'Activo' ? 'Desactivar' : 'Reactivar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple h-fit">
            <div className="flex items-center gap-2 mb-1">
              <IconTransfer className="w-5 h-5 text-[#0071E3]" />
              <h3 className="font-bold text-[17px]">Traspaso Vehicular</h3>
            </div>
            <p className="text-[12px] text-[#86868B] mb-4 leading-relaxed">
              Reasigna la placa conservando el historial técnico y ocultando costos anteriores.
            </p>

            {transferError && (
              <div className="mb-3 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px]">
                {transferError}
              </div>
            )}

            <form onSubmit={handleTransfer} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Motocicleta (Placa)
                </label>
                <select
                  required
                  value={motoTraspaso}
                  onChange={(e) => setMotoTraspaso(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px]"
                >
                  {motorcycles.map((m) => {
                    const dueno = users.find((u) => u.idUsuario === m.idUsuario);
                    return (
                      <option key={m.idMotocicleta} value={m.idMotocicleta}>
                        {m.placa} ({m.marca}) · Actual: {dueno?.nombre}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Nuevo Propietario
                </label>
                <select
                  required
                  value={nuevoPropietario}
                  onChange={(e) => setNuevoPropietario(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[13px]"
                >
                  <option value="">Seleccionar propietario...</option>
                  {propietariosActivos.map((u) => (
                    <option key={u.idUsuario} value={u.idUsuario}>
                      {u.nombre} ({u.correo})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="submit"
                disabled={isOffline}
                className="w-full h-11 rounded-[14px] bg-[#0071E3] text-white font-semibold text-[13px] disabled:opacity-40"
              >
                Ejecutar Traspaso
              </button>
            </form>
          </div>
        </div>
      )}

      {/* 4. AUDITORÍA */}
      {section === 'audit' && (
        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <h3 className="font-bold text-[17px]">Bitácora de Auditoría</h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                value={auditUsuario}
                onChange={(e) => setAuditUsuario(e.target.value)}
                placeholder="Buscar usuario..."
                className="h-9 px-3.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] outline-none"
              />
              <select
                value={auditModulo}
                onChange={(e) => setAuditModulo(e.target.value)}
                className="h-9 px-3.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] outline-none"
              >
                <option value="">Todos los módulos</option>
                <option value="Autenticación">Autenticación</option>
                <option value="Motocicletas">Motocicletas</option>
                <option value="Mantenimientos">Mantenimientos</option>
                <option value="Catálogo">Catálogo</option>
                <option value="Parámetros">Parámetros</option>
                <option value="Usuarios">Usuarios</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                  <th className="py-2.5 pr-3">Fecha y Hora</th>
                  <th className="py-2.5 pr-3">Usuario</th>
                  <th className="py-2.5 pr-3">Módulo</th>
                  <th className="py-2.5">Detalle</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {filteredAudits.map((log) => (
                  <tr key={log.idAuditoria}>
                    <td className="py-3 pr-3 whitespace-nowrap font-mono text-[12px] text-[#86868B]">
                      {formatFechaHora(log.fechaHora)}
                    </td>
                    <td className="py-3 pr-3 font-semibold">{log.usuarioNombre}</td>
                    <td className="py-3 pr-3">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[11px] font-medium">
                        {log.modulo}
                      </span>
                    </td>
                    <td className="py-3 text-[#6E6E73] dark:text-[#98989D]">{log.descripcion}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
