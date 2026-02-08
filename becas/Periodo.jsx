import React, { useEffect, useState } from "react";
import {
  consultarPeriodo,
  crearPeriodo,
  actualizarPeriodo,
  eliminarPeriodo,
} from "../../../axios/axios_client";

const Periodo = () => {
  const [periodos, setPeriodos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const [form, setForm] = useState({
    id: null,
    descripcion: "",
    estado: true,
  });

  // NUEVO: búsqueda y cantidad de filas
  const [search, setSearch] = useState("");
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Helper para obtener el ID del usuario logueado
  const getUserId = () => {
    try {
      const raw = localStorage.getItem("user");

      if (!raw) {
        console.warn(
          "[PERIODO] No hay 'user' en localStorage. Usando id=1 por defecto."
        );
        return 1; // fallback (por ejemplo admin)
      }

      const parsed = JSON.parse(raw);

      const id = parsed?.id || parsed?.user?.id || parsed?.data?.id || 1;

      return id;
    } catch (e) {
      console.warn("[PERIODO] Error leyendo user de localStorage:", e);
      return 1;
    }
  };

  // ==========================
  // Helpers para NO repetir nombres
  // ==========================
  const norm = (s = "") => s.trim().toLowerCase().replace(/\s+/g, " ");

  const descripcionRepetida = (descripcion, idActual = null) => {
    const d = norm(descripcion);
    return periodos.some((p) => {
      const mismaDesc = norm(p.descripcion) === d;
      const esOtroRegistro = idActual ? Number(p.id) !== Number(idActual) : true;
      return mismaDesc && esOtroRegistro;
    });
  };

  // ==========================
  // Cargar periodos
  // ==========================
  const cargarPeriodos = async () => {
    setLoading(true);
    setError("");

    try {
      console.log("[PERIODO.jsx] Cargando periodos...");
      const lista = await consultarPeriodo(); // YA ES UN ARRAY
      console.log("[PERIODO.jsx] Periodos recibidos:", lista);
      setPeriodos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      console.error("Error al cargar periodos:", err);
      setError("Error al cargar los períodos de becas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarPeriodos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ==========================
  // Formulario
  // ==========================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleCheckbox = (e) => {
    const { checked } = e.target;
    setForm((prev) => ({
      ...prev,
      estado: checked,
    }));
  };

  const limpiarFormulario = () => {
    setForm({
      id: null,
      descripcion: "",
      estado: true,
    });
    setError("");
    setMensaje("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!form.descripcion.trim()) {
      setError("La descripción es obligatoria.");
      return;
    }

    // ✅ BLOQUEA DUPLICADOS (crear y editar)
    if (descripcionRepetida(form.descripcion, form.id)) {
      setError("Ese período ya existe. No se puede repetir la descripción.");
      return;
    }

    const isEdit = !!form.id;
    const userId = getUserId();

    const payload = {
      descripcion: form.descripcion.trim(),
      estado: !!form.estado,
      ...(isEdit ? { id_user_updated: userId } : { id_user_created: userId }),
    };

    setGuardando(true);
    try {
      if (isEdit) {
        await actualizarPeriodo(form.id, payload);
        setMensaje("Período actualizado correctamente.");
      } else {
        await crearPeriodo(payload);
        setMensaje("Período creado correctamente.");
      }

      await cargarPeriodos();
      limpiarFormulario();
    } catch (err) {
      console.error("Error al guardar periodo:", err);

      let msg = "Error al guardar el período.";

      if (err && typeof err === "object") {
        if (err.message) msg = err.message;

        if (err.errors) {
          if (
            Array.isArray(err.errors.descripcion) &&
            err.errors.descripcion.length > 0
          ) {
            msg = err.errors.descripcion[0];
          }
        }

        if (err.response && err.response.data && err.response.data.message) {
          msg = err.response.data.message;
        }
      }

      setError(msg);
    } finally {
      setGuardando(false);
    }
  };

  // ==========================
  // Editar / Eliminar
  // ==========================
  const handleEditar = (p) => {
    setForm({
      id: p.id,
      descripcion: p.descripcion ?? "",
      estado: !!p.estado,
    });
    setMensaje("");
    setError("");
    window.scrollTo({ top: 150, behavior: "smooth" });
  };

  const handleEliminar = async (id) => {
    if (!window.confirm("¿Seguro que deseas eliminar este período?")) return;

    setError("");
    setMensaje("");

    try {
      await eliminarPeriodo(id);
      setMensaje("Período eliminado correctamente.");
      await cargarPeriodos();
    } catch (err) {
      console.error("Error al eliminar periodo:", err);

      // ✅ MENSAJE ESPECIAL SI TIENE CONVOCATORIA
      const backendMsg =
        err?.response?.data?.message || err?.message || "";

      const tieneConvocatoria =
        err?.response?.status === 409 ||
        /convocatoria/i.test(backendMsg) ||
        /tiene.*convocatoria/i.test(backendMsg);

      if (tieneConvocatoria) {
        setError("Error, no se puede eliminar porque tiene una convocatoria");
      } else {
        setError("No se pudo eliminar el período.");
      }
    }
  };

  // ==========================
  // Filtro y “filas”
  // ==========================
  const periodosFiltrados = periodos.filter((p) => {
    const texto = `${p.id ?? ""} ${p.descripcion ?? ""}`.toLowerCase();
    return texto.includes(search.toLowerCase());
  });

  const periodosMostrados = periodosFiltrados.slice(0, rowsPerPage);

  // ==========================
  // RENDER
  // ==========================
  return (
    <div
      style={{
        padding: "20px 30px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <h3 style={{ marginBottom: "20px" }}>Gestión de períodos de becas</h3>

      {/* Mensajes */}
      {error && (
        <div
          style={{
            backgroundColor: "#f8d7da",
            color: "#842029",
            padding: "8px 12px",
            marginBottom: "10px",
            borderRadius: "4px",
            fontSize: "14px",
          }}
        >
          {error}
        </div>
      )}
      {mensaje && (
        <div
          style={{
            backgroundColor: "#d1e7dd",
            color: "#0f5132",
            padding: "8px 12px",
            marginBottom: "10px",
            borderRadius: "4px",
            fontSize: "14px",
          }}
        >
          {mensaje}
        </div>
      )}

      {/* FORMULARIO */}
      <div
        style={{
          border: "1px solid #ddd",
          borderRadius: "6px",
          padding: "16px",
          marginBottom: "20px",
          backgroundColor: "#fff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        }}
      >
        <h4 style={{ marginBottom: "12px", fontSize: "18px" }}>
          {form.id ? "Editar período" : "Nuevo período"}
        </h4>
        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: "10px" }}>
            <label style={{ display: "block", marginBottom: "4px" }}>
              Descripción
            </label>
            <input
              type="text"
              name="descripcion"
              value={form.descripcion}
              onChange={handleChange}
              placeholder="Ej: Período 2024-2025"
              style={{
                width: "100%",
                padding: "6px 8px",
                borderRadius: "4px",
                border: "1px solid #ccc",
                fontSize: "14px",
              }}
            />
          </div>

          <div style={{ marginBottom: "12px" }}>
            <label style={{ display: "inline-flex", alignItems: "center" }}>
              <input
                type="checkbox"
                checked={form.estado}
                onChange={handleCheckbox}
                style={{ marginRight: "6px" }}
              />
              Activo
            </label>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button
              type="submit"
              disabled={guardando}
              style={{
                padding: "6px 14px",
                border: "none",
                borderRadius: "4px",
                backgroundColor: "#0d6efd",
                color: "#fff",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              {guardando
                ? "Guardando..."
                : form.id
                ? "Actualizar período"
                : "Crear período"}
            </button>

            {form.id && (
              <button
                type="button"
                onClick={limpiarFormulario}
                style={{
                  padding: "6px 14px",
                  borderRadius: "4px",
                  border: "1px solid #6c757d",
                  backgroundColor: "#fff",
                  color: "#6c757d",
                  cursor: "pointer",
                  fontSize: "14px",
                }}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </form>
      </div>

      {/* LISTADO – CUADRO MEJORADO */}
      <div
        style={{
          border: "1px solid #ddd",
          borderRadius: "6px",
          padding: "0",
          backgroundColor: "#fff",
          boxShadow: "0 1px 3px rgba(0,0,0,0.08)",
        }}
      >
        {/* Barra superior */}
        <div
          style={{
            padding: "12px 16px",
            borderBottom: "1px solid #ddd",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
            backgroundColor: "#f8f9fa",
          }}
        >
          <h4 style={{ margin: 0, fontSize: "18px" }}>Listado de períodos</h4>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              flexWrap: "wrap",
            }}
          >
            {/* Buscar */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "14px" }}>Buscar</span>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  padding: "4px 8px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  fontSize: "13px",
                  minWidth: "180px",
                }}
              />
            </div>

            {/* Filas */}
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span style={{ fontSize: "14px" }}>Filas</span>
              <select
                value={rowsPerPage}
                onChange={(e) => setRowsPerPage(Number(e.target.value))}
                style={{
                  padding: "4px 6px",
                  borderRadius: "4px",
                  border: "1px solid #ccc",
                  fontSize: "13px",
                }}
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={25}>25</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contenido de la tabla */}
        <div style={{ padding: "12px 16px" }}>
          {loading ? (
            <div>Cargando períodos...</div>
          ) : periodos.length === 0 ? (
            <div>No hay períodos registrados.</div>
          ) : periodosFiltrados.length === 0 ? (
            <div>No hay períodos que coincidan con la búsqueda.</div>
          ) : (
            <>
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "14px",
                  }}
                >
                  <thead>
                    <tr>
                      <th
                        style={{
                          borderBottom: "1px solid #ccc",
                          textAlign: "left",
                          padding: "8px",
                          width: "70px",
                          backgroundColor: "#f1f1f1",
                        }}
                      >
                        ID
                      </th>
                      <th
                        style={{
                          borderBottom: "1px solid #ccc",
                          textAlign: "left",
                          padding: "8px",
                          backgroundColor: "#f1f1f1",
                        }}
                      >
                        Descripción
                      </th>
                      <th
                        style={{
                          borderBottom: "1px solid #ccc",
                          textAlign: "center",
                          padding: "8px",
                          width: "100px",
                          backgroundColor: "#f1f1f1",
                        }}
                      >
                        Estado
                      </th>
                      <th
                        style={{
                          borderBottom: "1px solid #ccc",
                          textAlign: "center",
                          padding: "8px",
                          width: "190px",
                          backgroundColor: "#f1f1f1",
                        }}
                      >
                        Acciones
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {periodosMostrados.map((p, index) => (
                      <tr
                        key={p.id}
                        style={{
                          backgroundColor: index % 2 === 0 ? "#ffffff" : "#f9fafb",
                        }}
                      >
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                          {p.id}
                        </td>
                        <td style={{ padding: "8px", borderBottom: "1px solid #eee" }}>
                          {p.descripcion}
                        </td>
                        <td
                          style={{
                            padding: "8px",
                            borderBottom: "1px solid #eee",
                            textAlign: "center",
                          }}
                        >
                          <span
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "12px",
                              fontSize: "12px",
                              backgroundColor: p.estado ? "#d1e7dd" : "#e2e3e5",
                              color: p.estado ? "#0f5132" : "#41464b",
                            }}
                          >
                            {p.estado ? "Activo" : "Inactivo"}
                          </span>
                        </td>
                        <td
                          style={{
                            padding: "8px",
                            borderBottom: "1px solid #eee",
                            textAlign: "center",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => handleEditar(p)}
                            style={{
                              padding: "4px 8px",
                              marginRight: "6px",
                              borderRadius: "4px",
                              border: "1px solid #0d6efd",
                              backgroundColor: "#fff",
                              color: "#0d6efd",
                              cursor: "pointer",
                              fontSize: "13px",
                            }}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEliminar(p.id)}
                            style={{
                              padding: "4px 8px",
                              borderRadius: "4px",
                              border: "1px solid #dc3545",
                              backgroundColor: "#fff",
                              color: "#dc3545",
                              cursor: "pointer",
                              fontSize: "13px",
                            }}
                          >
                            Eliminar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div style={{ marginTop: "8px", fontSize: "12px", color: "#6c757d" }}>
                Mostrando {periodosMostrados.length} de {periodosFiltrados.length} período(s)
                (total: {periodos.length})
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default Periodo;
