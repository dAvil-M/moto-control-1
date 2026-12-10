import React, { useState, useEffect } from "react";
import { useApp } from "../../context/AppContext";
import TopControlBar from "../../components/layout/TopControlBar";
import BottomNav from "../../components/layout/BottomNav";
import {
  obtenerFechaHoyLocal,
  validarFechaPorModalidad,
  generarId
} from "../../utils/dateHelper";

const RegisterMaintenance = ({ motoId = null }) => {
  const { usuario, esPropietario, datos, setDatos, motoActivaId, online } = useApp();
  const usuarioId = usuario ? usuario.usuario.id : "user-1";
  const fechaHoy = obtenerFechaHoyLocal();

  const motosUsuario = datos.motocicletas.filter((m) => m.activo);

  const [motoSeleccionadaId, setMotoSeleccionadaId] = useState(
    motoId ? String(motoId) : motoActivaId || (motosUsuario[0] ? String(motosUsuario[0].id) : "")
  );

  const moto = motosUsuario.find((m) => String(m.id) === String(motoSeleccionadaId)) || null;

  const [form, setForm] = useState({
    modalidad: "completado",
    tipo: "",
    fecha: fechaHoy,
    kilometraje: moto ? String(moto.kilometrajeActual) : "",
    costo: "",
    taller: "",
    verificadoTaller: false,
    descripcion: "",
    comprobanteNombre: "",
    comprobanteData: ""
  });

  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState(false);

  useEffect(() => {
    if (moto) {
      setForm((prev) => ({
        ...prev,
        kilometraje: String(moto.kilometrajeActual)
      }));
    }
  }, [motoSeleccionadaId]);

  const catalogoActivo = datos.catalogoMantenimiento.filter((c) => c.activo);

  const handleComprobanteChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setForm((prev) => ({
        ...prev,
        comprobanteNombre: file.name,
        comprobanteData: typeof reader.result === "string" ? reader.result : ""
      }));
    };
    reader.readAsDataURL(file);
  };

  const validar = () => {
    const errs = {};
    if (!moto) errs.moto = "Seleccione una motocicleta.";
    if (!form.tipo) errs.tipo = "Seleccione un tipo de servicio.";

    const valFecha = validarFechaPorModalidad(form.fecha, form.modalidad);
    if (!valFecha.valido) {
      errs.fecha = valFecha.error;
    }

    const kmNum = Number(form.kilometraje);
    if (form.kilometraje === "" || Number.isNaN(kmNum) || kmNum < 0) {
      errs.kilometraje = "El kilometraje es obligatorio.";
    } else if (moto && kmNum < Number(moto.kilometrajeActual)) {
      errs.kilometraje = `El kilometraje no puede ser menor al actual (${Number(
        moto.kilometrajeActual
      ).toLocaleString("es-CO")} km).`;
    }

    if (form.modalidad === "completado") {
      if (!form.costo || Number(form.costo) <= 0) {
        errs.costo = "El costo debe ser mayor a 0 COP.";
      }
    }

    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validar() || !moto) return;

    setCargando(true);
    setTimeout(() => {
      const kmFinal = Number(form.kilometraje);
      const nuevoRegistro = {
        id: generarId(),
        motocicletaId: moto.id,
        tipo: form.tipo,
        fecha: form.fecha,
        kilometraje: kmFinal,
        costo: form.costo ? Number(form.costo) : null,
        estado: form.modalidad,
        usuarioId,
        taller: form.taller.trim() || "Taller particular",
        verificadoTaller: Boolean(form.verificadoTaller),
        descripcion: form.descripcion.trim(),
        comprobanteNombre: form.comprobanteNombre || "",
        comprobanteData: form.comprobanteData || "",
        fechaProgramada: form.modalidad === "pendiente" ? form.fecha : null
      };

      const actualizarOdometro =
        form.modalidad === "completado" && kmFinal > Number(moto.kilometrajeActual);

      setDatos({
        ...datos,
        mantenimientos: [nuevoRegistro, ...datos.mantenimientos],
        motocicletas: actualizarOdometro
          ? datos.motocicletas.map((m) =>
              m.id === moto.id ? { ...m, kilometrajeActual: kmFinal } : m
            )
          : datos.motocicletas,
        lecturasKilometraje: actualizarOdometro
          ? [
              ...datos.lecturasKilometraje,
              {
                id: generarId(),
                motocicletaId: moto.id,
                kilometraje: kmFinal,
                fecha: form.fecha,
                usuarioId
              }
            ]
          : datos.lecturasKilometraje
      });

      setCargando(false);
      setExito(true);
    }, 350);
  };

  if (exito && moto) {
    return (
      <div className="min-h-screen p-4 sm:p-6 lg:p-8">
        <header className="sticky top-0 z-40 mb-6 hidden md:flex">
          <TopControlBar online={online} rutaActiva="/owner/maintenance" />
        </header>
        <div className="card-elevada p-8 text-center max-w-lg mx-auto mt-12">
          <div className="w-14 h-14 bg-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-2xl">
            ✅
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">
            {form.modalidad === "pendiente" ? "Mantenimiento agendado" : "Servicio registrado"}
          </h2>
          <p className="text-base text-slate-600 mb-6">
            {form.tipo} para <span className="font-mono font-bold">{moto.placa}</span> con fecha{" "}
            <span className="font-mono font-semibold">{form.fecha}</span>.
          </p>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => (window.location.hash = "#/owner/history")}
          >
            Ver historial y analítica financiera
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 pb-28">
      {!esPropietario && (
        <div className="card p-6 mb-6">
          <p className="text-red-600">Acceso denegado: esta pantalla es solo para Propietarios.</p>
        </div>
      )}

      <header className="sticky top-0 z-40 mb-6 hidden md:flex">
        <TopControlBar online={online} rutaActiva="/owner/maintenance" />
      </header>

      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">
          Agendar / Registrar mantenimiento
        </h1>
        <p className="text-base text-slate-600 mb-6">
          Registra servicios ejecutados (hoy o fechas pasadas) o programa citas preventivas a futuro.
        </p>

        <form onSubmit={handleSubmit} className="card-elevada p-6 space-y-5">
          <div>
            <label className="label-field">
              Motocicleta <span className="text-red-600">*</span>
            </label>
            <select
              value={motoSeleccionadaId}
              onChange={(e) => setMotoSeleccionadaId(e.target.value)}
              className="input-field"
              required
            >
              <option value="">Seleccione una motocicleta</option>
              {motosUsuario.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.placa} · {m.marca} {m.modelo} ({m.cilindraje} cc)
                </option>
              ))}
            </select>
            {errores.moto && <p className="error-text">{errores.moto}</p>}
          </div>

          <div>
            <label className="label-field">Modalidad del registro</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setErrores({});
                  setForm({ ...form, modalidad: "completado", fecha: fechaHoy });
                }}
                className={`py-3 px-4 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  form.modalidad === "completado"
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                ✅ Servicio realizado
              </button>
              <button
                type="button"
                onClick={() => {
                  setErrores({});
                  setForm({ ...form, modalidad: "pendiente", fecha: fechaHoy });
                }}
                className={`py-3 px-4 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                  form.modalidad === "pendiente"
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-slate-50 text-slate-600 border-slate-200"
                }`}
              >
                ⏳ Agendar cita futura
              </button>
            </div>
          </div>

          <div>
            <label className="label-field">
              Tipo de servicio <span className="text-red-600">*</span>
            </label>
            <select
              value={form.tipo}
              onChange={(e) => setForm({ ...form, tipo: e.target.value })}
              className={`input-field ${errores.tipo ? "input-field-error" : ""}`}
              required
            >
              <option value="">Seleccione un servicio</option>
              {catalogoActivo.map((c) => (
                <option key={c.id} value={c.tipo}>
                  {c.tipo}
                </option>
              ))}
            </select>
            {errores.tipo && <p className="error-text">{errores.tipo}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-field">
                {form.modalidad === "pendiente" ? "Fecha agendada" : "Fecha de ejecución"}{" "}
                <span className="text-red-600">*</span>
              </label>
              <input
                type="date"
                value={form.fecha}
                min={form.modalidad === "pendiente" ? fechaHoy : undefined}
                max={form.modalidad === "completado" ? fechaHoy : undefined}
                onChange={(e) => setForm({ ...form, fecha: e.target.value })}
                className={`input-field font-mono ${errores.fecha ? "input-field-error" : ""}`}
                required
              />
              {errores.fecha && <p className="error-text">{errores.fecha}</p>}
              <p className="helper-text">
                {form.modalidad === "pendiente"
                  ? "Permite hoy o fechas futuras."
                  : "Permite hoy o facturas de días anteriores."}
              </p>
            </div>

            <div>
              <label className="label-field">
                {form.modalidad === "pendiente" ? "Kilometraje objetivo (km)" : "Kilometraje actual (km)"}{" "}
                <span className="text-red-600">*</span>
              </label>
              <input
                type="number"
                min={moto ? moto.kilometrajeActual : 0}
                value={form.kilometraje}
                onChange={(e) => setForm({ ...form, kilometraje: e.target.value })}
                className={`input-field font-mono ${errores.kilometraje ? "input-field-error" : ""}`}
                required
              />
              {errores.kilometraje && <p className="error-text">{errores.kilometraje}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="label-field">
                {form.modalidad === "completado" ? "Costo total (COP) *" : "Presupuesto estimado (COP)"}
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Ej. 115000"
                value={form.costo}
                onChange={(e) => setForm({ ...form, costo: e.target.value })}
                className={`input-field font-mono ${errores.costo ? "input-field-error" : ""}`}
                required={form.modalidad === "completado"}
              />
              {errores.costo && <p className="error-text">{errores.costo}</p>}
            </div>

            <div>
              <label className="label-field">Taller o centro de servicio</label>
              <input
                type="text"
                placeholder="Ej. Taller Oficial Suzuki"
                value={form.taller}
                onChange={(e) => setForm({ ...form, taller: e.target.value })}
                className="input-field"
              />
            </div>
          </div>

          <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={form.verificadoTaller}
              onChange={(e) => setForm({ ...form, verificadoTaller: e.target.checked })}
              className="w-5 h-5 accent-emerald-600"
            />
            <span className="text-sm font-medium text-slate-700">
              Marcar con sello de <strong>Taller Verificado</strong> (factura electrónica o sello físico)
            </span>
          </label>

          <div>
            <label className="label-field">Adjuntar foto de recibo / factura (opcional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleComprobanteChange}
              className="block w-full text-sm text-slate-600 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
            />
            {form.comprobanteNombre && (
              <p className="helper-text text-emerald-700 font-semibold">
                📎 Archivo listo: {form.comprobanteNombre}
              </p>
            )}
          </div>

          <div>
            <label className="label-field">Observaciones y repuestos</label>
            <textarea
              rows="3"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="input-field"
              placeholder="Detalle de insumos, viscosidad de aceite, garantía..."
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={cargando || !moto}>
            {cargando
              ? "Guardando..."
              : form.modalidad === "pendiente"
              ? "Agendar mantenimiento"
              : "Guardar servicio en historial"}
          </button>
        </form>
      </div>

      <BottomNav rutaActiva="/owner/maintenance" />
    </div>
  );
};

export default RegisterMaintenance;
