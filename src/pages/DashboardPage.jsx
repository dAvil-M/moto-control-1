import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import {
  calcularUsoDiarioPromedio,
  evaluarEstadoMantenimiento,
  formatFecha,
  formatCOP,
} from '../utils/alertEngine';
import {
  IconMoto,
  IconGauge,
  IconAlert,
  IconCheck,
  IconPlus,
  IconWrench,
} from '../components/Icons';

export const DashboardPage = () => {
  const {
    currentUser,
    userMotorcycles,
    activeMoto,
    setSelectedMotoId,
    odometerReadings,
    maintenances,
    catalog,
    alertParams,
    updateOdometer,
    completeMaintenance,
    marcarAlertaLeida,
    posponerAlerta,
    setActiveTab,
    isOffline,
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('ALL'); // 'ALL' | 'Vencido' | 'Próximo' | 'Al Día'

  // Modal Actualizar Kilometraje (CU-06)
  const [showOdoModal, setShowOdoModal] = useState(false);
  const [newOdoValue, setNewOdoValue] = useState('');
  const [odoError, setOdoError] = useState('');

  // Modal Completar Servicio (CU-04)
  const [completingItem, setCompletingItem] = useState(null);
  const [compCosto, setCompCosto] = useState('');
  const [compKm, setCompKm] = useState('');
  const [compObs, setCompObs] = useState('');
  const [compError, setCompError] = useState('');
  const [compRepuestos, setCompRepuestos] = useState([]);

  const totalRepuestos = compRepuestos.reduce(
    (sum, r) => sum + (Number(r.cantidad) || 0) * (Number(r.costo) || 0),
    0
  );
  const tieneRepuestos = compRepuestos.some(
    (r) => String(r.nombre).trim() && Number(r.cantidad) > 0
  );
  const agregarRepuesto = () =>
    setCompRepuestos((prev) => [...prev, { nombre: '', cantidad: 1, costo: '' }]);
  const actualizarRepuesto = (index, campo, valor) =>
    setCompRepuestos((prev) =>
      prev.map((r, i) => (i === index ? { ...r, [campo]: valor } : r))
    );
  const eliminarRepuesto = (index) =>
    setCompRepuestos((prev) => prev.filter((_, i) => i !== index));

  const motoReadings = useMemo(() => {
    if (!activeMoto) return [];
    return odometerReadings.filter((l) => l.idMotocicleta === activeMoto.idMotocicleta);
  }, [odometerReadings, activeMoto]);

  const usoDiarioPromedio = useMemo(
    () => calcularUsoDiarioPromedio(motoReadings),
    [motoReadings]
  );

  const evaluatedAlerts = useMemo(() => {
    if (!activeMoto) return [];
    const pendientes = maintenances.filter(
      (m) => m.idMotocicleta === activeMoto.idMotocicleta && m.estado === 'Pendiente'
    );

    const ordenPrioridad = { Vencido: 1, Próximo: 2, 'Al Día': 3 };

    return pendientes
      .map((m) => {
        const tipo = catalog.find((c) => c.idTipoMantenimiento === m.idTipoMantenimiento);
        const evaluacion = evaluarEstadoMantenimiento({
          mantenimiento: m,
          moto: activeMoto,
          tipoServicio: tipo,
          parametros: alertParams,
          usoDiarioPromedio,
        });
        return { ...m, tipo, evaluacion };
      })
      .sort(
        (a, b) =>
          ordenPrioridad[a.evaluacion.estadoAlerta] -
          ordenPrioridad[b.evaluacion.estadoAlerta]
      );
  }, [activeMoto, maintenances, catalog, alertParams, usoDiarioPromedio]);

  const filteredAlerts = useMemo(() => {
    if (statusFilter === 'ALL') return evaluatedAlerts;
    return evaluatedAlerts.filter((a) => a.evaluacion.estadoAlerta === statusFilter);
  }, [evaluatedAlerts, statusFilter]);

  const contadores = useMemo(() => {
    return evaluatedAlerts.reduce(
      (acc, item) => {
        if (item.evaluacion.estadoAlerta === 'Vencido') acc.vencidos += 1;
        else if (item.evaluacion.estadoAlerta === 'Próximo') acc.proximos += 1;
        else acc.alDia += 1;
        return acc;
      },
      { vencidos: 0, proximos: 0, alDia: 0 }
    );
  }, [evaluatedAlerts]);

  if (userMotorcycles.length === 0) {
    return (
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-10 text-center max-w-lg mx-auto mt-8 shadow-apple">
        <div className="w-16 h-16 rounded-[18px] bg-[#0071E3]/10 text-[#0071E3] mx-auto flex items-center justify-center mb-4">
          <IconMoto className="w-8 h-8" />
        </div>
        <h2 className="text-[22px] font-bold tracking-tight mb-2">Tu garaje está vacío</h2>
        <p className="text-[14px] text-[#86868B] mb-6">
          Registra tu motocicleta en menos de dos minutos para activar el monitoreo inteligente de kilometraje y alertas.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('motorcycles')}
          className="h-11 px-6 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[14px] inline-flex items-center gap-2 transition"
        >
          <IconPlus className="w-4 h-4" />
          <span>Agregar motocicleta</span>
        </button>
      </div>
    );
  }

  const handleOpenOdo = () => {
    setNewOdoValue(String(activeMoto.kilometrajeActual));
    setOdoError('');
    setShowOdoModal(true);
  };

  const handleSubmitOdo = (e) => {
    e.preventDefault();
    const res = updateOdometer(activeMoto.idMotocicleta, newOdoValue);
    if (!res.ok) setOdoError(res.error);
    else setShowOdoModal(false);
  };

  const handleOpenComplete = (alertItem) => {
    setCompletingItem(alertItem);
    setCompCosto('');
    setCompKm(String(activeMoto.kilometrajeActual));
    setCompObs(alertItem.observaciones || '');
    setCompRepuestos([]);
    setCompError('');
  };

  const handleSubmitComplete = (e) => {
    e.preventDefault();
    const res = completeMaintenance({
      idMantenimiento: completingItem.idMantenimiento,
      idMotocicleta: activeMoto.idMotocicleta,
      idTipoMantenimiento: completingItem.idTipoMantenimiento,
      kilometrajeRealizacion: compKm,
      costo: compCosto,
      observaciones: compObs,
      repuestos: compRepuestos,
    });
    if (!res.ok) setCompError(res.error);
    else setCompletingItem(null);
  };

  return (
    <div className="space-y-6">
      {/* Saludo Ejecutivo + Selector Rápido de Vehículos */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#86868B]">
            Hola, {currentUser?.nombre?.split(' ')[0]} · Umbrales {alertParams.umbralKm} km / {alertParams.umbralDias} días
          </p>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5">
            Estado de Mantenimiento
          </h1>
        </div>

        {/* Selector de Motocicleta estilo Apple Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {userMotorcycles.map((m) => {
            const active = activeMoto?.idMotocicleta === m.idMotocicleta;
            return (
              <button
                key={m.idMotocicleta}
                type="button"
                onClick={() => {
                  setSelectedMotoId(m.idMotocicleta);
                  setStatusFilter('ALL');
                }}
                className={`h-10 px-4 rounded-full text-[13px] font-semibold whitespace-nowrap transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-[#1D1D1F] dark:bg-white text-white dark:text-[#1D1D1F] shadow-sm'
                    : 'bg-white dark:bg-[#1C1C1E] text-[#6E6E73] dark:text-[#98989D] border border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]'
                }`}
              >
                <span className="font-mono text-[11px] opacity-80">{m.placa}</span>
                <span>{m.marca} {m.modelo.split(' ')[0]}</span>
              </button>
            );
          })}
          <button
            type="button"
            disabled={isOffline}
            onClick={() => setActiveTab('motorcycles')}
            className="h-10 w-10 rounded-full bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center text-[#0071E3] hover:scale-105 transition shrink-0 disabled:opacity-40"
            title="Agregar o gestionar motocicletas"
          >
            <IconPlus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Hero Telemetry Card estilo Apple Health / Wallet */}
      {activeMoto && (
        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 sm:p-7 shadow-apple">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-4">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="px-3 py-1 rounded-lg bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] font-mono font-bold text-[13px] tracking-widest">
                  {activeMoto.placa}
                </span>
                <div>
                  <h2 className="text-[19px] font-semibold tracking-tight leading-snug">
                    {activeMoto.marca} {activeMoto.modelo}
                  </h2>
                  <p className="text-[12px] text-[#86868B]">
                    Modelo {activeMoto.anio} · {activeMoto.cilindraje} cc
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-x-10 gap-y-3 pt-1">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] block mb-0.5">
                    Odómetro Actual
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-[36px] sm:text-[42px] font-bold tracking-tight tabular-nums leading-none">
                      {activeMoto.kilometrajeActual.toLocaleString('es-CO')}
                    </span>
                    <span className="text-[16px] font-semibold text-[#86868B]">km</span>
                  </div>
                </div>

                <div className="pb-1">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B] block mb-1">
                    Ritmo de Uso (30 días)
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] text-[13px] font-semibold tabular-nums">
                    <IconGauge className="w-3.5 h-3.5" />
                    {usoDiarioPromedio !== null
                      ? `${usoDiarioPromedio} km / día`
                      : 'Insuficientes lecturas (<2)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Acciones Principales */}
            <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2.5 shrink-0">
              <button
                type="button"
                disabled={isOffline}
                onClick={handleOpenOdo}
                className="h-11 px-5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.99] text-white font-semibold text-[14px] transition shadow-sm disabled:opacity-40"
              >
                Actualizar Kilometraje
              </button>
              <button
                type="button"
                disabled={isOffline}
                onClick={() => setActiveTab('maintenance')}
                className="h-11 px-5 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] font-semibold text-[14px] transition disabled:opacity-40"
              >
                + Agendar Servicio
              </button>
            </div>
          </div>

          {/* Indicadores Semafóricos Interactivos (Funcionan como filtro rápido) */}
          <div className="grid grid-cols-3 gap-3 mt-7 pt-6 border-t border-black/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'Vencido' ? 'ALL' : 'Vencido')}
              className={`p-3.5 rounded-[18px] text-left transition-all border ${
                statusFilter === 'Vencido'
                  ? 'bg-[#FF3B30]/15 border-[#FF3B30]'
                  : 'bg-[#FF3B30]/[0.07] border-transparent hover:border-[#FF3B30]/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#FF3B30]">Vencidos</span>
                <span className="w-2 h-2 rounded-full bg-[#FF3B30]" />
              </div>
              <span className="text-[26px] font-bold tabular-nums text-[#FF3B30] mt-1 block leading-none">
                {contadores.vencidos}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'Próximo' ? 'ALL' : 'Próximo')}
              className={`p-3.5 rounded-[18px] text-left transition-all border ${
                statusFilter === 'Próximo'
                  ? 'bg-[#FF9F0A]/20 border-[#FF9F0A]'
                  : 'bg-[#FF9F0A]/[0.09] border-transparent hover:border-[#FF9F0A]/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#B25E00] dark:text-[#FF9F0A]">
                  Próximos
                </span>
                <span className="w-2 h-2 rounded-full bg-[#FF9F0A]" />
              </div>
              <span className="text-[26px] font-bold tabular-nums text-[#B25E00] dark:text-[#FF9F0A] mt-1 block leading-none">
                {contadores.proximos}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter(statusFilter === 'Al Día' ? 'ALL' : 'Al Día')}
              className={`p-3.5 rounded-[18px] text-left transition-all border ${
                statusFilter === 'Al Día'
                  ? 'bg-[#34C759]/15 border-[#34C759]'
                  : 'bg-[#34C759]/[0.08] border-transparent hover:border-[#34C759]/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#1E7E34] dark:text-[#30D158]">
                  Al Día
                </span>
                <span className="w-2 h-2 rounded-full bg-[#34C759]" />
              </div>
              <span className="text-[26px] font-bold tabular-nums text-[#1E7E34] dark:text-[#30D158] mt-1 block leading-none">
                {contadores.alDia}
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Tarjetas de Servicios Preventivos */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-[18px] font-semibold tracking-tight">
            {statusFilter === 'ALL'
              ? 'Mantenimientos Programados'
              : `Filtrado por: ${statusFilter}`}
          </h3>
          {statusFilter !== 'ALL' && (
            <button
              type="button"
              onClick={() => setStatusFilter('ALL')}
              className="text-[13px] font-medium text-[#0071E3] hover:underline"
            >
              Mostrar todos ({evaluatedAlerts.length})
            </button>
          )}
        </div>

        {filteredAlerts.length === 0 ? (
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[22px] p-8 text-center shadow-apple">
            <p className="text-[14px] text-[#86868B] mb-4">
              {evaluatedAlerts.length === 0
                ? 'No tienes mantenimientos pendientes para esta motocicleta.'
                : 'No hay mantenimientos en esta categoría.'}
            </p>
            {evaluatedAlerts.length === 0 && (
              <button
                type="button"
                disabled={isOffline}
                onClick={() => setActiveTab('maintenance')}
                className="h-10 px-5 rounded-full bg-[#0071E3] text-white text-[13px] font-semibold disabled:opacity-40"
              >
                Programar mantenimiento
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredAlerts.map((item) => {
              const {
                estadoAlerta,
                resumenRestante,
                porcentajeProgreso,
                diasEstimadosPorUso,
              } = item.evaluacion;

              const badgeStyle =
                estadoAlerta === 'Vencido'
                  ? 'bg-[#FF3B30]/12 text-[#FF3B30]'
                  : estadoAlerta === 'Próximo'
                  ? 'bg-[#FF9F0A]/15 text-[#B25E00] dark:text-[#FF9F0A]'
                  : 'bg-[#34C759]/12 text-[#1E7E34] dark:text-[#30D158]';

              const barColor =
                estadoAlerta === 'Vencido'
                  ? 'bg-[#FF3B30]'
                  : estadoAlerta === 'Próximo'
                  ? 'bg-[#FF9F0A]'
                  : 'bg-[#34C759]';

              return (
                <div
                  key={item.idMantenimiento}
                  className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[22px] p-5 shadow-apple flex flex-col justify-between gap-4 hover:shadow-apple-lg transition-shadow"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-[11px] bg-[#F5F5F7] dark:bg-[#2C2C2E] flex items-center justify-center text-[#0071E3] shrink-0">
                          <IconWrench className="w-4 h-4" />
                        </div>
                        <h4 className="font-semibold text-[16px] leading-snug">
                          {item.tipo?.nombreServicio || 'Mantenimiento'}
                        </h4>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-[12px] font-semibold shrink-0 inline-flex items-center gap-1 ${badgeStyle}`}
                      >
                        {estadoAlerta === 'Vencido' && <IconAlert className="w-3.5 h-3.5" />}
                        {estadoAlerta === 'Al Día' && <IconCheck className="w-3.5 h-3.5" />}
                        {estadoAlerta}
                      </span>
                    </div>

                    <p className="text-[15px] font-semibold tabular-nums mb-3">
                      {resumenRestante}
                    </p>

                    {/* Barra de progreso redondeada estilo iOS */}
                    <div className="w-full h-2 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full overflow-hidden mb-3.5">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${porcentajeProgreso}%` }}
                      />
                    </div>

                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-[#86868B] tabular-nums">
                      {item.kilometrajeMeta && (
                        <span>Meta: {item.kilometrajeMeta.toLocaleString('es-CO')} km</span>
                      )}
                      {item.fechaProgramada && (
                        <span>Límite: {formatFecha(item.fechaProgramada)}</span>
                      )}
                      {diasEstimadosPorUso !== null && estadoAlerta !== 'Vencido' && (
                        <span className="text-[#0071E3] dark:text-[#0A84FF] font-medium">
                          ~{diasEstimadosPorUso} días según tu uso
                        </span>
                      )}
                      {item.leida && (
                        <span className="text-[#34C759] dark:text-[#30D158] font-medium">
                          · Marcada como leída
                        </span>
                      )}
                    </div>

                    {item.observaciones && (
                      <p className="text-[12px] text-[#86868B] mt-2.5 line-clamp-2">
                        {item.observaciones}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      disabled={isOffline}
                      onClick={() => handleOpenComplete(item)}
                      className="w-full h-10 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#0071E3] hover:text-white dark:hover:bg-[#0A84FF] font-semibold text-[13px] transition disabled:opacity-40"
                    >
                      Registrar como realizado
                    </button>
                    {estadoAlerta !== 'Al Día' && !item.leida && (
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => posponerAlerta(item.idMantenimiento, 7)}
                          className="flex-1 h-9 rounded-[12px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] hover:border-[#FF9F0A] text-[12px] font-semibold transition disabled:opacity-40"
                        >
                          Posponer 7d
                        </button>
                        <button
                          type="button"
                          disabled={isOffline}
                          onClick={() => marcarAlertaLeida(item.idMantenimiento)}
                          className="flex-1 h-9 rounded-[12px] bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] hover:border-[#34C759] text-[12px] font-semibold transition disabled:opacity-40"
                        >
                          Marcar leída
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MODAL: ACTUALIZAR KILOMETRAJE */}
      {showOdoModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] max-w-md w-full p-6 shadow-apple-lg">
            <h3 className="text-[19px] font-bold tracking-tight mb-1">Actualizar Odómetro</h3>
            <p className="text-[13px] text-[#86868B] mb-4">
              {activeMoto.placa} · Lectura actual:{' '}
              <span className="font-semibold tabular-nums text-[#1D1D1F] dark:text-white">
                {activeMoto.kilometrajeActual.toLocaleString('es-CO')} km
              </span>
            </p>

            {odoError && (
              <div className="mb-4 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-medium">
                {odoError}
              </div>
            )}

            <form onSubmit={handleSubmitOdo} className="space-y-4">
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1.5">
                  Nuevo kilometraje (km)
                </label>
                <input
                  type="number"
                  required
                  value={newOdoValue}
                  onChange={(e) => setNewOdoValue(e.target.value)}
                  className="w-full h-14 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[22px] font-bold tabular-nums outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
                <span className="text-[11px] text-[#86868B] mt-1.5 block">
                  Debe ser igual o superior a {activeMoto.kilometrajeActual.toLocaleString('es-CO')} km.
                </span>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowOdoModal(false)}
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

      {/* MODAL: COMPLETAR MANTENIMIENTO */}
      {completingItem && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] max-w-md w-full p-6 shadow-apple-lg">
            <h3 className="text-[19px] font-bold tracking-tight mb-1">Completar Servicio</h3>
            <p className="text-[13px] text-[#86868B] mb-4">
              {completingItem.tipo?.nombreServicio} · {activeMoto.placa}
            </p>

            {compError && (
              <div className="mb-4 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-medium">
                {compError}
              </div>
            )}

            <form onSubmit={handleSubmitComplete} className="space-y-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Kilometraje al realizarlo (km)
                </label>
                <input
                  type="number"
                  required
                  value={compKm}
                  onChange={(e) => setCompKm(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Costo total del servicio (COP)
                </label>
                <input
                  type="number"
                  required={!tieneRepuestos}
                  min={tieneRepuestos ? undefined : 1}
                  value={compCosto}
                  onChange={(e) => setCompCosto(e.target.value)}
                  placeholder="Ej. 75000"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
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

                {compRepuestos.length === 0 ? (
                  <p className="text-[11px] text-[#86868B]">
                    Opcional: agrega repuestos con cantidad y costo unitario.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {compRepuestos.map((r, idx) => (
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

              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Notas técnicas
                </label>
                <input
                  type="text"
                  value={compObs}
                  onChange={(e) => setCompObs(e.target.value)}
                  placeholder="Repuestos utilizados, taller o comentarios..."
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCompletingItem(null)}
                  className="flex-1 h-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-semibold text-[14px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-[14px] bg-[#34C759] text-white font-semibold text-[14px]"
                >
                  Confirmar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
