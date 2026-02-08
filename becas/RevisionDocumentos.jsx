import React, { useEffect, useMemo, useState } from "react";

const RevisionDocumentos = ({ convocatoria, fase, onVolver }) => {
  const [loading, setLoading] = useState(false);

  // tarjetas
  const [stats, setStats] = useState({
    total: 0,
    pendientes: 0,
    validados: 0,
    observados: 0,
  });

  // filtros
  const [filtros, setFiltros] = useState({
    sede: "",
    carrera: "",
    genero: "",
    semestre: "",
    facultad: "",
    estado: "",
  });

  // catálogos (por ahora estático como en tu captura)
  const [catalogos] = useState({
    sedes: [{ value: "", label: "Todas" }],
    carreras: [{ value: "", label: "Todas" }],
    facultades: [{ value: "", label: "Todas" }],
    semestres: [{ value: "", label: "Todos" }],
    generos: [
      { value: "", label: "Todos" },
      { value: "M", label: "Masculino" },
      { value: "F", label: "Femenino" },
      { value: "O", label: "Otro" },
    ],
    estados: [
      { value: "", label: "Todos" },
      { value: "pendiente", label: "Pendiente" },
      { value: "validado", label: "Validado" },
      { value: "observado", label: "Observado" },
    ],
  });

  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // data
  const [postulaciones, setPostulaciones] = useState([]);

  const handleFiltroChange = (e) => {
    const { name, value } = e.target;
    setFiltros((prev) => ({ ...prev, [name]: value }));
  };

  const limpiarFiltros = () => {
    setFiltros({
      sede: "",
      carrera: "",
      genero: "",
      semestre: "",
      facultad: "",
      estado: "",
    });
    setSearch("");
  };

  const cargarDatos = async () => {
    setLoading(true);
    try {
      // 🔥 AQUÍ CONECTAS TU API REAL DE POSTULACIONES (si ya existe)
      // Por ahora lo dejo igual que tu captura:
      setPostulaciones([]);
      setStats({ total: 0, pendientes: 0, validados: 0, observados: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtradas = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return postulaciones;
    return postulaciones.filter((p) => {
      const t = `${p.cedula ?? ""} ${p.nombres ?? ""} ${p.apellidos ?? ""}`.toLowerCase();
      return t.includes(q);
    });
  }, [postulaciones, search]);

  const StatCard = ({ value, label, color }) => (
    <div
      style={{
        flex: 1,
        minWidth: 220,
        backgroundColor: "#fff",
        border: "1px solid #e6e6e6",
        borderRadius: 8,
        padding: 14,
        boxShadow: "0 1px 2px rgba(0,0,0,0.06)",
        textAlign: "center",
      }}
    >
      <div style={{ fontSize: 26, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 12, color: "#6c757d", marginTop: 4 }}>{label}</div>
    </div>
  );

  return (
    <div style={{ padding: 10 }}>
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 10 }}>
        <div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Revisión de Documentos</div>
          <div style={{ fontSize: 12, color: "#6c757d" }}>
            Convocatoria: <b>{convocatoria?.nombre ?? "-"}</b> · Fase: <b>{fase?.nombre_fase ?? "-"}</b>
          </div>
        </div>

        <button onClick={onVolver} style={btnSecondary}>
          ← Volver
        </button>
      </div>

      {/* Tarjetas */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
        <StatCard value={stats.total} label="Total Postulaciones" color="#0d6efd" />
        <StatCard value={stats.pendientes} label="Pendientes Revisión" color="#ffc107" />
        <StatCard value={stats.validados} label="Docs. Validados" color="#198754" />
        <StatCard value={stats.observados} label="Docs. Observados" color="#dc3545" />
      </div>

      {/* Filtros */}
      <div style={{ background: "#fff", border: "1px solid #e6e6e6", borderRadius: 8, padding: 16, marginBottom: 12 }}>
        <div style={{ fontWeight: 800, marginBottom: 12 }}>Filtros</div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(180px, 1fr))", gap: 12 }}>
          <div>
            <label style={lbl}>Sede</label>
            <select name="sede" value={filtros.sede} onChange={handleFiltroChange} style={selectStyle}>
              {catalogos.sedes.map((x) => (
                <option key={x.value} value={x.value}>{x.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={lbl}>Carrera</label>
            <select name="carrera" value={filtros.carrera} onChange={handleFiltroChange} style={selectStyle}>
              {catalogos.carreras.map((x) => (
                <option key={x.value} value={x.value}>{x.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={lbl}>Género</label>
            <select name="genero" value={filtros.genero} onChange={handleFiltroChange} style={selectStyle}>
              {catalogos.generos.map((x) => (
                <option key={x.value} value={x.value}>{x.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={lbl}>Semestre</label>
            <select name="semestre" value={filtros.semestre} onChange={handleFiltroChange} style={selectStyle}>
              {catalogos.semestres.map((x) => (
                <option key={x.value} value={x.value}>{x.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={lbl}>Facultad</label>
            <select name="facultad" value={filtros.facultad} onChange={handleFiltroChange} style={selectStyle}>
              {catalogos.facultades.map((x) => (
                <option key={x.value} value={x.value}>{x.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label style={lbl}>Estado</label>
            <select name="estado" value={filtros.estado} onChange={handleFiltroChange} style={selectStyle}>
              {catalogos.estados.map((x) => (
                <option key={x.value} value={x.value}>{x.label}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "end" }}>
            <button onClick={limpiarFiltros} style={btnSecondary}>
              Limpiar Filtros
            </button>
          </div>
        </div>
      </div>

      {/* Tabla */}
      <div style={{ background: "#fff", border: "1px solid #e6e6e6", borderRadius: 8 }}>
        <div style={{ padding: "12px 16px", borderBottom: "1px solid #e6e6e6", display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
          <div style={{ fontWeight: 800 }}>Postulaciones para Revisión</div>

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

            <button onClick={cargarDatos} disabled={loading} style={btnPrimary}>
              {loading ? "Actualizando..." : "Actualizar"}
            </button>
          </div>
        </div>

        <div style={{ padding: 16 }}>
          {loading ? (
            <div style={{ color: "#6c757d" }}>Cargando...</div>
          ) : filtradas.length === 0 ? (
            <div style={{ textAlign: "center", padding: "40px 10px", color: "#6c757d" }}>
              No hay postulaciones para revisar.
            </div>
          ) : (
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8f9fa" }}>
                    <th style={th}>Cédula</th>
                    <th style={th}>Estudiante</th>
                    <th style={th}>Carrera</th>
                    <th style={{ ...th, textAlign: "center" }}>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {filtradas.slice(0, rowsPerPage).map((p, i) => (
                    <tr key={p.id ?? i} style={{ borderBottom: "1px solid #eee" }}>
                      <td style={td}>{p.cedula}</td>
                      <td style={td}>{`${p.nombres ?? ""} ${p.apellidos ?? ""}`}</td>
                      <td style={td}>{p.carrera ?? "-"}</td>
                      <td style={{ ...td, textAlign: "center" }}>{p.estado ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// estilos
const lbl = { fontSize: 12, color: "#495057" };
const selectStyle = { width: "100%", padding: 8, borderRadius: 6, border: "1px solid #ced4da" };
const selectSmall = { padding: "6px 8px", borderRadius: 6, border: "1px solid #ced4da", fontSize: 13 };
const inputStyle = { padding: "6px 10px", borderRadius: 6, border: "1px solid #ced4da", fontSize: 13, minWidth: 180 };
const btnPrimary = { padding: "7px 12px", borderRadius: 6, border: "1px solid #0d6efd", background: "#0d6efd", color: "#fff", cursor: "pointer", fontSize: 13 };
const btnSecondary = { padding: "8px 12px", borderRadius: 6, border: "1px solid #6c757d", background: "#fff", color: "#6c757d", cursor: "pointer", fontSize: 13 };
const th = { textAlign: "left", padding: "10px 8px", borderBottom: "1px solid #e6e6e6", fontSize: 12, color: "#495057" };
const td = { padding: "10px 8px", color: "#212529" };

export default RevisionDocumentos;
