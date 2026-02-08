import React, { useState } from "react";

const AyudasEconomicas = ({ onVolver }) => {
  const [ayudas, setAyudas] = useState([]);
  const [form, setForm] = useState({
    id: null,
    nombre: "",
    monto: "",
    descripcion: "",
  });

  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");
    setMensaje("");

    if (!form.nombre.trim()) return setError("El nombre es obligatorio.");
    if (!form.monto || isNaN(form.monto) || form.monto <= 0) return setError("El monto debe ser válido.");

    if (editing) {
      setAyudas((prev) =>
        prev.map((a) =>
          a.id === form.id
            ? {
                ...a,
                nombre: form.nombre.trim(),
                monto: Number(form.monto),
                descripcion: form.descripcion.trim(),
              }
            : a
        )
      );
      setMensaje("Ayuda económica actualizada correctamente.");
    } else {
      const newId = Math.max(...ayudas.map((a) => a.id), 0) + 1;
      setAyudas((prev) => [
        ...prev,
        {
          id: newId,
          nombre: form.nombre.trim(),
          monto: Number(form.monto),
          descripcion: form.descripcion.trim(),
        },
      ]);
      setMensaje("Ayuda económica creada correctamente.");
    }

    limpiarForm();
  };

  const limpiarForm = () => {
    setForm({
      id: null,
      nombre: "",
      monto: "",
      descripcion: "",
    });
    setEditing(false);
  };

  const handleEditar = (ayuda) => {
    setForm({
      id: ayuda.id,
      nombre: ayuda.nombre,
      monto: ayuda.monto.toString(),
      descripcion: ayuda.descripcion,
    });
    setEditing(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEliminar = (id) => {
    if (!window.confirm("¿Eliminar esta ayuda económica?")) return;
    setAyudas((prev) => prev.filter((a) => a.id !== id));
    setMensaje("Ayuda económica eliminada.");
  };

  const styles = {
    container: {
      padding: "20px 30px",
      fontFamily: "Arial, sans-serif",
    },
    card: {
      border: "1px solid #ddd",
      borderRadius: "6px",
      padding: "16px",
      marginBottom: "20px",
      backgroundColor: "#fff",
    },
    form: {
      display: "grid",
      gridTemplateColumns: "2fr 1fr 2fr",
      gap: "16px",
      marginBottom: "16px",
    },
    input: {
      width: "100%",
      padding: "8px",
      borderRadius: "4px",
      border: "1px solid #ccc",
      fontSize: "14px",
    },
    label: {
      display: "block",
      marginBottom: "4px",
      fontWeight: "500",
      fontSize: "14px",
    },
    button: {
      padding: "8px 16px",
      borderRadius: "4px",
      border: "none",
      fontSize: "14px",
      cursor: "pointer",
      fontWeight: "500",
    },
    buttonPrimary: {
      backgroundColor: "#198754",
      color: "#fff",
    },
    buttonSecondary: {
      backgroundColor: "#fff",
      color: "#6c757d",
      border: "1px solid #6c757d",
    },
    grid: {
      display: "grid",
      gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
      gap: "16px",
      marginTop: "20px",
    },
    card2: {
      border: "1px solid #e7e7e7",
      borderRadius: "8px",
      padding: "16px",
      backgroundColor: "#fafafa",
    },
    badge: {
      display: "inline-block",
      backgroundColor: "#0d6efd",
      color: "#fff",
      padding: "4px 8px",
      borderRadius: "4px",
      fontSize: "12px",
      fontWeight: "bold",
      marginBottom: "8px",
    },
    alert: {
      padding: "8px 12px",
      marginBottom: "16px",
      borderRadius: "4px",
      fontSize: "14px",
    },
    alertError: {
      backgroundColor: "#f8d7da",
      color: "#842029",
      border: "1px solid #f5c2c7",
    },
    alertSuccess: {
      backgroundColor: "#d1e7dd",
      color: "#0f5132",
      border: "1px solid #badbcc",
    },
  };

  return (
    <div style={styles.container}>
      <h3 style={{ marginBottom: "8px" }}>Configurar Ayudas Económicas</h3>
      <p style={{ color: "#6c757d", marginBottom: "20px" }}>
        Define las ayudas económicas disponibles para los estudiantes
      </p>

      {error && <div style={{ ...styles.alert, ...styles.alertError }}>{error}</div>}
      {mensaje && <div style={{ ...styles.alert, ...styles.alertSuccess }}>{mensaje}</div>}

      {/* Formulario */}
      <div style={styles.card}>
        <h4 style={{ marginBottom: "16px" }}>{editing ? "Editar Ayuda Económica" : "Nueva Ayuda Económica"}</h4>

        <form onSubmit={handleSubmit}>
          <div style={styles.form}>
            <div>
              <label style={styles.label}>Nombre *</label>
              <input
                type="text"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                placeholder="Ej: Ayuda de Matrícula"
                style={styles.input}
              />
            </div>

            <div>
              <label style={styles.label}>Monto USD *</label>
              <input
                type="number"
                name="monto"
                value={form.monto}
                onChange={handleChange}
                min="1"
                step="0.01"
                placeholder="Ej: 500"
                style={styles.input}
              />
            </div>

            <div>
              <label style={styles.label}>Descripción</label>
              <input
                type="text"
                name="descripcion"
                value={form.descripcion}
                onChange={handleChange}
                placeholder="Descripción opcional"
                style={styles.input}
              />
            </div>
          </div>

          <div style={{ display: "flex", gap: "8px" }}>
            <button type="submit" style={{ ...styles.button, ...styles.buttonPrimary }}>
              {editing ? "Actualizar" : "Crear"}
            </button>
            {editing && (
              <button
                type="button"
                onClick={limpiarForm}
                style={{ ...styles.button, ...styles.buttonSecondary }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Lista de ayudas */}
      <div style={styles.card}>
        <h4 style={{ marginBottom: "16px" }}>Ayudas Económicas Configuradas</h4>

        {ayudas.length === 0 ? (
          <p style={{ color: "#6c757d" }}>No hay ayudas económicas registradas.</p>
        ) : (
          <div style={styles.grid}>
            {ayudas.map((ayuda) => (
              <div key={ayuda.id} style={styles.card2}>
                <div style={styles.badge}>USD ${ayuda.monto.toFixed(2)}</div>
                <h5 style={{ margin: "8px 0", fontSize: "15px" }}>{ayuda.nombre}</h5>
                <p style={{ fontSize: "13px", color: "#6c757d", margin: "8px 0" }}>
                  {ayuda.descripcion || "Sin descripción"}
                </p>

                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <button
                    onClick={() => handleEditar(ayuda)}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: "4px",
                      border: "1px solid #ffc107",
                      backgroundColor: "#fff",
                      color: "#856404",
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    ✏️ Editar
                  </button>
                  <button
                    onClick={() => handleEliminar(ayuda.id)}
                    style={{
                      flex: 1,
                      padding: "6px 8px",
                      borderRadius: "4px",
                      border: "1px solid #dc3545",
                      backgroundColor: "#fff",
                      color: "#dc3545",
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    🗑️ Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Botón volver */}
      <button
        onClick={onVolver}
        style={{
          padding: "8px 16px",
          borderRadius: "4px",
          border: "1px solid #6c757d",
          backgroundColor: "#fff",
          color: "#6c757d",
          cursor: "pointer",
          fontSize: "14px",
        }}
      >
        ← Volver a Fases
      </button>
    </div>
  );
};

export default AyudasEconomicas;
