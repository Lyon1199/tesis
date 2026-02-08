import React, { useEffect, useMemo, useState } from "react";
import * as Ax from "../../../axios/axios_client";

/**
 * CorreccionDocumentos.jsx
 * - Lista postulaciones observadas/en corrección
 * - Permite ver documentos, descargar y marcar reenviado a revisión
 */

const CorreccionDocumentos = ({ convocatoria, fase, onVolver }) => {
  const axiosClient = Ax?.default;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [postulaciones, setPostulaciones] = useState([]);

  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const [filtros, setFiltros] = useState({
    sede: "",
    facultad: "",
    carrera: "",
    genero: "",
    semestre: "",
    estado: "",
  });

  const [modal, setModal] = useState({ open: false, item: null });
  const [docsLoading, setDocsLoading] = useState(false);
  const [documentos, setDocumentos] = useState([]);

  const tryRequest = async (method, candidates, config = {}) => {
    const list = Array.isArray(candidates) ? candidates : [candidates];
    let lastErr = null;

    for (const url of list) {
      try {
        if (!axiosClient) throw new Error("axiosClient no disponible en Ax.default");
        if (method === "get") return await axiosClient.get(url, config);
        if (method === "put") return await axiosClient.put(url, config.data);
        if (method === "post") return await axiosClient.post(url, config.data);
        throw new Error("Método no soportado");
      } catch (e) {
        const status = e?.response?.status;
        if (status === 404) {
          lastErr = e;
          continue;
        }
        throw e;
      }
    }
    throw lastErr || new Error("No se pudo resolver endpoint");
  };

  const normalizeList = (payload) => {
    if (!payload) return [];
    if (Array.isArray(payload)) return payload;
    if (Array.isArray(payload.data)) return payload.data;
    if (payload.data && Array.isArray(payload.data.data)) return payload.data.data;
    return [];
  };

  const pick = (...vals) => vals.find((v) => v !== undefined && v !== null && String(v).trim() !== "");

  const mapPostulacion = (raw) => {
    const user = raw?.user || raw?.usuario || raw?.estudiante || {};
    const nombres = pick(raw?.nombres, user?.nombres, user?.name, user?.nombre);
    const apellidos = pick(raw?.apellidos, user?.apellidos, user?.lastname);
    const nombreCompleto = pick(raw?.nombre_completo, `${nombres || ""} ${apellidos || ""}`.trim());

    return {
      id: raw?.id,
      cedula: pick(raw?.cedula, raw?.cedula_ruc, user?.cedula, user?.documento),
      estudiante: nombreCompleto || "Sin nombre",
      sede: pick(raw?.sede, user?.sede),
      facultad: pick(raw?.facultad, user?.facultad),
      carrera: pick(raw?.carrera, user?.carrera),
      genero: pick(raw?.genero, user?.genero),
      semestre: pick(raw?.semestre, user?.semestre),
      estado: pick(raw?.estado, raw?.estado_postulacion, "pendiente"),
      observacion: pick(raw?.observacion, raw?.observaciones, ""),
      raw,
    };
  };

  const cargarPostulaciones = async () => {
    setLoading(true);
    setError("");
    setMensaje("");

    try {
      const res = await tryRequest("get", ["/becayuda/postulaciones", "/postulaciones"], {
        params: {
          id_convocatoria: convocatoria?.id,
          id_fase: fase?.id,
          per_page: 200,
        },
      });

      const lista = normalizeList(res?.data || {}).map(mapPostulacion);

      // 🔥 Esta pantalla muestra solo "observadas / corrección"
      const filtradas = lista.filter((x) => {
        const v = String(x.estado || "").toLowerCase();
        return v.includes("obs") || v.includes("corre") || v.includes("subsan") || v.includes("revision_correccion");
      });

      setPostulaciones(filtradas);
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || e?.message || "Error al cargar postulaciones.");
      setPostulaciones([]);
    } finally {
      setLoading(false);
    }
  };

  const cargarDocumentos = async (postulacionId) => {
    setDocsLoading(true);
    setDocumentos([]);
    try {
      const res = await tryRequest("get", ["/becayuda/documentos-postulacion", "/documentos-postulacion"], {
        params: { id_postulacion: postulacionId, postulacion_id: postulacionId, per_page: 200 },
      });

      const lista = normalizeList(res?.data || {});
      const mapped = lista.map((d) => ({
        id: d?.id,
        nombre: pick(d?.nombre, d?.tipo_documento, d?.documento, d?.name, "Documento"),
        estado: pick(d?.estado, d?.status, "pendiente"),
        raw: d,
      }));

      setDocumentos(mapped);
    } catch (e) {
      console.error(e);
      setDocumentos([]);
    } finally {
      setDocsLoading(false);
    }
  };

  const descargarDocumento = async (docId, nombre = "documento") => {
    try {
      const res = await tryRequest("get", [`/becayuda/documentos-postulacion/${docId}/download`, `/documentos-postulacion/${docId}/download`], {
        responseType: "blob",
      });

      const blob = res.data;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${nombre}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (e) {
      console.error(e);
      alert("No se pudo descargar el documento.");
    }
  };

  const reenviarRevision = async (id) => {
    setLoading(true);
    setError("");
    setMensaje("");
    try {
      await tryRequest("put", [`/becayuda/postulaciones/${id}`, `/postulaciones/${id}`], {
        data: {
          estado: "en_revision", // ✅ ajusta si tu backend usa otro estado
          observacion: "",
          id_convocatoria: convocatoria?.id,
          id_fase: fase?.id,
        },
      });

      setMensaje("Postulación reenviada a revisión.");
      await cargarPostulaciones();
    } catch (e) {
      console.error(e);
      setError(e?.response?.data?.message || e?.message || "No se pudo reenviar.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPostulaciones();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [convocatoria?.id, fase?.id]);

  const handleFiltro = (e) => {
    const { name, value } = e.target;
    setFiltros((p) => ({ ...p, [name]: value }));
  };

  const limpiarFiltros = () => {
    setFiltros({ sede: "", facultad: "", carrera: "", genero: "", semestre: "", estado: "" });
    setSearch("");
  };

  const uniqueOptions = (key) => {
    const set = new Set(postulaciones.map((p) => p[key]).filter(Boolean));
    return ["", ...Array.from(set)];
  };

  const filtradas = useMemo(() => {
    const q = search.toLowerCase().trim();
    return postulaciones.filter((p) => {
      const text = `${p.cedula || ""} ${p.estudiante || ""}`.toLowerCase();

      const okSearch = !q || text.includes(q);
      const okSede = !filtros.sede || p.sede === filtros.sede;
      const okFac = !filtros.facultad || p.facultad === filtros.facultad;
      const okCar = !filtros.carrera || p.carrera === filtros.carrera;
      const okGen = !filtros.genero || p.genero === filtros.genero;
      const okSem = !filtros.semestre || String(p.semestre) === String(filtros.semestre);
      const okEst = !filtros.estado || String(p.estado) === String(filtros.estado);

      return okSearch && okSede && okFac && okCar && okGen && okSem && okEst;
    });
  }, [postulaciones, search, filtros]);

  const stats = useMemo(() => {
    const total = postulaciones.length;
    const observadas = postulaciones.filter((x) => String(x.estado).toLowerCase().includes("obs")).length;
    const enCorreccion = postulaciones.filter((x) => String(x.estado).toLowerCase().includes("corre") || String(x.estado).toLowerCase().includes("subsan")).length;
    return { total, observadas, enCorreccion };
  }, [postulaciones]);

  const abrirModal = async (item) => {
    setModal({ open: true, item });
    await cargarDocumentos(item.id);
  };

  return (
    <div style={{ padding: "18px 26px", fontFamily: "Arial, sans-serif" }}>
      <div style={headerRow}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 900 }}>Corrección de Documentos</div>
          <div style={{ fontSize: 12, color: "#6c757d" }}>
            Convocatoria: <b>{convocatoria?.nombre ?? "-"}</b> · Fase: <b>{fase?.nombre_fase ?? "-"}</b>
          </div>
        </div>
        <button onClick={onVolver} style={btnSecondary}>← Volver</button>
      </div>

      {error && (
        <div style={alertErrorStyle}>
          {error}
          <button onClick={() => setError("")} style={closeAlertBtnStyle}>×</button>
        </div>
      )}
      {mensaje && <div style={alertOkStyle}>{mensaje}</div>}

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <StatCard value={stats.total} label="Total en Corrección" />
        <StatCard value={stats.observadas} label="Observadas" />
        <StatCard value={stats.enCorreccion} label="En proceso" />
      </div>

      <div style={panel}>
        <div style={{ fontWeight: 900, marginBottom: 12 }}>Filtros</div>
        <div style={grid4}>
          <Field label="Sede">
            <select name="sede" value={filtros.sede} onChange={handleFiltro} style={selectStyle}>
              {uniqueOptions("sede").map((x) => <option key={x || "all"} value={x}>{x || "Todas"}</option>)}
            </select>
          </Field>

          <Field label="Facultad">
            <select name="facultad" value={filtros.facultad} onChange={handleFiltro} style={selectStyle}>
              {uniqueOptions("facultad").map((x) => <option key={x || "all"} value={x}>{x || "Todas"}</option>)}
            </select>
          </Field>

          <Field label="Carrera">
            <select name="carrera" value={filtros.carrera} onChange={handleFiltro} style={selectStyle}>
              {uniqueOptions("carrera").map((x) => <option key={x || "all"} value={x}>{x || "Todas"}</option>)}
            </select>
          </Field>

          <Field label="Género">
            <select name="genero" value={filtros.genero} onChange={handleFiltro} style={selectStyle}>
              {uniqueOptions("genero").map((x) => <option key={x || "all"} value={x}>{x || "Todos"}</option>)}
            </select>
          </Field>

          <Field label="Semestre">
            <select name="semestre" value={filtros.semestre} onChange={handleFiltro} style={selectStyle}>
              {uniqueOptions("semestre").map((x) => <option key={x || "all"} value={x}>{x || "Todos"}</option>)}
            </select>
          </Field>

          <Field label="Estado">
            <select name="estado" value={filtros.estado} onChange={handleFiltro} style={selectStyle}>
              {["", ...uniqueOptions("estado").filter((x) => x !== "")].map((x) => (
                <option key={x || "all"} value={x}>{x || "Todos"}</option>
              ))}
            </select>
          </Field>

          <div style={{ display: "flex", alignItems: "end" }}>
            <button onClick={limpiarFiltros} style={btnSecondary}>Limpiar Filtros</button>
          </div>
        </div>
      </div>

      <div style={tableWrap}>
        <div style={tableHeader}>
          <div style={{ fontWeight: 900 }}>Postulaciones Observadas</div>

          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, color: "#6c757d" }}>Buscar</span>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cédula o nombre..." style={inputStyle} />
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ fontSize: 12, color: "#6c757d" }}>Filas</span>
              <select value={rowsPerPage} onChange={(e) => setRowsPerPage(Number(e.target.value))} style={selectSmall}>
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
              </select>
            </div>

            <button onClick={cargarPostulaciones} disabled={loading} style={btnPrimary}>
              {loading ? "Actualizando..." : "Actualizar"}
            </button>
          </div>
        </div>

        <div style={{ padding: 16 }}>
          {loading ? (
            <div style={{ color: "#6c757d" }}>Cargando...</div>
          ) : filtradas.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 10px", color: "#6c757d" }}>
              No hay postulaciones en corrección.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8f9fa" }}>
                    <th style={th}>Cédula</th>
                    <th style={th}>Estudiante</th>
                    <th style={th}>Observación</th>
                    <th style={{ ...th, textAlign: "center" }}>Estado</th>
                    <th style={{ ...th, textAlign: "center" }}>Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {filtradas.slice(0, rowsPerPage).map((p) => (
                    <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                      <td style={td}>{p.cedula}</td>
                      <td style={td}>{p.estudiante}</td>
                      <td style={td}>{p.observacion || <span style={{ color: "#6c757d" }}>Sin observación</span>}</td>
                      <td style={{ ...td, textAlign: "center" }}>
                        <EstadoBadge value={p.estado} />
                      </td>
                      <td style={{ ...td, textAlign: "center" }}>
                        <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
                          <button style={btnMini} onClick={() => abrirModal(p)}>👁️ Ver Docs</button>
                          <button style={btnMiniOk} onClick={() => reenviarRevision(p.id)}>↩ Reenviar</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal docs */}
      {modal.open && (
        <Modal onClose={() => setModal({ open: false, item: null })}>
          <h3 style={{ marginTop: 0 }}>Documentos de Postulación</h3>
          <div style={{ fontSize: 13, color: "#6c757d", marginBottom: 10 }}>
            <b>{modal.item?.cedula}</b> · {modal.item?.estudiante}
          </div>

          <div style={{ marginBottom: 12, fontSize: 13 }}>
            <b>Observación:</b> {modal.item?.observacion || "-"}
          </div>

          {docsLoading ? (
            <div style={{ color: "#6c757d" }}>Cargando documentos...</div>
          ) : documentos.length === 0 ? (
            <div style={{ color: "#6c757d" }}>No hay documentos.</div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: 10 }}>
              {documentos.map((d) => (
                <div key={d.id} style={docCard}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <div style={{ fontWeight: 900, fontSize: 13 }}>{d.nombre}</div>
                    <span style={docChip(d.estado)}>{String(d.estado || "").toUpperCase()}</span>
                  </div>

                  <button style={btnDownload} onClick={() => descargarDocumento(d.id, d.nombre)}>
                    ⬇ Descargar
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end", gap: 10 }}>
            <button style={btnSecondary} onClick={() => setModal({ open: false, item: null })}>Cerrar</button>
          </div>
        </Modal>
      )}
    </div>
  );
};

/* UI Components */
const Field = ({ label, children }) => (
  <div>
    <div style={{ fontSize: 12, color: "#6c757d", marginBottom: 4 }}>{label}</div>
    {children}
  </div>
);

const StatCard = ({ value, label }) => (
  <div style={statCard}>
    <div style={{ fontSize: 22, fontWeight: 900 }}>{value}</div>
    <div style={{ fontSize: 12, color: "#6c757d" }}>{label}</div>
  </div>
);

const EstadoBadge = ({ value }) => {
  const v = String(value || "").toLowerCase();
  if (v.includes("obs")) return <span style={{ ...badge, background: "#fff3cd", color: "#664d03" }}>OBSERVADO</span>;
  if (v.includes("corre")) return <span style={{ ...badge, background: "#e8f2ff", color: "#0d6efd" }}>CORRECCIÓN</span>;
  return <span style={{ ...badge, background: "#e2e3e5", color: "#41464b" }}>{String(value || "SIN ESTADO").toUpperCase()}</span>;
};

const Modal = ({ children, onClose }) => (
  <div style={modalOverlay} onMouseDown={onClose}>
    <div style={modalBox} onMouseDown={(e) => e.stopPropagation()}>
      {children}
    </div>
  </div>
);

const docChip = (estado) => {
  const v = String(estado || "").toLowerCase();
  if (v.includes("vali") || v.includes("aprob")) return { ...chipBase, background: "#d1e7dd", color: "#0f5132" };
  if (v.includes("obs") || v.includes("rech")) return { ...chipBase, background: "#f8d7da", color: "#842029" };
  return { ...chipBase, background: "#e8f2ff", color: "#0d6efd" };
};

/* styles */
const headerRow = {
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  gap: 12,
  marginBottom: 12,
};

const panel = {
  border: "1px solid #ddd",
  borderRadius: 10,
  padding: 16,
  background: "#fff",
  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
  marginBottom: 12,
};

const grid4 = {
  display: "grid",
  gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
  gap: 12,
};

const tableWrap = {
  border: "1px solid #ddd",
  borderRadius: 10,
  background: "#fff",
  boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
};

const tableHeader = {
  padding: "12px 16px",
  borderBottom: "1px solid #ddd",
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  background: "#f8f9fa",
  flexWrap: "wrap",
  gap: 10,
};

const statCard = {
  flex: "1 1 220px",
  border: "1px solid #e7e7e7",
  borderRadius: 10,
  background: "#fff",
  padding: 14,
  boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
  textAlign: "center",
};

const selectStyle = {
  width: "100%",
  padding: "8px 10px",
  borderRadius: 6,
  border: "1px solid #ccc",
  fontSize: 13,
};

const selectSmall = {
  padding: "6px 8px",
  borderRadius: 6,
  border: "1px solid #ccc",
  fontSize: 13,
};

const inputStyle = {
  padding: "6px 10px",
  borderRadius: 6,
  border: "1px solid #ccc",
  fontSize: 13,
  minWidth: 180,
};

const th = {
  borderBottom: "1px solid #ddd",
  textAlign: "left",
  padding: 10,
  fontSize: 12,
  color: "#495057",
};

const td = {
  padding: 10,
};

const badge = {
  display: "inline-block",
  padding: "3px 10px",
  borderRadius: 12,
  fontSize: 11,
  fontWeight: 900,
};

const btnPrimary = {
  padding: "7px 14px",
  borderRadius: 6,
  border: "1px solid #0d6efd",
  background: "#0d6efd",
  color: "#fff",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 13,
};

const btnSecondary = {
  padding: "7px 12px",
  borderRadius: 6,
  border: "1px solid #6c757d",
  background: "#fff",
  color: "#6c757d",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 13,
};

const btnMini = {
  padding: "6px 10px",
  borderRadius: 6,
  border: "1px solid #0d6efd",
  background: "#fff",
  color: "#0d6efd",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 12,
};

const btnMiniOk = {
  padding: "6px 10px",
  borderRadius: 6,
  border: "1px solid #198754",
  background: "#198754",
  color: "#fff",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 12,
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

const modalOverlay = {
  position: "fixed",
  inset: 0,
  background: "rgba(0,0,0,0.35)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
  padding: 14,
};

const modalBox = {
  width: "min(920px, 96vw)",
  background: "#fff",
  borderRadius: 12,
  padding: 16,
  boxShadow: "0 8px 26px rgba(0,0,0,0.2)",
};

const docCard = {
  border: "1px solid #e7e7e7",
  borderRadius: 10,
  padding: 12,
  background: "#fff",
  display: "flex",
  flexDirection: "column",
  gap: 10,
};

const btnDownload = {
  padding: "7px 10px",
  borderRadius: 8,
  border: "1px solid #0d6efd",
  background: "#0d6efd",
  color: "#fff",
  cursor: "pointer",
  fontWeight: 900,
  fontSize: 12,
};

const chipBase = {
  display: "inline-block",
  padding: "3px 10px",
  borderRadius: 14,
  fontSize: 11,
  fontWeight: 900,
};

export default CorreccionDocumentos;
