import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { IconMoto, IconPlus, IconLock } from '../components/Icons';
import { formatFechaHora } from '../utils/alertEngine';
import { CATALOGO_MOTOS_FABRICA } from '../data/motorcycleCatalog';

export const MotorcyclesPage = () => {
  const {
    userMotorcycles,
    activeMoto,
    setSelectedMotoId,
    odometerReadings,
    registerMotorcycle,
    updateMotorcycle,
    deactivateMotorcycle,
    isOffline,
  } = useApp();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingMoto, setEditingMoto] = useState(null);
  const [formError, setFormError] = useState('');
  const [modoManual, setModoManual] = useState(false);

  const [tipoMoto, setTipoMoto] = useState('');
  const [placa, setPlaca] = useState('');
  const [marca, setMarca] = useState('');
  const [modelo, setModelo] = useState('');
  const [combustible, setCombustible] = useState('Gasolina');
  const [anio, setAnio] = useState(2026);
  const [cilindraje, setCilindraje] = useState(0);
  const [color, setColor] = useState('');
  const [chasis, setChasis] = useState('');
  const [kilometrajeActual, setKilometrajeActual] = useState(0);
  const [detalles, setDetalles] = useState('');

  const openCreate = () => {
    setTipoMoto('');
    setPlaca('');
    setMarca('');
    setModelo('');
    setCombustible('Gasolina');
    setAnio(2026);
    setCilindraje(0);
    setColor('');
    setChasis('');
    setKilometrajeActual(0);
    setDetalles('');
    setFormError('');
    setModoManual(false);
    setShowCreateModal(true);
  };

  const openEdit = (moto) => {
    setEditingMoto(moto);
    setPlaca(moto.placa);
    setMarca(moto.marca);
    setModelo(moto.modelo);
    setAnio(moto.anio);
    setCilindraje(moto.cilindraje);
    setFormError('');
  };

  const marcasDisponibles = useMemo(() => {
    const categoria = CATALOGO_MOTOS_FABRICA.find((c) => c.tipo === tipoMoto);
    return categoria ? categoria.marcas : [];
  }, [tipoMoto]);

  const modelosDisponibles = useMemo(() => {
    const marcaInfo = marcasDisponibles.find((item) => item.marca === marca);
    return marcaInfo ? marcaInfo.modelos : [];
  }, [marcasDisponibles, marca]);

  const handleTipoChange = (tipoSeleccionado) => {
    setTipoMoto(tipoSeleccionado);
    setMarca('');
    setModelo('');
    setCilindraje(0);
    setCombustible(tipoSeleccionado === 'Eléctrica' ? 'Eléctrico' : 'Gasolina');
  };

  const handleMarcaChange = (marcaSeleccionada) => {
    if (marcaSeleccionada === '__OTRAS__') {
      handleModoManual(true);
      return;
    }
    setMarca(marcaSeleccionada);
    setModelo('');
    setCilindraje(0);
  };

  const handleModeloChange = (modeloSeleccionado) => {
    const info = modelosDisponibles.find((m) => m.modelo === modeloSeleccionado);
    setModelo(modeloSeleccionado);
    if (info) {
      setCilindraje(info.cilindraje);
      setCombustible(
        info.combustible || (tipoMoto === 'Eléctrica' ? 'Eléctrico' : 'Gasolina')
      );
    }
  };

  const handleModoManual = (checked) => {
    setModoManual(checked);
    setMarca('');
    setModelo('');
    setCilindraje(0);
    setCombustible(tipoMoto === 'Eléctrica' ? 'Eléctrico' : 'Gasolina');
  };

  const handleCreate = (e) => {
    e.preventDefault();
    const res = registerMotorcycle({
      placa,
      marca,
      modelo,
      anio,
      cilindraje,
      kilometrajeActual,
      tipoMoto,
      combustible,
      color,
      chasis,
      detalles,
    });
    if (!res.ok) setFormError(res.error);
    else setShowCreateModal(false);
  };

  const handleEdit = (e) => {
    e.preventDefault();
    const res = updateMotorcycle(editingMoto.idMotocicleta, {
      marca,
      modelo,
      anio,
      cilindraje,
    });
    if (!res.ok) setFormError(res.error);
    else setEditingMoto(null);
  };

  const historialLecturas = useMemo(() => {
    if (!activeMoto) return [];
    return odometerReadings
      .filter((l) => l.idMotocicleta === activeMoto.idMotocicleta)
      .sort((a, b) => new Date(b.fechaRegistro) - new Date(a.fechaRegistro));
  }, [odometerReadings, activeMoto]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[13px] font-medium text-[#86868B]">Inventario Vehicular</p>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5">
            Mi Garaje
          </h1>
        </div>

        <button
          type="button"
          disabled={isOffline}
          onClick={openCreate}
          className="h-11 px-5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[14px] inline-flex items-center justify-center gap-2 shadow-sm transition disabled:opacity-40"
        >
          <IconPlus className="w-4 h-4" />
          <span>Registrar Motocicleta</span>
        </button>
      </div>

      {/* Tarjetas Vehiculares */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {userMotorcycles.map((m) => {
          const isSelected = activeMoto?.idMotocicleta === m.idMotocicleta;
          return (
            <div
              key={m.idMotocicleta}
              onClick={() => setSelectedMotoId(m.idMotocicleta)}
              className={`cursor-pointer bg-white dark:bg-[#1C1C1E] rounded-[24px] p-6 border transition-all shadow-apple ${
                isSelected
                  ? 'border-[#0071E3] ring-2 ring-[#0071E3]/20'
                  : 'border-black/[0.06] dark:border-white/[0.08] hover:border-[#0071E3]/50'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-[14px] bg-[#0071E3]/10 text-[#0071E3] flex items-center justify-center">
                    <IconMoto className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="px-2.5 py-0.5 rounded-md bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-black/[0.08] dark:border-white/[0.1] font-mono font-bold text-[12px] tracking-widest">
                      {m.placa}
                    </span>
                    <h3 className="font-bold text-[17px] mt-1 leading-snug">
                      {m.marca} {m.modelo}
                    </h3>
                  </div>
                </div>
                {isSelected && (
                  <span className="px-3 py-1 rounded-full bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] text-[12px] font-semibold">
                    Activa
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-3 py-3.5 border-y border-black/[0.06] dark:border-white/[0.08] text-[13px]">
                <div>
                  <span className="text-[11px] text-[#86868B] block">Año</span>
                  <span className="font-semibold tabular-nums">{m.anio}</span>
                </div>
                <div>
                  <span className="text-[11px] text-[#86868B] block">Cilindraje</span>
                  <span className="font-semibold tabular-nums">{m.cilindraje} cc</span>
                </div>
                <div>
                  <span className="text-[11px] text-[#86868B] block">Odómetro</span>
                  <span className="font-semibold tabular-nums">
                    {m.kilometrajeActual.toLocaleString('es-CO')} km
                  </span>
                </div>
              </div>

              <div
                className="flex items-center justify-end gap-2 mt-4"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => openEdit(m)}
                  className="h-9 px-4 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-semibold hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] transition disabled:opacity-40"
                >
                  Editar ficha
                </button>
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={() => deactivateMotorcycle(m.idMotocicleta)}
                  className="h-9 px-4 rounded-full text-[#FF3B30] hover:bg-[#FF3B30]/10 text-[12px] font-semibold transition disabled:opacity-40"
                >
                  Desactivar
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Historial de Lecturas de Odómetro (RF-22) */}
      {activeMoto && (
        <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple">
          <h2 className="text-[18px] font-bold tracking-tight mb-1">
            Lecturas de Odómetro · {activeMoto.placa}
          </h2>
          <p className="text-[13px] text-[#86868B] mb-4">
            Registro histórico inmutable utilizado para proyectar el desgaste diario.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-black/[0.06] dark:border-white/[0.08] text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
                  <th className="py-3 pr-4">Fecha y Hora</th>
                  <th className="py-3 pr-4">Kilometraje</th>
                  <th className="py-3">Origen</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.05] dark:divide-white/[0.06]">
                {historialLecturas.map((lectura) => (
                  <tr key={lectura.idLectura}>
                    <td className="py-3.5 pr-4 text-[13px] text-[#6E6E73] dark:text-[#98989D]">
                      {formatFechaHora(lectura.fechaRegistro)}
                    </td>
                    <td className="py-3.5 pr-4 font-mono font-bold tabular-nums">
                      {lectura.kilometraje.toLocaleString('es-CO')} km
                    </td>
                    <td className="py-3.5">
                      <span className="px-2.5 py-1 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[12px] font-medium">
                        {lectura.origen}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL REGISTRAR MOTO */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] max-w-md w-full p-6 shadow-apple-lg max-h-[90vh] overflow-y-auto">
            <h3 className="text-[19px] font-bold tracking-tight mb-1">Nueva Motocicleta</h3>
            <p className="text-[13px] text-[#86868B] mb-4">
              La placa es un identificador único e inmodificable.
            </p>

            {formError && (
              <div className="mb-4 p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-medium">
                {formError}
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    Tipo de motocicleta *
                  </label>
                  <select
                    required
                    value={tipoMoto}
                    onChange={(e) => handleTipoChange(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                  >
                    <option value="">Seleccione tipo</option>
                    {CATALOGO_MOTOS_FABRICA.map((cat) => (
                      <option key={cat.tipo} value={cat.tipo}>
                        {cat.tipo}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">Placa *</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={placa}
                    onChange={(e) => setPlaca(e.target.value.toUpperCase())}
                    placeholder="TYN12H"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono uppercase text-[14px] font-bold outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-[12px] font-medium text-[#86868B] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={modoManual}
                  onChange={(e) => handleModoManual(e.target.checked)}
                  className="w-4 h-4 accent-[#0071E3]"
                />
                Mi moto no aparece en el catálogo (ingresar manualmente)
              </label>

              {modoManual ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">Marca *</label>
                    <input
                      type="text"
                      required
                      value={marca}
                      onChange={(e) => setMarca(e.target.value)}
                      placeholder="Ej. KTM"
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">Modelo *</label>
                    <input
                      type="text"
                      required
                      value={modelo}
                      onChange={(e) => setModelo(e.target.value)}
                      placeholder="Ej. 450 SX-F"
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">Marca *</label>
                    <select
                      required
                      disabled={!tipoMoto}
                      value={marca}
                      onChange={(e) => handleMarcaChange(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3] disabled:opacity-60"
                    >
                      <option value="">
                        {tipoMoto ? 'Seleccione marca' : 'Primero elija el tipo'}
                      </option>
                      {marcasDisponibles.map((m) => (
                        <option key={m.marca} value={m.marca}>
                          {m.marca}
                        </option>
                      ))}
                      {tipoMoto && (
                        <option value="__OTRAS__">
                          + Otra marca (escribir manualmente)
                        </option>
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">Modelo *</label>
                    <select
                      required
                      disabled={!marca}
                      value={modelo}
                      onChange={(e) => handleModeloChange(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3] disabled:opacity-60"
                    >
                      <option value="">
                        {marca ? 'Seleccione modelo' : 'Primero elija la marca'}
                      </option>
                      {modelosDisponibles.map((mod) => (
                        <option key={mod.modelo} value={mod.modelo}>
                          {mod.modelo} ({mod.cilindraje > 0 ? `${mod.cilindraje} cc` : 'Eléctrica'})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">Año *</label>
                  <input
                    type="number"
                    required
                    min="1980"
                    max="2027"
                    value={anio}
                    onChange={(e) => setAnio(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    Kilometraje inicial *
                  </label>
                  <input
                    type="number"
                    required
                    min="0"
                    value={kilometrajeActual}
                    onChange={(e) => setKilometrajeActual(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
              </div>

              {modoManual ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                      Cilindraje (cc) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      max="3000"
                      value={cilindraje}
                      onChange={(e) => setCilindraje(Number(e.target.value) || 0)}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                      Combustible
                    </label>
                    <select
                      value={combustible}
                      onChange={(e) => setCombustible(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                    >
                      <option value="Gasolina">Gasolina</option>
                      <option value="Eléctrico">Eléctrico</option>
                      <option value="Híbrido">Híbrido</option>
                    </select>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                      Cilindraje de fábrica (cc)
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={
                        modelo
                          ? Number(cilindraje) > 0
                            ? `${cilindraje} cc`
                            : '0 cc (Motor Eléctrico)'
                          : ''
                      }
                      placeholder="Automático"
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px] opacity-70 cursor-not-allowed outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                      Combustible
                    </label>
                    <input
                      type="text"
                      readOnly
                      disabled
                      value={combustible}
                      className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] opacity-70 cursor-not-allowed outline-none"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">Color *</label>
                  <input
                    type="text"
                    required
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    placeholder="Ej. Negro Mate"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    Número de chasis *
                  </label>
                  <input
                    type="text"
                    required
                    value={chasis}
                    onChange={(e) => setChasis(e.target.value.toUpperCase())}
                    placeholder="Ej. SU456789"
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono uppercase text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Detalles adicionales (opcional)
                </label>
                <textarea
                  rows="2"
                  value={detalles}
                  onChange={(e) => setDetalles(e.target.value)}
                  placeholder="Accesorios, edición especial, estado general..."
                  className="w-full px-3.5 py-2.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none resize-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 h-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-semibold text-[14px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-[14px] bg-[#0071E3] text-white font-semibold text-[14px]"
                >
                  Registrar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL EDITAR MOTO */}
      {editingMoto && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] max-w-md w-full p-6 shadow-apple-lg">
            <h3 className="text-[19px] font-bold tracking-tight mb-1">Editar Ficha Vehicular</h3>
            <p className="text-[13px] text-[#86868B] mb-4">
              Por integridad del sistema, la placa permanece bloqueada.
            </p>

            <form onSubmit={handleEdit} className="space-y-3.5">
              <div>
                <label className="flex items-center gap-1.5 text-[12px] font-medium text-[#86868B] mb-1">
                  <IconLock className="w-3.5 h-3.5" />
                  <span>Placa (Inmodificable)</span>
                </label>
                <input
                  type="text"
                  disabled
                  value={placa}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7]/70 dark:bg-[#2C2C2E]/60 font-mono font-bold text-[14px] opacity-60 cursor-not-allowed"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">Marca</label>
                  <input
                    type="text"
                    required
                    value={marca}
                    onChange={(e) => setMarca(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">Modelo</label>
                  <input
                    type="text"
                    required
                    value={modelo}
                    onChange={(e) => setModelo(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">Año</label>
                  <input
                    type="number"
                    required
                    value={anio}
                    onChange={(e) => setAnio(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                    Cilindraje (cc)
                  </label>
                  <input
                    type="number"
                    required
                    value={cilindraje}
                    onChange={(e) => setCilindraje(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[14px]"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMoto(null)}
                  className="flex-1 h-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-semibold text-[14px]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-[14px] bg-[#0071E3] text-white font-semibold text-[14px]"
                >
                  Guardar cambios
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
