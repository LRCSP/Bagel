// Standard audiometric frequencies in Hz
export const FREQUENCIES = [250, 500, 1000, 2000, 3000, 4000, 6000, 8000];

// dB HL levels tested (from loudest to softest for threshold search)
export const DB_LEVELS = [80, 70, 60, 50, 40, 30, 20, 10, 0];

// Normal hearing threshold is <= 25 dB HL
export const NORMAL_THRESHOLD = 25;

// Hearing loss classification
export const classifyHearing = (threshold) => {
  if (threshold === null || threshold === undefined) return { label: 'Não testado', color: '#94a3b8' };
  if (threshold <= 25) return { label: 'Normal', color: '#10b981' };
  if (threshold <= 40) return { label: 'Leve', color: '#84cc16' };
  if (threshold <= 55) return { label: 'Moderado', color: '#f59e0b' };
  if (threshold <= 70) return { label: 'Moderadamente severo', color: '#f97316' };
  if (threshold <= 90) return { label: 'Severo', color: '#ef4444' };
  return { label: 'Profundo', color: '#7c3aed' };
};

// Get overall hearing classification based on average thresholds (PTA: 500, 1000, 2000, 4000 Hz)
export const getPTA = (thresholds) => {
  const ptaFreqs = [500, 1000, 2000, 4000];
  const values = ptaFreqs
    .map(f => thresholds[f])
    .filter(v => v !== null && v !== undefined);
  if (values.length === 0) return null;
  return Math.round(values.reduce((a, b) => a + b, 0) / values.length);
};

// Convert dB HL to amplitude (linear scale for Web Audio API)
// Reference: 0 dB HL ≈ very soft sound, 80 dB HL ≈ loud sound
// We use a simple mapping where amplitude scales with dB
export const dbToAmplitude = (dbHL) => {
  // Minimum audible at 0 dB HL ≈ amplitude 0.001, max at 90 dB HL ≈ amplitude 0.9
  // Using: amplitude = 10^((dB - 90) / 20) capped to [0.0001, 0.9]
  const amplitude = Math.pow(10, (dbHL - 90) / 20);
  return Math.max(0.0001, Math.min(0.9, amplitude));
};

// Channel: 'left' plays in left ear, 'right' in right ear
export const createTonePlayer = (audioContext, frequency, dbHL, channel) => {
  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  const panNode = audioContext.createStereoPanner();

  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);

  const amplitude = dbToAmplitude(dbHL);
  gainNode.gain.setValueAtTime(0, audioContext.currentTime);
  // Fade in to avoid clicks
  gainNode.gain.linearRampToValueAtTime(amplitude, audioContext.currentTime + 0.05);

  panNode.pan.setValueAtTime(channel === 'left' ? -1 : 1, audioContext.currentTime);

  oscillator.connect(gainNode);
  gainNode.connect(panNode);
  panNode.connect(audioContext.destination);

  return { oscillator, gainNode, panNode };
};

export const stopTone = (toneRef, audioContext) => {
  if (!toneRef) return;
  const { oscillator, gainNode } = toneRef;
  // Fade out to avoid clicks
  gainNode.gain.linearRampToValueAtTime(0, audioContext.currentTime + 0.05);
  oscillator.stop(audioContext.currentTime + 0.1);
};

// Generate recommendation based on hearing results
export const generateRecommendation = (leftPTA, rightPTA) => {
  const worstPTA = Math.max(leftPTA ?? 0, rightPTA ?? 0);
  if (worstPTA <= 25) {
    return {
      level: 'normal',
      title: 'Audição dentro dos limites normais',
      text: 'Os resultados indicam que sua audição está dentro dos padrões de normalidade. Recomendamos exames periódicos para monitoramento.',
    };
  }
  if (worstPTA <= 40) {
    return {
      level: 'mild',
      title: 'Perda auditiva leve detectada',
      text: 'Foi detectada uma perda auditiva leve. Consulte um otorrinolaringologista ou fonoaudiólogo para avaliação completa.',
    };
  }
  if (worstPTA <= 70) {
    return {
      level: 'moderate',
      title: 'Perda auditiva moderada detectada',
      text: 'Foi detectada uma perda auditiva moderada. Recomendamos consulta urgente com especialista em audiologia para avaliação e possível uso de aparelho auditivo.',
    };
  }
  return {
    level: 'severe',
    title: 'Perda auditiva severa detectada',
    text: 'Foi detectada uma perda auditiva severa ou profunda. Procure imediatamente um médico otorrinolaringologista ou audiologista para avaliação e tratamento.',
  };
};
