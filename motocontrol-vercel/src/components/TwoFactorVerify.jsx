import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import { IconLock, IconMail } from './Icons';

export const TwoFactorVerify = ({
  correo,
  title = 'Verificación en 2 pasos',
  onVerified,
  onCancel,
}) => {
  const { generarCodigo2FA, verificarCodigo2FA, verificarBiometria2FA } = useApp();
  const [codigo, setCodigo] = useState('');
  const [codigoDemo, setCodigoDemo] = useState('');
  const [error, setError] = useState('');
  const [bioCargando, setBioCargando] = useState(false);
  const enviadoRef = useRef(false);

  useEffect(() => {
    if (enviadoRef.current) return;
    enviadoRef.current = true;
    const res = generarCodigo2FA(correo);
    if (res.ok) setCodigoDemo(res.codigo);
    else setError(res.error);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleVerificar = (e) => {
    e.preventDefault();
    setError('');
    const res = verificarCodigo2FA(correo, codigo);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onVerified();
  };

  const handleBiometria = async () => {
    setError('');
    setBioCargando(true);
    const res = await verificarBiometria2FA(correo);
    setBioCargando(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    onVerified();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="w-9 h-9 rounded-[11px] bg-[#0071E3]/10 text-[#0071E3] dark:text-[#0A84FF] flex items-center justify-center shrink-0">
          <IconLock className="w-4 h-4" />
        </div>
        <div>
          <h2 className="font-semibold text-[16px] tracking-tight">{title}</h2>
          <p className="text-[12px] text-[#86868B]">
            Protege tu cuenta con un código enviado a tu correo o con tu huella/rostro.
          </p>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-[#0071E3]/10 border border-[#0071E3]/25 text-[12px] text-[#0071E3] dark:text-[#0A84FF]">
        <p className="font-semibold inline-flex items-center gap-1.5">
          <IconMail className="w-3.5 h-3.5" />
          Código enviado a: {correo || 'tu correo registrado'}
        </p>
        {codigoDemo && (
          <p className="mt-1.5">
            Código de demostración (no se envía correo real):{' '}
            <span className="font-mono font-bold tracking-[0.2em]">{codigoDemo}</span>
          </p>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-2xl bg-[#FF3B30]/10 text-[#FF3B30] text-[12px] font-medium">
          {error}
        </div>
      )}

      <form onSubmit={handleVerificar} className="space-y-3.5">
        <div>
          <label className="block text-[12px] font-medium text-[#86868B] mb-1">
            Código de 6 dígitos *
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={codigo}
            onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))}
            placeholder="123456"
            className="w-full h-12 px-4 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] font-mono text-[20px] tracking-[0.35em] text-center outline-none focus:ring-2 focus:ring-[#0071E3]"
          />
        </div>

        <button
          type="submit"
          className="w-full h-11 rounded-[14px] bg-[#0071E3] hover:bg-[#0077ED] text-white font-semibold text-[14px] transition shadow-sm"
        >
          Verificar código
        </button>

        <button
          type="button"
          onClick={handleBiometria}
          disabled={bioCargando}
          className="w-full h-11 rounded-[14px] bg-[#F5F5F7] dark:bg-[#2C2C2E] hover:bg-[#E8E8ED] dark:hover:bg-[#3A3A3C] font-semibold text-[14px] inline-flex items-center justify-center gap-2 transition disabled:opacity-50"
        >
          <IconLock className="w-4 h-4" />
          {bioCargando ? 'Verificando...' : 'Usar huella / reconocimiento facial'}
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="w-full text-[13px] font-medium text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white pt-1"
          >
            ← Volver
          </button>
        )}
      </form>
    </div>
  );
};
