import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { IconMail, IconLogout, IconUser, IconCamera } from '../components/Icons';
import { TwoFactorVerify } from '../components/TwoFactorVerify';
import { formatFechaHora } from '../utils/alertEngine';

export const ProfilePage = () => {
  const {
    currentUser,
    updateUserProfile,
    toggleEmailNotifications,
    notifications,
    runDailyNotificationJob,
    logout,
    isOffline,
  } = useApp();

  const [showEdit, setShowEdit] = useState(false);
  const [editName, setEditName] = useState(currentUser.nombre || '');
  const [editEmail, setEditEmail] = useState(currentUser.correo || '');
  const [editPassword, setEditPassword] = useState('');
  const [editConfirm, setEditConfirm] = useState('');
  const [editError, setEditError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [pendingProfile, setPendingProfile] = useState(null);
  const [fotoError, setFotoError] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    setEditName(currentUser.nombre || '');
    setEditEmail(currentUser.correo || '');
    setEditPassword('');
    setEditConfirm('');
    setEditError('');
    setShowEdit(false);
  }, [currentUser.idUsuario, currentUser.nombre, currentUser.correo]);

  const handleSaveProfile = (e) => {
    e.preventDefault();
    setEditError('');
    if (editPassword && editPassword !== editConfirm) {
      setEditError('La confirmación de la contraseña no coincide.');
      return;
    }
    const payload = { nombre: editName, correo: editEmail, password: editPassword };
    if (editPassword) {
      setPendingProfile(payload);
      setVerifying(true);
      return;
    }
    const res = updateUserProfile(payload);
    if (!res.ok) setEditError(res.error);
  };

  const finalizarPerfil = () => {
    const res = updateUserProfile(pendingProfile);
    setVerifying(false);
    setPendingProfile(null);
    if (!res.ok) setEditError(res.error);
  };

  const handleFotoChange = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFotoError('');
    if (!file.type.startsWith('image/')) {
      setFotoError('Selecciona un archivo de imagen válido (JPG, PNG o WebP).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFotoError('La imagen no debe superar 5 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const lado = Math.min(img.width, img.height);
        ctx.drawImage(
          img,
          (img.width - lado) / 2,
          (img.height - lado) / 2,
          lado,
          lado,
          0,
          0,
          size,
          size
        );
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const res = updateUserProfile({
          nombre: currentUser.nombre,
          correo: currentUser.correo,
          foto: dataUrl,
        });
        if (!res.ok) setFotoError(res.error);
      };
      img.onerror = () => setFotoError('No se pudo procesar la imagen.');
      img.src = reader.result;
    };
    reader.onerror = () => setFotoError('No se pudo leer el archivo.');
    reader.readAsDataURL(file);
  };

  const quitarFoto = () => {
    setFotoError('');
    const res = updateUserProfile({
      nombre: currentUser.nombre,
      correo: currentUser.correo,
      foto: null,
    });
    if (!res.ok) setFotoError(res.error);
  };

  const userNotifications = notifications.filter(
    (n) => n.idUsuario === currentUser.idUsuario
  );

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <p className="text-[13px] font-medium text-[#86868B]">Cuenta y Preferencias</p>
        <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-tight mt-0.5">
          Perfil
        </h1>
      </div>

      {/* Tarjeta de Perfil estilo Apple Settings */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <div className="w-16 h-16 rounded-full bg-gradient-to-b from-[#0A84FF] to-[#0071E3] text-white flex items-center justify-center text-[22px] font-bold overflow-hidden ring-2 ring-white/70 dark:ring-white/10">
              {currentUser.foto ? (
                <img
                  src={currentUser.foto}
                  alt="Foto de perfil"
                  className="w-full h-full object-cover"
                />
              ) : (
                currentUser.nombre?.charAt(0) || <IconUser className="w-7 h-7" />
              )}
            </div>
            <button
              type="button"
              disabled={isOffline}
              onClick={() => fileInputRef.current?.click()}
              className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white flex items-center justify-center shadow-md transition hover:scale-105 disabled:opacity-40"
              title="Cambiar foto de perfil"
            >
              <IconCamera className="w-3.5 h-3.5" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFotoChange}
            />
          </div>
          <div>
            <h2 className="text-[19px] font-bold tracking-tight">{currentUser.nombre}</h2>
            <p className="text-[14px] text-[#86868B]">{currentUser.correo}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="px-3 py-0.5 rounded-full bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] text-[12px] font-semibold">
                {currentUser.rol}
              </span>
              <span className="text-[11px] text-[#86868B]">
                Ley 1581 aceptada: {formatFechaHora(currentUser.fechaAceptacionTerminos)}
              </span>
              {currentUser.foto && (
                <button
                  type="button"
                  disabled={isOffline}
                  onClick={quitarFoto}
                  className="text-[11px] font-semibold text-[#FF3B30] hover:underline disabled:opacity-40"
                >
                  Quitar foto
                </button>
              )}
            </div>
            {fotoError && (
              <p className="text-[11px] font-medium text-[#FF3B30] mt-1.5">{fotoError}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={logout}
          className="h-10 px-4 rounded-full bg-[#FF3B30]/10 text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white font-semibold text-[13px] inline-flex items-center justify-center gap-2 transition shrink-0"
        >
          <IconLogout className="w-4 h-4" />
          <span>Cerrar Sesión</span>
        </button>
      </div>

      {/* Edición de datos de cuenta (RF-03) */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="font-semibold text-[16px]">Datos de la Cuenta</h3>
            <p className="text-[13px] text-[#86868B] mt-1">
              Actualiza tu nombre, correo electrónico y contraseña de acceso.
            </p>
          </div>
          <button
            type="button"
            disabled={isOffline}
            onClick={() => {
              setShowEdit((v) => !v);
              setEditError('');
            }}
            className="h-9 px-4 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[12px] font-semibold transition disabled:opacity-40 shrink-0"
          >
            {showEdit ? 'Cancelar' : 'Editar'}
          </button>
        </div>

        {showEdit && (
          <form
            onSubmit={handleSaveProfile}
            className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] space-y-3.5"
          >
            {editError && (
              <div className="p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-medium">
                {editError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Nombre completo *
                </label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Correo electrónico *
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Nueva contraseña (opcional)
                </label>
                <input
                  type="password"
                  value={editPassword}
                  onChange={(e) => setEditPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                  Confirmar nueva contraseña
                </label>
                <input
                  type="password"
                  value={editConfirm}
                  onChange={(e) => setEditConfirm(e.target.value)}
                  placeholder="Repite la contraseña"
                  className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[14px] outline-none focus:ring-2 focus:ring-[#0071E3]"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isOffline}
                className="h-10 px-5 rounded-full bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[13px] transition disabled:opacity-40"
              >
                Guardar Cambios
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Notificaciones estilo iOS Switch */}
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[24px] p-6 shadow-apple space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-[12px] bg-[#0071E3]/10 text-[#0071E3] flex items-center justify-center shrink-0 mt-0.5">
              <IconMail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-semibold text-[16px]">Notificaciones por Correo</h3>
              <p className="text-[13px] text-[#86868B] mt-1 leading-relaxed">
                Recibe avisos automáticos cuando un servicio cambie a estado <strong>Próximo</strong> o <strong>Vencido</strong> (máximo 1 envío por cambio).
              </p>
            </div>
          </div>

          {/* Toggle Switch estilo iOS */}
          <button
            type="button"
            disabled={isOffline}
            onClick={toggleEmailNotifications}
            aria-label="Alternar notificaciones por correo"
            className={`w-12 h-7 rounded-full p-0.5 transition-colors duration-200 shrink-0 disabled:opacity-40 ${
              currentUser.notificacionesActivas ? 'bg-[#34C759]' : 'bg-[#E5E5EA] dark:bg-[#3A3A3C]'
            }`}
          >
            <div
              className={`w-6 h-6 rounded-full bg-white shadow-sm transform transition-transform duration-200 ${
                currentUser.notificacionesActivas ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[12px] text-[#86868B]">
            Ejecutar proceso programado diario de evaluación de alertas:
          </p>
          <button
            type="button"
            disabled={isOffline}
            onClick={runDailyNotificationJob}
            className="h-9 px-4 rounded-full bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] text-[12px] font-semibold transition disabled:opacity-40"
          >
            Ejecutar Cron de Alertas
          </button>
        </div>

        {userNotifications.length > 0 && (
          <div className="pt-2 space-y-2.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#86868B]">
              Historial de avisos enviados
            </h4>
            <div className="divide-y divide-black/[0.05] dark:divide-white/[0.06] border border-black/[0.06] dark:border-white/[0.08] rounded-[16px] overflow-hidden">
              {userNotifications.map((n) => (
                <div
                  key={n.idNotificacion}
                  className="p-3.5 text-[13px] flex items-center justify-between gap-2 bg-[#F5F5F7]/50 dark:bg-[#2C2C2E]/40"
                >
                  <div>
                    <span className="font-semibold">
                      [{n.placa}] {n.servicio}
                    </span>
                    <span className="block text-[11px] text-[#86868B]">
                      {formatFechaHora(n.fechaEnvio)}
                    </span>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                      n.estadoAlerta === 'Vencido'
                        ? 'bg-[#FF3B30]/12 text-[#FF3B30]'
                        : 'bg-[#FF9F0A]/15 text-[#B25E00] dark:text-[#FF9F0A]'
                    }`}
                  >
                    {n.estadoAlerta}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {verifying && pendingProfile && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.08] dark:border-white/[0.1] rounded-[24px] max-w-md w-full p-6 shadow-apple-lg">
            <TwoFactorVerify
              correo={currentUser.correo}
              title="Verifica el cambio de contraseña"
              onVerified={finalizarPerfil}
              onCancel={() => {
                setVerifying(false);
                setPendingProfile(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
