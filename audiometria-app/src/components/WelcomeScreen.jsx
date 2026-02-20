import React from 'react';

const WelcomeScreen = ({ onStart }) => {
  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.iconWrap}>
          <span style={styles.icon}>🎧</span>
        </div>
        <h1 style={styles.title}>Audiometria Tonal</h1>
        <p style={styles.subtitle}>Triagem auditiva simplificada</p>

        <div style={styles.infoBox}>
          <h2 style={styles.infoTitle}>Antes de começar:</h2>
          <ul style={styles.list}>
            <li>Use fones de ouvido para um resultado mais preciso</li>
            <li>Encontre um ambiente silencioso</li>
            <li>O teste dura aproximadamente 5 a 10 minutos</li>
            <li>Serão testadas as frequências de 250 Hz a 8000 Hz</li>
            <li>Cada ouvido será testado separadamente</li>
          </ul>
        </div>

        <div style={styles.warningBox}>
          <span style={styles.warningIcon}>⚠️</span>
          <p style={styles.warningText}>
            Este é um teste de triagem e <strong>não substitui</strong> uma avaliação
            audiológica completa realizada por profissional habilitado.
          </p>
        </div>

        <button style={styles.button} onClick={onStart}>
          Iniciar Teste
        </button>
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
  },
  card: {
    background: '#ffffff',
    borderRadius: '16px',
    padding: '40px',
    maxWidth: '540px',
    width: '100%',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  iconWrap: {
    fontSize: '64px',
    marginBottom: '16px',
  },
  icon: {
    display: 'inline-block',
  },
  title: {
    fontSize: '2rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '8px',
  },
  subtitle: {
    color: '#64748b',
    fontSize: '1.1rem',
    marginBottom: '32px',
  },
  infoBox: {
    background: '#f0f9ff',
    border: '1px solid #bae6fd',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '20px',
    textAlign: 'left',
  },
  infoTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#0369a1',
    marginBottom: '12px',
  },
  list: {
    paddingLeft: '20px',
    color: '#334155',
    lineHeight: '1.8',
  },
  warningBox: {
    background: '#fffbeb',
    border: '1px solid #fde68a',
    borderRadius: '12px',
    padding: '16px',
    marginBottom: '28px',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    textAlign: 'left',
  },
  warningIcon: {
    fontSize: '20px',
    flexShrink: 0,
    marginTop: '2px',
  },
  warningText: {
    color: '#78350f',
    fontSize: '0.9rem',
    lineHeight: '1.5',
  },
  button: {
    background: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '10px',
    padding: '14px 48px',
    fontSize: '1.1rem',
    fontWeight: '600',
    cursor: 'pointer',
    transition: 'background 0.2s',
    width: '100%',
  },
};

export default WelcomeScreen;
