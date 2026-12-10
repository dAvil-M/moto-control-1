import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import {
  INITIAL_USERS,
  INITIAL_MOTORCYCLES,
  INITIAL_CATALOG,
  INITIAL_ODOMETER_READINGS,
  INITIAL_MAINTENANCES,
  INITIAL_ALERT_PARAMETERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTIFICATIONS,
} from '../data/mockData';
import {
  calcularUsoDiarioPromedio,
  evaluarEstadoMantenimiento,
  parseLocalDate,
} from '../utils/alertEngine';
import { obtenerFechaHoyLocal } from '../utils/dateHelper';

const STORAGE_KEY = 'motocontrol_apple_state_v33';

const loadSavedState = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

const AppContext = createContext(null);

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe utilizarse dentro de AppProvider');
  return ctx;
};

export const AppProvider = ({ children }) => {
  const saved = useMemo(() => loadSavedState(), []);

  const [darkMode, setDarkMode] = useState(saved?.darkMode ?? false);
  const [isOffline, setIsOffline] = useState(false);
  const [lastSyncAt, setLastSyncAt] = useState(new Date().toISOString());
  const [activeTab, setActiveTab] = useState(saved?.activeTab ?? 'dashboard');

  const [users, setUsers] = useState(saved?.users ?? INITIAL_USERS);
  const [motorcycles, setMotorcycles] = useState(saved?.motorcycles ?? INITIAL_MOTORCYCLES);
  const [catalog, setCatalog] = useState(saved?.catalog ?? INITIAL_CATALOG);
  const [odometerReadings, setOdometerReadings] = useState(
    saved?.odometerReadings ?? INITIAL_ODOMETER_READINGS
  );
  const [maintenances, setMaintenances] = useState(
    saved?.maintenances ?? INITIAL_MAINTENANCES
  );
  const [alertParams, setAlertParams] = useState(
    saved?.alertParams ?? INITIAL_ALERT_PARAMETERS
  );
  const [auditLogs, setAuditLogs] = useState(saved?.auditLogs ?? INITIAL_AUDIT_LOGS);
  const [notifications, setNotifications] = useState(
    saved?.notifications ?? INITIAL_NOTIFICATIONS
  );

  // Sesión: inicia sin usuario (pantalla de acceso) hasta que el usuario inicie sesión o se registre
  const [currentUserId, setCurrentUserId] = useState(
    saved?.currentUserId !== undefined ? saved.currentUserId : null
  );
  const [selectedMotoId, setSelectedMotoId] = useState(saved?.selectedMotoId ?? 101);
  const [recoveryTokens, setRecoveryTokens] = useState([]);
  const [toast, setToast] = useState(null);
  const [textScale, setTextScale] = useState(saved?.textScale ?? 1.1);
  const [twoFactorChallenge, setTwoFactorChallenge] = useState(null);

  // Persistencia automática en localStorage para que todo lo que hagas se guarde
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          darkMode,
          textScale,
          activeTab,
          users,
          motorcycles,
          catalog,
          odometerReadings,
          maintenances,
          alertParams,
          auditLogs,
          notifications,
          currentUserId,
          selectedMotoId,
        })
      );
    } catch {
      // Ignorar errores de cuota
    }
  }, [
    darkMode,
    textScale,
    activeTab,
    users,
    motorcycles,
    catalog,
    odometerReadings,
    maintenances,
    alertParams,
    auditLogs,
    notifications,
    currentUserId,
    selectedMotoId,
  ]);

  const showToast = (message, type = 'success') => {
    setToast({ id: Date.now(), message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 3800);
  };

  const resetDemoData = () => {
    localStorage.removeItem(STORAGE_KEY);
    setUsers(INITIAL_USERS);
    setMotorcycles(INITIAL_MOTORCYCLES);
    setCatalog(INITIAL_CATALOG);
    setOdometerReadings(INITIAL_ODOMETER_READINGS);
    setMaintenances(INITIAL_MAINTENANCES);
    setAlertParams(INITIAL_ALERT_PARAMETERS);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCurrentUserId(1);
    setSelectedMotoId(101);
    setActiveTab('dashboard');
    showToast('Datos de demostración restaurados al estado original.', 'info');
  };

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }, [darkMode]);

  // Accesibilidad: escala de texto global (como zoom de navegador)
  useEffect(() => {
    document.documentElement.style.zoom = String(textScale);
  }, [textScale]);

  // MÓDULO 0: VERIFICACIÓN EN 2 PASOS (RF: seguridad de cuenta)
  const generarCodigo2FA = (correo) => {
    const clean = (correo || '').trim().toLowerCase();
    if (!clean) return { ok: false, error: 'Se requiere un correo para enviar el código.' };
    const codigo = String(Math.floor(100000 + Math.random() * 900000));
    const expira = Date.now() + 5 * 60 * 1000;
    setTwoFactorChallenge({ correo: clean, codigo, expira, verificado: false });
    showToast('Código de verificación enviado al correo (modo demo).', 'info');
    return { ok: true, codigo, expiraEnSegundos: 300 };
  };

  const verificarCodigo2FA = (correo, codigo) => {
    const clean = (correo || '').trim().toLowerCase();
    const reto = twoFactorChallenge;
    if (!reto || reto.correo !== clean) {
      return { ok: false, error: 'Solicita un nuevo código de verificación.' };
    }
    if (Date.now() > reto.expira) {
      return { ok: false, error: 'El código expiró. Solicita uno nuevo.' };
    }
    if (String(codigo || '').trim() !== reto.codigo) {
      return { ok: false, error: 'Código incorrecto. Verifica e intenta de nuevo.' };
    }
    setTwoFactorChallenge({ ...reto, verificado: true });
    return { ok: true };
  };

  const verificarBiometria2FA = async (correo) => {
    const clean = (correo || '').trim().toLowerCase();
    try {
      if (!window.isSecureContext || !window.PublicKeyCredential) {
        return {
          ok: false,
          error: 'La biometría requiere conexión segura (HTTPS) y un dispositivo compatible. Usa el código.',
        };
      }
      const disponible = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.();
      if (!disponible) {
        return {
          ok: false,
          error: 'Este dispositivo no tiene huella/rostro configurado. Usa el código.',
        };
      }
      const challenge = new Uint8Array(32);
      window.crypto.getRandomValues(challenge);
      const userId = new Uint8Array(16);
      window.crypto.getRandomValues(userId);
      await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: 'MotoControl' },
          user: {
            id: userId,
            name: clean || 'usuario@motocontrol',
            displayName: clean || 'Usuario MotoControl',
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 },
            { type: 'public-key', alg: -257 },
          ],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
            residentKey: 'preferred',
          },
          timeout: 60000,
          attestation: 'none',
        },
      });
      setTwoFactorChallenge({
        correo: clean,
        codigo: null,
        expira: Date.now() + 5 * 60 * 1000,
        verificado: true,
      });
      showToast('Identidad verificada con huella/rostro.');
      return { ok: true };
    } catch {
      return {
        ok: false,
        error: 'No se pudo completar la verificación biométrica. Usa el código.',
      };
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setLastSyncAt(new Date().toISOString());
      showToast('Conexión restablecida. Datos sincronizados.', 'success');
    };
    const handleOffline = () => {
      setIsOffline(true);
      showToast('Sin conexión. Modo PWA de solo lectura activado.', 'warning');
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const currentUser = useMemo(
    () => users.find((u) => u.idUsuario === currentUserId) || null,
    [users, currentUserId]
  );

  const userMotorcycles = useMemo(() => {
    if (!currentUser) return [];
    return motorcycles.filter(
      (m) => m.idUsuario === currentUser.idUsuario && m.estado === 'Activa'
    );
  }, [motorcycles, currentUser]);

  useEffect(() => {
    if (userMotorcycles.length > 0) {
      const exists = userMotorcycles.some((m) => m.idMotocicleta === selectedMotoId);
      if (!exists) setSelectedMotoId(userMotorcycles[0].idMotocicleta);
    } else {
      setSelectedMotoId(null);
    }
  }, [userMotorcycles, selectedMotoId]);

  const activeMoto = useMemo(
    () => userMotorcycles.find((m) => m.idMotocicleta === selectedMotoId) || null,
    [userMotorcycles, selectedMotoId]
  );

  const registrarAuditoria = (usuarioObj, accion, modulo, descripcion) => {
    const nuevoRegistro = {
      idAuditoria: Date.now() + Math.floor(Math.random() * 100),
      idUsuario: usuarioObj?.idUsuario || 0,
      usuarioNombre: usuarioObj?.nombre || 'Sistema',
      accion,
      modulo,
      descripcion,
      fechaHora: new Date().toISOString(),
    };
    setAuditLogs((prev) => [nuevoRegistro, ...prev]);
  };

  const checkOnlineWrite = () => {
    if (isOffline) {
      showToast('Modo sin conexión: esta operación requiere internet.', 'error');
      return false;
    }
    setLastSyncAt(new Date().toISOString());
    return true;
  };

  // MÓDULO 1: AUTENTICACIÓN
  const login = (correo, password) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Sin conexión a internet.' };
    const cleanEmail = correo.trim().toLowerCase();
    const user = users.find((u) => u.correo.toLowerCase() === cleanEmail);

    if (!user) {
      return { ok: false, error: 'Credenciales inválidas. Verifica tu correo y contraseña.' };
    }

    if (user.bloqueadoHasta && new Date(user.bloqueadoHasta) > new Date()) {
      const minsRestantes = Math.ceil(
        (new Date(user.bloqueadoHasta) - new Date()) / (1000 * 60)
      );
      return {
        ok: false,
        error: `Cuenta bloqueada temporalmente. Intenta en ${minsRestantes} minuto(s).`,
      };
    }

    if (user.estado !== 'Activo') {
      return {
        ok: false,
        error: 'Cuenta deshabilitada. Contacta al Administrador del sistema.',
      };
    }

    if (user.passwordDemo !== password) {
      const nuevosIntentos = (user.intentosFallidos || 0) + 1;
      const bloquear = nuevosIntentos >= 5;
      const bloqueadoHasta = bloquear
        ? new Date(Date.now() + 15 * 60 * 1000).toISOString()
        : null;

      setUsers((prev) =>
        prev.map((u) =>
          u.idUsuario === user.idUsuario
            ? { ...u, intentosFallidos: nuevosIntentos, bloqueadoHasta }
            : u
        )
      );

      if (bloquear) {
        registrarAuditoria(
          user,
          'BLOQUEO_SEGURIDAD',
          'Autenticación',
          'Cuenta bloqueada 15 min tras 5 intentos fallidos.'
        );
        return {
          ok: false,
          error: 'Has superado 5 intentos fallidos. Cuenta bloqueada durante 15 minutos.',
        };
      }

      return {
        ok: false,
        error: `Contraseña incorrecta. Intento ${nuevosIntentos} de 5.`,
      };
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.idUsuario === user.idUsuario
          ? { ...u, intentosFallidos: 0, bloqueadoHasta: null }
          : u
      )
    );
    setCurrentUserId(user.idUsuario);
    setActiveTab(user.rol === 'Administrador' ? 'admin' : 'dashboard');
    registrarAuditoria(
      user,
      'INICIO_SESION',
      'Autenticación',
      `Inicio de sesión exitoso (${user.rol}).`
    );
    showToast(`Hola de nuevo, ${user.nombre}`);
    return { ok: true };
  };

  const switchDemoRole = (rolDestino) => {
    const target = users.find((u) => u.rol === rolDestino && u.estado === 'Activo');
    if (!target) return;
    setCurrentUserId(target.idUsuario);
    setActiveTab(rolDestino === 'Administrador' ? 'admin' : 'dashboard');
    showToast(`Perfil activo: ${target.rol} (${target.nombre})`, 'info');
  };

  const registerUser = ({ nombre, correo, password, aceptaTerminos }) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Sin conexión a internet.' };
    if (!aceptaTerminos) {
      return {
        ok: false,
        error: 'Debes aceptar los Términos y la Política de Tratamiento de Datos (Ley 1581 de 2012).',
      };
    }
    const cleanEmail = correo.trim().toLowerCase();
    if (users.some((u) => u.correo.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Este correo electrónico ya se encuentra registrado.' };
    }
    if (password.length < 6) {
      return { ok: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    const ahora = new Date().toISOString();
    const nuevoUsuario = {
      idUsuario: Date.now(),
      nombre: nombre.trim(),
      correo: cleanEmail,
      contrasenaHash: `$2b$10$bcryptHash_${Date.now()}`,
      passwordDemo: password,
      rol: 'Propietario',
      estado: 'Activo',
      intentosFallidos: 0,
      bloqueadoHasta: null,
      notificacionesActivas: true,
      fechaAceptacionTerminos: ahora,
      fechaCreacion: ahora,
      fechaActualizacion: ahora,
    };

    setUsers((prev) => [...prev, nuevoUsuario]);
    setCurrentUserId(nuevoUsuario.idUsuario);
    setActiveTab('dashboard');
    registrarAuditoria(nuevoUsuario, 'REGISTRO_USUARIO', 'Usuarios', 'Nueva cuenta Propietario registrada.');
    showToast('Cuenta creada. Registra tu primera motocicleta.');
    return { ok: true };
  };

  const requestPasswordReset = (correo) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Sin conexión.' };
    const cleanEmail = correo.trim().toLowerCase();
    const user = users.find((u) => u.correo.toLowerCase() === cleanEmail && u.estado === 'Activo');

    let simulatedToken = null;
    if (user) {
      simulatedToken = `rst_${Math.random().toString(36).substring(2, 10)}`;
      const expira = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      setRecoveryTokens((prev) => [
        ...prev,
        {
          token: simulatedToken,
          idUsuario: user.idUsuario,
          correo: user.correo,
          fechaExpiracion: expira,
          usado: false,
        },
      ]);
      registrarAuditoria(user, 'SOLICITUD_RECUPERACION', 'Seguridad', 'Enlace de recuperación generado (1h).');
    }

    return {
      ok: true,
      message: 'Si el correo está registrado y activo, recibirás un enlace de un solo uso válido por 1 hora.',
      simulatedToken,
    };
  };

  const confirmPasswordReset = (token, newPassword) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Sin conexión.' };
    const record = recoveryTokens.find((t) => t.token === token);
    if (!record || record.usado || new Date(record.fechaExpiracion) < new Date()) {
      return { ok: false, error: 'El enlace de recuperación es inválido, ya fue usado o ha expirado.' };
    }
    if (newPassword.length < 6) {
      return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
    }

    setUsers((prev) =>
      prev.map((u) =>
        u.idUsuario === record.idUsuario
          ? {
              ...u,
              passwordDemo: newPassword,
              contrasenaHash: `$2b$10$bcryptReset_${Date.now()}`,
              intentosFallidos: 0,
              bloqueadoHasta: null,
              fechaActualizacion: new Date().toISOString(),
            }
          : u
      )
    );
    setRecoveryTokens((prev) =>
      prev.map((t) => (t.token === token ? { ...t, usado: true } : t))
    );
    showToast('Contraseña actualizada. Ya puedes iniciar sesión.');
    return { ok: true };
  };

  const logout = () => {
    if (currentUser) {
      registrarAuditoria(currentUser, 'CIERRE_SESION', 'Autenticación', 'Cierre de sesión.');
    }
    setCurrentUserId(null);
    showToast('Sesión cerrada de forma segura.', 'info');
  };

  // RF-03: Edición de perfil (nombre, correo, contraseña y foto)
  const updateUserProfile = ({ nombre, correo, password, foto }) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    if (!currentUser) return { ok: false, error: 'Sesión no válida.' };

    const cleanNombre = (nombre || '').trim();
    const cleanEmail = (correo || '').trim().toLowerCase();

    if (!cleanNombre) return { ok: false, error: 'El nombre no puede estar vacío.' };
    if (!cleanEmail) return { ok: false, error: 'El correo electrónico no puede estar vacío.' };
    if (users.some((u) => u.idUsuario !== currentUser.idUsuario && u.correo.toLowerCase() === cleanEmail)) {
      return { ok: false, error: 'Ese correo ya está registrado por otra cuenta.' };
    }

    let nuevaPassword = null;
    if (password) {
      if (password.length < 6) {
        return { ok: false, error: 'La nueva contraseña debe tener al menos 6 caracteres.' };
      }
      nuevaPassword = password;
    }

    const ahora = new Date().toISOString();
    setUsers((prev) =>
      prev.map((u) =>
        u.idUsuario === currentUser.idUsuario
          ? {
              ...u,
              nombre: cleanNombre,
              correo: cleanEmail,
              ...(foto !== undefined ? { foto } : {}),
              ...(nuevaPassword
                ? {
                    passwordDemo: nuevaPassword,
                    contrasenaHash: `$2b$10$bcryptEdit_${Date.now()}`,
                  }
                : {}),
              fechaActualizacion: ahora,
            }
          : u
      )
    );
    registrarAuditoria(
      currentUser,
      'ACTUALIZAR_PERFIL',
      'Usuarios',
      `Actualizó sus datos de perfil${nuevaPassword ? ' y contraseña' : ''}.`
    );
    showToast('Datos de perfil actualizados correctamente.');
    return { ok: true };
  };

  // MÓDULO 2: MOTOCICLETAS Y KILOMETRAJE
  const registerMotorcycle = ({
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
  }) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    const cleanPlaca = placa.trim().toUpperCase();
    if (!cleanPlaca || !marca.trim() || !modelo.trim()) {
      return { ok: false, error: 'Placa, marca y modelo son obligatorios.' };
    }
    if (motorcycles.some((m) => m.placa.toUpperCase() === cleanPlaca)) {
      return {
        ok: false,
        error: `La placa ${cleanPlaca} ya está registrada. Si es un traspaso, solicita la reasignación al Administrador.`,
      };
    }
    const kmInicial = Number(kilometrajeActual);
    if (isNaN(kmInicial) || kmInicial < 0) {
      return { ok: false, error: 'El kilometraje inicial debe ser mayor o igual a 0.' };
    }

    const ahora = new Date().toISOString();
    const anioNum = Number(anio);
    const cilindrajeNum = Number(cilindraje);
    const nuevaMoto = {
      idMotocicleta: Date.now(),
      idUsuario: currentUser.idUsuario,
      placa: cleanPlaca,
      marca: marca.trim(),
      modelo: modelo.trim(),
      anio: Number.isFinite(anioNum) && anioNum > 0 ? anioNum : new Date().getFullYear(),
      cilindraje: Number.isFinite(cilindrajeNum) ? cilindrajeNum : 150,
      tipoMoto: tipoMoto?.trim() || '',
      combustible: combustible?.trim() || 'Gasolina',
      color: color?.trim() || '',
      chasis: chasis?.trim().toUpperCase() || '',
      detalles: detalles?.trim() || '',
      kilometrajeActual: kmInicial,
      estado: 'Activa',
      fechaRegistro: obtenerFechaHoyLocal(),
      fechaCreacion: ahora,
      fechaActualizacion: ahora,
    };

    const primeraLectura = {
      idLectura: Date.now() + 1,
      idMotocicleta: nuevaMoto.idMotocicleta,
      kilometraje: kmInicial,
      fechaRegistro: ahora,
      origen: 'Registro Inicial',
    };

    setMotorcycles((prev) => [...prev, nuevaMoto]);
    setOdometerReadings((prev) => [...prev, primeraLectura]);
    setSelectedMotoId(nuevaMoto.idMotocicleta);
    registrarAuditoria(currentUser, 'CREAR_MOTOCICLETA', 'Motocicletas', `Registró moto ${cleanPlaca} (${marca} ${modelo}).`);
    showToast(`Motocicleta ${cleanPlaca} agregada a tu garaje.`);
    return { ok: true };
  };

  const updateMotorcycle = (idMotocicleta, { marca, modelo, anio, cilindraje }) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    setMotorcycles((prev) =>
      prev.map((m) =>
        m.idMotocicleta === idMotocicleta
          ? {
              ...m,
              marca: marca.trim(),
              modelo: modelo.trim(),
              anio: Number(anio),
              cilindraje: Number(cilindraje),
              fechaActualizacion: new Date().toISOString(),
            }
          : m
      )
    );
    const moto = motorcycles.find((m) => m.idMotocicleta === idMotocicleta);
    registrarAuditoria(currentUser, 'EDITAR_MOTOCICLETA', 'Motocicletas', `Editó datos técnicos de placa ${moto?.placa}.`);
    showToast('Ficha vehicular actualizada.');
    return { ok: true };
  };

  const deactivateMotorcycle = (idMotocicleta) => {
    if (!checkOnlineWrite()) return;
    const moto = motorcycles.find((m) => m.idMotocicleta === idMotocicleta);
    setMotorcycles((prev) =>
      prev.map((m) =>
        m.idMotocicleta === idMotocicleta
          ? { ...m, estado: 'Inactiva', fechaActualizacion: new Date().toISOString() }
          : m
      )
    );
    registrarAuditoria(currentUser, 'DESACTIVAR_MOTOCICLETA', 'Motocicletas', `Desactivó placa ${moto?.placa} conservando historial.`);
    showToast(`Motocicleta ${moto?.placa} desactivada. Su historial se conserva.`, 'info');
  };

  const updateOdometer = (idMotocicleta, nuevoKm, origen = 'Actualización Manual') => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    const moto = motorcycles.find((m) => m.idMotocicleta === idMotocicleta);
    if (!moto) return { ok: false, error: 'Motocicleta no encontrada.' };

    const valor = Number(nuevoKm);
    if (isNaN(valor) || valor < moto.kilometrajeActual) {
      return {
        ok: false,
        error: `El nuevo kilometraje (${valor.toLocaleString('es-CO')} km) no puede ser menor al actual (${moto.kilometrajeActual.toLocaleString('es-CO')} km).`,
      };
    }

    const ahora = new Date().toISOString();
    setMotorcycles((prev) =>
      prev.map((m) =>
        m.idMotocicleta === idMotocicleta
          ? { ...m, kilometrajeActual: valor, fechaActualizacion: ahora }
          : m
      )
    );

    setOdometerReadings((prev) => [
      ...prev,
      {
        idLectura: Date.now() + Math.floor(Math.random() * 50),
        idMotocicleta,
        kilometraje: valor,
        fechaRegistro: ahora,
        origen,
      },
    ]);
    registrarAuditoria(
      currentUser,
      'ACTUALIZAR_KILOMETRAJE',
      'Motocicletas',
      `Odómetro ${moto.placa} actualizado de ${moto.kilometrajeActual} km a ${valor} km.`
    );
    showToast(`Odómetro actualizado a ${valor.toLocaleString('es-CO')} km.`);
    return { ok: true };
  };

  // MÓDULO 3: AGENDA Y MANTENIMIENTOS
  const scheduleMaintenance = ({
    idMotocicleta,
    idTipoMantenimiento,
    fechaProgramada,
    kilometrajeMeta,
    observaciones,
  }) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    const moto = motorcycles.find((m) => m.idMotocicleta === idMotocicleta);
    if (!moto) return { ok: false, error: 'Selecciona una motocicleta válida.' };

    const kmMetaNum = kilometrajeMeta ? Number(kilometrajeMeta) : null;
    if (kmMetaNum !== null && kmMetaNum <= moto.kilometrajeActual) {
      return {
        ok: false,
        error: `El kilometraje objetivo debe superar el odómetro actual (${moto.kilometrajeActual.toLocaleString('es-CO')} km).`,
      };
    }
    if (!kmMetaNum && !fechaProgramada) {
      return { ok: false, error: 'Define al menos un kilometraje objetivo o una fecha estimada.' };
    }

    const ahora = new Date().toISOString();
    const nuevoMantenimiento = {
      idMantenimiento: Date.now(),
      idMotocicleta,
      idTipoMantenimiento: Number(idTipoMantenimiento),
      idUsuarioRegistro: currentUser.idUsuario,
      fechaProgramada: fechaProgramada || null,
      kilometrajeMeta: kmMetaNum,
      fechaRealizacion: null,
      kilometrajeRealizacion: null,
      costo: null,
      estado: 'Pendiente',
      observaciones: observaciones?.trim() || '',
      fechaCreacion: ahora,
      fechaActualizacion: ahora,
    };

    setMaintenances((prev) => [nuevoMantenimiento, ...prev]);
    const srv = catalog.find((c) => c.idTipoMantenimiento === Number(idTipoMantenimiento));
    registrarAuditoria(
      currentUser,
      'PROGRAMAR_MANTENIMIENTO',
      'Mantenimientos',
      `Programó "${srv?.nombreServicio}" para ${moto.placa}.`
    );
    showToast('Servicio preventivo agendado.');
    return { ok: true };
  };

  const completeMaintenance = ({
    idMantenimiento = null,
    idMotocicleta,
    idTipoMantenimiento,
    fechaRealizacion,
    kilometrajeRealizacion,
    costo,
    observaciones,
    repuestos = [],
  }) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    const moto = motorcycles.find((m) => m.idMotocicleta === idMotocicleta);
    if (!moto) return { ok: false, error: 'Motocicleta no válida.' };

    const kmNum = Number(kilometrajeRealizacion);

    // RF-12: normalizar repuestos (nombre, cantidad y costo unitario) y calcular subtotal
    const repuestosNormalizados = (Array.isArray(repuestos) ? repuestos : [])
      .filter((r) => r && String(r.nombre || '').trim())
      .map((r) => ({
        idRepuesto: Date.now() + Math.floor(Math.random() * 1000),
        nombre: String(r.nombre).trim(),
        cantidad: Math.max(0, Number(r.cantidad) || 0),
        costo: Math.max(0, Number(r.costo) || 0),
      }));
    const totalRepuestos = repuestosNormalizados.reduce(
      (sum, r) => sum + r.cantidad * r.costo,
      0
    );

    let costoNum = Number(costo);
    if ((isNaN(costoNum) || costoNum <= 0) && totalRepuestos > 0) {
      costoNum = totalRepuestos;
    }

    if (isNaN(costoNum) || costoNum <= 0) {
      return {
        ok: false,
        error: 'Ingresa un costo válido mayor a $0 COP o agrega repuestos con costo.',
      };
    }
    if (isNaN(kmNum) || kmNum < moto.kilometrajeActual) {
      return {
        ok: false,
        error: `El kilometraje de realización (${kmNum} km) no puede ser menor al odómetro actual (${moto.kilometrajeActual.toLocaleString('es-CO')} km).`,
      };
    }

    const ahora = new Date().toISOString();
    const fechaFinal = fechaRealizacion || ahora.split('T')[0];

    if (idMantenimiento) {
      setMaintenances((prev) =>
        prev.map((item) =>
          item.idMantenimiento === idMantenimiento
            ? {
                ...item,
                estado: 'Completado',
                fechaRealizacion: fechaFinal,
                kilometrajeRealizacion: kmNum,
                costo: costoNum,
                repuestos:
                  repuestosNormalizados.length > 0
                    ? repuestosNormalizados
                    : item.repuestos || [],
                observaciones: observaciones?.trim() || item.observaciones,
                leida: true,
                idUsuarioRegistro: currentUser.idUsuario,
                fechaActualizacion: ahora,
              }
            : item
        )
      );
    } else {
      const directo = {
        idMantenimiento: Date.now(),
        idMotocicleta,
        idTipoMantenimiento: Number(idTipoMantenimiento),
        idUsuarioRegistro: currentUser.idUsuario,
        fechaProgramada: fechaFinal,
        kilometrajeMeta: kmNum,
        fechaRealizacion: fechaFinal,
        kilometrajeRealizacion: kmNum,
        costo: costoNum,
        repuestos: repuestosNormalizados,
        estado: 'Completado',
        observaciones: observaciones?.trim() || '',
        fechaCreacion: ahora,
        fechaActualizacion: ahora,
      };
      setMaintenances((prev) => [directo, ...prev]);
    }

    if (kmNum >= moto.kilometrajeActual) {
      setMotorcycles((prev) =>
        prev.map((m) =>
          m.idMotocicleta === idMotocicleta
            ? { ...m, kilometrajeActual: kmNum, fechaActualizacion: ahora }
            : m
        )
      );
      setOdometerReadings((prev) => [
        ...prev,
        {
          idLectura: Date.now() + 2,
          idMotocicleta,
          kilometraje: kmNum,
          fechaRegistro: ahora,
          origen: 'Mantenimiento Realizado',
        },
      ]);
    }

    const srv = catalog.find((c) => c.idTipoMantenimiento === Number(idTipoMantenimiento));
    registrarAuditoria(
      currentUser,
      'COMPLETAR_MANTENIMIENTO',
      'Mantenimientos',
      `Registró ejecución de "${srv?.nombreServicio}" en ${moto.placa} (${kmNum} km) con ${repuestosNormalizados.length} repuesto(s).`
    );
    showToast('Mantenimiento registrado como Completado.');
    return { ok: true };
  };

  // RF-16: Marcar alerta como leída
  const marcarAlertaLeida = (idMantenimiento) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    const item = maintenances.find((m) => m.idMantenimiento === idMantenimiento);
    if (!item) return { ok: false, error: 'Alerta no encontrada.' };
    const srv = catalog.find((c) => c.idTipoMantenimiento === item.idTipoMantenimiento);

    setMaintenances((prev) =>
      prev.map((m) =>
        m.idMantenimiento === idMantenimiento
          ? { ...m, leida: true, fechaActualizacion: new Date().toISOString() }
          : m
      )
    );
    registrarAuditoria(
      currentUser,
      'ALERTA_MARCADA_LEIDA',
      'Alertas',
      `Marcó como leída la alerta de "${srv?.nombreServicio || 'servicio'}".`
    );
    showToast('Alerta marcada como leída.', 'info');
    return { ok: true };
  };

  // RF-16: Posponer alerta (reprograma la fecha límite)
  const posponerAlerta = (idMantenimiento, dias = 7) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión a internet.' };
    const item = maintenances.find((m) => m.idMantenimiento === idMantenimiento);
    if (!item) return { ok: false, error: 'Alerta no encontrada.' };

    const base = item.fechaProgramada ? parseLocalDate(item.fechaProgramada) : new Date();
    base.setHours(0, 0, 0, 0);
    base.setDate(base.getDate() + Number(dias));
    const nuevaFecha = `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(
      base.getDate()
    ).padStart(2, '0')}`;

    const srv = catalog.find((c) => c.idTipoMantenimiento === item.idTipoMantenimiento);
    setMaintenances((prev) =>
      prev.map((m) =>
        m.idMantenimiento === idMantenimiento
          ? {
              ...m,
              fechaProgramada: nuevaFecha,
              leida: false,
              fechaActualizacion: new Date().toISOString(),
            }
          : m
      )
    );
    registrarAuditoria(
      currentUser,
      'ALERTA_POSPUESTA',
      'Alertas',
      `Pospuso ${dias} día(s) la alerta de "${srv?.nombreServicio || 'servicio'}" hasta ${nuevaFecha}.`
    );
    showToast(`Alerta pospuesta ${dias} día(s).`, 'info');
    return { ok: true };
  };

  // MÓDULO 4: NOTIFICACIONES
  const toggleEmailNotifications = () => {
    if (!checkOnlineWrite()) return;
    const nuevoEstado = !currentUser.notificacionesActivas;
    setUsers((prev) =>
      prev.map((u) =>
        u.idUsuario === currentUser.idUsuario
          ? { ...u, notificacionesActivas: nuevoEstado }
          : u
      )
    );
    showToast(
      nuevoEstado
        ? 'Notificaciones por correo activadas.'
        : 'Notificaciones por correo pausadas. Las alertas en panel siguen activas.',
      'info'
    );
  };

  const runDailyNotificationJob = () => {
    if (!checkOnlineWrite()) return;
    let enviadas = 0;

    motorcycles
      .filter((m) => m.estado === 'Activa')
      .forEach((moto) => {
        const owner = users.find((u) => u.idUsuario === moto.idUsuario);
        if (!owner || !owner.notificacionesActivas) return;

        const lecturasMoto = odometerReadings.filter((l) => l.idMotocicleta === moto.idMotocicleta);
        const usoDiario = calcularUsoDiarioPromedio(lecturasMoto);

        maintenances
          .filter((mt) => mt.idMotocicleta === moto.idMotocicleta && mt.estado === 'Pendiente')
          .forEach((mt) => {
            const tipo = catalog.find((c) => c.idTipoMantenimiento === mt.idTipoMantenimiento);
            const evalRes = evaluarEstadoMantenimiento({
              mantenimiento: mt,
              moto,
              tipoServicio: tipo,
              parametros: alertParams,
              usoDiarioPromedio: usoDiario,
            });

            if (evalRes.estadoAlerta === 'Próximo' || evalRes.estadoAlerta === 'Vencido') {
              const yaNotificado = notifications.some(
                (n) =>
                  n.idMantenimiento === mt.idMantenimiento &&
                  n.estadoAlerta === evalRes.estadoAlerta
              );
              if (!yaNotificado) {
                enviadas += 1;
                setNotifications((prev) => [
                  {
                    idNotificacion: Date.now() + enviadas,
                    idUsuario: owner.idUsuario,
                    idMantenimiento: mt.idMantenimiento,
                    placa: moto.placa,
                    servicio: tipo?.nombreServicio || 'Servicio preventivo',
                    estadoAlerta: evalRes.estadoAlerta,
                    canal: 'Correo Electrónico',
                    estadoEnvio: 'Enviado',
                    fechaEnvio: new Date().toISOString(),
                  },
                  ...prev,
                ]);
              }
            }
          });
      });

    showToast(
      enviadas > 0
        ? `Cron diario ejecutado: ${enviadas} notificación(es) nueva(s) enviada(s).`
        : 'Cron diario ejecutado: sin nuevos cambios de estado pendientes de aviso.',
      'info'
    );
  };

  // MÓDULO 5: ADMINISTRACIÓN
  const saveCatalogItem = (item) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión.' };
    const km = item.intervaloKm ? Number(item.intervaloKm) : null;
    const meses = item.intervaloMeses ? Number(item.intervaloMeses) : null;

    if ((!km || km <= 0) && (!meses || meses <= 0)) {
      return {
        ok: false,
        error: 'Define al menos una periodicidad positiva en kilómetros o meses.',
      };
    }

    if (item.idTipoMantenimiento) {
      setCatalog((prev) =>
        prev.map((c) =>
          c.idTipoMantenimiento === item.idTipoMantenimiento
            ? {
                ...c,
                nombreServicio: item.nombreServicio.trim(),
                descripcion: item.descripcion.trim(),
                intervaloKm: km,
                intervaloMeses: meses,
                estado: item.estado || 'Activo',
              }
            : c
        )
      );
      registrarAuditoria(currentUser, 'EDITAR_CATALOGO', 'Catálogo', `Editó servicio "${item.nombreServicio}".`);
      showToast('Servicio actualizado en el catálogo.');
    } else {
      const nuevo = {
        idTipoMantenimiento: Date.now(),
        nombreServicio: item.nombreServicio.trim(),
        descripcion: item.descripcion.trim(),
        intervaloKm: km,
        intervaloMeses: meses,
        estado: 'Activo',
      };
      setCatalog((prev) => [...prev, nuevo]);
      registrarAuditoria(currentUser, 'CREAR_CATALOGO', 'Catálogo', `Creó servicio "${item.nombreServicio}".`);
      showToast('Nuevo servicio agregado al catálogo.');
    }
    return { ok: true };
  };

  const toggleUserStatus = (idUsuario) => {
    if (!checkOnlineWrite()) return;
    if (idUsuario === currentUser.idUsuario) {
      showToast('No puedes desactivar tu propia cuenta activa.', 'error');
      return;
    }
    const target = users.find((u) => u.idUsuario === idUsuario);
    const nuevoEstado = target.estado === 'Activo' ? 'Inactivo' : 'Activo';
    setUsers((prev) =>
      prev.map((u) => (u.idUsuario === idUsuario ? { ...u, estado: nuevoEstado } : u))
    );
    registrarAuditoria(
      currentUser,
      'CAMBIO_ESTADO_USUARIO',
      'Usuarios',
      `Cambió estado de ${target.correo} a ${nuevoEstado}.`
    );
    showToast(`Usuario ${target.nombre} ahora está ${nuevoEstado}.`);
  };

  const transferMotorcycle = (idMotocicleta, nuevoIdUsuario) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión.' };
    const moto = motorcycles.find((m) => m.idMotocicleta === Number(idMotocicleta));
    const nuevoDueno = users.find((u) => u.idUsuario === Number(nuevoIdUsuario));
    if (!moto || !nuevoDueno) {
      return { ok: false, error: 'Selecciona motocicleta y nuevo propietario válidos.' };
    }
    if (moto.idUsuario === nuevoDueno.idUsuario) {
      return { ok: false, error: 'La motocicleta ya pertenece a este usuario.' };
    }

    setMotorcycles((prev) =>
      prev.map((m) =>
        m.idMotocicleta === moto.idMotocicleta
          ? {
              ...m,
              idUsuario: nuevoDueno.idUsuario,
              estado: 'Activa',
              fechaActualizacion: new Date().toISOString(),
            }
          : m
      )
    );
    registrarAuditoria(
      currentUser,
      'TRASPASO_MOTOCICLETA',
      'Motocicletas',
      `Traspasó placa ${moto.placa} a ${nuevoDueno.nombre}. Costos previos protegidos.`
    );
    showToast(`Traspaso de placa ${moto.placa} completado hacia ${nuevoDueno.nombre}.`);
    return { ok: true };
  };

  const updateAlertThresholds = (umbralKm, umbralDias) => {
    if (!checkOnlineWrite()) return { ok: false, error: 'Requiere conexión.' };
    const km = Number(umbralKm);
    const dias = Number(umbralDias);
    if (isNaN(km) || km <= 0 || isNaN(dias) || dias <= 0) {
      return { ok: false, error: 'Los umbrales deben ser valores positivos mayores a 0.' };
    }
    setAlertParams({
      umbralKm: km,
      umbralDias: dias,
      fechaActualizacion: new Date().toISOString(),
    });
    registrarAuditoria(
      currentUser,
      'ACTUALIZAR_UMBRALES',
      'Parámetros',
      `Umbrales actualizados a ${km} km y ${dias} días.`
    );
    showToast('Umbrales globales actualizados.');
    return { ok: true };
  };

  const value = {
    darkMode,
    setDarkMode,
    textScale,
    setTextScale,
    isOffline,
    setIsOffline,
    lastSyncAt,
    activeTab,
    setActiveTab,
    users,
    motorcycles,
    userMotorcycles,
    activeMoto,
    selectedMotoId,
    setSelectedMotoId,
    catalog,
    odometerReadings,
    maintenances,
    alertParams,
    auditLogs,
    notifications,
    currentUser,
    toast,
    showToast,
    resetDemoData,
    login,
    switchDemoRole,
    registerUser,
    requestPasswordReset,
    confirmPasswordReset,
    logout,
    updateUserProfile,
    generarCodigo2FA,
    verificarCodigo2FA,
    verificarBiometria2FA,
    twoFactorChallenge,
    registerMotorcycle,
    updateMotorcycle,
    deactivateMotorcycle,
    updateOdometer,
    scheduleMaintenance,
    completeMaintenance,
    marcarAlertaLeida,
    posponerAlerta,
    toggleEmailNotifications,
    runDailyNotificationJob,
    saveCatalogItem,
    toggleUserStatus,
    transferMotorcycle,
    updateAlertThresholds,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};
