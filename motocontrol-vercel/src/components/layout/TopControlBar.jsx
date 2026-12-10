import React from "react";
import { useApp } from "../../context/AppContext";

const TopControlBar = ({ online = true, rutaActiva = "/owner/dashboard" }) => {
  const { usuario, datos, motoActivaId, setMotoActivaId } = useApp();
  const motos = datos.motocicletas.filter((m) => m.activo);

  const enlaces = [
    { ruta: "/owner/dashboard", etiqueta: "Panel" },
    { ruta: "/owner/glovebox", etiqueta: "Guantera & QR" },
    { ruta: "/owner/history", etiqueta: "Historial" },
    { ruta: "/owner/maintenance", etiqueta: "Agendar / Registrar" },
    { ruta: "/owner/motorcycles/register", etiqueta: "+ Moto" }
  ];

  return (
    <div className="w-full max-w-6xl mx-auto card px-5 py-3 flex flex-wrap items-center justify-between gap-4 no-print">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (window.location.hash = "#/owner/dashboard")}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <span className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-base">
            🏍️
          </span>
          <div>
            <span className="font-bold tracking-tight text-slate-900 text-base block leading-none">
              MOTO<span className="text-emerald-600">CONTROL</span>
            </span>
            <span className="text-[11px] text-slate-500 font-medium">Gestión & Flota</span>
          </div>
        </button>

        {motos.length > 0 && (
          <select
            aria-label="Seleccionar motocicleta activa"
            value={motoActivaId}
            onChange={(e) => setMotoActivaId(e.target.value)}
            className="ml-2 bg-slate-100 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-mono font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            {motos.map((m) => (
              <option key={m.id} value={m.id}>
                {m.placa} · {m.marca} {m.modelo}
              </option>
            ))}
          </select>
        )}
      </div>

      <nav className="flex items-center gap-1.5" aria-label="Navegación principal">
        {enlaces.map((item) => {
          const activo = rutaActiva === item.ruta;
          return (
            <button
              key={item.ruta}
              type="button"
              onClick={() => (window.location.hash = `#${item.ruta}`)}
              className={`px-3.5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                activo
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {item.etiqueta}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center gap-3">
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${
            online
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-amber-50 text-amber-700 border border-amber-200"
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${online ? "bg-emerald-500" : "bg-amber-500"}`} />
          {online ? "Sincronizado" : "Modo Offline"}
        </span>
        <span className="text-xs font-semibold text-slate-700 hidden lg:inline">
          {usuario?.usuario?.nombre}
        </span>
      </div>
    </div>
  );
};

export default TopControlBar;
