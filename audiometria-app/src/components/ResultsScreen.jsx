import React from 'react';
import Audiogram from './Audiogram';
import { FREQUENCIES, classifyHearing, getPTA, generateRecommendation } from '../utils/audioUtils';

const EAR_LABELS = { right: 'Ouvido Direito', left: 'Ouvido Esquerdo' };
const EAR_COLORS = { right: '#2563eb', left: '#7c3aed' };

const ThresholdTable = ({ thresholds }) => (
  <div style={tableStyles.container}>
    <table style={tableStyles.table}>
      <thead>
        <tr>
          <th style={tableStyles.th}>Frequência</th>
          <th style={{ ...tableStyles.th, color: '#2563eb' }}>Direito (dB HL)</th>
          <th style={{ ...tableStyles.th, color: '#7c3aed' }}>Esquerdo (dB HL)</th>
        </tr>
      </thead>
      <tbody>
        {FREQUENCIES.map((freq) => {
          const rightVal = thresholds.right[freq];
          const leftVal = thresholds.left[freq];
          const rightClass = classifyHearing(rightVal);
          const leftClass = classifyHearing(leftVal);
          return (
            <tr key={freq} style={tableStyles.tr}>
              <td style={tableStyles.td}>{freq} Hz</td>
              <td style={tableStyles.td}>
                {rightVal !== null && rightVal !== undefined ? (
                  <span style={{ ...tableStyles.badge, background: rightClass.color + '22', color: rightClass.color }}>
                    {rightVal} dB
                  </span>
                ) : (
                  <span style={tableStyles.noResponse}>Sem resposta</span>
                )}
              </td>
              <td style={tableStyles.td}>
                {leftVal !== null && leftVal !== undefined ? (
                  <span style={{ ...tableStyles.badge, background: leftClass.color + '22', color: leftClass.color }}>
                    {leftVal} dB
                  </span>
                ) : (
                  <span style={tableStyles.noResponse}>Sem resposta</span>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);

const EarSummary = ({ ear, thresholds }) => {
  const pta = getPTA(thresholds);
  const classification = classifyHearing(pta);
  const color = EAR_COLORS[ear];

  return (
    <div style={{ ...summaryStyles.card, borderColor: color + '44' }}>
      <div style={{ ...summaryStyles.earLabel, color }}>
        {EAR_LABELS[ear]}
      </div>
      {pta !== null ? (
        <>
          <div style={{ ...summaryStyles.pta, color }}>
            {pta} dB HL
          </div>
          <div style={summaryStyles.ptaLabel}>Média tonal (PTA)</div>
          <div style={{ ...summaryStyles.classification, color: classification.color }}>
            {classification.label}
          </div>
        </>
      ) : (
        <div style={summaryStyles.noData}>Dados insuficientes</div>
      )}
    </div>
  );
};

const ResultsScreen = ({ thresholds, onRestart }) => {
  const leftPTA = getPTA(thresholds.left);
  const rightPTA = getPTA(thresholds.right);
  const recommendation = generateRecommendation(leftPTA, rightPTA);

  const recColors = {
    normal: { bg: '#f0fdf4', border: '#86efac', text: '#166534' },
    mild: { bg: '#fefce8', border: '#fde68a', text: '#78350f' },
    moderate: { bg: '#fff7ed', border: '#fed7aa', text: '#9a3412' },
    severe: { bg: '#fef2f2', border: '#fecaca', text: '#991b1b' },
  };
  const recStyle = recColors[recommendation.level] || recColors.normal;

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.header}>
          <span style={styles.checkIcon}>✅</span>
          <h1 style={styles.title}>Resultado da Triagem</h1>
          <p style={styles.subtitle}>Audiometria tonal simplificada</p>
        </div>

        {/* Ear summaries */}
        <div style={styles.earSummaries}>
          <EarSummary ear="right" thresholds={thresholds.right} />
          <EarSummary ear="left" thresholds={thresholds.left} />
        </div>

        {/* Recommendation */}
        <div style={{
          ...styles.recommendation,
          background: recStyle.bg,
          border: `1px solid ${recStyle.border}`,
        }}>
          <h2 style={{ ...styles.recTitle, color: recStyle.text }}>
            {recommendation.title}
          </h2>
          <p style={{ ...styles.recText, color: recStyle.text }}>
            {recommendation.text}
          </p>
        </div>

        {/* Audiogram chart */}
        <Audiogram thresholds={thresholds} />

        {/* Threshold table */}
        <div style={styles.tableSection}>
          <h3 style={styles.tableSectionTitle}>Limiares Auditivos por Frequência</h3>
          <ThresholdTable thresholds={thresholds} />
        </div>

        {/* Disclaimer */}
        <div style={styles.disclaimer}>
          <p>
            <strong>Aviso importante:</strong> Este resultado é apenas uma triagem e não
            constitui diagnóstico audiológico. Consulte um médico otorrinolaringologista
            ou fonoaudiólogo para avaliação completa e diagnóstico preciso.
          </p>
        </div>

        <button style={styles.restartBtn} onClick={onRestart}>
          🔄 Realizar novo teste
        </button>
      </div>
    </div>
  );
};

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'center',
    padding: '24px',
    background: 'linear-gradient(135deg, #f5f3ff 0%, #ede9fe 100%)',
  },
  card: {
    background: '#ffffff',
    borderRadius: '16px',
    padding: '36px',
    maxWidth: '680px',
    width: '100%',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    marginTop: '16px',
    marginBottom: '32px',
  },
  header: {
    textAlign: 'center',
    marginBottom: '28px',
  },
  checkIcon: {
    fontSize: '48px',
    display: 'block',
    marginBottom: '12px',
  },
  title: {
    fontSize: '1.75rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '6px',
  },
  subtitle: {
    color: '#64748b',
  },
  earSummaries: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
    marginBottom: '24px',
  },
  recommendation: {
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '24px',
  },
  recTitle: {
    fontSize: '1rem',
    fontWeight: '700',
    marginBottom: '8px',
  },
  recText: {
    fontSize: '0.9rem',
    lineHeight: '1.6',
  },
  tableSection: {
    marginBottom: '20px',
  },
  tableSectionTitle: {
    fontSize: '1rem',
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: '12px',
  },
  disclaimer: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '14px',
    fontSize: '0.82rem',
    color: '#475569',
    lineHeight: '1.5',
    marginBottom: '24px',
  },
  restartBtn: {
    background: '#2563eb',
    color: '#ffffff',
    border: 'none',
    borderRadius: '10px',
    padding: '14px',
    fontSize: '1rem',
    fontWeight: '600',
    cursor: 'pointer',
    width: '100%',
  },
};

const summaryStyles = {
  card: {
    border: '2px solid',
    borderRadius: '12px',
    padding: '20px',
    textAlign: 'center',
    background: '#fafafa',
  },
  earLabel: {
    fontSize: '0.85rem',
    fontWeight: '600',
    marginBottom: '8px',
  },
  pta: {
    fontSize: '2rem',
    fontWeight: '700',
    lineHeight: 1,
    marginBottom: '4px',
  },
  ptaLabel: {
    fontSize: '0.75rem',
    color: '#94a3b8',
    marginBottom: '8px',
  },
  classification: {
    fontSize: '0.9rem',
    fontWeight: '600',
  },
  noData: {
    color: '#94a3b8',
    fontSize: '0.9rem',
  },
};

const tableStyles = {
  container: {
    overflowX: 'auto',
  },
  table: {
    width: '100%',
    borderCollapse: 'collapse',
    fontSize: '0.9rem',
  },
  th: {
    padding: '10px 12px',
    textAlign: 'center',
    background: '#f1f5f9',
    fontWeight: '600',
    color: '#475569',
    borderBottom: '2px solid #e2e8f0',
    whiteSpace: 'nowrap',
  },
  tr: {
    borderBottom: '1px solid #f1f5f9',
  },
  td: {
    padding: '10px 12px',
    textAlign: 'center',
    color: '#374151',
  },
  badge: {
    display: 'inline-block',
    padding: '3px 10px',
    borderRadius: '999px',
    fontWeight: '600',
    fontSize: '0.85rem',
  },
  noResponse: {
    color: '#94a3b8',
    fontSize: '0.85rem',
  },
};

export default ResultsScreen;
