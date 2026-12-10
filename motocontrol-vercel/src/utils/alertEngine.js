/**
 * Motor de Cálculo de Alertas y Reglas de Negocio de MotoControl (SRS v3.2)
 * Implementa BR-10, BR-11, BR-12 y BR-13.
 */

export const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  const clean = dateStr.split('T')[0];
  const [y, m, d] = clean.split('-').map(Number);
  return new Date(y, m - 1, d);
};

export const formatCOP = (valor) => {
  if (valor === null || valor === undefined) return '---';
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(valor);
};

export const formatFecha = (isoString) => {
  if (!isoString) return 'Sin fecha';
  const date = new Date(isoString);
  return date.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
};

export const formatFechaHora = (isoString) => {
  if (!isoString) return 'Sin registro';
  const date = new Date(isoString);
  return date.toLocaleString('es-CO', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

/**
 * BR-13: Uso diario promedio con lecturas de los últimos 30 días.
 */
export const calcularUsoDiarioPromedio = (lecturasMoto) => {
  if (!lecturasMoto || lecturasMoto.length < 2) return null;

  const ahora = new Date();
  const hace30Dias = new Date();
  hace30Dias.setDate(ahora.getDate() - 30);

  const lecturasPeriodo = lecturasMoto
    .filter((l) => new Date(l.fechaRegistro) >= hace30Dias)
    .sort((a, b) => new Date(a.fechaRegistro) - new Date(b.fechaRegistro));

  if (lecturasPeriodo.length < 2) return null;

  const masAntigua = lecturasPeriodo[0];
  const masReciente = lecturasPeriodo[lecturasPeriodo.length - 1];

  const diffMs = new Date(masReciente.fechaRegistro) - new Date(masAntigua.fechaRegistro);
  const diasTranscurridos = Math.max(1, Math.round(diffMs / (1000 * 60 * 60 * 24)));
  const kmRecorridos = masReciente.kilometraje - masAntigua.kilometraje;

  if (kmRecorridos <= 0) return 0;
  return Number((kmRecorridos / diasTranscurridos).toFixed(1));
};

/**
 * BR-10, RF-11, RF-14, RF-15:
 * Evalúa el estado ('Vencido', 'Próximo', 'Al Día'), progreso y proyección por uso diario.
 */
export const evaluarEstadoMantenimiento = ({
  mantenimiento,
  moto,
  tipoServicio,
  parametros,
  usoDiarioPromedio,
}) => {
  const kmActual = moto.kilometrajeActual;
  const kmMeta = mantenimiento.kilometrajeMeta ? Number(mantenimiento.kilometrajeMeta) : null;
  const fechaMeta = parseLocalDate(mantenimiento.fechaProgramada);

  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);

  const kmFaltantes = kmMeta !== null ? kmMeta - kmActual : null;
  const diasFaltantes =
    fechaMeta !== null ? Math.ceil((fechaMeta - hoy) / (1000 * 60 * 60 * 24)) : null;

  let diasEstimadosPorUso = null;
  if (kmFaltantes !== null && kmFaltantes > 0 && usoDiarioPromedio && usoDiarioPromedio > 0) {
    diasEstimadosPorUso = Math.ceil(kmFaltantes / usoDiarioPromedio);
  }

  const vencidoPorKm = kmFaltantes !== null && kmFaltantes <= 0;
  const vencidoPorFecha = diasFaltantes !== null && diasFaltantes <= 0;

  const proximoPorKm =
    kmFaltantes !== null && kmFaltantes > 0 && kmFaltantes <= parametros.umbralKm;
  const proximoPorFecha =
    diasFaltantes !== null && diasFaltantes > 0 && diasFaltantes <= parametros.umbralDias;

  let estadoAlerta = 'Al Día';
  if (vencidoPorKm || vencidoPorFecha) {
    estadoAlerta = 'Vencido';
  } else if (proximoPorKm || proximoPorFecha) {
    estadoAlerta = 'Próximo';
  }

  let porcentajeProgreso = 25;
  if (estadoAlerta === 'Vencido') {
    porcentajeProgreso = 100;
  } else if (kmFaltantes !== null && tipoServicio?.intervaloKm) {
    const recorrido = Math.max(0, tipoServicio.intervaloKm - kmFaltantes);
    porcentajeProgreso = Math.min(96, Math.max(12, Math.round((recorrido / tipoServicio.intervaloKm) * 100)));
  } else if (diasFaltantes !== null) {
    const baseDias = (tipoServicio?.intervaloMeses || 3) * 30;
    const transcurrido = Math.max(0, baseDias - diasFaltantes);
    porcentajeProgreso = Math.min(96, Math.max(12, Math.round((transcurrido / baseDias) * 100)));
  }

  let resumenRestante = '';
  if (estadoAlerta === 'Vencido') {
    if (vencidoPorKm) {
      resumenRestante = `Excedido por ${Math.abs(kmFaltantes).toLocaleString('es-CO')} km`;
    } else {
      resumenRestante = `Vencido hace ${Math.abs(diasFaltantes)} día(s)`;
    }
  } else {
    const partes = [];
    if (kmFaltantes !== null) {
      partes.push(`${kmFaltantes.toLocaleString('es-CO')} km`);
    }
    if (diasFaltantes !== null) {
      partes.push(`${diasFaltantes} días`);
    }
    resumenRestante = partes.length > 0 ? `Faltan ${partes.join(' · ')}` : 'Programado';
  }

  return {
    estadoAlerta,
    kmFaltantes,
    diasFaltantes,
    diasEstimadosPorUso,
    porcentajeProgreso,
    resumenRestante,
  };
};
