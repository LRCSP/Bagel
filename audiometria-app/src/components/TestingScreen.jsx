import React from 'react';
import { FREQUENCIES, DB_LEVELS } from '../utils/audioUtils';

const EAR_LABELS = { right: 'Ouvido Direito', left: 'Ouvido Esquerdo' };
const EAR_COLORS = { right: '#2563eb', left: '#7c3aed' };
const EAR_EMOJIS = { right: '👂➡️', left: '⬅️👂' };

const TestingScreen = ({
  currentEar,
  currentFreqIndex,
  currentDbIndex,
  isPlaying,
  waitingForResponse,
  onHeard,
  onNotHeard,
  onReplay,
}) => {
  const freq = FREQUENCIES[currentFreqIndex];
  const db = DB_LEVELS[currentDbIndex];
  const totalSteps = FREQUENCIES.length * 2; // both ears
  const currentStep = currentEar === 'right'
    ? currentFreqIndex + 1
    : FREQUENCIES.length + currentFreqIndex + 1;
  const progress = Math.round((currentStep / totalSteps) * 100);
  const earColor = EAR_COLORS[currentEar];

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        {/* Progress */}
        <div style={styles.progressSection}>
          <div style={styles.progressHeader}>
            <span style={styles.progressLabel}>Progresso do teste</span>
            <span style={styles.progressPct}>{progress}%</span>
          </div>
          <div style={styles.progressBar}>
            <div style={{ ...styles.progressFill, width: `${progress}%`, background: earColor }} />
          </div>
        </div>

        {/* Ear indicator */}
        <div style={{ ...styles.earBadge, background: earColor }}>
          <span>{EAR_EMOJIS[currentEar]}</span>
          <span>{EAR_LABELS[currentEar]}</span>
        </div>

        {/* Frequency info */}
        <div style={styles.freqInfo}>
          <div style={styles.freqValue}>{freq} Hz</div>
          <div style={styles.freqLabel}>Frequência atual</div>
        </div>

        {/* Tone indicator */}
        <div style={styles.toneIndicator}>
          {isPlaying || waitingForResponse ? (
            <div style={styles.pulseContainer}>
              <div style={{ ...styles.pulse, borderColor: earColor }} />
              <div style={{ ...styles.pulse, ...styles.pulse2, borderColor: earColor }} />
              <div style={{ ...styles.pulse, ...styles.pulse3, borderColor: earColor }} />
              <span style={{ ...styles.speakerIcon, color: earColor }}>🔊</span>
            </div>
          ) : (
            <span style={styles.waitIcon}>⏳</span>
          )}
        </div>

        <p style={styles.instruction}>
          {waitingForResponse
            ? 'Você está ouvindo um som? Clique em "Ouvi!" se ouvir algo.'
            : 'Aguarde o próximo som...'}
        </p>

        {/* Response buttons */}
        <div style={styles.buttons}>
          <button
            style={{ ...styles.btn, ...styles.btnHeard }}
            onClick={onHeard}
            disabled={!waitingForResponse}
          >
            ✅ Ouvi!
          </button>
          <button
            style={{ ...styles.btn, ...styles.btnNotHeard }}
            onClick={onNotHeard}
            disabled={!waitingForResponse}
          >
            ❌ Não ouvi
          </button>
        </div>

        <button
          style={styles.replayBtn}
          onClick={onReplay}
          disabled={isPlaying || waitingForResponse}
        >
          🔄 Repetir som
        </button>

        {/* Frequency progress dots */}
        <div style={styles.freqDots}>
          {FREQUENCIES.map((f, i) => (
            <div
              key={f}
              style={{
                ...styles.dot,
                background: i < currentFreqIndex
                  ? earColor
                  : i === currentFreqIndex
                  ? earColor
                  : '#e2e8f0',
                opacity: i === currentFreqIndex ? 1 : i < currentFreqIndex ? 0.7 : 0.3,
                transform: i === currentFreqIndex ? 'scale(1.3)' : 'scale(1)',
              }}
              title={`${f} Hz`}
            />
          ))}
        </div>
        <div style={styles.freqDotLabel}>
          Frequências: {currentFreqIndex + 1} de {FREQUENCIES.length}
        </div>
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
    background: 'linear-gradient(135deg, #f0f9ff 0%, #e0f2fe 100%)',
  },
  card: {
    background: '#ffffff',
    borderRadius: '16px',
    padding: '36px',
    maxWidth: '480px',
    width: '100%',
    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
    textAlign: 'center',
  },
  progressSection: {
    marginBottom: '24px',
  },
  progressHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: '8px',
    fontSize: '0.85rem',
    color: '#64748b',
  },
  progressLabel: {},
  progressPct: { fontWeight: '600' },
  progressBar: {
    height: '8px',
    background: '#e2e8f0',
    borderRadius: '999px',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: '999px',
    transition: 'width 0.5s ease',
  },
  earBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    color: '#ffffff',
    padding: '8px 20px',
    borderRadius: '999px',
    fontWeight: '600',
    fontSize: '0.95rem',
    marginBottom: '24px',
  },
  freqInfo: {
    marginBottom: '28px',
  },
  freqValue: {
    fontSize: '3rem',
    fontWeight: '700',
    color: '#1e293b',
    lineHeight: 1,
  },
  freqLabel: {
    fontSize: '0.9rem',
    color: '#64748b',
    marginTop: '4px',
  },
  toneIndicator: {
    height: '100px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: '16px',
  },
  pulseContainer: {
    position: 'relative',
    width: '80px',
    height: '80px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulse: {
    position: 'absolute',
    width: '80px',
    height: '80px',
    borderRadius: '50%',
    border: '3px solid',
    animation: 'pulse 1.5s ease-out infinite',
    opacity: 0,
  },
  pulse2: {
    animationDelay: '0.5s',
  },
  pulse3: {
    animationDelay: '1s',
  },
  speakerIcon: {
    fontSize: '2rem',
    zIndex: 1,
  },
  waitIcon: {
    fontSize: '3rem',
  },
  instruction: {
    color: '#475569',
    fontSize: '0.95rem',
    marginBottom: '24px',
    minHeight: '44px',
    lineHeight: '1.5',
  },
  buttons: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginBottom: '12px',
  },
  btn: {
    padding: '14px',
    borderRadius: '10px',
    border: 'none',
    fontSize: '1rem',
    fontWeight: '600',
    transition: 'opacity 0.2s',
  },
  btnHeard: {
    background: '#dcfce7',
    color: '#166534',
  },
  btnNotHeard: {
    background: '#fee2e2',
    color: '#991b1b',
  },
  replayBtn: {
    background: '#f1f5f9',
    color: '#475569',
    border: 'none',
    borderRadius: '8px',
    padding: '10px 20px',
    fontSize: '0.9rem',
    width: '100%',
    marginBottom: '24px',
    cursor: 'pointer',
  },
  freqDots: {
    display: 'flex',
    justifyContent: 'center',
    gap: '8px',
    marginBottom: '8px',
  },
  dot: {
    width: '12px',
    height: '12px',
    borderRadius: '50%',
    transition: 'all 0.3s ease',
  },
  freqDotLabel: {
    fontSize: '0.8rem',
    color: '#94a3b8',
  },
};

export default TestingScreen;
