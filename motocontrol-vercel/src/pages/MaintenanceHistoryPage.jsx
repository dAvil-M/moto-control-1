import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import HistoryTable from '../components/tables/HistoryTable';
import { filtrarPrivacidadCostos } from '../utils/privacyFilter';
import {
  calcularUsoDiarioPromedio,
  evaluarEstadoMantenimiento,
  formatCOP,
  formatFecha,
} from '../utils/alertEngine';

export const MaintenanceHistoryPage = () => {
  const {
    currentUser,
    motorcycles,
    maintenances,
    catalog,
    alertParams,
    odometerReadings,
    setActiveTab,
    setSelectedMotoId,
    isOffline,
  } = useApp();

  const usuarioId = currentUser ? currentUser.idUsuario : null;

  const motosUsuario = useMemo(() => {
    if (!usuarioId) return [];
    return motorcycles.filter((m) => m.idUsuario === usuarioId);
  }, [motorcycles, usuarioId]);

  const [filtroMoto, setFiltroMoto] = useState('');
  const [filtroServicio, setFiltroServicio] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');

  const usoPorMoto = useMemo(() => {
    const mapa = {};
    motosUsuario.forEach((moto) => {
      const lecturas = odometerReadings.filter(
        (l) => l.idMotocicleta === moto.idMotocicleta
      );
      mapa[moto.idMotocicleta] = calcularUsoDiarioPromedio(lecturas);
    });
    return mapa;
  }, [motosUsuario, odometerReadings]);

  const registrosBase = useMemo(() => {
    const motosPorId = new Map(motosUsuario.map((m) => [m.idMotocicleta, m]));
    const catalogoPorId = new Map(
      catalog.map((c) => [c.idTipoMantenimiento, c])
    );

    return maintenances
      .filter((reg) => motosPorId.has(reg.idMotocicleta))
      .map((reg) => {
        const moto = motosPorId.get(reg.idMotocicleta);
        const tipo = catalogoPorId.get(reg.idTipoMantenimiento);

        let estado = reg.estado === 'Completado' ? 'completado' : 'pendiente';
        if (reg.estado !== 'Completado' && moto) {
          const evaluacion = evaluarEstadoMantenimiento({
            mantenimiento: reg,
            moto,
            tipoServicio: tipo,
            parametros: alertParams,
            usoDiarioPromedio: usoPorMoto[moto.idMotocicleta] ?? null,
          });
          if (evaluacion.estadoAlerta === 'Vencido') estado = 'vencido';
        }

        const fechaRegistro =
          reg.estado === 'Completado'
            ? reg.fechaRealizacion
            : reg.fechaProgramada || reg.fechaCreacion;

        return {
          id: reg.idMantenimiento,
          idMotocicleta: reg.idMotocicleta,
          fecha: formatFecha(fechaRegistro),
          fechaISO: fechaRegistro,
          placa: moto ? moto.placa : '—',
          tipo: tipo ? tipo.nombreServicio : 'Servicio de mantenimiento',
          estado,
          kilometraje:
            reg.estado === 'Completado'
              ? reg.kilometrajeRealizacion
              : reg.kilometrajeMeta,
          costo: reg.estado === 'Completado' ? reg.costo : null,
          descripcion: reg.observaciones,
          usuarioId: reg.idUsuarioRegistro,
        };
      });
  }, [maintenances, motosUsuario, catalog, alertParams, usoPorMoto]);

  const registrosFiltrados = useMemo(() => {
    const filtrados = registrosBase.filter((reg) => {
      if (filtroMoto && String(reg.idMotocicleta) !== String(filtroMoto)) return false;
      if (filtroServicio && reg.tipo !== filtroServicio) return false;
      if (filtroEstado && reg.estado !== filtroEstado) return false;
      return true;
    });
    return filtrarPrivacidadCostos(filtrados, usuarioId);
  }, [registrosBase, filtroMoto, filtroServicio, filtroEstado, usuarioId]);

  const resumenGastos = useMemo(() => {
    const totalMantenimientos = registrosFiltrados.length;
    const completados = registrosFiltrados.filter(
      (r) => r.estado === 'completado'
    );
    const totalGastado = completados.reduce(
      (acc, r) =>
        acc + (r.esRegistradorActual && r.costo != null ? Number(r.costo) : 0),
      0
    );
    const promedio =
      completados.length > 0 ? Math.round(totalGastado / completados.length) : 0;

    return {
      totalMantenimientos,
      completadosCount: completados.length,
      totalGastado,
      promedio,
    };
  }, [registrosFiltrados]);

  const tiposServicioUnicos = useMemo(
    () => [...new Set(registrosBase.map((r) => r.tipo))],
    [registrosBase]
  );

  const placaSeleccionada = useMemo(() => {
    const moto = motosUsuario.find((m) => String(m.idMotocicleta) === String(filtroMoto));
    return moto ? moto.placa : '';
  }, [motosUsuario, filtroMoto]);

  const irARegistrar = () => {
    if (filtroMoto) setSelectedMotoId(Number(filtroMoto));
    setActiveTab('maintenance');
  };

  if (currentUser?.rol !== 'Propietario') {
    return (
      <div className="card p-6">
        <p className="text-acento-rojo">
          Acceso denegado: esta pantalla es solo para Propietarios.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#86868B]">
            Trazabilidad y Control de Gastos
          </p>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5">
            Historial de Mantenimientos
          </h1>
          <p className="text-[14px] text-[#86868B] mt-1">
            Servicios, control de gastos y auditoría de tus motocicletas.
          </p>
        </div>
        <button
          type="button"
          disabled={isOffline}
          onClick={irARegistrar}
          className="btn-primary inline-flex items-center justify-center gap-2 disabled:opacity-40"
        >
          + Agendar / Registrar
        </button>
      </div>

      <section aria-label="Resumen de gastos y mantenimientos" className="card-elevada p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <h2 className="text-lg font-semibold text-texto-primario tracking-tight">
            Resumen de inversión y servicios
          </h2>
          <span className="text-xs font-medium text-texto-secundario bg-superficie px-3 py-1 rounded-pill border border-borde self-start">
            {filtroMoto
              ? `Placa: ${placaSeleccionada}`
              : 'Todas mis motocicletas'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-superficie/70 border border-borde">
            <p className="text-xs font-semibold text-texto-secundario uppercase tracking-wider mb-1">
              Total gastado
            </p>
            <p className="text-3xl font-mono font-bold text-texto-primario">
              {formatCOP(resumenGastos.totalGastado)}
            </p>
            <p className="text-xs text-texto-secundario mt-1">
              En {resumenGastos.completadosCount} servicio(s) completado(s)
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-superficie/70 border border-borde">
            <p className="text-xs font-semibold text-texto-secundario uppercase tracking-wider mb-1">
              Total mantenimientos
            </p>
            <p className="text-3xl font-mono font-bold text-texto-primario">
              {resumenGastos.totalMantenimientos}
            </p>
            <p className="text-xs text-texto-secundario mt-1">
              Registros históricos filtrados
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-superficie/70 border border-borde">
            <p className="text-xs font-semibold text-texto-secundario uppercase tracking-wider mb-1">
              Costo promedio
            </p>
            <p className="text-3xl font-mono font-bold text-acento-primario">
              {formatCOP(resumenGastos.promedio)}
            </p>
            <p className="text-xs text-texto-secundario mt-1">
              Promedio por mantenimiento realizado
            </p>
          </div>
        </div>
      </section>

      <section className="card-elevada p-6" aria-label="Filtros de historial">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="label-field">Filtrar por motocicleta</label>
            <select
              value={filtroMoto}
              onChange={(e) => setFiltroMoto(e.target.value)}
              className="input-field"
            >
              <option value="">Todas las motocicletas</option>
              {motosUsuario.map((m) => (
                <option key={m.idMotocicleta} value={m.idMotocicleta}>
                  {m.placa} · {m.marca} {m.modelo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-field">Filtrar por servicio</label>
            <select
              value={filtroServicio}
              onChange={(e) => setFiltroServicio(e.target.value)}
              className="input-field"
            >
              <option value="">Todos los servicios</option>
              {tiposServicioUnicos.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label-field">Filtrar por estado</label>
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              className="input-field"
            >
              <option value="">Todos los estados</option>
              <option value="completado">Completado</option>
              <option value="pendiente">Agendado / Pendiente</option>
              <option value="vencido">Vencido</option>
            </select>
          </div>
        </div>
      </section>

      <HistoryTable
        registros={registrosFiltrados}
        mostrarMoto={!filtroMoto}
        ocultarCostosAjenos={true}
        usuarioActualId={usuarioId}
        onProgramarPrimero={irARegistrar}
      />
    </div>
  );
};
