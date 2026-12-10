import React, { useState, useMemo } from "react";
import { useApp } from "../../context/AppContext";
import TopControlBar from "../../components/layout/TopControlBar";
import BottomNav from "../../components/layout/BottomNav";
import {
  calcularDiasRestantes,
  formatearFechaCorta,
  generarId,
  obtenerFechaHoyLocal
} from "../../utils/dateHelper";

const DigitalGlovebox = () => {
  const { datos, setDatos, motoActivaId, online } = useApp();
  const motos = datos.motocicletas.filter((m) => m.activo);
  const moto = motos.find((m) => m.id === motoActivaId) || motos[0] || null;

  const [mostrarFormDoc, setMostrarFormDoc] = useState(false);
  const [mostrarPasaporte, setMostrarPasaporte] = useState(false);
  const [nuevoDoc, setNuevoDoc] = useState({
    tipo: "SOAT",
    entidad: "",
    numeroPoliza: "",
    fechaVencimiento: obtenerFechaHoyLocal(),
    archivoNombre: ""
  });

  const docsMoto = useMemo(() => {
    if (!moto) return [];
    return (datos.documentosLegales || []).filter((d) => d.motocicletaId === moto.id);
  }, [datos.documentosLegales, moto]);

  const historialVerificado = useMemo(() => {
    if (!moto) return [];
    return datos.mantenimientos.filter(
      (m) => m.motocicletaId === moto.id && m.estado === "completado"
    );
  }, [datos.mantenimientos, moto]);

  const handleAgregarDoc = (e) => {
    e.preventDefault();
    if (!moto || !nuevoDoc.fechaVencimiento) return;

    const creado = {
      id: generarId(),
      motocicletaId: moto.id,
      tipo: nuevoDoc.tipo,
      entidad: nuevoDoc.entidad.trim() || "Entidad Oficial",
      numeroPoliza: nuevoDoc.numeroPoliza.trim().toUpperCase() || "REG-2026",
      fechaVencimiento: nuevoDoc.fechaVencimiento,
      archivoNombre: nuevoDoc.archivoNombre || `${nuevoDoc.tipo}_${moto.placa}.pdf`
    };

    setDatos({
      ...datos,
      documentosLegales: [
        ...(datos.documentosLegales || []).filter(
          (d) => !(d.motocicletaId === moto.id && d.tipo === creado.tipo)
        ),
        creado
      ]
    });

    setMostrarFormDoc(false);
    setNuevoDoc({
      tipo: "SOAT",
      entidad: "",
      numeroPoliza: "",
      fechaVencimiento: obtenerFechaHoyLocal(),
      archivoNombre: ""
    });
  };

  if (!moto) return null;

  const qrPayload = encodeURIComponent(
    `MOTOCONTROL|PLACA:${moto.placa}|MODELO:${moto.marca} ${moto.modelo}|KM:${moto.kilometrajeActual}|SERVICIOS:${historialVerificado.length}`
  );
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${qrPayload}`;

  return (
    <div className="min-h-screen p-4 sm:p-6 lg:p-8 pb-28">
      <header className="sticky top-0 z-40 mb-6 hidden md:flex">
        <TopControlBar online={online} rutaActiva="/owner/glovebox" />
      </header>

      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900 tracking-tight">
              Guantera Digital & Pasaporte QR
            </h1>
            <p className="text-slate-600">
              Documentos legales al día y código QR verificable para talleres o venta segura.
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setMostrarFormDoc(!mostrarFormDoc)}
          >
            {mostrarFormDoc ? "Cerrar formulario" : "+ Actualizar documento"}
          </button>
        </div>

        {mostrarFormDoc && (
          <form onSubmit={handleAgregarDoc} className="card-elevada p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Registrar o renovar documento ({moto.placa})
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="label-field">Tipo de documento</label>
                <select
                  value={nuevoDoc.tipo}
                  onChange={(e) => setNuevoDoc({ ...nuevoDoc, tipo: e.target.value })}
                  className="input-field"
                >
                  <option value="SOAT">SOAT</option>
                  <option value="Revisión Técnico-Mecánica">Revisión Técnico-Mecánica</option>
                  <option value="Impuesto Vehicular">Impuesto Vehicular</option>
                  <option value="Seguro Todo Riesgo">Seguro Todo Riesgo</option>
                </select>
              </div>
              <div>
                <label className="label-field">Aseguradora / CDA</label>
                <input
                  type="text"
                  placeholder="Ej. SURA / CDA Tunja"
                  value={nuevoDoc.entidad}
                  onChange={(e) => setNuevoDoc({ ...nuevoDoc, entidad: e.target.value })}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="label-field">Número de póliza / certificado</label>
                <input
                  type="text"
                  placeholder="Ej. SOAT-992817"
                  value={nuevoDoc.numeroPoliza}
                  onChange={(e) => setNuevoDoc({ ...nuevoDoc, numeroPoliza: e.target.value })}
                  className="input-field font-mono uppercase"
                  required
                />
              </div>
              <div>
                <label className="label-field">Fecha de vencimiento</label>
                <input
                  type="date"
                  value={nuevoDoc.fechaVencimiento}
                  onChange={(e) => setNuevoDoc({ ...nuevoDoc, fechaVencimiento: e.target.value })}
                  className="input-field font-mono"
                  required
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="btn-primary">
                Guardar en Guantera
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Documentos legales */}
          <div className="lg:col-span-2 space-y-4">
            {docsMoto.map((doc) => {
              const dias = calcularDiasRestantes(doc.fechaVencimiento);
              const vencido = dias !== null && dias < 0;
              const pronto = dias !== null && dias >= 0 && dias <= 30;

              return (
                <div
                  key={doc.id}
                  className={`card-elevada p-6 border-l-8 ${
                    vencido
                      ? "border-l-red-500"
                      : pronto
                      ? "border-l-amber-500"
                      : "border-l-emerald-500"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2.5 mb-1">
                        <h3 className="text-xl font-bold text-slate-900">{doc.tipo}</h3>
                        <span
                          className={`px-3 py-0.5 rounded-full text-xs font-bold ${
                            vencido
                              ? "bg-red-100 text-red-700"
                              : pronto
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          {vencido
                            ? `Vencido hace ${Math.abs(dias)} días`
                            : pronto
                            ? `Vence en ${dias} días`
                            : `Vigente (${dias} días)`}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600">
                        {doc.entidad} · N° <span className="font-mono font-semibold">{doc.numeroPoliza}</span>
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Vencimiento:{" "}
                        <strong className="font-mono text-slate-800">
                          {formatearFechaCorta(doc.fechaVencimiento)}
                        </strong>{" "}
                        · Archivo: {doc.archivoNombre}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setNuevoDoc({
                          tipo: doc.tipo,
                          entidad: doc.entidad,
                          numeroPoliza: doc.numeroPoliza,
                          fechaVencimiento: doc.fechaVencimiento,
                          archivoNombre: doc.archivoNombre
                        });
                        setMostrarFormDoc(true);
                      }}
                      className="btn-secondary whitespace-nowrap"
                    >
                      Renovar fecha
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Tarjeta QR Taller Verificado & Reventa */}
          <div className="card-elevada p-6 text-center flex flex-col items-center justify-between space-y-4">
            <div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold mb-2">
                ✔ Taller & Reventa Verificada
              </span>
              <h2 className="text-xl font-bold text-slate-900">QR Hoja de Vida</h2>
              <p className="text-xs text-slate-500 mt-1">
                Escanea en el taller aliado para certificar servicios o muéstralo al vender tu moto.
              </p>
            </div>

            <div className="p-4 bg-white border-2 border-slate-200 rounded-2xl shadow-inner">
              <img
                src={qrImageUrl}
                alt={`Código QR de verificación para ${moto.placa}`}
                className="w-44 h-44 mx-auto"
              />
              <p className="font-mono font-extrabold text-sm text-slate-900 mt-2">
                {moto.placa} · {Number(moto.kilometrajeActual).toLocaleString("es-CO")} km
              </p>
            </div>

            <button
              type="button"
              onClick={() => setMostrarPasaporte(true)}
              className="btn-primary w-full"
            >
              Vista previa Pasaporte de Reventa
            </button>
          </div>
        </div>
      </div>

      {/* Modal Pasaporte de Reventa */}
      {mostrarPasaporte && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="card-elevada max-w-2xl w-full p-6 sm:p-8 max-h-[90vh] overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                  Certificado Digital MOTOCONTROL
                </span>
                <h3 className="text-2xl font-bold text-slate-900">
                  {moto.marca} {moto.modelo} · {moto.placa}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  Chasis: {moto.chasis} · Kilometraje certificado:{" "}
                  {Number(moto.kilometrajeActual).toLocaleString("es-CO")} km
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMostrarPasaporte(false)}
                className="btn-secondary px-3 py-1.5 min-h-0"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="text-sm font-bold text-slate-800">
                Historial Mecánico Auditado ({historialVerificado.length} servicios)
              </h4>
              <p className="text-xs text-slate-500">
                Por privacidad financiera, los montos pagados se ocultan automáticamente en la vista pública de reventa.
              </p>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden">
                {historialVerificado.map((srv) => (
                  <div key={srv.id} className="p-3.5 bg-slate-50/60 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{srv.tipo}</p>
                      <p className="text-xs text-slate-500">
                        {formatearFechaCorta(srv.fecha)} · {srv.taller || "Taller registrado"} ·{" "}
                        <span className="font-mono">{Number(srv.kilometraje).toLocaleString("es-CO")} km</span>
                      </p>
                    </div>
                    <span className="text-xs font-semibold bg-white border border-slate-200 px-2.5 py-1 rounded-full text-slate-600">
                      🔒 Costo protegido
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => window.print()} className="btn-primary">
                🖨️ Imprimir / Guardar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      <BottomNav rutaActiva="/owner/glovebox" />
    </div>
  );
};

export default DigitalGlovebox;
