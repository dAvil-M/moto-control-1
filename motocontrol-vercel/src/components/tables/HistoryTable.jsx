import React from 'react';

const HistoryTable = ({
  registros = [],
  ocultarCostosAjenos = false,
  usuarioActualId = null,
  mostrarMoto = true,
  onProgramarPrimero,
}) => {
  const filas =
    ocultarCostosAjenos && usuarioActualId != null
      ? registros.map((r) => ({
          ...r,
          esRegistradorActual: String(r.usuarioId) === String(usuarioActualId),
        }))
      : registros.map((r) => ({ ...r, esRegistradorActual: true }));

  const estados = {
    completado: {
      texto: 'Completado',
      clases:
        'bg-acento-verde/10 text-acento-verde border border-acento-verde/20',
      icono: '✅',
    },
    pendiente: {
      texto: 'Agendado',
      clases:
        'bg-acento-amarillo/10 text-acento-amarillo border border-acento-amarillo/20',
      icono: '⚠️',
    },
    vencido: {
      texto: 'Vencido',
      clases: 'bg-acento-rojo/10 text-acento-rojo border border-acento-rojo/20',
      icono: '🚫',
    },
  };

  if (filas.length === 0) {
    return (
      <div className="card-elevada p-10 text-center">
        <p className="text-base text-texto-secundario">
          No hay registros de mantenimiento para los filtros seleccionados.
        </p>
        {onProgramarPrimero && (
          <button className="mt-5 btn-primary" onClick={onProgramarPrimero}>
            Agendar o registrar mantenimiento
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="card-elevada overflow-hidden">
      <div className="max-h-[420px] overflow-y-auto overflow-x-auto">
        <table
          className="w-full text-left border-collapse"
          role="grid"
          aria-label="Historial de mantenimientos"
        >
          <thead className="sticky top-0 z-10 bg-superficie/95 backdrop-blur-md border-b border-borde">
            <tr>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Fecha
              </th>
              {mostrarMoto && (
                <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                  Motocicleta
                </th>
              )}
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Tipo de servicio
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Estado
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Kilometraje
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Costo
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Detalle
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {filas.map((item) => {
              const est = estados[item.estado] || estados.completado;
              const mostrarCosto = !ocultarCostosAjenos || item.esRegistradorActual;

              return (
                <tr key={item.id} className="hover:bg-superficie/50 transition-colors">
                  <td className="px-5 py-4 text-sm font-mono text-texto-primario whitespace-nowrap">
                    {item.fecha || '—'}
                  </td>
                  {mostrarMoto && (
                    <td className="px-5 py-4 text-sm font-mono font-semibold text-texto-primario whitespace-nowrap">
                      {item.placa || '—'}
                    </td>
                  )}
                  <td className="px-5 py-4 text-sm font-medium text-texto-primario">
                    {item.tipo}
                  </td>
                  <td className="px-5 py-4 text-sm whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-xs font-semibold ${est.clases}`}
                    >
                      <span aria-hidden="true">{est.icono}</span>
                      {est.texto}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-sm font-mono text-texto-primario whitespace-nowrap">
                    {item.kilometraje != null
                      ? `${Number(item.kilometraje).toLocaleString('es-CO')} km`
                      : '—'}
                  </td>
                  <td className="px-5 py-4 text-sm font-mono font-semibold text-texto-primario whitespace-nowrap">
                    {mostrarCosto
                      ? item.costo != null
                        ? `$${Number(item.costo).toLocaleString('es-CO')}`
                        : '—'
                      : '🔒 Privado'}
                  </td>
                  <td className="px-5 py-4 text-sm text-texto-secundario max-w-xs truncate">
                    {item.descripcion || 'Sin observaciones'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default HistoryTable;
