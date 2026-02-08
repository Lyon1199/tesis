import React, { useEffect, useMemo, useState } from "react";
import {
  consultarFasesConvocatoria,
  crearFaseConvocatoria,
  actualizarFaseConvocatoria,
  eliminarFaseConvocatoria,
} from "../../../axios/axios_client";
import ToggleSwitch from "../../common/ToggleSwitch";

const FASES_OPCIONES = [
  "Tipos de Beca",
  "Revisión de Documentos",
  "Preaprobación",
  "Corrección de Documentos",
  "Aprobaciones",
  "Ayudas Economicas",
];

const EtapasConvocatoria = ({
  convocatoriaId,
  convocatoriaNombre = "",
  convocatoriaInicio = "",
  convocatoriaFin = "",
  periodoTexto = "",
  onBack,
  onOpenFase,
}) => {
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [fases, setFases] = useState([]);

  const [form, setForm] = useState({
    id: null,
    nombre_fase: "",
    orden: "",
    fecha_inicio: "",
    fecha_fin: "",
    descripcion: "",
    estado: true,
  });

  const toDate = (iso) => {
    if (!iso) return null;
    const s = String(iso).slice(0, 10);
    const [y, m, d] = s.split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  };

  const today0 = () => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  };

  const estadoChip = (f) => {
    if (!f.estado) return { label: "Inactiva", style: chipOff };
    const ini = toDate(f.fecha_inicio);
    const fin = toDate(f.fecha_fin);
    const hoy = today0();
    if (ini && ini.getTime() > hoy.getTime()) return { label: "Próxima", style: chipNext };
    if (fin && fin.getTime() < hoy.getTime()) return { label: "Finalizada", style: chipWarn };
    return { label: "En curso", style: chipOk };
  };

  const cargarFases = async () => {
    setLoading(true);
    setError("");
    try {
      const lista = await consultarFasesConvocatoria(convocatoriaId);
      setFases(Array.isArray(lista) ? lista : []);
    } catch (e) {
      console.error(e);
      setError("Error al cargar las fases.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (convocatoriaId) cargarFases();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convocatoriaId]);

  const limpiarForm = () => {
    setForm({
      id: null,
      nombre_fase: "",
      orden: "",
      fecha_inicio: "",
      fecha_fin: "",
      descripcion: "",
      estado: true,
    });
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((p) => ({ ...p, [name]: value }));
  };

  const handleCheck = (e) => {
    setForm((p) => ({ ...p, estado: e.target.checked }));
  };

  const validar = () => {
    if (!form.nombre_fase) return "Selecciona un nombre de fase.";
    if (!form.orden) return "El orden es obligatorio.";
    if (!form.fecha_inicio) return "La fecha inicio es obligatoria.";
    if (!form.fecha_fin) return "La fecha fin es obligatoria.";

    const o = Number(form.orden);
    if (!Number.isFinite(o) || o <= 0) return "Orden inválido.";

    const ini = toDate(form.fecha_inicio);
    const fin = toDate(form.fecha_fin);
    if (!ini || !fin) return "Fechas inválidas.";
    if (ini.getTime() > fin.getTime()) return "La fecha inicio no puede ser mayor a la fecha fin.";

    const cIni = toDate(convocatoriaInicio);
    const cFin = toDate(convocatoriaFin);
    if (cIni && ini.getTime() < cIni.getTime()) return "La fase no puede iniciar antes de la convocatoria.";
    if (cFin && fin.getTime() > cFin.getTime()) return "La fase no puede terminar después de la convocatoria.";

    const repetidoOrden = fases.some(
      (x) => Number(x.orden) === o && Number(x.id) !== Number(form.id)
    );
    if (repetidoOrden) return "Ya existe una fase con ese orden.";

    const repetidoNombre = fases.some(
      (x) =>
        String(x.nombre_fase || "").trim().toLowerCase() ===
          String(form.nombre_fase || "").trim().toLowerCase() &&
        Number(x.id) !== Number(form.id)
    );
    if (repetidoNombre) return "Ya existe una fase con ese nombre.";

    return "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    const msg = validar();
    if (msg) return setError(msg);

    const isEdit = !!form.id;

    const payload = {
      id_convocatoria: Number(convocatoriaId),
      nombre_fase: form.nombre_fase,
      orden: Number(form.orden),
      fecha_inicio: form.fecha_inicio,
      fecha_fin: form.fecha_fin,
      descripcion: form.descripcion?.trim() || null,
      estado: !!form.estado,
    };

    setGuardando(true);
    try {
      if (isEdit) {
        await actualizarFaseConvocatoria(form.id, payload);
        setMensaje("Fase actualizada correctamente.");
      } else {
        await crearFaseConvocatoria(payload);
        setMensaje("Fase creada correctamente.");
      }
      await cargarFases();
      limpiarForm();
    } catch (err) {
      console.error(err);
      const backendMsg =
        err?.message ||
        err?.response?.data?.message ||
        (typeof err === "string" ? err : "") ||
        "Error al guardar la fase.";
      setError(backendMsg);
    } finally {
      setGuardando(false);
    }
  };

  const onEditar = (f) => {
    setError("");
    setMensaje("");
    setForm({
      id: f.id,
      nombre_fase: f.nombre_fase || "",
      orden: String(f.orden ?? ""),
      fecha_inicio: f.fecha_inicio ? String(f.fecha_inicio).slice(0, 10) : "",
      fecha_fin: f.fecha_fin ? String(f.fecha_fin).slice(0, 10) : "",
      descripcion: f.descripcion || "",
      estado: !!f.estado,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const onEliminar = async (id) => {
    if (!window.confirm("¿Eliminar esta fase?")) return;
    setError("");
    setMensaje("");
    try {
      await eliminarFaseConvocatoria(id);
      setMensaje("Fase eliminada.");
      await cargarFases();
    } catch (e) {
      console.error(e);
      setError("No se pudo eliminar la fase.");
    }
  };

  const onAbrir = (fase) => {
    if (typeof onOpenFase === "function") return onOpenFase(fase);
    alert(`Abrir fase: ${fase.nombre_fase}`);
  };

  const fasesOrdenadas = useMemo(() => {
    return [...fases].sort((a, b) => Number(a.orden) - Number(b.orden));
  }, [fases]);

  return (
    <div style={{ padding: "18px 26px", fontFamily: "Arial, sans-serif" }}>
      <div style={{ fontSize: 13, marginBottom: 10 }}>
        <span style={{ color: "#0d6efd", cursor: "pointer" }} onClick={onBack}>
          Convocatorias
        </span>{" "}
        <span style={{ color: "#6c757d" }}>
          › {convocatoriaNombre || `Convocatoria #${convocatoriaId}`}
        </span>
      </div>

      <h3 style={{ marginBottom: 10 }}>Fases de la Convocatoria</h3>

      <div style={{ color: "#6c757d", marginBottom: 16 }}>
        {convocatoriaNombre ? (
          <>
            <b>{convocatoriaNombre}</b>
            {periodoTexto ? ` - ${periodoTexto}` : ""}
          </>
        ) : (
          <>Convocatoria #{convocatoriaId}</>
        )}
      </div>

      {error && (
        <div style={alertErrorStyle}>
          {error}
          <button onClick={() => setError("")} style={closeAlertBtnStyle}>
            ×
          </button>
        </div>
      )}
      {mensaje && <div style={alertOkStyle}>{mensaje}</div>}

      {/* NUEVA FASE */}
      <div style={cardStyle}>
        <h4 style={{ margin: 0, marginBottom: 12 }}>Nueva Fase</h4>

        <form onSubmit={onSubmit}>
          <div style={row3Style}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Nombre de Fase *</label>

              <select
                name="nombre_fase"
                value={form.nombre_fase}
                onChange={handleChange}
                style={{
                  ...inputStyle,
                  cursor: "pointer",
                }}
              >
                <option value="" disabled hidden>
                  Seleccione una fase
                </option>

                {FASES_OPCIONES.map((x) => (
                  <option key={x} value={x}>
                    {x}
                  </option>
                ))}
              </select>

              <div style={{ fontSize: 11, color: "#6c757d", marginTop: 6 }}>
                ℹ️ Todas las fases visibles (incluida <b>Ayudas Economicas</b>)
              </div>
            </div>

            <div style={{ width: 160 }}>
              <label style={labelStyle}>Orden *</label>
              <input
                name="orden"
                value={form.orden}
                onChange={handleChange}
                type="number"
                style={inputStyle}
              />
            </div>

            <div style={{ width: 130, display: "flex", alignItems: "center", gap: 8 }}>
              <ToggleSwitch checked={form.estado} onChange={handleCheck} label="Activa" />
            </div>
          </div>

          <div style={row3Style}>
            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Fecha Inicio *</label>
              <input
                type="date"
                name="fecha_inicio"
                value={form.fecha_inicio}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>

            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Fecha Fin *</label>
              <input
                type="date"
                name="fecha_fin"
                value={form.fecha_fin}
                onChange={handleChange}
                style={inputStyle}
              />
            </div>

            <div style={{ flex: 1 }}>
              <label style={labelStyle}>Descripción</label>
              <input
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
                placeholder="Descripción opcional"
                style={inputStyle}
              />
            </div>
          </div>

          <button type="submit" disabled={guardando} style={btnGuardarStyle}>
            {guardando ? "Guardando..." : form.id ? "Actualizar Fase" : "Crear Fase"}
          </button>

          {form.id && (
            <button
              type="button"
              onClick={() => {
                limpiarForm();
                setMensaje("");
                setError("");
              }}
              style={btnSecStyle}
            >
              Cancelar edición
            </button>
          )}
        </form>
      </div>

      {/* FASES CONFIGURADAS */}
      <div style={{ ...cardStyle, marginTop: 16 }}>
        <h4 style={{ margin: 0, marginBottom: 12 }}>Fases Configuradas</h4>

        {loading ? (
          <div>Cargando fases...</div>
        ) : fasesOrdenadas.length === 0 ? (
          <div>No hay fases registradas.</div>
        ) : (
          <div style={gridStyle}>
            {fasesOrdenadas.map((f) => {
              const chip = estadoChip(f);
              return (
                <div key={f.id} style={faseCard}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ fontSize: 13, color: "#6c757d" }}>
                      <b>Orden:</b> {f.orden}
                    </div>
                    <span style={chip.style}>{chip.label}</span>
                  </div>

                  <div style={{ marginTop: 8, fontSize: 18, fontWeight: 900 }}>{f.nombre_fase}</div>

                  <div style={{ marginTop: 6, color: "#6c757d", fontSize: 13 }}>
                    {f.descripcion || "Fase de prueba"}
                  </div>

                  <div style={{ marginTop: 10, fontSize: 13, color: "#6c757d" }}>
                    📅 {String(f.fecha_inicio || "").slice(0, 10)} al {String(f.fecha_fin || "").slice(0, 10)}
                  </div>

                  <div style={{ marginTop: 12, display: "flex", gap: 10, alignItems: "center" }}>
                    <button type="button" onClick={() => onAbrir(f)} style={btnAbrir}>
                      Abrir
                    </button>

                    <button type="button" onClick={() => onEditar(f)} style={btnIcon}>
                      ✏️
                    </button>

                    <button type="button" onClick={() => onEliminar(f.id)} style={btnIconDanger}>
                      🗑️
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ===== styles ===== */
const cardStyle = {
  border: "1px solid #ddd",
  borderRadius: 10,
  padding: 16,
  background: "#fff",
  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
};

const row3Style = {
  display: "flex",
  gap: 16,
  flexWrap: "wrap",
  marginBottom: 12,
};

const labelStyle = { display: "block", marginBottom: 6, fontWeight: 700, fontSize: 13 };

const inputStyle = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid #ccc",
  fontSize: 14,
};

const btnGuardarStyle = {
  background: "#198754",
  color: "#fff",
  border: "none",
  padding: "8px 14px",
  borderRadius: 6,
  cursor: "pointer",
  fontWeight: 900,
  marginRight: 10,
};

const btnSecStyle = {
  background: "#fff",
  color: "#6c757d",
  border: "1px solid #6c757d",
  padding: "8px 12px",
  borderRadius: 6,
  cursor: "pointer",
  fontWeight: 800,
};

const gridStyle = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
  gap: 14,
};

const faseCard = {
  border: "1px solid #e7e7e7",
  borderRadius: 12,
  padding: 14,
  background: "#fff",
};

const btnAbrir = {
  flex: 1,
  background: "#0d6efd",
  color: "#fff",
  border: "none",
  padding: "10px 12px",
  borderRadius: 8,
  cursor: "pointer",
  fontWeight: 900,
};

const btnIcon = {
  width: 44,
  height: 40,
  borderRadius: 8,
  border: "1px solid #ffc107",
  background: "#fff",
  cursor: "pointer",
  fontSize: 16,
};

const btnIconDanger = {
  width: 44,
  height: 40,
  borderRadius: 8,
  border: "1px solid #dc3545",
  background: "#fff",
  cursor: "pointer",
  fontSize: 16,
};

const chipOk = {
  display: "inline-block",
  padding: "4px 10px",
  borderRadius: 14,
  fontSize: 12,
  background: "#d1e7dd",
  color: "#0f5132",
  fontWeight: 900,
};

const chipNext = {
  display: "inline-block",
  padding: "4px 10px",
  borderRadius: 14,
  fontSize: 12,
  background: "#e8f2ff",
  color: "#0d6efd",
  fontWeight: 900,
};

const chipWarn = {
  display: "inline-block",
  padding: "4px 10px",
  borderRadius: 14,
  fontSize: 12,
  background: "#fff3cd",
  color: "#664d03",
  fontWeight: 900,
};

const chipOff = {
  display: "inline-block",
  padding: "4px 10px",
  borderRadius: 14,
  fontSize: 12,
  background: "#e2e3e5",
  color: "#41464b",
  fontWeight: 900,
};

const alertErrorStyle = {
  background: "#f8d7da",
  color: "#842029",
  padding: "10px 12px",
  borderRadius: 6,
  border: "1px solid #f5c2c7",
  marginBottom: 12,
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
};

const closeAlertBtnStyle = {
  border: "none",
  background: "transparent",
  fontSize: 18,
  cursor: "pointer",
  color: "#842029",
  fontWeight: 900,
};

const alertOkStyle = {
  background: "#d1e7dd",
  color: "#0f5132",
  padding: "10px 12px",
  borderRadius: 6,
  border: "1px solid #badbcc",
  marginBottom: 12,
};

export default EtapasConvocatoria;
