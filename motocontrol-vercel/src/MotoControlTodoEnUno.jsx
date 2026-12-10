import React, { useState, useEffect, useMemo } from "react";
import { useApp } from "./context/AppContext";
import TopControlBar from "./components/layout/TopControlBar";
import BottomNav from "./components/layout/BottomNav";
import PlateField from "./components/forms/PlateField";
import OdometerInput from "./components/forms/OdometerInput";
import { validarKilometraje } from "./utils/odometerValidator";
import { filtrarPrivacidadCostos } from "./utils/privacyFilter";

// Ajuste automático de tipografía estilo Apple (112.5% = 18px base)
if (typeof document !== "undefined") {
  document.documentElement.style.fontSize = "112.5%";
}

// ==========================================
// 1. UTILIDADES DE FECHA LOCAL ESTRICTA
// ==========================================
export const obtenerFechaHoyLocal = () => {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
};

export const esFechaHoy = (fecha) => {
  return fecha === obtenerFechaHoyLocal();
};


// ==========================================
// 2. CATÁLOGO DE MOTOS DE FÁBRICA
// ==========================================
export const CATALOGO_MOTOS_FABRICA = [
  {
    tipo: "Naked / Street",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "FZ-S FI V3.0", cilindraje: 149 },
          { modelo: "MT-15", cilindraje: 155 },
          { modelo: "FZ25", cilindraje: 249 },
          { modelo: "MT-03", cilindraje: 321 },
          { modelo: "MT-07", cilindraje: 689 },
          { modelo: "MT-09", cilindraje: 890 }
        ]
      },
      {
        marca: "Suzuki",
        modelos: [
          { modelo: "Gixxer 150", cilindraje: 155 },
          { modelo: "Gixxer 250", cilindraje: 249 },
          { modelo: "GSX-S750", cilindraje: 749 },
          { modelo: "GSX-8S", cilindraje: 776 }
        ]
      },
      {
        marca: "Bajaj",
        modelos: [
          { modelo: "Pulsar NS 125", cilindraje: 124 },
          { modelo: "Pulsar NS 160", cilindraje: 160 },
          { modelo: "Pulsar NS 200 FI", cilindraje: 199 },
          { modelo: "Pulsar N250", cilindraje: 249 },
          { modelo: "Dominar 400", cilindraje: 373 }
        ]
      },
      {
        marca: "Honda",
        modelos: [
          { modelo: "CB 160F", cilindraje: 162 },
          { modelo: "CB 190R", cilindraje: 184 },
          { modelo: "CB 300F Twister", cilindraje: 293 },
          { modelo: "CB 650R", cilindraje: 649 }
        ]
      },
      {
        marca: "KTM",
        modelos: [
          { modelo: "200 Duke", cilindraje: 199 },
          { modelo: "250 Duke", cilindraje: 249 },
          { modelo: "390 Duke", cilindraje: 373 },
          { modelo: "790 Duke", cilindraje: 799 }
        ]
      },
      {
        marca: "Kawasaki",
        modelos: [
          { modelo: "Z400", cilindraje: 399 },
          { modelo: "Z650", cilindraje: 649 },
          { modelo: "Z900", cilindraje: 948 }
        ]
      },
      {
        marca: "TVS",
        modelos: [
          { modelo: "Apache RTR 160 4V", cilindraje: 160 },
          { modelo: "Apache RTR 200 4V", cilindraje: 198 }
        ]
      },
      {
        marca: "AKT",
        modelos: [
          { modelo: "CR4 125", cilindraje: 124 },
          { modelo: "CR4 162", cilindraje: 162 },
          { modelo: "CR5 200", cilindraje: 197 }
        ]
      },
      {
        marca: "CFMoto",
        modelos: [
          { modelo: "300NK", cilindraje: 292 },
          { modelo: "450NK", cilindraje: 449 }
        ]
      }
    ]
  },
  {
    tipo: "Sport / Deportiva",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "YZF-R15 V4", cilindraje: 155 },
          { modelo: "YZF-R3", cilindraje: 321 },
          { modelo: "YZF-R7", cilindraje: 689 },
          { modelo: "YZF-R1", cilindraje: 998 }
        ]
      },
      {
        marca: "Suzuki",
        modelos: [
          { modelo: "GSX-R150", cilindraje: 147 },
          { modelo: "Gixxer SF 150", cilindraje: 155 },
          { modelo: "Gixxer SF 250", cilindraje: 249 },
          { modelo: "GSX-R1000R", cilindraje: 999 }
        ]
      },
      {
        marca: "Kawasaki",
        modelos: [
          { modelo: "Ninja 400", cilindraje: 399 },
          { modelo: "Ninja 500", cilindraje: 451 },
          { modelo: "Ninja ZX-4RR", cilindraje: 399 },
          { modelo: "Ninja ZX-6R", cilindraje: 636 }
        ]
      },
      {
        marca: "KTM",
        modelos: [
          { modelo: "RC 200", cilindraje: 199 },
          { modelo: "RC 390", cilindraje: 373 }
        ]
      },
      {
        marca: "BMW",
        modelos: [
          { modelo: "G 310 RR", cilindraje: 313 },
          { modelo: "S 1000 RR", cilindraje: 999 }
        ]
      }
    ]
  },
  {
    tipo: "Adventure / Doble Propósito",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "XTZ 125", cilindraje: 124 },
          { modelo: "XTZ 150", cilindraje: 149 },
          { modelo: "XTZ 250", cilindraje: 249 },
          { modelo: "Ténéré 700", cilindraje: 689 }
        ]
      },
      {
        marca: "Honda",
        modelos: [
          { modelo: "XR 150L", cilindraje: 149 },
          { modelo: "XR 190L", cilindraje: 184 },
          { modelo: "XRE 300", cilindraje: 291 },
          { modelo: "NX500", cilindraje: 471 },
          { modelo: "Africa Twin CRF1100L", cilindraje: 1084 }
        ]
      },
      {
        marca: "Suzuki",
        modelos: [
          { modelo: "DR 150", cilindraje: 149 },
          { modelo: "V-Strom 250 SX", cilindraje: 249 },
          { modelo: "V-Strom 650 XT", cilindraje: 645 },
          { modelo: "V-Strom 800DE", cilindraje: 776 }
        ]
      },
      {
        marca: "Royal Enfield",
        modelos: [
          { modelo: "Himalayan 411", cilindraje: 411 },
          { modelo: "Himalayan 450", cilindraje: 452 }
        ]
      },
      {
        marca: "BMW",
        modelos: [
          { modelo: "G 310 GS", cilindraje: 313 },
          { modelo: "F 850 GS", cilindraje: 853 },
          { modelo: "R 1300 GS", cilindraje: 1300 }
        ]
      },
      {
        marca: "AKT",
        modelos: [
          { modelo: "TTR 125", cilindraje: 124 },
          { modelo: "TT 200", cilindraje: 197 },
          { modelo: "TT DS 200", cilindraje: 197 }
        ]
      }
    ]
  },
  {
    tipo: "Scooter / Automática",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "NMAX 155 Connected", cilindraje: 155 },
          { modelo: "XMAX 300", cilindraje: 292 },
          { modelo: "TMAX 560", cilindraje: 562 }
        ]
      },
      {
        marca: "Honda",
        modelos: [
          { modelo: "Dio LED DLX", cilindraje: 109 },
          { modelo: "PCX 160", cilindraje: 157 },
          { modelo: "ADV 160", cilindraje: 157 }
        ]
      },
      {
        marca: "Suzuki",
        modelos: [
          { modelo: "Address 110", cilindraje: 113 },
          { modelo: "Burgman Street 125", cilindraje: 124 }
        ]
      },
      {
        marca: "Kymco",
        modelos: [
          { modelo: "Agility Digital 125", cilindraje: 125 },
          { modelo: "Twist 125", cilindraje: 125 },
          { modelo: "Downtown 300i", cilindraje: 299 }
        ]
      },
      {
        marca: "AKT",
        modelos: [
          { modelo: "Dynamic Pro 125", cilindraje: 125 },
          { modelo: "Jet 125", cilindraje: 125 }
        ]
      }
    ]
  },
  {
    tipo: "Semiautomática / Moped",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [{ modelo: "Crypton FI", cilindraje: 114 }]
      },
      {
        marca: "Honda",
        modelos: [{ modelo: "Wave 110S", cilindraje: 109 }]
      },
      {
        marca: "Suzuki",
        modelos: [{ modelo: "Viva R Style 115", cilindraje: 113 }]
      },
      {
        marca: "AKT",
        modelos: [{ modelo: "Flex LED 125", cilindraje: 124 }]
      },
      {
        marca: "TVS",
        modelos: [{ modelo: "Neo NX 110", cilindraje: 110 }]
      }
    ]
  },
  {
    tipo: "Trabajo / Utilitaria",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "YBR 125", cilindraje: 124 },
          { modelo: "SZ-RR 150", cilindraje: 149 }
        ]
      },
      {
        marca: "Honda",
        modelos: [
          { modelo: "Eco Deluxe 100", cilindraje: 97 },
          { modelo: "CB 125F", cilindraje: 125 }
        ]
      },
      {
        marca: "Bajaj",
        modelos: [
          { modelo: "Boxer CT 100", cilindraje: 102 },
          { modelo: "Boxer S", cilindraje: 102 },
          { modelo: "Discover 125 ST", cilindraje: 125 }
        ]
      },
      {
        marca: "Suzuki",
        modelos: [
          { modelo: "AX4 115", cilindraje: 113 },
          { modelo: "GN 125", cilindraje: 125 }
        ]
      },
      {
        marca: "AKT",
        modelos: [
          { modelo: "NKD 125", cilindraje: 124 },
          { modelo: "Special 110X", cilindraje: 110 }
        ]
      },
      {
        marca: "Hero",
        modelos: [
          { modelo: "Eco 150", cilindraje: 149 },
          { modelo: "Hunk 160R", cilindraje: 163 }
        ]
      }
    ]
  },
  {
    tipo: "Cruiser / Custom / Neo-Retro",
    marcas: [
      {
        marca: "Royal Enfield",
        modelos: [
          { modelo: "Hunter 350", cilindraje: 349 },
          { modelo: "Classic 350", cilindraje: 349 },
          { modelo: "Meteor 350", cilindraje: 349 },
          { modelo: "Super Meteor 650", cilindraje: 648 }
        ]
      },
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "XSR 155", cilindraje: 155 },
          { modelo: "XSR 900", cilindraje: 890 }
        ]
      },
      {
        marca: "Honda",
        modelos: [{ modelo: "Rebel 500", cilindraje: 471 }]
      },
      {
        marca: "Kawasaki",
        modelos: [{ modelo: "Vulcan S", cilindraje: 649 }]
      },
      {
        marca: "Bajaj",
        modelos: [{ modelo: "Avenger 220 Cruise", cilindraje: 220 }]
      }
    ]
  },
  {
    tipo: "Enduro / Cross",
    marcas: [
      {
        marca: "Yamaha",
        modelos: [
          { modelo: "YZ250F", cilindraje: 250 },
          { modelo: "WR250F", cilindraje: 250 }
        ]
      },
      {
        marca: "Honda",
        modelos: [{ modelo: "CRF250R", cilindraje: 249 }]
      },
      {
        marca: "KTM",
        modelos: [
          { modelo: "250 EXC-F", cilindraje: 249 },
          { modelo: "350 EXC-F", cilindraje: 350 }
        ]
      },
      {
        marca: "Kawasaki",
        modelos: [{ modelo: "KLX 150", cilindraje: 144 }]
      }
    ]
  },
  {
    tipo: "Eléctrica",
    marcas: [
      {
        marca: "NIU",
        modelos: [{ modelo: "NQi GTS", cilindraje: 0, combustible: "Eléctrico" }]
      },
      {
        marca: "Super Soco",
        modelos: [{ modelo: "TC Max", cilindraje: 0, combustible: "Eléctrico" }]
      },
      {
        marca: "Starker",
        modelos: [{ modelo: "Avanti 3.0", cilindraje: 0, combustible: "Eléctrico" }]
      },
      {
        marca: "BMW",
        modelos: [{ modelo: "CE 04", cilindraje: 0, combustible: "Eléctrico" }]
      }
    ]
  }
];


// ==========================================
// 3. TABLA DE HISTORIAL CON SCROLL
// ==========================================

const HistoryTable = ({
  registros = [],
  ocultarCostosAjenos = false,
  usuarioActualId = null,
  mostrarMoto = true,
  onProgramarPrimero
}) => {
  const filas =
    ocultarCostosAjenos && usuarioActualId != null
      ? registros.map((r) => ({
          ...r,
          esRegistradorActual: String(r.usuarioId) === String(usuarioActualId)
        }))
      : registros.map((r) => ({ ...r, esRegistradorActual: true }));

  const estados = {
    completado: {
      texto: "Completado",
      clases: "bg-acento-verde/10 text-acento-verde border border-acento-verde/20",
      icono: "✅"
    },
    pendiente: {
      texto: "Agendado",
      clases: "bg-acento-amarillo/10 text-acento-amarillo border border-acento-amarillo/20",
      icono: "⚠️"
    },
    vencido: {
      texto: "Vencido",
      clases: "bg-acento-rojo/10 text-acento-rojo border border-acento-rojo/20",
      icono: "🚫"
    }
  };

  if (filas.length === 0) {
    return (
      <div className="card-elevada p-10 text-center">
        <p className="text-base text-texto-secundario">
          No hay registros de mantenimiento para los filtros seleccionados.
        </p>
        {onProgramarPrimero && (
          <button className="mt-5 btn-primary" onClick={onProgramarPrimero}>
            Agendar o registrar mantenimiento
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="card-elevada overflow-hidden">
      <div className="max-h-[420px] overflow-y-auto overflow-x-auto">
        <table
          className="w-full text-left border-collapse"
          role="grid"
          aria-label="Historial de mantenimientos"
        >
          <thead className="sticky top-0 z-10 bg-superficie/95 backdrop-blur-md border-b border-borde">
            <tr>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Fecha
              </th>
              {mostrarMoto && (
                <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                  Motocicleta
                </th>
              )}
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Tipo de servicio
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Estado
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Kilometraje
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Costo
              </th>
              <th className="px-5 py-3.5 text-xs font-semibold text-texto-secundario uppercase tracking-wider">
                Detalle
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borde">
            {filas.map((item) => {
              const est = estados[item.estado] || estados.completado;
              const mostrarCosto = !ocultarCostosAjenos || item.esRegistradorActual;

              return (
                <tr key={item.id} className="hover:bg-superficie/50 transition-colors">
                  <td className="px-5 py-4 text-sm font-mono text-texto-primario whitespace-nowrap">
                    {item.fecha}
                  </td>
                  {mostrarMoto && (
                    <td className="px-5 py-4 text-sm font-mono font-semibold text-texto-primario whitespace-nowrap">
                      {item.placa || "—"}
                    </td>
                  )}
                  <td className="px-5 py-4 text-sm font-medium text-texto-primario">
                    {item.tipo}
                  </td>
                  <td className="px-5 py-4 text-sm whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-pill text-xs font-semibold ${est.clases}`}
                    >
                      <span aria-hidden="true">{est.icono}</span>
                      {est.texto}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-sm font-mono text-texto-primario whitespace-nowrap">
                    {Number(item.kilometraje).toLocaleString("es-CO")} km
                  </td>
                  <td className="px-5 py-4 text-sm font-mono font-semibold text-texto-primario whitespace-nowrap">
                    {mostrarCosto
                      ? item.costo != null
                        ? `$${Number(item.costo).toLocaleString("es-CO")}`
                        : "—"
                      : "🔒 Privado"}
                  </td>
                  <td className="px-5 py-4 text-sm text-texto-secundario max-w-xs truncate">
                    {item.descripcion || "Sin observaciones"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};



// ==========================================
// 4. REGISTRAR MOTOCICLETA (FÁBRICA)
// ==========================================

const RegisterMotorcycle = () => {
  const { usuario, esPropietario, datos, setDatos, online } = useApp();
  const usuarioId = usuario ? usuario.usuario.id : null;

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

    if (!form.tipoMoto) errs.tipoMoto = "Seleccione el tipo de motocicleta de fábrica.";
    if (!form.marca) errs.marca = "Seleccione la marca.";
    if (!form.modelo) errs.modelo = "Seleccione el modelo de fábrica.";

    if (!form.placa) {
      errs.placa = "La placa es obligatoria.";
    } else if (datos.motocicletas.some((m) => m.placa === form.placa.toUpperCase())) {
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
      const nuevaMoto = {
        id: datos.motocicletas.length + 1,
        placa: form.placa.toUpperCase(),
        tipoMoto: form.tipoMoto,
        marca: form.marca,
        modelo: form.modelo,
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
            id: datos.lecturasKilometraje.length + 1,
            motocicletaId: nuevaMoto.id,
            kilometraje: nuevaMoto.kilometrajeActual,
            fecha: fechaHoy,
            usuarioId
          }
        ]
      });

      setCargando(false);
      setExito(true);
    }, 600);
  };

  if (exito) {
    return (
      <div className="min-h-screen bg-fondo p-4 sm:p-6 lg:p-8">
        <header className="sticky top-0 z-50 mb-6 hidden md:flex">
          <TopControlBar online={online} />
        </header>
        <div className="card-elevada p-8 text-center max-w-lg mx-auto mt-12">
          <div className="w-14 h-14 bg-acento-verde rounded-pill flex items-center justify-center mx-auto mb-4 text-white text-2xl">
            ✅
          </div>
          <h2 className="text-2xl font-bold text-texto-primario mb-2 tracking-tight">
            Motocicleta registrada
          </h2>
          <p className="text-base text-texto-secundario mb-6">
            {form.marca} {form.modelo} ({form.cilindraje} cc) · Placa{" "}
            <span className="font-mono font-semibold text-texto-primario">
              {form.placa.toUpperCase()}
            </span>
          </p>
          <button
            className="btn-primary w-full"
            onClick={() => (window.location.hash = "#/owner/motorcycles")}
          >
            Ir a mis motocicletas
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-fondo p-4 sm:p-6 lg:p-8 pb-28">
      {!esPropietario && (
        <div className="card p-6 mb-6">
          <p className="text-acento-rojo">Acceso denegado: esta pantalla es solo para Propietarios.</p>
        </div>
      )}

      <header className="sticky top-0 z-50 mb-6 hidden md:flex">
        <TopControlBar online={online} />
      </header>

      <div className="max-w-3xl mx-auto">
        <h1 className="text-3xl font-bold text-texto-primario mb-2 tracking-tight">
          Registrar motocicleta
        </h1>
        <p className="text-base text-texto-secundario mb-6">
          Selecciona el tipo, marca y modelo de fábrica; solo ingresa los detalles específicos de tu unidad.
        </p>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="card-elevada p-6">
            <h2 className="text-lg font-semibold text-texto-primario mb-4 tracking-tight">
              1. Especificaciones de fábrica
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label-field">
                  Tipo de motocicleta <span className="text-acento-rojo">*</span>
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

              <div>
                <label className="label-field">
                  Marca de fábrica <span className="text-acento-rojo">*</span>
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
                  Modelo de fábrica <span className="text-acento-rojo">*</span>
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
                  <span className="text-xs text-texto-secundario" title="Asignado automáticamente">
                    🔒
                  </span>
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
                  className="input-field font-mono bg-superficie/70 text-texto-secundario cursor-not-allowed"
                />
              </div>
            </div>
          </section>

          <section className="card-elevada p-6">
            <h2 className="text-lg font-semibold text-texto-primario mb-4 tracking-tight">
              2. Detalles de tu motocicleta
            </h2>

            <PlateField
              valor={form.placa}
              error={errores.placa}
              onChange={(e) => setForm({ ...form, placa: e.target.value })}
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="label-field">
                  Año <span className="text-acento-rojo">*</span>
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
                  Color <span className="text-acento-rojo">*</span>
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
                <input
                  type="text"
                  value={form.combustible}
                  readOnly
                  disabled
                  className="input-field bg-superficie/70 text-texto-secundario cursor-not-allowed"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
              <div>
                <label className="label-field">
                  Número de chasis <span className="text-acento-rojo">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Ej. SU456789123GHI"
                  value={form.chasis}
                  onChange={(e) => setForm({ ...form, chasis: e.target.value })}
                  className={`input-field font-mono uppercase ${errores.chasis ? "input-field-error" : ""}`}
                  required
                />
                {errores.chasis && <p className="error-text">{errores.chasis}</p>}
              </div>

              <div>
                <label className="label-field">
                  Kilometraje actual (km) <span className="text-acento-rojo">*</span>
                </label>
                <input
                  type="number"
                  min="0"
                  placeholder="Ej. 1500"
                  value={form.kilometrajeActual}
                  onChange={(e) => setForm({ ...form, kilometrajeActual: e.target.value })}
                  className={`input-field font-mono ${errores.kilometrajeActual ? "input-field-error" : ""}`}
                  required
                />
                {errores.kilometrajeActual && (
                  <p className="error-text">{errores.kilometrajeActual}</p>
                )}
              </div>
            </div>

            <div>
              <label className="label-field">Detalles adicionales (opcional)</label>
              <textarea
                rows="3"
                placeholder="Ej. Accesorios instalados, edición especial, estado general..."
                value={form.detalles}
                onChange={(e) => setForm({ ...form, detalles: e.target.value })}
                className="input-field"
              />
            </div>
          </section>

          <button type="submit" className="btn-primary w-full" disabled={cargando}>
            {cargando ? "Registrando..." : "Registrar motocicleta"}
          </button>
        </form>
      </div>

      <BottomNav rutaActiva="/owner/motorcycles/register" />
    </div>
  );
};


// ==========================================
// 5. AGENDAR / REGISTRAR MANTENIMIENTO (HOY)
// ==========================================

const RegisterMaintenance = ({ motoId }) => {
  const { usuario, esPropietario, datos, setDatos, online } = useApp();
  const usuarioId = usuario ? usuario.usuario.id : null;
  const fechaHoy = obtenerFechaHoyLocal();

  const motosUsuario = datos.motocicletas.filter(
    (m) => m.usuarioId === usuarioId && m.activo
  );

  const [motoSeleccionadaId, setMotoSeleccionadaId] = useState(
    motoId ? String(motoId) : motosUsuario[0] ? String(motosUsuario[0].id) : ""
  );

  const moto = motosUsuario.find((m) => String(m.id) === String(motoSeleccionadaId)) || null;

  const [form, setForm] = useState({
    modalidad: "completado",
    tipo: "",
    fecha: fechaHoy,
    fechaProgramada: fechaHoy,
    kilometraje: moto ? String(moto.kilometrajeActual) : "",
    costo: "",
    descripcion: ""
  });

  const [errores, setErrores] = useState({});
  const [cargando, setCargando] = useState(false);
  const [exito, setExito] = useState(false);

  useEffect(() => {
    if (moto) {
      setForm((prev) => ({
        ...prev,
        kilometraje: String(moto.kilometrajeActual),
        fecha: fechaHoy,
        fechaProgramada: fechaHoy
      }));
    }
  }, [motoSeleccionadaId, fechaHoy]);

  const catalogoActivo = datos.catalogoMantenimiento.filter((c) => c.activo);

  const handleFechaChange = (campo, valor) => {
    if (!esFechaHoy(valor)) {
      setErrores((prev) => ({
        ...prev,
        [campo]: `Solo se permite la fecha del día actual (${fechaHoy}).`
      }));
      setForm((prev) => ({ ...prev, [campo]: fechaHoy }));
      return;
    }
    setErrores((prev) => ({ ...prev, [campo]: null }));
    setForm((prev) => ({ ...prev, [campo]: fechaHoy }));
  };

  const validar = () => {
    const errs = {};
    if (!moto) errs.moto = "Seleccione una motocicleta.";
    if (!form.tipo) errs.tipo = "Seleccione un tipo de servicio.";

    if (!esFechaHoy(form.fecha)) {
      errs.fecha = `La fecha debe corresponder exactamente al día de hoy (${fechaHoy}).`;
    }
    if (!esFechaHoy(form.fechaProgramada)) {
      errs.fechaProgramada = `La fecha agendada debe corresponder al día de hoy (${fechaHoy}).`;
    }

    if (!form.kilometraje) {
      errs.kilometraje = "El kilometraje es obligatorio.";
    } else if (moto) {
      const valKm = validarKilometraje(Number(form.kilometraje), moto.kilometrajeActual);
      if (!valKm.valido) errs.kilometraje = valKm.error;
    }

    if (form.modalidad === "completado") {
      if (!form.costo || Number(form.costo) <= 0) {
        errs.costo = "El costo debe ser mayor a 0.";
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
      const nuevoRegistro = {
        id: datos.mantenimientos.length + 1,
        motocicletaId: moto.id,
        tipo: form.tipo,
        fecha: fechaHoy,
        kilometraje: Number(form.kilometraje),
        costo: form.modalidad === "completado" ? Number(form.costo) : null,
        estado: form.modalidad,
        usuarioId,
        descripcion: form.descripcion,
        repuestos: [],
        kmObjetivo: form.modalidad === "pendiente" ? Number(form.kilometraje) + 500 : null,
        fechaProgramada: form.modalidad === "pendiente" ? fechaHoy : null
      };

      setDatos({
        ...datos,
        mantenimientos: [...datos.mantenimientos, nuevoRegistro],
        motocicletas: datos.motocicletas.map((m) =>
          m.id === moto.id ? { ...m, kilometrajeActual: Number(form.kilometraje) } : m
        ),
        lecturasKilometraje: [
          ...datos.lecturasKilometraje,
          {
            id: datos.lecturasKilometraje.length + 1,
            motocicletaId: moto.id,
            kilometraje: Number(form.kilometraje),
            fecha: fechaHoy,
            usuarioId
          }
        ]
      });

      setCargando(false);
      setExito(true);
    }, 600);
  };

  if (exito && moto) {
    return (
      <div className="min-h-screen bg-fondo p-4 sm:p-6 lg:p-8">
        <header className="sticky top-0 z-50 mb-6 hidden md:flex">
          <TopControlBar online={online} />
        </header>
        <div className="card-elevada p-8 text-center max-w-lg mx-auto mt-12">
          <div className="w-14 h-14 bg-acento-verde rounded-pill flex items-center justify-center mx-auto mb-4 text-white text-2xl">
            ✅
          </div>
          <h2 className="text-2xl font-bold text-texto-primario mb-2 tracking-tight">
            {form.modalidad === "pendiente" ? "Mantenimiento agendado" : "Mantenimiento registrado"}
          </h2>
          <p className="text-base text-texto-secundario mb-6">
            Registrado para hoy (<span className="font-mono font-semibold">{fechaHoy}</span>) en{" "}
            {moto.placa}.
          </p>
          <button
            className="btn-primary w-full"
            onClick={() => (window.location.hash = "#/owner/history")}
          >
            Ver historial y gastos
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-fondo p-4 sm:p-6 lg:p-8 pb-28">
      {!esPropietario && (
        <div className="card p-6 mb-6">
          <p className="text-acento-rojo">Acceso denegado: esta pantalla es solo para Propietarios.</p>
        </div>
      )}

      <header className="sticky top-0 z-50 mb-6 hidden md:flex">
        <TopControlBar online={online} />
      </header>

      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-texto-primario mb-2 tracking-tight">
          Agendar / Registrar mantenimiento
        </h1>
        <p className="text-base text-texto-secundario mb-6">
          Las fechas están sincronizadas exclusivamente con el día de hoy ({fechaHoy}).
        </p>

        <form onSubmit={handleSubmit} className="card-elevada p-6 space-y-5">
          <div>
            <label className="label-field">
              Motocicleta <span className="text-acento-rojo">*</span>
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
            <label className="label-field">Tipo de registro</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setForm({ ...form, modalidad: "completado" })}
                className={`py-3 px-4 rounded-btn text-sm font-semibold border transition-all ${
                  form.modalidad === "completado"
                    ? "bg-acento-primario text-white border-acento-primario"
                    : "bg-superficie text-texto-secundario border-borde"
                }`}
              >
                Servicio realizado hoy
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, modalidad: "pendiente" })}
                className={`py-3 px-4 rounded-btn text-sm font-semibold border transition-all ${
                  form.modalidad === "pendiente"
                    ? "bg-acento-primario text-white border-acento-primario"
                    : "bg-superficie text-texto-secundario border-borde"
                }`}
              >
                Agendar para hoy
              </button>
            </div>
          </div>

          <div>
            <label className="label-field">
              Tipo de servicio <span className="text-acento-rojo">*</span>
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
              <label className="label-field flex items-center gap-1.5">
                <span>Fecha de registro (Hoy)</span>
                <span className="text-xs text-texto-secundario">🔒</span>
              </label>
              <input
                type="date"
                value={form.fecha}
                min={fechaHoy}
                max={fechaHoy}
                onChange={(e) => handleFechaChange("fecha", e.target.value)}
                className="input-field font-mono bg-superficie/60"
                required
              />
              {errores.fecha && <p className="error-text">{errores.fecha}</p>}
              <p className="helper-text">Bloqueada al día actual ({fechaHoy}).</p>
            </div>

            <div>
              <label className="label-field flex items-center gap-1.5">
                <span>Fecha agendada (Hoy)</span>
                <span className="text-xs text-texto-secundario">🔒</span>
              </label>
              <input
                type="date"
                value={form.fechaProgramada}
                min={fechaHoy}
                max={fechaHoy}
                onChange={(e) => handleFechaChange("fechaProgramada", e.target.value)}
                className="input-field font-mono bg-superficie/60"
                required
              />
              {errores.fechaProgramada && (
                <p className="error-text">{errores.fechaProgramada}</p>
              )}
              <p className="helper-text">No permite fechas anteriores ni posteriores.</p>
            </div>
          </div>

          {moto && (
            <div>
              <OdometerInput
                valor={moto.kilometrajeActual}
                valorMinimo={moto.kilometrajeActual}
                etiqueta="Kilometraje del servicio"
                onChange={(val) => setForm({ ...form, kilometraje: val })}
                onValidar={() => {}}
              />
              {errores.kilometraje && <p className="error-text">{errores.kilometraje}</p>}
            </div>
          )}

          {form.modalidad === "completado" && (
            <div>
              <label className="label-field">
                Costo total (COP) <span className="text-acento-rojo">*</span>
              </label>
              <input
                type="number"
                min="1"
                step="1"
                placeholder="Ej. 45000"
                value={form.costo}
                onChange={(e) => setForm({ ...form, costo: e.target.value })}
                className={`input-field font-mono ${errores.costo ? "input-field-error" : ""}`}
                required
              />
              {errores.costo && <p className="error-text">{errores.costo}</p>}
            </div>
          )}

          <div>
            <label className="label-field">Descripción y observaciones</label>
            <textarea
              rows="3"
              value={form.descripcion}
              onChange={(e) => setForm({ ...form, descripcion: e.target.value })}
              className="input-field"
              placeholder="Repuestos cambiados, taller o notas..."
            />
          </div>

          <button type="submit" className="btn-primary w-full" disabled={cargando || !moto}>
            {cargando
              ? "Guardando..."
              : form.modalidad === "pendiente"
              ? "Agendar para hoy"
              : "Registrar mantenimiento"}
          </button>
        </form>
      </div>

      <BottomNav rutaActiva="/owner/maintenance" />
    </div>
  );
};


// ==========================================
// 6. HISTORIAL Y GASTOS (ESTILO AUDITORÍA)
// ==========================================

const MaintenanceHistory = ({ motoId = null }) => {
  const { usuario, esPropietario, datos, online } = useApp();
  const usuarioId = usuario ? usuario.usuario.id : null;

  const motosUsuario = useMemo(
    () => datos.motocicletas.filter((m) => m.usuarioId === usuarioId),
    [datos.motocicletas, usuarioId]
  );

  const [filtroMoto, setFiltroMoto] = useState(motoId ? String(motoId) : "");
  const [filtroServicio, setFiltroServicio] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("");

  const registrosBase = useMemo(() => {
    const idsMotos = new Set(motosUsuario.map((m) => m.id));
    return datos.mantenimientos
      .filter((reg) => idsMotos.has(reg.motocicletaId))
      .map((reg) => {
        const moto = motosUsuario.find((m) => m.id === reg.motocicletaId);
        return {
          ...reg,
          placa: moto ? moto.placa : "—",
          modeloMoto: moto ? `${moto.marca} ${moto.modelo}` : ""
        };
      });
  }, [datos.mantenimientos, motosUsuario]);

  const registrosFiltrados = useMemo(() => {
    const filtrados = registrosBase.filter((reg) => {
      if (filtroMoto && String(reg.motocicletaId) !== String(filtroMoto)) return false;
      if (filtroServicio && reg.tipo !== filtroServicio) return false;
      if (filtroEstado && reg.estado !== filtroEstado) return false;
      return true;
    });
    return filtrarPrivacidadCostos(filtrados, usuarioId);
  }, [registrosBase, filtroMoto, filtroServicio, filtroEstado, usuarioId]);

  const resumenGastos = useMemo(() => {
    const totalMantenimientos = registrosFiltrados.length;
    const completados = registrosFiltrados.filter((r) => r.estado === "completado");
    const totalGastado = completados.reduce(
      (acc, r) => acc + (r.esRegistradorActual && r.costo != null ? Number(r.costo) : 0),
      0
    );
    const promedio = completados.length > 0 ? Math.round(totalGastado / completados.length) : 0;

    return {
      totalMantenimientos,
      completadosCount: completados.length,
      totalGastado,
      promedio
    };
  }, [registrosFiltrados]);

  const tiposServicioUnicos = useMemo(
    () => [...new Set(registrosBase.map((r) => r.tipo))],
    [registrosBase]
  );

  return (
    <div className="min-h-screen bg-fondo p-4 sm:p-6 lg:p-8 pb-28">
      {!esPropietario && (
        <div className="card p-6 mb-6">
          <p className="text-acento-rojo">Acceso denegado: esta pantalla es solo para Propietarios.</p>
        </div>
      )}

      <header className="sticky top-0 z-50 mb-6 hidden md:flex">
        <TopControlBar online={online} />
      </header>

      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-texto-primario tracking-tight">
              Historial de mantenimientos
            </h1>
            <p className="text-base text-texto-secundario mt-1">
              Trazabilidad de servicios, control de gastos y auditoría de tu motocicleta.
            </p>
          </div>
          <button
            className="btn-primary"
            onClick={() =>
              (window.location.hash = filtroMoto
                ? `#/owner/motorcycles/${filtroMoto}/maintenance`
                : "#/owner/maintenance")
            }
          >
            + Agendar / Registrar
          </button>
        </div>

        <section
          aria-label="Resumen de gastos y mantenimientos"
          className="card-elevada p-6 mb-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-texto-primario tracking-tight">
              Resumen de inversión y servicios
            </h2>
            <span className="text-xs font-medium text-texto-secundario bg-superficie px-3 py-1 rounded-pill border border-borde">
              {filtroMoto
                ? `Placa: ${motosUsuario.find((m) => String(m.id) === String(filtroMoto))?.placa || ""}`
                : "Todas mis motocicletas"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-2xl bg-superficie/70 border border-borde">
              <p className="text-xs font-semibold text-texto-secundario uppercase tracking-wider mb-1">
                Total gastado
              </p>
              <p className="text-3xl font-mono font-bold text-texto-primario">
                ${resumenGastos.totalGastado.toLocaleString("es-CO")}
              </p>
              <p className="text-xs text-texto-secundario mt-1">
                En {resumenGastos.completadosCount} servicio(s) completado(s)
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-superficie/70 border border-borde">
              <p className="text-xs font-semibold text-texto-secundario uppercase tracking-wider mb-1">
                Total mantenimientos
              </p>
              <p className="text-3xl font-mono font-bold text-texto-primario">
                {resumenGastos.totalMantenimientos}
              </p>
              <p className="text-xs text-texto-secundario mt-1">
                Registros históricos filtrados
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-superficie/70 border border-borde">
              <p className="text-xs font-semibold text-texto-secundario uppercase tracking-wider mb-1">
                Costo promedio
              </p>
              <p className="text-3xl font-mono font-bold text-acento-primario">
                ${resumenGastos.promedio.toLocaleString("es-CO")}
              </p>
              <p className="text-xs text-texto-secundario mt-1">
                Promedio por mantenimiento realizado
              </p>
            </div>
          </div>
        </section>

        <section className="card-elevada p-6 mb-6" aria-label="Filtros de historial">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="label-field">Filtrar por motocicleta</label>
              <select
                value={filtroMoto}
                onChange={(e) => setFiltroMoto(e.target.value)}
                className="input-field"
              >
                <option value="">Todas las motocicletas</option>
                {motosUsuario.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.placa} · {m.marca} {m.modelo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-field">Filtrar por servicio</label>
              <select
                value={filtroServicio}
                onChange={(e) => setFiltroServicio(e.target.value)}
                className="input-field"
              >
                <option value="">Todos los servicios</option>
                {tiposServicioUnicos.map((tipo) => (
                  <option key={tipo} value={tipo}>
                    {tipo}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="label-field">Filtrar por estado</label>
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
                className="input-field"
              >
                <option value="">Todos los estados</option>
                <option value="completado">Completado</option>
                <option value="pendiente">Agendado / Pendiente</option>
                <option value="vencido">Vencido</option>
              </select>
            </div>
          </div>
        </section>

        <HistoryTable
          registros={registrosFiltrados}
          ocultarCostosAjenos={true}
          usuarioActualId={usuarioId}
          mostrarMoto={!filtroMoto}
          onProgramarPrimero={() => (window.location.hash = "#/owner/maintenance")}
        />
      </div>

      <BottomNav rutaActiva="/owner/history" />
    </div>
  );
};


export {
  HistoryTable,
  RegisterMotorcycle,
  RegisterMaintenance,
  MaintenanceHistory
};
