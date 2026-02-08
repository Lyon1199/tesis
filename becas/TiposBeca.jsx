import React, { useState } from "react";

// Requisitos disponibles por tipo de beca (según el reglamento ULEAM)
const REQUISITOS_POR_TIPO = {
  1: {
    nombre: "Beca Total por alto rendimiento académico",
    requisitosDisponibles: [
      { id: "cert_academico", label: "Certificado Académico (60% calificaciones)" },
      { id: "plan_estudios", label: "Copia del Plan de Estudios" },
      { id: "cert_asistencia", label: "Certificado de Asistencia Regular (mín. 60%)" },
      { id: "no_sanciones", label: "Documento sin sanciones disciplinarias" },
      { id: "no_deudas", label: "Certificado sin deudas con la universidad" },
      { id: "cuenta_bancaria", label: "Documento que certifique cuenta bancaria" },
      { id: "no_beneficiario", label: "Declaración de no ser beneficiario de otra beca" },
    ],
  },
  2: {
    nombre: "Beca para estudiantes con discapacidad",
    requisitosDisponibles: [
      { id: "cert_discapacidad", label: "Certificado de discapacidad (DUANA)" },
      { id: "cert_academico", label: "Certificado Académico" },
      { id: "plan_estudios", label: "Copia del Plan de Estudios" },
      { id: "cert_asistencia", label: "Certificado de Asistencia Regular" },
      { id: "no_deudas", label: "Certificado sin deudas" },
      { id: "cuenta_bancaria", label: "Documento cuenta bancaria" },
      { id: "no_beneficiario", label: "Declaración de no ser beneficiario de otra beca" },
    ],
  },
  3: {
    nombre: "Beca Parcial por alto rendimiento académico",
    requisitosDisponibles: [
      { id: "cert_academico", label: "Certificado Académico (promedio mínimo 8.5/10)" },
      { id: "plan_estudios", label: "Copia del Plan de Estudios" },
      { id: "cert_asistencia", label: "Certificado de Asistencia Regular" },
      { id: "no_sanciones", label: "Documento sin sanciones disciplinarias" },
      { id: "no_deudas", label: "Certificado sin deudas" },
      { id: "cuenta_bancaria", label: "Documento cuenta bancaria" },
      { id: "no_beneficiario", label: "Declaración de no ser beneficiario de otra beca" },
    ],
  },
  4: {
    nombre: "Becas por mérito científico-técnico, innovación-emprendimiento",
    requisitosDisponibles: [
      { id: "informe_decano", label: "Informe del Decano sobre propuesta científica" },
      { id: "validacion_promedio", label: "Validación en sistema información (promedio mín. 8.5/10)" },
      { id: "no_reprobo", label: "Certificado sin asignaturas reprobadas en 2 semestres anteriores" },
      { id: "cert_asistencia", label: "Certificado de Asistencia Regular" },
      { id: "no_deudas", label: "Certificado sin deudas" },
      { id: "cuenta_bancaria", label: "Documento cuenta bancaria" },
      { id: "no_beneficiario", label: "Declaración de no ser beneficiario de otra beca" },
      { id: "proyecto", label: "Copia del proyecto científico o innovador" },
    ],
  },
};

const TiposBeca = ({ onVolver }) => {
  const [tiposBeca, setTiposBeca] = useState([
    {
      id: 1,
      nombre: "Beca Total por alto rendimiento académico",
      porcentaje: 25,
      descripcion: "Para estudiantes con excelente desempeño académico",
      requisitos: [
        "cert_academico",
        "plan_estudios",
        "cert_asistencia",
        "no_deudas",
        "cuenta_bancaria",
      ],
    },
    {
      id: 2,
      nombre: "Beca para estudiantes con discapacidad",
      porcentaje: 25,
      descripcion: "Apoyo especial para estudiantes con discapacidad",
      requisitos: [
        "cert_discapacidad",
        "cert_academico",
        "no_deudas",
        "cuenta_bancaria",
      ],
    },
    {
      id: 3,
      nombre: "Beca Parcial por alto rendimiento académico",
      porcentaje: 20,
      descripcion: "Para estudiantes con buen desempeño académico",
      requisitos: ["cert_academico", "cert_asistencia", "no_deudas"],
    },
    {
      id: 4,
      nombre: "Becas por mérito científico-técnico, innovación-emprendimiento",
      porcentaje: 15,
      descripcion: "Para proyectos científicos e innovadores",
      requisitos: [
        "informe_decano",
        "validacion_promedio",
        "proyecto",
        "no_deudas",
      ],
    },
  ]);

  const [selectedBeca, setSelectedBeca] = useState(null);
  const [selectedRequisitos, setSelectedRequisitos] = useState([]);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const handleSelectBeca = (becaId) => {
    const beca = tiposBeca.find((b) => b.id === becaId);
    setSelectedBeca(becaId);
    setSelectedRequisitos(beca?.requisitos || []);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleRequisito = (requisitoId) => {
    setSelectedRequisitos((prev) =>
      prev.includes(requisitoId)
        ? prev.filter((r) => r !== requisitoId)
        : [...prev, requisitoId]
    );
  };

  const handleGuardarRequisitos = () => {
    if (!selectedBeca) return setError("Selecciona un tipo de beca.");
    if (selectedRequisitos.length === 0)
      return setError("Selecciona al menos un requisito.");

    setTiposBeca((prev) =>
      prev.map((b) =>
        b.id === selectedBeca ? { ...b, requisitos: selectedRequisitos } : b
      )
    );

    setMensaje("Requisitos guardados correctamente.");
    setSelectedBeca(null);
    setSelectedRequisitos([]);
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
    requisitosGrid: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "12px",
      marginTop: "12px",
    },
    checkboxContainer: {
      display: "flex",
      alignItems: "flex-start",
      padding: "10px",
      border: "1px solid #ddd",
      borderRadius: "6px",
      backgroundColor: "#fff",
      cursor: "pointer",
      transition: "all 0.2s",
    },
    checkbox: {
      width: "18px",
      height: "18px",
      marginRight: "8px",
      marginTop: "2px",
      cursor: "pointer",
    },
    typeCard: {
      border: "1px solid #e7e7e7",
      borderRadius: "8px",
      padding: "14px",
      backgroundColor: "#fafafa",
      marginBottom: "12px",
    },
  };

  const becaSeleccionada = selectedBeca
    ? tiposBeca.find((b) => b.id === selectedBeca)
    : null;
  const requisitosDisponibles = selectedBeca
    ? REQUISITOS_POR_TIPO[selectedBeca].requisitosDisponibles
    : [];

  return (
    <div style={styles.container}>
      <h3 style={{ marginBottom: "8px" }}>Configurar Tipos de Beca</h3>
      <p style={{ color: "#6c757d", marginBottom: "20px" }}>
        Selecciona un tipo de beca y configura los requisitos que los estudiantes deben presentar
      </p>

      {error && <div style={{ ...styles.alert, ...styles.alertError }}>{error}</div>}
      {mensaje && <div style={{ ...styles.alert, ...styles.alertSuccess }}>{mensaje}</div>}

      {/* Panel de Configuración de Requisitos */}
      {selectedBeca && (
        <div style={styles.card}>
          <h4 style={{ marginBottom: "16px" }}>
            📋 Configurar Requisitos: {becaSeleccionada?.nombre}
          </h4>

          <p style={{ color: "#6c757d", marginBottom: "16px", fontSize: "13px" }}>
            Selecciona los requisitos que los estudiantes deben cumplir para acceder a esta beca:
          </p>

          <div style={styles.requisitosGrid}>
            {requisitosDisponibles.map((req) => (
              <label
                key={req.id}
                style={{
                  ...styles.checkboxContainer,
                  backgroundColor: selectedRequisitos.includes(req.id)
                    ? "#d1e7dd"
                    : "#fff",
                  borderColor: selectedRequisitos.includes(req.id)
                    ? "#198754"
                    : "#ddd",
                }}
              >
                <input
                  type="checkbox"
                  checked={selectedRequisitos.includes(req.id)}
                  onChange={() => handleToggleRequisito(req.id)}
                  style={styles.checkbox}
                />
                <span style={{ fontSize: "13px", lineHeight: "1.4" }}>{req.label}</span>
              </label>
            ))}
          </div>

          <div style={{ marginTop: "16px", display: "flex", gap: "8px" }}>
            <button
              onClick={handleGuardarRequisitos}
              style={{ ...styles.button, ...styles.buttonPrimary }}
            >
              ✓ Guardar Requisitos
            </button>
            <button
              onClick={() => {
                setSelectedBeca(null);
                setSelectedRequisitos([]);
                setError("");
              }}
              style={{ ...styles.button, ...styles.buttonSecondary }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Lista de Tipos de Beca */}
      <div style={styles.card}>
        <h4 style={{ marginBottom: "16px" }}>Tipos de Beca Disponibles</h4>

        {tiposBeca.length === 0 ? (
          <p style={{ color: "#6c757d" }}>No hay tipos de beca registrados.</p>
        ) : (
          <div>
            {tiposBeca.map((tipo) => (
              <div key={tipo.id} style={styles.typeCard}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    marginBottom: "8px",
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div
                      style={{
                        display: "inline-block",
                        backgroundColor: "#0d6efd",
                        color: "#fff",
                        padding: "4px 8px",
                        borderRadius: "4px",
                        fontSize: "12px",
                        fontWeight: "bold",
                        marginBottom: "8px",
                      }}
                    >
                      {tipo.porcentaje}% SBU
                    </div>
                    <h5 style={{ margin: "4px 0", fontSize: "15px" }}>{tipo.nombre}</h5>
                  </div>
                </div>

                <p style={{ fontSize: "13px", color: "#6c757d", margin: "6px 0" }}>
                  {tipo.descripcion}
                </p>

                <div style={{ marginTop: "10px", fontSize: "12px" }}>
                  <strong style={{ color: "#495057" }}>Requisitos configurados:</strong>
                  <div style={{ marginTop: "6px", paddingLeft: "12px" }}>
                    {tipo.requisitos && tipo.requisitos.length > 0 ? (
                      <ul style={{ margin: "0", paddingLeft: "16px", color: "#6c757d" }}>
                        {tipo.requisitos.map((reqId) => {
                          const req = REQUISITOS_POR_TIPO[tipo.id]?.requisitosDisponibles.find(
                            (r) => r.id === reqId
                          );
                          return (
                            <li key={reqId} style={{ marginBottom: "4px", fontSize: "12px" }}>
                              {req?.label || reqId}
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p style={{ color: "#6c757d", fontSize: "12px", fontStyle: "italic" }}>
                        Sin requisitos configurados
                      </p>
                    )}
                  </div>
                </div>

                <button
                  onClick={() => handleSelectBeca(tipo.id)}
                  style={{
                    marginTop: "10px",
                    padding: "6px 12px",
                    borderRadius: "4px",
                    border: "1px solid #0d6efd",
                    backgroundColor: "#fff",
                    color: "#0d6efd",
                    cursor: "pointer",
                    fontSize: "13px",
                    fontWeight: "500",
                  }}
                >
                  ✏️ Editar Requisitos
                </button>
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

export default TiposBeca;
