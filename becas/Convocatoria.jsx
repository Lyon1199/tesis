import React, { useEffect, useMemo, useState } from "react";
import {
  consultarConvocatoria,
  crearConvocatoria,
  actualizarConvocatoria,
  eliminarConvocatoria,
  consultarPeriodo,
  consultarFasesConvocatoria,
  crearFaseConvocatoria,
  actualizarFaseConvocatoria,
  eliminarFaseConvocatoria,
} from "../../../axios/axios_client";

// Componentes de fases
import RevisionDocumentos from "./RevisionDocumentos";
import Preaprobacion from "./Preaprobacion";
import CorreccionDocumentos from "./CorreccionDocumentos";
import Aprobaciones from "./Aprobaciones";
import TiposBeca from "./TiposBeca";
import AyudasEconomicas from "./AyudasEconomicas";

// Componentes comunes
import ToggleSwitch from "../../common/ToggleSwitch";

// ✅ FontAwesome (iconos)
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faLayerGroup, // fases
  faPenToSquare, // editar
  faTrashCan, // eliminar
  faFolderOpen, // abrir
  faArrowLeft, // volver
  faFloppyDisk, // guardar
  faXmark, // cancelar
  faPlus, // crear
} from "@fortawesome/free-solid-svg-icons";

import { faCalendar as faCalendarRegular } from "@fortawesome/free-regular-svg-icons";

// ✅ Botón de ícono reusable
const IconButton = ({ icon, title, onClick, disabled = false, style = {} }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={title}
    aria-label={title}
    style={{
      width: 34,
      height: 34,
      borderRadius: 8,
      border: "1px solid #ddd",
      background: "#fff",
      cursor: disabled ? "not-allowed" : "pointer",
      display: "inline-flex",
      alignItems: "center",
      justifyContent: "center",
      opacity: disabled ? 0.55 : 1,
      transition: "transform 0.08s ease",
      ...style,
    }}
    onMouseDown={(e) => {
      if (!disabled) e.currentTarget.style.transform = "scale(0.96)";
    }}
    onMouseUp={(e) => {
      e.currentTarget.style.transform = "scale(1)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.transform = "scale(1)";
    }}
  >
    <FontAwesomeIcon icon={icon} />
  </button>
);

const Convocatoria = () => {
  const [convocatorias, setConvocatorias] = useState([]);
  const [periodos, setPeriodos] = useState([]);
  const [fases, setFases] = useState([]);
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  // Vista actual: "lista" | "fases" | componente de fase
  const [vistaActual, setVistaActual] = useState("lista");
  const [convocatoriaSeleccionada, setConvocatoriaSeleccionada] = useState(null);
  const [faseSeleccionada, setFaseSeleccionada] = useState(null);

  const [form, setForm] = useState({
    id: null,
    id_periodo: "",
    nombre: "",
    descripcion: "",
    tipo_convocatoria: "",
    fecha_inicio: "",
    fecha_fin: "",
    estado: true,
  });

  const [formFase, setFormFase] = useState({
    id: null,
    nombre_fase: "",
    descripcion: "",
    fecha_inicio: "",
    fecha_fin: "",
    orden: "",
    estado: true,
  });

  // Búsqueda y paginación (limit simple)
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Filtros
  const [filtroTipo, setFiltroTipo] = useState("");
  const [filtroPeriodo, setFiltroPeriodo] = useState("");

  // Tipos de convocatoria
  const tiposConvocatoria = [
    { value: "abierta", label: "Abierta" },
    { value: "focalizada", label: "Focalizada" },
  ];

  // Fases predefinidas que mapean a los componentes (Becas)
  const fasesPredefinidas = [
    { nombre: "Tipos de Beca", componente: "TiposBeca", descripcion: "Gestión de tipos de becas disponibles" },
    { nombre: "Revisión de Documentos", componente: "RevisionDocumentos", descripcion: "Revisión y validación de documentos de postulantes" },
    { nombre: "Preaprobación", componente: "Preaprobacion", descripcion: "Preaprobación de postulaciones validadas" },
    { nombre: "Corrección de Documentos", componente: "CorreccionDocumentos", descripcion: "Gestión de correcciones solicitadas" },
    { nombre: "Aprobaciones", componente: "Aprobaciones", descripcion: "Aprobación final de postulaciones" },
    { nombre: "Ayudas Economicas", componente: "AyudasEconomicas", descripcion: "Gestión de ayudas económicas para estudiantes" },
  ];

  // Normalizar (quita tildes) para comparar nombres de fase robusto
  const normalizeKey = (str) =>
    (str ?? "")
      .toString()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim();

  const getUserId = () => {
    try {
      const raw = localStorage.getItem("user");
      if (!raw) return 1;
      const parsed = JSON.parse(raw);
      return parsed?.id || parsed?.user?.id || parsed?.data?.id || 1;
    } catch (e) {
      return 1;
    }
  };

  // Cargar convocatorias (solo modulo beca si existe tipo_modulo)
  const cargarConvocatorias = async () => {
    setLoading(true);
    setError("");
    try {
      const lista = await consultarConvocatoria();
      const arr = Array.isArray(lista) ? lista : [];

      // Filtra solo becas si el backend manda tipo_modulo
      const filtradas = arr.filter((c) => {
        const tipoModulo = (c?.tipo_modulo ?? "").toString().toLowerCase();
        if (!tipoModulo) return true; // si no viene tipo_modulo, no filtramos
        return tipoModulo === "beca";
      });

      setConvocatorias(filtradas);
    } catch (err) {
      console.error("Error al cargar convocatorias:", err);
      setError("Error al cargar las convocatorias.");
    } finally {
      setLoading(false);
    }
  };

  // Cargar periodos
  const cargarPeriodos = async () => {
    try {
      const listaPeriodos = await consultarPeriodo();
      setPeriodos(Array.isArray(listaPeriodos) ? listaPeriodos : []);
    } catch (err) {
      console.error("Error al cargar periodos:", err);
    }
  };

  // Cargar fases de convocatoria
  const cargarFases = async (idConvocatoria) => {
    try {
      const listaFases = await consultarFasesConvocatoria(idConvocatoria);
      setFases(Array.isArray(listaFases) ? listaFases : []);
    } catch (err) {
      console.error("Error al cargar fases:", err);
      setFases([]);
    }
  };

  useEffect(() => {
    cargarPeriodos();
    cargarConvocatorias();
  }, []);

  // Form convocatoria
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };
  const handleCheckbox = (e) => {
    setForm((prev) => ({ ...prev, estado: e.target.checked }));
  };

  const limpiarFormulario = () => {
    setForm({
      id: null,
      id_periodo: "",
      nombre: "",
      descripcion: "",
      tipo_convocatoria: "",
      fecha_inicio: "",
      fecha_fin: "",
      estado: true,
    });
    setError("");
  };

  // Form fase
  const handleChangeFase = (e) => {
    const { name, value } = e.target;
    setFormFase((prev) => ({ ...prev, [name]: value }));
  };
  const handleCheckboxFase = (e) => {
    setFormFase((prev) => ({ ...prev, estado: e.target.checked }));
  };
  const limpiarFormularioFase = () => {
    setFormFase({
      id: null,
      nombre_fase: "",
      descripcion: "",
      fecha_inicio: "",
      fecha_fin: "",
      orden: "",
      estado: true,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!form.nombre.trim()) return setError("El nombre es obligatorio.");
    if (!form.id_periodo) return setError("El periodo es obligatorio.");
    if (!form.tipo_convocatoria) return setError("El tipo de convocatoria es obligatorio.");
    if (!form.fecha_inicio || !form.fecha_fin) return setError("Las fechas de inicio y fin son obligatorias.");
    if (form.fecha_inicio > form.fecha_fin) return setError("La fecha de inicio no puede ser mayor que la fecha fin.");

    const isEdit = !!form.id;
    const userId = getUserId();

    const payload = {
      id_periodo: parseInt(form.id_periodo),
      nombre: form.nombre.trim(),
      descripcion: form.descripcion?.trim() || null,
      tipo_convocatoria: form.tipo_convocatoria,
      tipo_modulo: "beca",
      fecha_inicio: form.fecha_inicio,
      fecha_fin: form.fecha_fin,
      estado: !!form.estado,
      ...(isEdit ? { id_user_updated: userId } : { id_user_created: userId }),
    };

    setGuardando(true);
    try {
      if (isEdit) {
        await actualizarConvocatoria(form.id, payload);
        setMensaje("Convocatoria actualizada correctamente.");
      } else {
        await crearConvocatoria(payload);
        setMensaje("Convocatoria creada correctamente.");
      }
      await cargarConvocatorias();
      limpiarFormulario();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      console.error("Error al guardar convocatoria:", err);
      let msg = "Error al guardar la convocatoria.";
      if (err?.message) msg = err.message;
      if (err?.errors) {
        const firstError = Object.values(err.errors)[0];
        if (Array.isArray(firstError) && firstError.length > 0) msg = firstError[0];
      }
      setError(msg);
    } finally {
      setGuardando(false);
    }
  };

  const handleSubmitFase = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!convocatoriaSeleccionada?.id) return setError("No hay convocatoria seleccionada.");
    if (!formFase.nombre_fase) return setError("El nombre de la fase es obligatorio.");
    if (!formFase.orden) return setError("El orden es obligatorio.");
    if (!formFase.fecha_inicio || !formFase.fecha_fin) return setError("Las fechas de inicio y fin son obligatorias.");
    if (formFase.fecha_inicio > formFase.fecha_fin) return setError("La fecha de inicio no puede ser mayor que la fecha fin.");

    const isEdit = !!formFase.id;
    const userId = getUserId();

    const payload = {
      id_convocatoria: convocatoriaSeleccionada.id,
      nombre_fase: formFase.nombre_fase,
      descripcion: formFase.descripcion?.trim() || null,
      fecha_inicio: formFase.fecha_inicio,
      fecha_fin: formFase.fecha_fin,
      orden: parseInt(formFase.orden),
      estado: !!formFase.estado,
      ...(isEdit ? { id_user_updated: userId } : { id_user_created: userId }),
    };

    setGuardando(true);
    try {
      if (isEdit) {
        await actualizarFaseConvocatoria(formFase.id, payload);
        setMensaje("Fase actualizada correctamente.");
      } else {
        await crearFaseConvocatoria(payload);
        setMensaje("Fase creada correctamente.");
      }
      await cargarFases(convocatoriaSeleccionada.id);
      limpiarFormularioFase();
    } catch (err) {
      console.error("Error al guardar fase:", err);
      setError(err?.message || "Error al guardar la fase.");
    } finally {
      setGuardando(false);
    }
  };

  const handleEditar = (conv) => {
    setForm({
      id: conv.id,
      id_periodo: conv.id_periodo?.toString() || "",
      nombre: conv.nombre || "",
      descripcion: conv.descripcion || "",
      tipo_convocatoria: conv.tipo_convocatoria || "",
      fecha_inicio: conv.fecha_inicio?.split("T")[0] || "",
      fecha_fin: conv.fecha_fin?.split("T")[0] || "",
      estado: !!conv.estado,
    });
    setMensaje("");
    setError("");
    window.scrollTo({ top: 150, behavior: "smooth" });
  };

  const handleEditarFase = (fase) => {
    setFormFase({
      id: fase.id,
      nombre_fase: fase.nombre_fase || "",
      descripcion: fase.descripcion || "",
      fecha_inicio: fase.fecha_inicio?.split("T")[0] || "",
      fecha_fin: fase.fecha_fin?.split("T")[0] || "",
      orden: fase.orden?.toString() || "",
      estado: !!fase.estado,
    });
    setMensaje("");
    setError("");
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta convocatoria?")) return;
    setError("");
    setMensaje("");
    try {
      await eliminarConvocatoria(id);
      setMensaje("Convocatoria eliminada correctamente.");
      await cargarConvocatorias();
    } catch (err) {
      console.error("Error al eliminar convocatoria:", err);
      setError(err?.message || "No se pudo eliminar la convocatoria.");
    }
  };

  const handleEliminarFase = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar esta fase?")) return;
    setError("");
    setMensaje("");
    try {
      await eliminarFaseConvocatoria(id);
      setMensaje("Fase eliminada correctamente.");
      await cargarFases(convocatoriaSeleccionada.id);
    } catch (err) {
      console.error("Error al eliminar fase:", err);
      setError(err?.message || "No se pudo eliminar la fase.");
    }
  };

  const handleVerFases = async (conv) => {
    setConvocatoriaSeleccionada(conv);
    await cargarFases(conv.id);
    setVistaActual("fases");
    setError("");
    setMensaje("");
  };

  const handleAbrirFase = (fase) => {
    setFaseSeleccionada(fase);

    const fasePredef = fasesPredefinidas.find((f) => normalizeKey(f.nombre) === normalizeKey(fase.nombre_fase));

    if (fasePredef) setVistaActual(fasePredef.componente);
    else setError("No se encontró el componente para esta fase.");
  };

  const handleVolverALista = () => {
    setVistaActual("lista");
    setConvocatoriaSeleccionada(null);
    setFases([]);
    limpiarFormularioFase();
    setError("");
    setMensaje("");
  };

  const handleVolverAFases = () => {
    setVistaActual("fases");
    setFaseSeleccionada(null);
    setError("");
    setMensaje("");
  };

  const convocatoriasFiltradas = useMemo(() => {
    const q = search.toLowerCase();
    return convocatorias.filter((c) => {
      const texto = `${c.id ?? ""} ${c.nombre ?? ""} ${c.tipo_convocatoria ?? ""} ${c.descripcion ?? ""}`.toLowerCase();
      const matchSearch = texto.includes(q);
      const matchTipo = !filtroTipo || c.tipo_convocatoria === filtroTipo;
      const matchPeriodo = !filtroPeriodo || c.id_periodo?.toString() === filtroPeriodo.toString();
      return matchSearch && matchTipo && matchPeriodo;
    });
  }, [convocatorias, search, filtroTipo, filtroPeriodo]);

  const convocatoriasMostradas = convocatoriasFiltradas.slice(0, rowsPerPage);

  const getTipoLabel = (value) => {
    const tipo = tiposConvocatoria.find((t) => t.value === value);
    return tipo?.label || value;
  };

  const getPeriodoNombre = (idPeriodo) => {
    const periodo = periodos.find((p) => String(p.id) === String(idPeriodo));
    return periodo?.descripcion || idPeriodo;
  };

  const getFaseEstadoColor = (fase) => {
    const hoy = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const hoyStr = `${hoy.getFullYear()}-${pad(hoy.getMonth() + 1)}-${pad(hoy.getDate())}`;

    const inicio = fase.fecha_inicio?.split("T")[0];
    const fin = fase.fecha_fin?.split("T")[0];

    if (!fase.estado) return { bg: "#e2e3e5", color: "#41464b", texto: "Inactiva" };
    if (inicio && hoyStr < inicio) return { bg: "#cce5ff", color: "#004085", texto: "Próxima" };
    if (inicio && fin && hoyStr >= inicio && hoyStr <= fin) return { bg: "#d4edda", color: "#155724", texto: "En curso" };
    return { bg: "#f8d7da", color: "#721c24", texto: "Finalizada" };
  };

  const renderizarComponenteFase = () => {
    const props = {
      convocatoria: convocatoriaSeleccionada,
      fase: faseSeleccionada,
      onVolver: handleVolverAFases,
    };

    switch (vistaActual) {
      case "TiposBeca":
        return <TiposBeca {...props} />;
      case "RevisionDocumentos":
        return <RevisionDocumentos {...props} />;
      case "Preaprobacion":
        return <Preaprobacion {...props} />;
      case "CorreccionDocumentos":
        return <CorreccionDocumentos {...props} />;
      case "Aprobaciones":
        return <Aprobaciones {...props} />;
      case "AyudasEconomicas":
        return <AyudasEconomicas {...props} />;
      default:
        return null;
    }
  };

  // ───────────────────────────────────────────────
  // RENDER FASE COMPONENT
  // ───────────────────────────────────────────────
  if (["TiposBeca", "RevisionDocumentos", "Preaprobacion", "CorreccionDocumentos", "Aprobaciones", "AyudasEconomicas"].includes(vistaActual)) {
    return (
      <div style={{ padding: "20px 30px", fontFamily: "Arial, sans-serif" }}>
        <div style={{ marginBottom: "16px", fontSize: "14px", color: "#6c757d" }}>
          <span onClick={handleVolverALista} style={{ cursor: "pointer", color: "#0d6efd", textDecoration: "underline" }}>
            Convocatorias
          </span>
          {" > "}
          <span onClick={handleVolverAFases} style={{ cursor: "pointer", color: "#0d6efd", textDecoration: "underline" }}>
            {convocatoriaSeleccionada?.nombre}
          </span>
          {" > "}
          <span style={{ fontWeight: "500" }}>{faseSeleccionada?.nombre_fase}</span>
        </div>

        {renderizarComponenteFase()}
      </div>
    );
  }

  // ───────────────────────────────────────────────
  // VISTA FASES
  // ───────────────────────────────────────────────
  if (vistaActual === "fases" && convocatoriaSeleccionada) {
    const fasesOrdenadas = [...fases].sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0));

    return (
      <div style={{ padding: "20px 30px", fontFamily: "Arial, sans-serif" }}>
        <div style={{ marginBottom: "16px", fontSize: "14px", color: "#6c757d" }}>
          <span onClick={handleVolverALista} style={{ cursor: "pointer", color: "#0d6efd", textDecoration: "underline" }}>
            Convocatorias
          </span>
          {" > "}
          <span style={{ fontWeight: "500" }}>{convocatoriaSeleccionada.nombre}</span>
        </div>

        <h3 style={{ marginBottom: "8px" }}>Fases de la Convocatoria</h3>
        <p style={{ color: "#6c757d", marginBottom: "20px" }}>
          {convocatoriaSeleccionada.nombre} - {getPeriodoNombre(convocatoriaSeleccionada.id_periodo)}
        </p>

        {error && (
          <div style={{ backgroundColor: "#f8d7da", color: "#842029", padding: "8px 12px", marginBottom: "10px", borderRadius: "4px", fontSize: "14px" }}>
            {error}
            <button onClick={() => setError("")} style={{ float: "right", border: "none", background: "none", cursor: "pointer" }}>
              ✕
            </button>
          </div>
        )}
        {mensaje && (
          <div style={{ backgroundColor: "#d1e7dd", color: "#0f5132", padding: "8px 12px", marginBottom: "10px", borderRadius: "4px", fontSize: "14px" }}>
            {mensaje}
            <button onClick={() => setMensaje("")} style={{ float: "right", border: "none", background: "none", cursor: "pointer" }}>
              ✕
            </button>
          </div>
        )}

        {/* Form fase */}
        <div style={{ border: "1px solid #ddd", borderRadius: "6px", padding: "16px", marginBottom: "20px", backgroundColor: "#fff" }}>
          <h4 style={{ marginBottom: "12px", fontSize: "18px" }}>{formFase.id ? "Editar Fase" : "Nueva Fase"}</h4>

          <form onSubmit={handleSubmitFase}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
              <div>
                <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Nombre de Fase *</label>
                <select
                  name="nombre_fase"
                  value={formFase.nombre_fase}
                  onChange={handleChangeFase}
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
                >
                  <option value="">Seleccione una fase</option>
                  {fasesPredefinidas.map((f) => (
                    <option key={f.componente} value={f.nombre}>
                      {f.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Orden *</label>
                <input
                  type="number"
                  name="orden"
                  value={formFase.orden}
                  onChange={handleChangeFase}
                  min="1"
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", paddingTop: "24px" }}>
                <ToggleSwitch checked={formFase.estado} onChange={handleCheckboxFase} label="Activa" />
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Fecha Inicio *</label>
                <input
                  type="date"
                  name="fecha_inicio"
                  value={formFase.fecha_inicio}
                  onChange={handleChangeFase}
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Fecha Fin *</label>
                <input
                  type="date"
                  name="fecha_fin"
                  value={formFase.fecha_fin}
                  onChange={handleChangeFase}
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
                />
              </div>

              <div>
                <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Descripción</label>
                <input
                  type="text"
                  name="descripcion"
                  value={formFase.descripcion}
                  onChange={handleChangeFase}
                  placeholder="Descripción opcional"
                  style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
                />
              </div>
            </div>

            <div style={{ marginTop: "16px", display: "flex", gap: "8px", alignItems: "center" }}>
              <button
                type="submit"
                disabled={guardando}
                style={{
                  padding: "8px 16px",
                  borderRadius: "4px",
                  border: "none",
                  backgroundColor: "#198754",
                  color: "#fff",
                  cursor: "pointer",
                  fontSize: "14px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <FontAwesomeIcon icon={formFase.id ? faFloppyDisk : faPlus} />
                {guardando ? "Guardando..." : formFase.id ? "Actualizar Fase" : "Crear Fase"}
              </button>

              {formFase.id && (
                <button
                  type="button"
                  onClick={limpiarFormularioFase}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "4px",
                    border: "1px solid #6c757d",
                    backgroundColor: "#fff",
                    color: "#6c757d",
                    cursor: "pointer",
                    fontSize: "14px",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <FontAwesomeIcon icon={faXmark} />
                  Cancelar
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Cards fases */}
        <div style={{ border: "1px solid #ddd", borderRadius: "6px", backgroundColor: "#fff", padding: "16px" }}>
          <h4 style={{ marginBottom: "16px", fontSize: "18px" }}>Fases Configuradas</h4>

          {fasesOrdenadas.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px", color: "#6c757d" }}>
              <p>No hay fases configuradas para esta convocatoria.</p>
              <p style={{ fontSize: "14px" }}>Agregue las fases del proceso de becas usando el formulario anterior.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: "16px" }}>
              {fasesOrdenadas.map((fase) => {
                const estadoColor = getFaseEstadoColor(fase);

                return (
                  <div
                    key={fase.id}
                    style={{
                      border: "1px solid #ddd",
                      borderRadius: "8px",
                      padding: "16px",
                      backgroundColor: "#fafafa",
                      transition: "box-shadow 0.2s",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                      <div>
                        <span style={{ fontSize: "12px", color: "#6c757d" }}>Orden: {fase.orden}</span>
                        <h5 style={{ margin: "4px 0", fontSize: "16px" }}>{fase.nombre_fase}</h5>
                      </div>

                      <span
                        style={{
                          padding: "2px 8px",
                          borderRadius: "12px",
                          fontSize: "11px",
                          backgroundColor: estadoColor.bg,
                          color: estadoColor.color,
                        }}
                      >
                        {estadoColor.texto}
                      </span>
                    </div>

                    <p style={{ fontSize: "13px", color: "#6c757d", marginBottom: "8px" }}>{fase.descripcion || "Sin descripción"}</p>

                    <div style={{ fontSize: "12px", color: "#495057", marginBottom: "12px", display: "flex", gap: 6, alignItems: "center" }}>
                      <FontAwesomeIcon icon={faCalendarRegular} />
                      <span>
                        {fase.fecha_inicio?.split("T")[0]} al {fase.fecha_fin?.split("T")[0]}
                      </span>
                    </div>

                    {/* ✅ SOLO ICONOS */}
                    <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                      <IconButton
                        icon={faFolderOpen}
                        title="Abrir"
                        onClick={() => handleAbrirFase(fase)}
                        disabled={!fase.estado}
                        style={{
                          borderColor: fase.estado ? "#0d6efd" : "#6c757d",
                          color: fase.estado ? "#0d6efd" : "#6c757d",
                        }}
                      />

                      <IconButton
                        icon={faPenToSquare}
                        title="Editar"
                        onClick={() => handleEditarFase(fase)}
                        style={{ borderColor: "#ffc107", color: "#856404" }}
                      />

                      <IconButton
                        icon={faTrashCan}
                        title="Eliminar"
                        onClick={() => handleEliminarFase(fase.id)}
                        style={{ borderColor: "#dc3545", color: "#dc3545" }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div style={{ marginTop: "20px" }}>
          <button
            onClick={handleVolverALista}
            style={{
              padding: "8px 16px",
              borderRadius: "4px",
              border: "1px solid #6c757d",
              backgroundColor: "#fff",
              color: "#6c757d",
              cursor: "pointer",
              fontSize: "14px",
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            Volver a Convocatorias
          </button>
        </div>
      </div>
    );
  }

  // ───────────────────────────────────────────────
  // VISTA PRINCIPAL
  // ───────────────────────────────────────────────
  return (
    <div style={{ padding: "20px 30px", fontFamily: "Arial, sans-serif" }}>
      <h3 style={{ marginBottom: "20px" }}>Gestión de Convocatorias</h3>

      {error && (
        <div style={{ backgroundColor: "#f8d7da", color: "#842029", padding: "8px 12px", marginBottom: "10px", borderRadius: "4px", fontSize: "14px" }}>
          {error}
          <button onClick={() => setError("")} style={{ float: "right", border: "none", background: "none", cursor: "pointer" }}>
            ✕
          </button>
        </div>
      )}
      {mensaje && (
        <div style={{ backgroundColor: "#d1e7dd", color: "#0f5132", padding: "8px 12px", marginBottom: "10px", borderRadius: "4px", fontSize: "14px" }}>
          {mensaje}
          <button onClick={() => setMensaje("")} style={{ float: "right", border: "none", background: "none", cursor: "pointer" }}>
            ✕
          </button>
        </div>
      )}

      {/* FORMULARIO */}
      <div style={{ border: "1px solid #ddd", borderRadius: "6px", padding: "16px", marginBottom: "20px", backgroundColor: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <h4 style={{ marginBottom: "12px", fontSize: "18px" }}>{form.id ? "Editar Convocatoria" : "Nueva Convocatoria"}</h4>

        <form onSubmit={handleSubmit}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px" }}>
            <div>
              <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Nombre *</label>
              <input
                type="text"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Ej: Convocatoria Semestre 2026-1"
                style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Periodo *</label>
              <select
                name="id_periodo"
                value={form.id_periodo}
                onChange={handleChange}
                style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
              >
                <option value="">Seleccione un periodo</option>
                {periodos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.descripcion}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Tipo de Convocatoria *</label>
              <select
                name="tipo_convocatoria"
                value={form.tipo_convocatoria}
                onChange={handleChange}
                style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
              >
                <option value="">Seleccione un tipo</option>
                {tiposConvocatoria.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", alignItems: "center", paddingTop: "24px" }}>
              <ToggleSwitch checked={form.estado} onChange={handleCheckbox} label="Activo" />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Fecha Inicio *</label>
              <input
                type="date"
                name="fecha_inicio"
                value={form.fecha_inicio}
                onChange={handleChange}
                style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
              />
            </div>

            <div>
              <label style={{ display: "block", marginBottom: "4px", fontWeight: "500" }}>Fecha Fin *</label>
              <input
                type="date"
                name="fecha_fin"
                value={form.fecha_fin}
                onChange={handleChange}
                style={{ width: "100%", padding: "8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "14px" }}
              />
            </div>

            <div style={{ gridColumn: "1 / -1" }}>
              <label style={{ display: "block", marginBottom: "4px", fontWeight: "500", fontFamily: "Arial, sans-serif" }}>
                Descripción
              </label>
              <textarea
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
                rows="2"
                placeholder="Descripción opcional de la convocatoria"
                style={{
                  width: "100%",
                  padding: "8px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  fontSize: "14px",
                  resize: "vertical",
                  fontFamily: "Arial, sans-serif",
                }}
              />
            </div>
          </div>

          <div style={{ marginTop: "16px", display: "flex", gap: "8px" }}>
            <button
              type="submit"
              disabled={guardando}
              style={{
                padding: "8px 16px",
                borderRadius: "4px",
                border: "none",
                backgroundColor: "#198754",
                color: "#fff",
                cursor: "pointer",
                fontSize: "14px",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
              }}
            >
              <FontAwesomeIcon icon={faFloppyDisk} />
              {guardando ? "Guardando..." : form.id ? "Actualizar" : "Guardar"}
            </button>

            {form.id && (
              <button
                type="button"
                onClick={() => {
                  limpiarFormulario();
                  setMensaje("");
                }}
                style={{
                  padding: "8px 16px",
                  borderRadius: "4px",
                  border: "1px solid #6c757d",
                  backgroundColor: "#fff",
                  color: "#6c757d",
                  cursor: "pointer",
                  fontSize: "14px",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <FontAwesomeIcon icon={faXmark} />
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* TABLA */}
      <div style={{ border: "1px solid #ddd", borderRadius: "6px", backgroundColor: "#fff", boxShadow: "0 1px 3px rgba(0,0,0,0.08)" }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #ddd", display: "flex", alignItems: "center", justifyContent: "space-between", backgroundColor: "#f8f9fa", flexWrap: "wrap", gap: "12px" }}>
          <h4 style={{ margin: 0, fontSize: "18px" }}>Lista de Convocatorias</h4>

          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)} style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "13px" }}>
              <option value="">Todos los tipos</option>
              {tiposConvocatoria.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>

            <select value={filtroPeriodo} onChange={(e) => setFiltroPeriodo(e.target.value)} style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "13px" }}>
              <option value="">Todos los periodos</option>
              {periodos.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.descripcion}
                </option>
              ))}
            </select>

            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar..." style={{ padding: "4px 8px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "13px", minWidth: "150px" }} />

            <select value={rowsPerPage} onChange={(e) => setRowsPerPage(Number(e.target.value))} style={{ padding: "4px 6px", borderRadius: "4px", border: "1px solid #ccc", fontSize: "13px" }}>
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
            </select>
          </div>
        </div>

        <div style={{ padding: "12px 16px" }}>
          {loading ? (
            <div>Cargando convocatorias...</div>
          ) : convocatorias.length === 0 ? (
            <div>No hay convocatorias registradas.</div>
          ) : convocatoriasFiltradas.length === 0 ? (
            <div>No hay convocatorias que coincidan con la búsqueda.</div>
          ) : (
            <>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                  <thead>
                    <tr>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px", backgroundColor: "#f1f1f1" }}>ID</th>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px", backgroundColor: "#f1f1f1" }}>Nombre</th>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px", backgroundColor: "#f1f1f1" }}>Periodo</th>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "left", padding: "8px", backgroundColor: "#f1f1f1" }}>Tipo</th>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "center", padding: "8px", backgroundColor: "#f1f1f1" }}>Fechas</th>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "center", padding: "8px", backgroundColor: "#f1f1f1" }}>Estado</th>
                      <th style={{ borderBottom: "1px solid #ccc", textAlign: "center", padding: "8px", backgroundColor: "#f1f1f1" }}>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>
                    {convocatoriasMostradas.map((c, index) => (
                      <tr key={c.id} style={{ backgroundColor: index % 2 === 0 ? "#ffffff" : "#f9fafb" }}>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>{c.id}</td>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>{c.nombre}</td>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>{getPeriodoNombre(c.id_periodo)}</td>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                          <span style={{ padding: "2px 8px", borderRadius: "12px", fontSize: "12px", backgroundColor: c.tipo_convocatoria === "abierta" ? "#e7f3ff" : "#fff3cd", color: c.tipo_convocatoria === "abierta" ? "#0d6efd" : "#856404" }}>
                            {getTipoLabel(c.tipo_convocatoria)}
                          </span>
                        </td>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee", textAlign: "center", fontSize: "12px" }}>
                          {c.fecha_inicio?.split("T")[0]} / {c.fecha_fin?.split("T")[0]}
                        </td>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee", textAlign: "center" }}>
                          <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "12px", fontSize: "12px", backgroundColor: c.estado ? "#d1e7dd" : "#e2e3e5", color: c.estado ? "#0f5132" : "#41464b" }}>
                            {c.estado ? "Activo" : "Inactivo"}
                          </span>
                        </td>

                        {/* ✅ SOLO ICONOS EN ACCIONES */}
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee", textAlign: "center" }}>
                          <div style={{ display: "flex", gap: 6, justifyContent: "center" }}>
                            <IconButton
                              icon={faLayerGroup}
                              title="Fases"
                              onClick={() => handleVerFases(c)}
                              style={{ borderColor: "#198754", color: "#198754" }}
                            />
                            <IconButton
                              icon={faPenToSquare}
                              title="Editar"
                              onClick={() => handleEditar(c)}
                              style={{ borderColor: "#0d6efd", color: "#0d6efd" }}
                            />
                            <IconButton
                              icon={faTrashCan}
                              title="Eliminar"
                              onClick={() => handleEliminar(c.id)}
                              style={{ borderColor: "#dc3545", color: "#dc3545" }}
                            />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: "8px", fontSize: "12px", color: "#6c757d" }}>
                Mostrando {convocatoriasMostradas.length} de {convocatoriasFiltradas.length} convocatoria(s) (total: {convocatorias.length})
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Convocatoria;
