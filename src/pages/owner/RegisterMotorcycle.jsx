import React, { useState, useMemo } from "react";
import { useApp } from "../../context/AppContext";
import TopControlBar from "../../components/layout/TopControlBar";
import BottomNav from "../../components/layout/BottomNav";
import { CATALOGO_MOTOS_FABRICA } from "../../data/motorcycleCatalog";
import { obtenerFechaHoyLocal, generarId } from "../../utils/dateHelper";

const RegisterMotorcycle = () => {
  const { usuario, esPropietario, datos, setDatos, setMotoActivaId, online } = useApp();
  const usuarioId = usuario ? usuario.usuario.id : "user-1";

  const [esPersonalizada, setEsPersonalizada] = useState(false);
  const [form, setForm] = useState({
    tipoMoto: "",
    marca: "",
    modelo: "",
    cilindraje: "",
    combustible: "Gasolina",
    placa: "",
    año: String(new Date().getFullYear()),
    color: "",
    chasis: "",
    kilometrajeActual: "",
    detalles: ""
  });

  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState(false);

  const marcasDisponibles = useMemo(() => {
    const cat = CATALOGO_MOTOS_FABRICA.find((c) => c.tipo === form.tipoMoto);
    return cat ? cat.marcas : [];
  }, [form.tipoMoto]);

  const modelosDisponibles = useMemo(() => {
    const m = marcasDisponibles.find((item) => item.marca === form.marca);
    return m ? m.modelos : [];
  }, [marcasDisponibles, form.marca]);

  const handleTipoChange = (tipoSeleccionado) => {
    setForm({
      ...form,
      tipoMoto: tipoSeleccionado,
      marca: "",
      modelo: "",
      cilindraje: "",
      combustible: tipoSeleccionado === "Eléctrica" ? "Eléctrico" : "Gasolina"
    });
  };

  const handleMarcaChange = (marcaSeleccionada) => {
    setForm({
      ...form,
      marca: marcaSeleccionada,
      modelo: "",
      cilindraje: ""
    });
  };

  const handleModeloChange = (modeloSeleccionado) => {
    const infoModelo = modelosDisponibles.find((m) => m.modelo === modeloSeleccionado);
    setForm({
      ...form,
      modelo: modeloSeleccionado,
      cilindraje: infoModelo ? String(infoModelo.cilindraje) : "",
      combustible: infoModelo?.combustible || (form.tipoMoto === "Eléctrica" ? "Eléctrico" : "Gasolina")
    });
  };

  const validar = () => {
    const errs = {};
    const anioActual = new Date().getFullYear();
    const placaLimpia = form.placa.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");

    if (!form.tipoMoto) errs.tipoMoto = "Seleccione el tipo de motocicleta.";
    if (!form.marca.trim()) errs.marca = "Ingrese o seleccione la marca.";
    if (!form.modelo.trim()) errs.modelo = "Ingrese o seleccione el modelo.";
    if (form.cilindraje === "" || Number(form.cilindraje) < 0) {
      errs.cilindraje = "Ingrese un cilindraje válido.";
    }

    if (!placaLimpia || placaLimpia.length < 5) {
      errs.placa = "Ingrese una placa válida (mínimo 5 caracteres).";
    } else if (datos.motocicletas.some((m) => m.placa === placaLimpia)) {
      errs.placa = "La placa ingresada ya está registrada en el sistema.";
    }

    const anioNum = Number(form.año);
    if (!form.año || anioNum < 1950 || anioNum > anioActual + 1) {
      errs.año = `El año debe estar entre 1950 y ${anioActual + 1}.`;
    }

    if (!form.color.trim()) errs.color = "El color es obligatorio.";
    if (!form.chasis.trim()) errs.chasis = "El número de chasis es obligatorio.";
    if (form.kilometrajeActual === "" || Number(form.kilometrajeActual) < 0) {
      errs.kilometrajeActual = "Ingrese un kilometraje inicial válido (0 o superior).";
    }

    setErrores(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!validar()) return;

    setCargando(true);
    setTimeout(() => {
      const fechaHoy = obtenerFechaHoyLocal();
      const placaFinal = form.placa.trim().toUpperCase().replace(/[^A-Z0-9]/g, "");
      const nuevaMoto = {
        id: generarId(),
        placa: placaFinal,
        tipoMoto: form.tipoMoto,
        marca: form.marca.trim(),
        modelo: form.modelo.trim(),
        año: Number(form.año),
        cilindraje: Number(form.cilindraje),
        color: form.color.trim(),
        combustible: form.combustible,
        chasis: form.chasis.trim().toUpperCase(),
        kilometrajeActual: Number(form.kilometrajeActual),
        detalles: form.detalles.trim(),
        usuarioId,
        activo: true,
        fechaRegistro: fechaHoy
      };

      setDatos({
        ...datos,
        motocicletas: [...datos.motocicletas, nuevaMoto],
        lecturasKilometraje: [
          ...datos.lecturasKilometraje,
          {
            id: generarId(),
            motocicletaId: nuevaMoto.id,
            kilometraje: nuevaMoto.kilometrajeActual,
            fecha: fechaHoy,
            usuarioId
          }
        ]
      });

      setMotoActivaId(nuevaMoto.id);
      setCargando(false);
      setExito(true);
    }, 350);
  };

  if (exito) {
    return (
      <div className="min-h-screen p-4 sm:p-6 lg:p-8">
        <header className="sticky top-0 z-40 mb-6 hidden md:flex">
          <TopControlBar online={online} rutaActiva="/owner/motorcycles/register" />
        </header>
        <div className="card-elevada p-8 text-center max-w-lg mx-auto mt-12">
          <div className="w-14 h-14 bg-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 text-white text-2xl">
            ✅
          </div>
          <h2 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">
            Motocicleta registrada en la flota
          </h2>
          <p className="text-base text-slate-600 mb-6">
            {form.marca} {form.modelo} ({form.cilindraje} cc) · Placa{" "}
            <span className="font-mono font-bold text-slate-900">
              {form.placa.trim().toUpperCase()}
            </span>
          </p>
          <button
            type="button"
            className="btn-primary w-full"
            onClick={() => (window.location.hash = "#/owner/dashboard")}
          >
            Ir al Panel de Control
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
        <TopControlBar online={online} rutaActiva="/owner/motorcycles/register" />
      </header>

      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-slate-900 mb-2 tracking-tight">
          Registrar motocicleta
        </h1>
        <p className="text-base text-slate-600 mb-6">
          Selecciona desde el catálogo oficial de fábrica o ingresa manualmente una referencia importada/nueva.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="card-elevada p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                1. Especificaciones de fábrica
              </h2>
              <button
                type="button"
                onClick={() => {
                  setEsPersonalizada(!esPersonalizada);
                  setForm({ ...form, marca: "", modelo: "", cilindraje: "" });
                }}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                {esPersonalizada
                  ? "← Volver al catálogo estándar"
                  : "¿No aparece tu moto? Ingreso manual"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-field">
                  Tipo de motocicleta <span className="text-red-600">*</span>
                </label>
                <select
                  value={form.tipoMoto}
                  onChange={(e) => handleTipoChange(e.target.value)}
                  className={`input-field ${errores.tipoMoto ? "input-field-error" : ""}`}
                  required
                >
                  <option value="">Seleccione tipo de moto</option>
                  {CATALOGO_MOTOS_FABRICA.map((cat) => (
                    <option key={cat.tipo} value={cat.tipo}>
                      {cat.tipo}
                    </option>
                  ))}
                </select>
                {errores.tipoMoto && <p className="error-text">{errores.tipoMoto}</p>}
              </div>

              {!esPersonalizada ? (
                <>
                  <div>
                    <label className="label-field">
                      Marca de fábrica <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={form.marca}
                      onChange={(e) => handleMarcaChange(e.target.value)}
                      disabled={!form.tipoMoto}
                      className={`input-field ${errores.marca ? "input-field-error" : ""}`}
                      required
                    >
                      <option value="">
                        {form.tipoMoto ? "Seleccione marca" : "Primero elija el tipo"}
                      </option>
                      {marcasDisponibles.map((m) => (
                        <option key={m.marca} value={m.marca}>
                          {m.marca}
                        </option>
                      ))}
                    </select>
                    {errores.marca && <p className="error-text">{errores.marca}</p>}
                  </div>

                  <div>
                    <label className="label-field">
                      Modelo de fábrica <span className="text-red-600">*</span>
                    </label>
                    <select
                      value={form.modelo}
                      onChange={(e) => handleModeloChange(e.target.value)}
                      disabled={!form.marca}
                      className={`input-field ${errores.modelo ? "input-field-error" : ""}`}
                      required
                    >
                      <option value="">
                        {form.marca ? "Seleccione modelo" : "Primero elija la marca"}
                      </option>
                      {modelosDisponibles.map((mod) => (
                        <option key={mod.modelo} value={mod.modelo}>
                          {mod.modelo} ({mod.cilindraje > 0 ? `${mod.cilindraje} cc` : "Eléctrica"})
                        </option>
                      ))}
                    </select>
                    {errores.modelo && <p className="error-text">{errores.modelo}</p>}
                  </div>

                  <div>
                    <label className="label-field flex items-center gap-1.5">
                      <span>Cilindraje de fábrica (cc)</span>
                      <span className="text-xs text-slate-500">🔒</span>
                    </label>
                    <input
                      type="text"
                      value={
                        form.cilindraje !== ""
                          ? Number(form.cilindraje) > 0
                            ? `${form.cilindraje} cc`
                            : "0 cc (Motor Eléctrico)"
                          : ""
                      }
                      placeholder="Se completa automáticamente"
                      readOnly
                      disabled
                      className="input-field font-mono bg-slate-100 text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <label className="label-field">
                      Marca <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Triumph / Benelli / Victory"
                      value={form.marca}
                      onChange={(e) => setForm({ ...form, marca: e.target.value })}
                      className={`input-field ${errores.marca ? "input-field-error" : ""}`}
                      required
                    />
                    {errores.marca && <p className="error-text">{errores.marca}</p>}
                  </div>

                  <div>
                    <label className="label-field">
                      Modelo / Referencia <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Ej. Speed 400 / TRK 502X"
                      value={form.modelo}
                      onChange={(e) => setForm({ ...form, modelo: e.target.value })}
                      className={`input-field ${errores.modelo ? "input-field-error" : ""}`}
                      required
                    />
                    {errores.modelo && <p className="error-text">{errores.modelo}</p>}
                  </div>

                  <div>
                    <label className="label-field">
                      Cilindraje (cc) <span className="text-red-600">*</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Ej. 398"
                      value={form.cilindraje}
                      onChange={(e) => setForm({ ...form, cilindraje: e.target.value })}
                      className={`input-field font-mono ${errores.cilindraje ? "input-field-error" : ""}`}
                      required
                    />
                    {errores.cilindraje && <p className="error-text">{errores.cilindraje}</p>}
                  </div>
                </>
              )}
            </div>
          </section>

          <section className="card-elevada p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 tracking-tight">
              2. Identificación y estado inicial
            </h2>

            <div className="mb-4">
              <label className="label-field">
                Placa del vehículo <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                maxLength={7}
                placeholder="Ej. TYN12H"
                value={form.placa}
                onChange={(e) => setForm({ ...form, placa: e.target.value.toUpperCase() })}
                className={`input-field font-mono font-bold uppercase tracking-widest ${
                  errores.placa ? "input-field-error" : ""
                }`}
                required
              />
              {errores.placa && <p className="error-text">{errores.placa}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="label-field">
                  Año <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min="1950"
                  max={new Date().getFullYear() + 1}
                  value={form.año}
                  onChange={(e) => setForm({ ...form, año: e.target.value })}
                  className={`input-field font-mono ${errores.año ? "input-field-error" : ""}`}
                  required
                />
                {errores.año && <p className="error-text">{errores.año}</p>}
              </div>

              <div>
                <label className="label-field">
                  Color <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ej. Negro Mate"
                  value={form.color}
                  onChange={(e) => setForm({ ...form, color: e.target.value })}
                  className={`input-field ${errores.color ? "input-field-error" : ""}`}
                  required
                />
                {errores.color && <p className="error-text">{errores.color}</p>}
              </div>

              <div>
                <label className="label-field">Combustible</label>
                <select
                  value={form.combustible}
                  onChange={(e) => setForm({ ...form, combustible: e.target.value })}
                  className="input-field"
                >
                  <option value="Gasolina">Gasolina</option>
                  <option value="Eléctrico">Eléctrico</option>
                  <option value="Híbrido">Híbrido</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="label-field">
                  Número de chasis / VIN <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ej. MB8NG4BA9P8104592"
                  value={form.chasis}
                  onChange={(e) => setForm({ ...form, chasis: e.target.value.toUpperCase() })}
                  className={`input-field font-mono uppercase ${errores.chasis ? "input-field-error" : ""}`}
                  required
                />
                {errores.chasis && <p className="error-text">{errores.chasis}</p>}
              </div>

              <div>
                <label className="label-field">
                  Kilometraje actual (km) <span className="text-red-600">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Ej. 18450"
                  value={form.kilometrajeActual}
                  onChange={(e) => setForm({ ...form, kilometrajeActual: e.target.value })}
                  className={`input-field font-mono ${
                    errores.kilometrajeActual ? "input-field-error" : ""
                  }`}
                  required
                />
                {errores.kilometrajeActual && (
                  <p className="error-text">{errores.kilometrajeActual}</p>
                )}
              </div>
            </div>

            <div>
              <label className="label-field">Observaciones y equipamiento (opcional)</label>
              <textarea
                rows="3"
                placeholder="Ej. Defensa, maletero, tipo de aceite recomendado..."
                value={form.detalles}
                onChange={(e) => setForm({ ...form, detalles: e.target.value })}
                className="input-field"
              />
            </div>
          </section>

          <button type="submit" className="btn-primary w-full" disabled={cargando}>
            {cargando ? "Registrando motocicleta..." : "Guardar motocicleta en flota"}
          </button>
        </form>
      </div>

      <BottomNav rutaActiva="/owner/motorcycles/register" />
    </div>
  );
};

export default RegisterMotorcycle;
