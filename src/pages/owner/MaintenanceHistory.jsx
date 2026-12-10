import React, { useState, useMemo } from "react";
import { useApp } from "../../context/AppContext";
import TopControlBar from "../../components/layout/TopControlBar";
import BottomNav from "../../components/layout/BottomNav";
import HistoryTable from "../../components/tables/HistoryTable";
import { obtenerFechaHoyLocal } from "../../utils/dateHelper";

const MaintenanceHistory = ({ motoId = null }) => {
  const { usuario, esPropietario, datos, setDatos, online } = useApp();
  const usuarioId = usuario ? usuario.usuario.id : "user-1";

  const motosUsuario = useMemo(
    () => datos.motocicletas.filter((m) => m.activo),
    [datos.motocicletas]
  );

  const [filtroMoto, setFiltroMoto] = useState(motoId ? String(motoId) : "");
  const [filtroServicio, setFiltroServicio] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [facturaModal, setFacturaModal] = useState(null);

  const registrosBase = useMemo(() => {
    const idsMotos = new Set(motosUsuario.map((m) => m.id));
    return datos.mantenimientos
      .filter((reg) => idsMotos.has(reg.motocicletaId))
      .map((reg) => {
        const moto = motosUsuario.find((m) => m.id === reg.motocicletaId);
        return {
          ...reg,
          placa: moto ? moto.placa : "—",
          modeloMoto: moto ? `${moto.marca} ${moto.modelo}` : ""
        };
      });
  }, [datos.mantenimientos, motosUsuario]);

  const registrosFiltrados = useMemo(() => {
    return registrosBase.filter((reg) => {
      if (filtroMoto && String(reg.motocicletaId) !== String(filtroMoto)) return false;
      if (filtroServicio && reg.tipo !== filtroServicio) return false;
      if (filtroEstado && reg.estado !== filtroEstado) return false;
      if (busqueda.trim()) {
        const q = busqueda.toLowerCase();
        const coincide =
          reg.tipo.toLowerCase().includes(q) ||
          (reg.taller || "").toLowerCase().includes(q) ||
          (reg.placa || "").toLowerCase().includes(q) ||
          (reg.descripcion || "").toLowerCase().includes(q);
        if (!coincide) return false;
      }
      return true;
    });
  }, [registrosBase, filtroMoto, filtroServicio, filtroEstado, busqueda]);

  const resumenGastos = useMemo(() => {
    const totalMantenimientos = registrosFiltrados.length;
    const completados = registrosFiltrados.filter((r) => r.estado === "completado");
    const propiosCompletados = completados.filter(
      (r) => String(r.usuarioId) === String(usuarioId)
    );

    const totalGastado = propiosCompletados.reduce(
      (acc, r) => acc + (r.costo != null ? Number(r.costo) : 0),
      0
    );

    const promedio =
      propiosCompletados.length > 0
        ? Math.round(totalGastado / propiosCompletados.length)
        : 0;

    // Cálculo de Costo por Kilómetro ($ COP/km)
    let kmRecorridos = 0;
    if (filtroMoto) {
      const m = motosUsuario.find((item) => String(item.id) === String(filtroMoto));
      kmRecorridos = m ? Number(m.kilometrajeActual) : 0;
    } else {
      kmRecorridos = motosUsuario.reduce((acc, m) => acc + Number(m.kilometrajeActual || 0), 0);
    }

    const costoPorKm = kmRecorridos > 0 ? Math.round(totalGastado / kmRecorridos) : 0;

    return {
      totalMantenimientos,
      completadosCount: completados.length,
      totalGastado,
      promedio,
      costoPorKm
    };
  }, [registrosFiltrados, usuarioId, filtroMoto, motosUsuario]);

  const serieMensual = useMemo(() => {
    const mesesNombres = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
    const mapa = {};
    registrosFiltrados
      .filter((r) => r.estado === "completado" && String(r.usuarioId) === String(usuarioId))
      .forEach((r) => {
        const partes = (r.fecha || "").split("-");
        if (partes.length >= 2) {
          const clave = `${partes[0]}-${partes[1]}`;
          const etiqueta = `${mesesNombres[Number(partes[1]) - 1] || partes[1]}`;
          if (!mapa[clave]) {
            mapa[clave] = { clave, etiqueta, total: 0 };
          }
          mapa[clave].total += Number(r.costo || 0);
        }
      });

    const lista = Object.values(mapa).sort((a, b) => a.clave.localeCompare(b.clave)).slice(-6);
    const maxVal = lista.reduce((m, item) => Math.max(m, item.total), 1);
    return lista.map((item) => ({
      ...item,
      alturaPct: Math.max(15, Math.round((item.total / maxVal) * 100))
    }));
  }, [registrosFiltrados, usuarioId]);

  const tiposServicioUnicos = useMemo(
    () => [...new Set(registrosBase.map((r) => r.tipo))],
    [registrosBase]
  );

  const handleCompletarAgendado = (registro) => {
    const hoy = obtenerFechaHoyLocal();
    setDatos({
      ...datos,
      mantenimientos: datos.mantenimientos.map((m) =>
        m.id === registro.id
          ? { ...m, estado: "completado", fecha: hoy }
          : m
      )
    });
  };

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 pb-28">
      {!esPropietario && (
        <div className="card p-6 mb-6">
          <p className="text-red-600">Acceso denegado: esta pantalla es solo para Propietarios.</p>
        </div>
      )}

      <header className="sticky top-0 z-40 mb-6 hidden md:flex">
        <TopControlBar online={online} rutaActiva="/owner/history" />
      </header>

      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Historial de Mantenimientos
            </h1>
            <p className="text-base text-slate-600 mt-1">
              Trazabilidad financiera, costo por kilómetro y auditoría técnica de flota.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 no-print">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => window.print()}
            >
              📄 Exportar PDF
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() =>
                (window.location.hash = filtroMoto
                  ? `#/owner/motorcycles/${filtroMoto}/maintenance`
                  : "#/owner/maintenance")
              }
            >
              + Agendar / Registrar
            </button>
          </div>
        </div>

        {/* Tarjetas KPI */}
        <section
          aria-label="Resumen de gastos y mantenimientos"
          className="card-elevada p-6 mb-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Analítica Financiera
            </h2>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-3 py-1 rounded-full border border-slate-200">
              {filtroMoto
                ? `Placa: ${motosUsuario.find((m) => String(m.id) === String(filtroMoto))?.placa || ""}`
                : "Flota completa"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                Total Invertido
              </p>
              <p className="text-3xl font-mono font-extrabold text-slate-900">
                ${resumenGastos.totalGastado.toLocaleString("es-CO")}{" "}
                <span className="text-sm font-normal text-slate-500">COP</span>
              </p>
              <p className="text-xs text-emerald-600 font-semibold mt-1">
                En {resumenGastos.completadosCount} servicio(s) completado(s)
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                Servicios Registrados
              </p>
              <p className="text-3xl font-mono font-extrabold text-slate-900">
                {resumenGastos.totalMantenimientos}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Promedio: ${resumenGastos.promedio.toLocaleString("es-CO")} COP / servicio
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">
                Costo por Kilómetro
              </p>
              <p className="text-3xl font-mono font-extrabold text-blue-600">
                ${resumenGastos.costoPorKm.toLocaleString("es-CO")}{" "}
                <span className="text-sm font-normal text-slate-500">COP/km</span>
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Indicador de eficiencia operativa
              </p>
            </div>
          </div>

          {/* Gráfico de gastos por mes */}
          {serieMensual.length > 0 && (
            <div className="mt-6 pt-5 border-t border-slate-200/80">
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                Gastos de Mantenimiento por Mes
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 items-end h-32 pt-4">
                {serieMensual.map((mes) => (
                  <div key={mes.clave} className="flex flex-col items-center gap-1.5 h-full justify-end">
                    <span className="text-[11px] font-mono font-semibold text-slate-600">
                      ${Math.round(mes.total / 1000)}k
                    </span>
                    <div
                      className="w-full max-w-[44px] bg-blue-600 rounded-t-lg transition-all duration-300"
                      style={{ height: `${mes.alturaPct}%` }}
                    />
                    <span className="text-xs font-semibold text-slate-700">{mes.etiqueta}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Barra de búsqueda y filtros */}
        <section className="card-elevada p-6 mb-6 no-print" aria-label="Filtros de historial">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="label-field">Buscar</label>
              <input
                type="text"
                placeholder="Taller, servicio, placa..."
                value={busqueda}
                onChange={(e) => setBusqueda(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="label-field">Motocicleta</label>
              <select
                value={filtroMoto}
                onChange={(e) => setFiltroMoto(e.target.value)}
                className="input-field"
              >
                <option value="">Todas las motos</option>
                {motosUsuario.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.placa} · {m.marca} {m.modelo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-field">Tipo de servicio</label>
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
              <label className="label-field">Estado</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="input-field"
              >
                <option value="">Todos los estados</option>
                <option value="completado">Completado</option>
                <option value="pendiente">Agendado</option>
                <option value="vencido">Vencido</option>
              </select>
            </div>
          </div>
        </section>

        <HistoryTable
          registros={registrosFiltrados}
          ocultarCostosAjenos={true}
          usuarioActualId={usuarioId}
          mostrarMoto={!filtroMoto}
          onProgramarPrimero={() => (window.location.hash = "#/owner/maintenance")}
          onCompletarAgendado={handleCompletarAgendado}
          onVerComprobante={(item) => setFacturaModal(item)}
        />
      </div>

      {/* Modal de Comprobante / Factura */}
      {facturaModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-elevada max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold text-slate-900">Soporte de Factura</h3>
              <button
                type="button"
                onClick={() => setFacturaModal(null)}
                className="btn-secondary px-3 py-1 min-h-0"
              >
                ✕
              </button>
            </div>
            <div className="text-sm space-y-1">
              <p className="font-bold text-slate-900">{facturaModal.tipo}</p>
              <p className="text-slate-600">
                Placa: <span className="font-mono font-bold">{facturaModal.placa}</span> · Taller:{" "}
                {facturaModal.taller}
              </p>
              <p className="text-xs text-slate-500">
                Archivo: {facturaModal.comprobanteNombre || "Comprobante digital"}
              </p>
            </div>
            {facturaModal.comprobanteData ? (
              <img
                src={facturaModal.comprobanteData}
                alt="Factura adjunta"
                className="w-full max-h-72 object-contain rounded-xl border border-slate-200 bg-slate-50"
              />
            ) : (
              <div className="p-6 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                Comprobante verificado digitalmente ({facturaModal.comprobanteNombre}).
              </div>
            )}
          </div>
        </div>
      )}

      <BottomNav rutaActiva="/owner/history" />
    </div>
  );
};

export default MaintenanceHistory;
