import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { formatCOP, formatFecha } from '../utils/alertEngine';
import { obtenerFechaHoyLocal, esFechaHoy } from '../utils/dateHelper';
import { IconPlus, IconLock, IconWrench } from '../components/Icons';

export const MaintenancePage = () => {
  const {
    currentUser,
    userMotorcycles,
    activeMoto,
    setSelectedMotoId,
    catalog,
    maintenances,
    scheduleMaintenance,
    completeMaintenance,
    setActiveTab,
    isOffline,
  } = useApp();

  const fechaHoy = obtenerFechaHoyLocal();

  const [historyFilter, setHistoryFilter] = useState('ALL'); // 'ALL' | 'Pendiente' | 'Completado'
  const [modalType, setModalType] = useState(null); // 'schedule' | 'direct'
  const [error, setError] = useState('');

  const [idTipoMantenimiento, setIdTipoMantenimiento] = useState('');
  const [fechaProgramada, setFechaProgramada] = useState('');
  const [kilometrajeMeta, setKilometrajeMeta] = useState('');
  const [costo, setCosto] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [repuestos, setRepuestos] = useState([]);

  const activeCatalog = useMemo(
    () => catalog.filter((c) => c.estado === 'Activo'),
    [catalog]
  );

  const motoHistory = useMemo(() => {
    if (!activeMoto) return [];
    return maintenances
      .filter((m) => m.idMotocicleta === activeMoto.idMotocicleta)
      .filter((m) => (historyFilter === 'ALL' ? true : m.estado === historyFilter))
      .sort((a, b) => {
        const dateA = new Date(a.fechaRealizacion || a.fechaProgramada || a.fechaCreacion);
        const dateB = new Date(b.fechaRealizacion || b.fechaProgramada || b.fechaCreacion);
        return dateB - dateA;
      });
  }, [maintenances, activeMoto, historyFilter]);

  // Suma de costos SOLO de los servicios registrados por el propietario actual (BR-12)
  const totalInvertidoPropietario = useMemo(() => {
    if (!activeMoto) return 0;
    return maintenances
      .filter((m) => m.idMotocicleta === activeMoto.idMotocicleta)
      .reduce((sum, item) => {
        if (
          item.estado === 'Completado' &&
          item.idUsuarioRegistro === currentUser.idUsuario &&
          item.costo
        ) {
          return sum + Number(item.costo);
        }
        return sum;
      }, 0);
  }, [maintenances, activeMoto, currentUser]);

  const totalRepuestos = repuestos.reduce(
    (sum, r) => sum + (Number(r.cantidad) || 0) * (Number(r.costo) || 0),
    0
  );
  const tieneRepuestos = repuestos.some(
    (r) => String(r.nombre).trim() && Number(r.cantidad) > 0
  );

  const agregarRepuesto = () =>
    setRepuestos((prev) => [...prev, { nombre: '', cantidad: 1, costo: '' }]);
  const actualizarRepuesto = (index, campo, valor) =>
    setRepuestos((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [campo]: valor } : r))
    );
  const eliminarRepuesto = (index) =>
    setRepuestos((prev) => prev.filter((_, i) => i !== index));

  const openModal = (type) => {
    const firstSrv = activeCatalog[0];
    setIdTipoMantenimiento(firstSrv ? String(firstSrv.idTipoMantenimiento) : '');
    if (firstSrv && activeMoto) {
      setKilometrajeMeta(
        firstSrv.intervaloKm
          ? String(activeMoto.kilometrajeActual + firstSrv.intervaloKm)
          : String(activeMoto.kilometrajeActual)
      );
    } else {
      setKilometrajeMeta('');
    }
    setFechaProgramada(fechaHoy);
    setCosto('');
    setObservaciones('');
    setRepuestos([]);
    setError('');
    setModalType(type);
  };

  const handleSelectServiceChange = (newId) => {
    setIdTipoMantenimiento(newId);
    const srv = activeCatalog.find((c) => c.idTipoMantenimiento === Number(newId));
    if (srv && activeMoto && modalType === 'schedule' && srv.intervaloKm) {
      setKilometrajeMeta(String(activeMoto.kilometrajeActual + srv.intervaloKm));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    if (!activeMoto) return;

    if (modalType === 'schedule') {
      const fechaProg = fechaProgramada || fechaHoy;
      if (fechaProg < fechaHoy) {
        setError(`La fecha estimada no puede ser anterior a hoy (${fechaHoy}).`);
        return;
      }
      const res = scheduleMaintenance({
        idMotocicleta: activeMoto.idMotocicleta,
        idTipoMantenimiento,
        fechaProgramada: fechaProg,
        kilometrajeMeta,
        observaciones,
      });
      if (!res.ok) setError(res.error);
      else setModalType(null);
    } else {
      if (!esFechaHoy(fechaProgramada || fechaHoy)) {
        setError(`Solo se permite registrar servicios realizados hoy (${fechaHoy}).`);
        return;
      }
      const res = completeMaintenance({
        idMotocicleta: activeMoto.idMotocicleta,
        idTipoMantenimiento,
        fechaRealizacion: fechaHoy,
        kilometrajeRealizacion: kilometrajeMeta,
        costo,
        observaciones,
        repuestos,
      });
      if (!res.ok) setError(res.error);
      else {
        setModalType(null);
        setActiveTab('history');
      }
    }
  };

  if (!activeMoto) {
    return (
      <div className="p-8 text-center text-[14px] text-[#86868B]">
        Registra o selecciona una motocicleta para gestionar su agenda de mantenimientos.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#86868B]">Hoja de Vida y Servicios</p>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5">
            Agenda e Historial
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeMoto.idMotocicleta}
            onChange={(e) => setSelectedMotoId(Number(e.target.value))}
            className="h-10 px-4 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] font-semibold text-[13px] outline-none"
          >
            {userMotorcycles.map((m) => (
              <option key={m.idMotocicleta} value={m.idMotocicleta}>
                {m.placa} · {m.marca} {m.modelo}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={isOffline}
            onClick={() => openModal('schedule')}
            className="h-10 px-4 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[13px] inline-flex items-center gap-1.5 transition disabled:opacity-40"
          >
            <IconPlus className="w-4 h-4" />
            <span>Programar</span>
          </button>

          <button
            type="button"
            disabled={isOffline}
            onClick={() => openModal('direct')}
            className="h-10 px-4 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] font-semibold text-[13px] hover:border-[#0071E3] transition disabled:opacity-40"
          >
            Registrar Realizado
          </button>
        </div>
      </div>

      {/* Tarjeta Resumen de Inversión (BR-12) */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[#86868B] block">
            Tu inversión acumulada en {activeMoto.placa}
          </span>
          <span className="text-[30px] font-bold tabular-nums text-[#0071E3] dark:text-[#0A84FF] mt-1 block leading-none">
            {formatCOP(totalInvertidoPropietario)}
          </span>
        </div>
        <p className="text-[12px] text-[#86868B] max-w-md leading-relaxed">
          En motocicletas recibidas por traspaso conservas la trazabilidad técnica completa, mientras los costos de propietarios anteriores permanecen privados.
        </p>
      </div>

      {/* Filtro Segmented Control */}
      <div className="inline-flex p-1 bg-[#E8E8ED]/80 dark:bg-[#2C2C2E] rounded-full">
        {[
          { id: 'ALL', label: 'Todos' },
          { id: 'Pendiente', label: 'Pendientes' },
          { id: 'Completado', label: 'Completados' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setHistoryFilter(tab.id)}
            className={`px-4 py-1.5 rounded-full text-[13px] font-semibold transition ${
              historyFilter === tab.id
                ? 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white shadow-xs'
                : 'text-[#86868B]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Lista Cronológica */}
      <div className="space-y-3">
        {motoHistory.length === 0 ? (
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[22px] p-8 text-center text-[14px] text-[#86868B]">
            No hay registros en esta vista para {activeMoto.placa}.
          </div>
        ) : (
          motoHistory.map((item) => {
            const tipo = catalog.find((c) => c.idTipoMantenimiento === item.idTipoMantenimiento);
            const esDuenoAnterior = item.idUsuarioRegistro !== currentUser.idUsuario;
            const esCompletado = item.estado === 'Completado';

            return (
              <div
                key={item.idMantenimiento}
                className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[20px] p-5 shadow-apple flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="w-8 h-8 rounded-[10px] bg-[#F5F5F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#0071E3]">
                      <IconWrench className="w-4 h-4" />
                    </div>
                    <h3 className="font-semibold text-[16px]">
                      {tipo?.nombreServicio || 'Servicio de mantenimiento'}
                    </h3>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        esCompletado
                          ? 'bg-[#34C759]/12 text-[#1E7E34] dark:text-[#30D158]'
                          : 'bg-[#FF9F0A]/15 text-[#B25E00] dark:text-[#FF9F0A]'
                      }`}
                    >
                      {item.estado}
                    </span>
                    {esDuenoAnterior && (
                      <span className="px-2.5 py-0.5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[11px] font-medium text-[#86868B] inline-flex items-center gap-1">
                        <IconLock className="w-3 h-3" />
                        Dueño anterior
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-[12px] text-[#86868B] tabular-nums pl-10">
                    {esCompletado ? (
                      <>
                        <span>Realizado: {formatFecha(item.fechaRealizacion)}</span>
                        <span>Odómetro: {item.kilometrajeRealizacion?.toLocaleString('es-CO')} km</span>
                      </>
                    ) : (
                      <>
                        {item.fechaProgramada && (
                          <span>Programado: {formatFecha(item.fechaProgramada)}</span>
                        )}
                        {item.kilometrajeMeta && (
                          <span>Meta: {item.kilometrajeMeta.toLocaleString('es-CO')} km</span>
                        )}
                      </>
                    )}
                  </div>

                  {item.observaciones && (
                    <p className="text-[12px] text-[#6E6E73] dark:text-[#98989D] pl-10">
                      {item.observaciones}
                    </p>
                  )}

                  {item.repuestos && item.repuestos.length > 0 && (
                    <p className="text-[12px] text-[#86868B] pl-10">
                      <span className="font-semibold">Repuestos:</span>{' '}
                      {item.repuestos
                        .map((r) => `${r.nombre} (x${r.cantidad})`)
                        .join(' · ')}
                    </p>
                  )}
                </div>

                {/* Columna de Costo con Regla BR-12 */}
                <div className="sm:text-right shrink-0 pl-10 sm:pl-0">
                  <span className="text-[11px] text-[#86868B] block">Costo</span>
                  {esDuenoAnterior ? (
                    <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#86868B]">
                      <IconLock className="w-3.5 h-3.5" />
                      Privado
                    </span>
                  ) : esCompletado ? (
                    <span className="font-bold text-[16px] tabular-nums">
                      {formatCOP(item.costo)}
                    </span>
                  ) : (
                    <span className="text-[12px] text-[#86868B]">Pendiente</span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* MODAL PROGRAMAR O REGISTRAR REALIZADO */}
      {modalType && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] max-w-md w-full p-6 shadow-apple-lg">
            <h3 className="text-[19px] font-bold tracking-tight mb-1">
              {modalType === 'schedule'
                ? 'Agendar Mantenimiento'
                : 'Registrar Servicio Realizado Hoy'}
            </h3>
            <p className="text-[13px] text-[#86868B] mb-4">
              {activeMoto.placa} · Odómetro actual:{' '}
              <span className="font-semibold tabular-nums">
                {activeMoto.kilometrajeActual.toLocaleString('es-CO')} km
              </span>
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Tipo de servicio *
                </label>
                <select
                  required
                  value={idTipoMantenimiento}
                  onChange={(e) => handleSelectServiceChange(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none"
                >
                  {activeCatalog.map((c) => (
                    <option key={c.idTipoMantenimiento} value={c.idTipoMantenimiento}>
                      {c.nombreServicio} ({c.intervaloKm ? `${c.intervaloKm} km` : ''}{' '}
                      {c.intervaloMeses ? `/ ${c.intervaloMeses} meses` : ''})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    {modalType === 'schedule' ? 'Kilometraje meta' : 'Kilometraje realizado *'}
                  </label>
                  <input
                    type="number"
                    required={modalType === 'direct'}
                    value={kilometrajeMeta}
                    onChange={(e) => setKilometrajeMeta(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px]"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    {modalType === 'schedule'
                      ? 'Fecha estimada'
                      : 'Fecha de realización (Hoy) *'}
                  </label>
                  <input
                    type="date"
                    required={modalType === 'direct'}
                    value={fechaProgramada}
                    min={fechaHoy}
                    max={modalType === 'direct' ? fechaHoy : undefined}
                    onChange={(e) => {
                      const valor = e.target.value;
                      if (modalType === 'direct' && !esFechaHoy(valor)) {
                        setError(`Solo se permite la fecha del día actual (${fechaHoy}).`);
                        setFechaProgramada(fechaHoy);
                        return;
                      }
                      setError('');
                      setFechaProgramada(valor);
                    }}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px]"
                  />
                  <span className="text-[11px] text-[#86868B] mt-1 block">
                    {modalType === 'schedule'
                      ? `No se permiten fechas anteriores a hoy (${fechaHoy}).`
                      : `Bloqueada al día actual (${fechaHoy}).`}
                  </span>
                </div>
              </div>

              {modalType === 'direct' && (
                <>
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                      Costo total (COP)
                    </label>
                    <input
                      type="number"
                      required={!tieneRepuestos}
                      min={tieneRepuestos ? undefined : 1}
                      value={costo}
                      onChange={(e) => setCosto(e.target.value)}
                      placeholder="Ej. 85000"
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px]"
                    />
                    {tieneRepuestos && (
                      <span className="text-[11px] text-[#86868B] mt-1 block">
                        Si lo dejas vacío se usará el subtotal de repuestos ({formatCOP(totalRepuestos)}).
                      </span>
                    )}
                  </div>

                  {/* Sección dinámica de repuestos (RF-12) */}
                  <div className="rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="text-[12px] font-medium text-[#86868B]">
                        Repuestos utilizados
                      </label>
                      <button
                        type="button"
                        onClick={agregarRepuesto}
                        className="text-[12px] font-semibold text-[#0071E3] dark:text-[#0A84FF] inline-flex items-center gap-1"
                      >
                        <IconPlus className="w-3.5 h-3.5" />
                        Agregar
                      </button>
                    </div>

                    {repuestos.length === 0 ? (
                      <p className="text-[11px] text-[#86868B]">
                        Opcional: agrega repuestos con cantidad y costo unitario.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {repuestos.map((r, idx) => (
                          <div key={idx} className="grid grid-cols-12 gap-1.5 items-center">
                            <input
                              type="text"
                              placeholder="Nombre del repuesto"
                              value={r.nombre}
                              onChange={(e) => actualizarRepuesto(idx, 'nombre', e.target.value)}
                              className="col-span-5 h-9 px-2.5 rounded-[10px] bg-white dark:bg-[#1C1C1E] text-[12px] outline-none"
                            />
                            <input
                              type="number"
                              min="1"
                              placeholder="Cant."
                              value={r.cantidad}
                              onChange={(e) => actualizarRepuesto(idx, 'cantidad', e.target.value)}
                              className="col-span-2 h-9 px-2 rounded-[10px] bg-white dark:bg-[#1C1C1E] font-mono text-[12px] outline-none"
                            />
                            <input
                              type="number"
                              min="0"
                              placeholder="Costo unit."
                              value={r.costo}
                              onChange={(e) => actualizarRepuesto(idx, 'costo', e.target.value)}
                              className="col-span-3 h-9 px-2 rounded-[10px] bg-white dark:bg-[#1C1C1E] font-mono text-[12px] outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => eliminarRepuesto(idx)}
                              className="col-span-2 h-9 rounded-[10px] bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-semibold"
                            >
                              Quitar
                            </button>
                          </div>
                        ))}
                        <div className="text-right text-[12px] font-semibold tabular-nums">
                          Subtotal repuestos: {formatCOP(totalRepuestos)}
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Observaciones
                </label>
                <input
                  type="text"
                  value={observaciones}
                  onChange={(e) => setObservaciones(e.target.value)}
                  placeholder="Detalles técnicos opcionales..."
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalType(null)}
                  className="flex-1 h-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-semibold text-[14px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-[14px] bg-[#0071E3] text-white font-semibold text-[14px]"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
