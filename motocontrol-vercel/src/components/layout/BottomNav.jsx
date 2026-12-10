import React from "react";

const BottomNav = ({ rutaActiva = "/owner/dashboard" }) => {
  const items = [
    { ruta: "/owner/dashboard", icono: "📊", texto: "Panel" },
    { ruta: "/owner/glovebox", icono: "🛡️", texto: "Guantera" },
    { ruta: "/owner/maintenance", icono: "🔧", texto: "Registrar" },
    { ruta: "/owner/history", icono: "📋", texto: "Historial" },
    { ruta: "/owner/motorcycles/register", icono: "🏍️", texto: "+ Moto" }
  ];

  return (
    <nav
      aria-label="Navegación móvil"
      className="fixed bottom-0 inset-x-0 z-50 md:hidden bg-white/95 backdrop-blur-xl border-t border-slate-200 px-2 py-2 no-print"
    >
      <div className="grid grid-cols-5 gap-1">
        {items.map((item) => {
          const activo = rutaActiva === item.ruta;
          return (
            <button
              key={item.ruta}
              type="button"
              onClick={() => (window.location.hash = `#${item.ruta}`)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-xs font-semibold transition-all ${
                activo ? "bg-blue-50 text-blue-600" : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <span className="text-base leading-none mb-1" aria-hidden="true">
                {item.icono}
              </span>
              <span className="truncate max-w-full">{item.texto}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
