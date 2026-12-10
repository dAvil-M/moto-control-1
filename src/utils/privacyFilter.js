/**
 * BR-12: protege los costos registrados por propietarios anteriores.
 * Marca cada registro indicando si fue realizado por el usuario actual.
 */
export const filtrarPrivacidadCostos = (registros = [], usuarioActualId = null) => {
  return registros.map((registro) => ({
    ...registro,
    esRegistradorActual:
      usuarioActualId == null
        ? true
        : String(registro.usuarioId) === String(usuarioActualId),
  }));
};
