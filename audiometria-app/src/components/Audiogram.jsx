import React from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { FREQUENCIES, classifyHearing } from '../utils/audioUtils';

const formatFreq = (f) => {
  if (f >= 1000) return `${f / 1000}k`;
  return `${f}`;
};

const Audiogram = ({ thresholds }) => {
  const data = FREQUENCIES.map((freq) => ({
    freq,
    freqLabel: `${formatFreq(freq)} Hz`,
    right: thresholds.right[freq] ?? null,
    left: thresholds.left[freq] ?? null,
  }));

  const CustomTooltip = ({ active, payload, label }) => {
    if (!active || !payload || !payload.length) return null;
    return (
      <div style={tooltipStyles.container}>
        <p style={tooltipStyles.label}>{label}</p>
        {payload.map((p) => (
          <p key={p.dataKey} style={{ color: p.color, margin: '2px 0' }}>
            {p.dataKey === 'right' ? 'Direito' : 'Esquerdo'}:{' '}
            {p.value !== null ? `${p.value} dB HL` : 'Sem resposta'}
          </p>
        ))}
      </div>
    );
  };

  return (
    <div style={styles.container}>
      <h3 style={styles.title}>Audiograma</h3>
      <p style={styles.subtitle}>Limiares auditivos por frequência (dB HL)</p>

      <ResponsiveContainer width="100%" height={300}>
        <LineChart
          data={data}
          margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />

          {/* Normal hearing zone reference */}
          <ReferenceLine y={25} stroke="#10b981" strokeDasharray="6 3" label={{ value: 'Normal ≤25 dB', position: 'right', fontSize: 11, fill: '#10b981' }} />

          <XAxis
            dataKey="freqLabel"
            tick={{ fontSize: 12, fill: '#64748b' }}
            label={{ value: 'Frequência (Hz)', position: 'insideBottom', offset: -5, fontSize: 12, fill: '#64748b' }}
          />
          <YAxis
            reversed
            domain={[0, 100]}
            ticks={[0, 10, 20, 25, 30, 40, 50, 60, 70, 80, 90, 100]}
            tick={{ fontSize: 11, fill: '#64748b' }}
            label={{ value: 'dB HL', angle: -90, position: 'insideLeft', fontSize: 12, fill: '#64748b' }}
          />

          <Tooltip content={<CustomTooltip />} />
          <Legend
            formatter={(value) => value === 'right' ? 'Ouvido Direito (O)' : 'Ouvido Esquerdo (X)'}
          />

          <Line
            type="monotone"
            dataKey="right"
            stroke="#2563eb"
            strokeWidth={2}
            dot={{ fill: '#2563eb', r: 5, strokeWidth: 0 }}
            connectNulls={false}
            name="right"
          />
          <Line
            type="monotone"
            dataKey="left"
            stroke="#7c3aed"
            strokeWidth={2}
            dot={{ fill: '#7c3aed', r: 5, strokeWidth: 0 }}
            connectNulls={false}
            name="left"
          />
        </LineChart>
      </ResponsiveContainer>

      {/* Hearing level legend */}
      <div style={styles.legend}>
        {[
          { label: 'Normal (≤25 dB)', color: '#10b981' },
          { label: 'Leve (26-40 dB)', color: '#84cc16' },
          { label: 'Moderado (41-55 dB)', color: '#f59e0b' },
          { label: 'Mod. Severo (56-70 dB)', color: '#f97316' },
          { label: 'Severo (71-90 dB)', color: '#ef4444' },
          { label: 'Profundo (>90 dB)', color: '#7c3aed' },
        ].map(({ label, color }) => (
          <div key={label} style={styles.legendItem}>
            <span style={{ ...styles.legendDot, background: color }} />
            <span style={styles.legendText}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

const styles = {
  container: {
    background: '#f8fafc',
    border: '1px solid #e2e8f0',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '24px',
  },
  title: {
    fontSize: '1.1rem',
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: '4px',
  },
  subtitle: {
    fontSize: '0.85rem',
    color: '#64748b',
    marginBottom: '16px',
  },
  legend: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    marginTop: '16px',
    justifyContent: 'center',
  },
  legendItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
  },
  legendDot: {
    width: '10px',
    height: '10px',
    borderRadius: '50%',
    flexShrink: 0,
  },
  legendText: {
    fontSize: '0.75rem',
    color: '#475569',
  },
};

const tooltipStyles = {
  container: {
    background: '#fff',
    border: '1px solid #e2e8f0',
    borderRadius: '8px',
    padding: '10px 14px',
    fontSize: '0.85rem',
    boxShadow: '0 4px 6px rgba(0,0,0,0.1)',
  },
  label: {
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: '4px',
  },
};

export default Audiogram;
