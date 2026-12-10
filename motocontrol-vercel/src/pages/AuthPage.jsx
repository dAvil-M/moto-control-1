import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { IconLock, IconChevronRight, IconEye, IconEyeOff } from '../components/Icons';
import { TwoFactorVerify } from '../components/TwoFactorVerify';

export const AuthPage = () => {
  const { login, registerUser, requestPasswordReset, confirmPasswordReset } = useApp();

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [regStep, setRegStep] = useState('form'); // 'form' | 'verify'
  const [resetStep, setResetStep] = useState('form'); // 'form' | 'verify'
  const [showLoginPass, setShowLoginPass] = useState(false);
  const [showRegPass, setShowRegPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [error, setError] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const [correo, setCorreo] = useState('');
  const [password, setPassword] = useState('');

  const [nombre, setNombre] = useState('');
  const [regCorreo, setRegCorreo] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [aceptaTerminos, setAceptaTerminos] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');
  const [generatedToken, setGeneratedToken] = useState('');
  const [resetTokenInput, setResetTokenInput] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    const res = login(correo, password);
    if (!res.ok) setError(res.error);
  };

  const handleRegister = (e) => {
    e.preventDefault();
    setError('');
    if (!aceptaTerminos) {
      setError(
        'Debes aceptar los Términos y la Política de Tratamiento de Datos (Ley 1581 de 2012).'
      );
      return;
    }
    if (regPassword.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setRegStep('verify');
  };

  const finalizarRegistro = () => {
    const res = registerUser({
      nombre,
      correo: regCorreo,
      password: regPassword,
      aceptaTerminos,
    });
    if (!res.ok) {
      setError(res.error);
      setRegStep('form');
    }
  };

  const handleForgot = (e) => {
    e.preventDefault();
    setError('');
    const res = requestPasswordReset(forgotEmail);
    if (!res.ok) {
      setError(res.error);
    } else {
      setInfoMsg(res.message);
      if (res.simulatedToken) {
        setGeneratedToken(res.simulatedToken);
        setResetTokenInput(res.simulatedToken);
      }
    }
  };

  const handleReset = (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) {
      setError('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }
    setResetStep('verify');
  };

  const finalizarReset = () => {
    const res = confirmPasswordReset(resetTokenInput, newPassword);
    if (!res.ok) {
      setError(res.error);
      setResetStep('form');
    } else {
      setMode('login');
      setResetStep('form');
      setInfoMsg('');
      setGeneratedToken('');
    }
  };

  return (
    <div className="max-w-[420px] mx-auto pt-6 sm:pt-12">
      <div className="bg-white dark:bg-[#1C1C1E] border border-black/[0.06] dark:border-white/[0.08] rounded-[26px] p-7 sm:p-9 shadow-apple-lg">
        {/* Ícono y Título estilo Apple ID */}
        <div className="text-center mb-7">
          <img
            src="/brand/logo.png"
            alt="MotoControl"
            className="h-10 w-auto mx-auto mb-4 dark:hidden"
          />
          <img
            src="/brand/logo-dark.png"
            alt="MotoControl"
            className="h-10 w-auto mx-auto mb-4 hidden dark:block"
          />
          <p className="text-[14px] text-[#86868B] mt-1">
            Inicia sesión para gestionar el mantenimiento preventivo de tus motocicletas
          </p>
        </div>

        {/* Segmented Control */}
        {(mode === 'login' || mode === 'register') && (
          <div className="grid grid-cols-2 p-1 bg-[#F5F5F7] dark:bg-[#2C2C2E] rounded-full mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setRegStep('form');
                setError('');
              }}
              className={`py-2 rounded-full text-[13px] font-semibold transition-all ${
                mode === 'login'
                  ? 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white shadow-xs'
                  : 'text-[#86868B]'
              }`}
            >
              Iniciar Sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setRegStep('form');
                setError('');
              }}
              className={`py-2 rounded-full text-[13px] font-semibold transition-all ${
                mode === 'register'
                  ? 'bg-white dark:bg-[#1C1C1E] text-[#1D1D1F] dark:text-white shadow-xs'
                  : 'text-[#86868B]'
              }`}
            >
              Crear Cuenta
            </button>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#FF3B30]/10 border border-[#FF3B30]/25 text-[#FF3B30] text-[13px] font-medium">
            {error}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 p-3.5 rounded-2xl bg-[#0071E3]/10 border border-[#0071E3]/25 text-[#0071E3] dark:text-[#0A84FF] text-[13px]">
            <p>{infoMsg}</p>
            {generatedToken && (
              <div className="mt-2.5 pt-2.5 border-t border-[#0071E3]/20">
                <p className="font-mono text-[11px] mb-1.5">Token generado (1h): {generatedToken}</p>
                <button
                  type="button"
                  onClick={() => {
                    setMode('reset');
                    setResetStep('form');
                    setError('');
                  }}
                  className="font-semibold text-xs inline-flex items-center gap-1 hover:underline"
                >
                  <span>Continuar al cambio de contraseña</span>
                  <IconChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        )}

        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1.5 ml-1">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={correo}
                onChange={(e) => setCorreo(e.target.value)}
                placeholder="nombre@correo.com"
                className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#0071E3] focus:bg-white dark:focus:bg-[#1C1C1E] outline-none text-[15px] transition"
              />
            </div>

            <div>
              <div className="flex justify-between items-center mb-1.5 ml-1">
                <label className="text-[12px] font-medium text-[#86868B]">Contraseña</label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot');
                    setResetStep('form');
                    setError('');
                    setInfoMsg('');
                  }}
                  className="text-[12px] font-medium text-[#0071E3] dark:text-[#0A84FF] hover:underline"
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showLoginPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-12 pl-4 pr-12 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#0071E3] focus:bg-white dark:focus:bg-[#1C1C1E] outline-none text-[15px] transition"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPass((v) => !v)}
                  aria-label={showLoginPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white transition"
                >
                  {showLoginPass ? (
                    <IconEyeOff className="w-4 h-4" />
                  ) : (
                    <IconEye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full h-12 rounded-[14px] bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.99] text-white font-semibold text-[15px] transition shadow-sm mt-2"
            >
              Continuar
            </button>
          </form>
        )}

        {mode === 'register' && regStep === 'form' && (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1.5 ml-1">
                Nombre completo
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej. Carlos Andrés Gómez"
                className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#0071E3] outline-none text-[15px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1.5 ml-1">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={regCorreo}
                onChange={(e) => setRegCorreo(e.target.value)}
                placeholder="carlos@correo.com"
                className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#0071E3] outline-none text-[15px]"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1.5 ml-1">
                Contraseña
              </label>
              <div className="relative">
                <input
                  type={showRegPass ? 'text' : 'password'}
                  required
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="w-full h-12 pl-4 pr-12 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] border border-transparent focus:border-[#0071E3] outline-none text-[15px]"
                />
                <button
                  type="button"
                  onClick={() => setShowRegPass((v) => !v)}
                  aria-label={showRegPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white transition"
                >
                  {showRegPass ? (
                    <IconEyeOff className="w-4 h-4" />
                  ) : (
                    <IconEye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-[12px] text-[#6E6E73] dark:text-[#98989D] cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={aceptaTerminos}
                onChange={(e) => setAceptaTerminos(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded accent-[#0071E3]"
              />
              <span>
                Acepto los <strong>Términos y Condiciones</strong> y autorizo el tratamiento de datos conforme a la <strong>Ley 1581 de 2012</strong>.
              </span>
            </label>

            <button
              type="submit"
              className="w-full h-12 rounded-[14px] bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[15px] transition shadow-sm"
            >
              Crear Cuenta de Propietario
            </button>
          </form>
        )}

        {mode === 'register' && regStep === 'verify' && (
          <TwoFactorVerify
            correo={regCorreo}
            title="Verifica tu cuenta"
            onVerified={finalizarRegistro}
            onCancel={() => setRegStep('form')}
          />
        )}

        {mode === 'forgot' && (
          <form onSubmit={handleForgot} className="space-y-4">
            <h2 className="font-semibold text-[17px]">Recuperar acceso</h2>
            <p className="text-[13px] text-[#86868B]">
              Ingresa tu correo registrado para generar un enlace de un solo uso válido por 1 hora.
            </p>
            <input
              type="email"
              required
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="tu.correo@ejemplo.com"
              className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] outline-none text-[15px]"
            />
            <button
              type="submit"
              className="w-full h-12 rounded-[14px] bg-[#0071E3] text-white font-semibold text-[15px]"
            >
              Enviar enlace de recuperación
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setResetStep('form');
                setError('');
                setInfoMsg('');
              }}
              className="w-full text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white pt-1"
            >
              ← Volver al inicio de sesión
            </button>
          </form>
        )}

        {mode === 'reset' && resetStep === 'form' && (
          <form onSubmit={handleReset} className="space-y-4">
            <div className="flex items-center gap-2 text-[#0071E3]">
              <IconLock className="w-5 h-5" />
              <h2 className="font-semibold text-[17px]">Nueva contraseña</h2>
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                Token de verificación
              </label>
              <input
                type="text"
                required
                value={resetTokenInput}
                onChange={(e) => setResetTokenInput(e.target.value)}
                className="w-full h-11 px-3.5 rounded-[12px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-[#86868B] mb-1">
                Nueva contraseña
              </label>
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] text-[15px]"
              />
            </div>
            <button
              type="submit"
              className="w-full h-12 rounded-[14px] bg-[#34C759] text-white font-semibold text-[15px]"
            >
              Actualizar contraseña
            </button>
          </form>
        )}

        {mode === 'reset' && resetStep === 'verify' && (
          <TwoFactorVerify
            correo={forgotEmail}
            title="Verifica el cambio de contraseña"
            onVerified={finalizarReset}
            onCancel={() => setResetStep('form')}
          />
        )}
      </div>
    </div>
  );
};
