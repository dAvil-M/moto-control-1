import React, { useState, useMemo } from "react";
import { useApp } from "../../context/AppContext";
import TopControlBar from "../../components/layout/TopControlBar";
import BottomNav from "../../components/layout/BottomNav";
import {
  calcularDiasRestantes,
  obtenerFechaHoyLocal,
  generarId
} from "../../utils/dateHelper";

const Dashboard = () => {
  const { usuario, datos, setDatos, motoActivaId, setMotoActivaId, online } = useApp();
  const usuarioId = usuario?.usuario?.id || "user-1";

  const motos = useMemo(
    () => datos.motocicletas.filter((m) => m.activo),
    [datos.motocicletas]
  );

  const moto = motos.find((m) => m.id === motoActivaId) || motos[0] || null;

  const [nuevoKm, setNuevoKm] = useState("");
  const [errorKm, setErrorKm] = useState("");
  const [mensajeKm, setMensajeKm] = useState("");

  const mantenimientosMoto = useMemo(() => {
    if (!moto) return [];
    return datos.mantenimientos.filter((m) => m.motocicletaId === moto.id);
  }, [datos.mantenimientos, moto]);

  const docsMoto = useMemo(() => {
    if (!moto) return [];
    return (datos.documentosLegales || []).filter((d) => d.motocicletaId === moto.id);
  }, [datos.documentosLegales, moto]);

  const saludComponentes = useMemo(() => {
    if (!moto) return [];
    const componentes = [
      { nombre: "Aceite de Motor", clave: "aceite", intervalo: 3000 },
      { nombre: "Kit de Arrastre", clave: "arrastre", intervalo: 15000 },
      { nombre: "Frenos y Pastillas", clave: "freno", intervalo: 8000 }
    ];

    return componentes.map((comp) => {
      const hechos = mantenimientosMoto
        .filter(
          (m) =>
            m.estado === "completado" &&
            m.tipo.toLowerCase().includes(comp.clave)
        )
        .sort((a, b) => Number(b.kilometraje) - Number(a.kilometraje));

      const ultimoKm = hechos.length > 0 ? Number(hechos[0].kilometraje) : 0;
      const recorridos = Math.max(0, Number(moto.kilometrajeActual) - ultimoKm);
      const restante = Math.max(0, comp.intervalo - recorridos);
      const porcentaje = Math.max(5, Math.min(100, Math.round((restante / comp.intervalo) * 100)));

      let colorBarra = "bg-emerald-500";
      let estadoTexto = "Óptimo";
      if (porcentaje <= 25) {
        colorBarra = "bg-red-500";
        estadoTexto = "Cambio urgente";
      } else if (porcentaje <= 50) {
        colorBarra = "bg-amber-500";
        estadoTexto = "Próximo servicio";
      }

      return {
        ...comp,
        porcentaje,
        restante,
        colorBarra,
        estadoTexto
      };
    });
  }, [moto, mantenimientosMoto]);

  const proximosAgendados = useMemo(
    () => mantenimientosMoto.filter((m) => m.estado === "pendiente"),
    [mantenimientosMoto]
  );

  const handleActualizarOdometro = (e) => {
    e.preventDefault();
    if (!moto) return;
    const valor = Number(nuevoKm);
    if (!nuevoKm || Number.isNaN(valor) || valor < Number(moto.kilometrajeActual)) {
      setErrorKm(
        `El nuevo odómetro debe ser igual o mayor al actual (${Number(
          moto.kilometrajeActual
        ).toLocaleString("es-CO")} km).`
      );
      return;
    }

    const hoy = obtenerFechaHoyLocal();
    setDatos({
      ...datos,
      motocicletas: datos.motocicletas.map((m) =>
        m.id === moto.id ? { ...m, kilometrajeActual: valor } : m
      ),
      lecturasKilometraje: [
        ...datos.lecturasKilometraje,
        {
          id: generarId(),
          motocicletaId: moto.id,
          kilometraje: valor,
          fecha: hoy,
          usuarioId
        }
      ]
    });

    setErrorKm("");
    setNuevoKm("");
    setMensajeKm("Odómetro actualizado correctamente.");
    setTimeout(() => setMensajeKm(""), 3000);
  };

  if (!moto) {
    return (
      <div className="min-h-screen p-6 flex items-center justify-center">
        <div className="card-elevada p-8 text-center max-w-md">
          <h1 className="text-2xl font-bold mb-2">Bienvenido a MOTOCONTROL</h1>
          <p className="text-slate-600 mb-6">
            Registra tu primera motocicleta para activar el seguimiento mecánico y legal.
          </p>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => (window.location.hash = "#/owner/motorcycles/register")}
          >
            + Registrar mi motocicleta
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 pb-28">
      <header className="sticky top-0 z-40 mb-6 hidden md:flex">
        <TopControlBar online={online} rutaActiva="/owner/dashboard" />
      </header>

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Panel de Control
            </h1>
            <p className="text-slate-600">
              Estado mecánico en tiempo real, documentos legales y flota activa.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="btn-secondary"
              onClick={() => (window.location.hash = "#/owner/glovebox")}
            >
              🛡️ Guantera & QR
            </button>
            <button
              type="button"
              className="btn-primary"
              onClick={() => (window.location.hash = "#/owner/maintenance")}
            >
              + Registrar servicio
            </button>
          </div>
        </div>

        {/* Selector de flota móvil */}
        {motos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 md:hidden">
            {motos.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMotoActivaId(m.id)}
                className={`px-4 py-2 rounded-full text-xs font-mono font-bold whitespace-nowrap border ${
                  m.id === moto.id
                    ? "bg-slate-900 text-white border-slate-900"
                    : "bg-white text-slate-700 border-slate-200"
                }`}
              >
                {m.placa} · {m.modelo}
              </button>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Tarjeta principal del vehículo + Odómetro rápido */}
          <div className="card-elevada p-6 lg:col-span-2 flex flex-col justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <span className="font-mono font-extrabold text-sm bg-amber-300 text-slate-900 px-3 py-1 rounded-lg border border-amber-400">
                    {moto.placa}
                  </span>
                  <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-3 py-1 rounded-full">
                    {moto.tipoMoto} · {moto.cilindraje} cc
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-slate-900">
                  {moto.marca} {moto.modelo} ({moto.año})
                </h2>
                <p className="text-sm text-slate-500 mt-0.5">
                  Color {moto.color} · Chasis <span className="font-mono">{moto.chasis}</span>
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-right">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Odómetro actual
                </p>
                <p className="text-3xl font-mono font-extrabold text-slate-900">
                  {Number(moto.kilometrajeActual).toLocaleString("es-CO")}{" "}
                  <span className="text-base font-normal text-slate-500">km</span>
                </p>
              </div>
            </div>

            {/* Pills de documentos legales */}
            <div className="flex flex-wrap gap-2">
              {docsMoto.map((doc) => {
                const dias = calcularDiasRestantes(doc.fechaVencimiento);
                const vencido = dias !== null && dias < 0;
                const pronto = dias !== null && dias >= 0 && dias <= 30;
                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => (window.location.hash = "#/owner/glovebox")}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-transform hover:scale-[1.02] ${
                      vencido
                        ? "bg-red-50 text-red-700 border-red-200"
                        : pronto
                        ? "bg-amber-50 text-amber-700 border-amber-200"
                        : "bg-emerald-50 text-emerald-700 border-emerald-200"
                    }`}
                  >
                    <span>{vencido ? "🚫" : pronto ? "⚠️" : "✅"}</span>
                    <span>{doc.tipo}:</span>
                    <span>
                      {vencido
                        ? `Vencido hace ${Math.abs(dias)}d`
                        : pronto
                        ? `Vence en ${dias}d`
                        : "Vigente"}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Salud Mecánica */}
            <div className="pt-4 border-t border-slate-200/80">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-900">Salud Mecánica</h3>
                <span className="text-xs text-slate-500">Cálculo preventivo por desgaste</span>
              </div>

              <div className="space-y-4">
                {saludComponentes.map((comp) => (
                  <div key={comp.clave}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-semibold text-slate-800">{comp.nombre}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-500">
                          Restan ~{comp.restante.toLocaleString("es-CO")} km
                        </span>
                        <span className="font-mono font-bold text-slate-900">
                          ~{comp.porcentaje}%
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${comp.colorBarra}`}
                        style={{ width: `${comp.porcentaje}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Columna derecha: Actualización rápida de odómetro + Agenda */}
          <div className="space-y-6">
            <form onSubmit={handleActualizarOdometro} className="card-elevada p-6 space-y-4">
              <h3 className="text-lg font-bold text-slate-900">Actualizar Odómetro</h3>
              <p className="text-xs text-slate-500">
                Mantén tu kilometraje al día para recibir alertas exactas de mantenimiento.
              </p>
              <div>
                <input
                  type="number"
                  min={moto.kilometrajeActual}
                  placeholder={`Mínimo ${Number(moto.kilometrajeActual).toLocaleString("es-CO")} km`}
                  value={nuevoKm}
                  onChange={(e) => setNuevoKm(e.target.value)}
                  className={`input-field font-mono ${errorKm ? "input-field-error" : ""}`}
                />
                {errorKm && <p className="error-text">{errorKm}</p>}
                {mensajeKm && (
                  <p className="mt-1.5 text-sm font-semibold text-emerald-600">{mensajeKm}</p>
                )}
              </div>
              <button type="submit" className="btn-primary w-full">
                Guardar lectura
              </button>
            </form>

            <div className="card-elevada p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-bold text-slate-900">Agenda Próxima</h3>
                <span className="text-xs font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full">
                  {proximosAgendados.length}
                </span>
              </div>

              {proximosAgendados.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No tienes mantenimientos pendientes agendados para esta motocicleta.
                </p>
              ) : (
                <div className="space-y-3">
                  {proximosAgendados.map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80"
                    >
                      <p className="text-sm font-bold text-slate-900">{item.tipo}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        📅 {item.fechaProgramada || item.fecha} · Meta:{" "}
                        <span className="font-mono font-semibold">
                          {Number(item.kilometraje).toLocaleString("es-CO")} km
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <button
                type="button"
                className="btn-secondary w-full"
                onClick={() => (window.location.hash = "#/owner/history")}
              >
                Ver historial completo
              </button>
            </div>
          </div>
        </div>
      </div>

      <BottomNav rutaActiva="/owner/dashboard" />
    </div>
  );
};

export default Dashboard;
