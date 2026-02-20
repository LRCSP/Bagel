import { useState, useRef, useCallback, useEffect } from 'react';
import {
  FREQUENCIES,
  DB_LEVELS,
  createTonePlayer,
  stopTone,
} from '../utils/audioUtils';

const TONE_DURATION = 1500; // ms each tone plays
const INTER_STIMULUS_INTERVAL = 500; // ms silence between tones

export const useAudioTest = () => {
  const [phase, setPhase] = useState('welcome'); // welcome | instructions | testing | results
  const [currentEar, setCurrentEar] = useState('right'); // right first
  const [currentFreqIndex, setCurrentFreqIndex] = useState(0);
  const [currentDbIndex, setCurrentDbIndex] = useState(0);
  const [thresholds, setThresholds] = useState({ right: {}, left: {} });
  const [isPlaying, setIsPlaying] = useState(false);
  const [waitingForResponse, setWaitingForResponse] = useState(false);

  const audioContextRef = useRef(null);
  const toneRef = useRef(null);
  const timeoutRef = useRef(null);
  const testStateRef = useRef({
    ear: 'right',
    freqIndex: 0,
    dbIndex: 0,
    thresholds: { right: {}, left: {} },
    lastHeard: null,
  });

  const getAudioContext = useCallback(() => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
      audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  }, []);

  const clearTimers = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  const stopCurrentTone = useCallback(() => {
    if (toneRef.current && audioContextRef.current) {
      stopTone(toneRef.current, audioContextRef.current);
      toneRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const playTone = useCallback((frequency, dbHL, ear) => {
    const ctx = getAudioContext();
    stopCurrentTone();
    toneRef.current = createTonePlayer(ctx, frequency, dbHL, ear);
    toneRef.current.oscillator.start();
    setIsPlaying(true);
  }, [getAudioContext, stopCurrentTone]);

  // Advance to next frequency or ear
  const advanceTest = useCallback((state) => {
    const { ear, freqIndex, thresholds: currentThresholds } = state;
    let nextFreqIndex = freqIndex + 1;
    let nextEar = ear;

    if (nextFreqIndex >= FREQUENCIES.length) {
      if (ear === 'right') {
        nextEar = 'left';
        nextFreqIndex = 0;
      } else {
        // Test complete
        setThresholds(currentThresholds);
        setPhase('results');
        return null;
      }
    }

    const newState = {
      ...state,
      ear: nextEar,
      freqIndex: nextFreqIndex,
      dbIndex: 0,
      lastHeard: null,
    };
    testStateRef.current = newState;
    setCurrentEar(nextEar);
    setCurrentFreqIndex(nextFreqIndex);
    setCurrentDbIndex(0);
    return newState;
  }, []);

  // Start presenting tone for current state
  const presentTone = useCallback((state) => {
    const freq = FREQUENCIES[state.freqIndex];
    const db = DB_LEVELS[state.dbIndex];
    playTone(freq, db, state.ear);
    setWaitingForResponse(true);

    timeoutRef.current = setTimeout(() => {
      stopCurrentTone();
      setWaitingForResponse(false);
      // No response - tone timed out; auto-mark as not heard
      // Will be handled by the missed response logic
    }, TONE_DURATION);
  }, [playTone, stopCurrentTone]);

  const startTest = useCallback(() => {
    const initialState = {
      ear: 'right',
      freqIndex: 0,
      dbIndex: 0,
      thresholds: { right: {}, left: {} },
      lastHeard: null,
    };
    testStateRef.current = initialState;
    setCurrentEar('right');
    setCurrentFreqIndex(0);
    setCurrentDbIndex(0);
    setThresholds({ right: {}, left: {} });
    setPhase('testing');

    // Start presenting after a short delay
    setTimeout(() => {
      presentTone(initialState);
    }, 800);
  }, [presentTone]);

  // User heard the tone
  const handleHeard = useCallback(() => {
    clearTimers();
    stopCurrentTone();
    setWaitingForResponse(false);

    const state = testStateRef.current;
    const freq = FREQUENCIES[state.freqIndex];
    const db = DB_LEVELS[state.dbIndex];

    // Record this as heard
    const newState = { ...state, lastHeard: db };
    testStateRef.current = newState;

    // Try going softer
    const nextDbIndex = state.dbIndex + 1;
    if (nextDbIndex >= DB_LEVELS.length) {
      // Reached softest level - record threshold
      const newThresholds = {
        ...state.thresholds,
        [state.ear]: { ...state.thresholds[state.ear], [freq]: db },
      };
      const advancedState = advanceTest({ ...newState, thresholds: newThresholds });
      if (advancedState) {
        setTimeout(() => presentTone(advancedState), INTER_STIMULUS_INTERVAL);
      }
    } else {
      // Go softer
      const softerState = { ...newState, dbIndex: nextDbIndex };
      testStateRef.current = softerState;
      setCurrentDbIndex(nextDbIndex);
      setTimeout(() => presentTone(softerState), INTER_STIMULUS_INTERVAL);
    }
  }, [clearTimers, stopCurrentTone, advanceTest, presentTone]);

  // User did not hear (or tone timed out)
  const handleNotHeard = useCallback(() => {
    clearTimers();
    stopCurrentTone();
    setWaitingForResponse(false);

    const state = testStateRef.current;
    const freq = FREQUENCIES[state.freqIndex];
    const db = DB_LEVELS[state.dbIndex];

    if (state.lastHeard !== null) {
      // We have a threshold - the last heard level is the threshold
      const newThresholds = {
        ...state.thresholds,
        [state.ear]: { ...state.thresholds[state.ear], [freq]: state.lastHeard },
      };
      const advancedState = advanceTest({ ...state, thresholds: newThresholds });
      if (advancedState) {
        setTimeout(() => presentTone(advancedState), INTER_STIMULUS_INTERVAL);
      }
    } else if (db >= 80) {
      // Already at loudest, no response - mark as no response (> 80 dB HL)
      const newThresholds = {
        ...state.thresholds,
        [state.ear]: { ...state.thresholds[state.ear], [freq]: null },
      };
      const advancedState = advanceTest({ ...state, thresholds: newThresholds });
      if (advancedState) {
        setTimeout(() => presentTone(advancedState), INTER_STIMULUS_INTERVAL);
      }
    } else {
      // Advance to next frequency without threshold
      const newThresholds = {
        ...state.thresholds,
        [state.ear]: { ...state.thresholds[state.ear], [freq]: null },
      };
      const advancedState = advanceTest({ ...state, thresholds: newThresholds });
      if (advancedState) {
        setTimeout(() => presentTone(advancedState), INTER_STIMULUS_INTERVAL);
      }
    }
  }, [clearTimers, stopCurrentTone, advanceTest, presentTone]);

  // Replay current tone
  const replayTone = useCallback(() => {
    clearTimers();
    stopCurrentTone();
    setWaitingForResponse(false);

    setTimeout(() => {
      presentTone(testStateRef.current);
    }, 300);
  }, [clearTimers, stopCurrentTone, presentTone]);

  const restartTest = useCallback(() => {
    clearTimers();
    stopCurrentTone();
    setPhase('welcome');
  }, [clearTimers, stopCurrentTone]);

  useEffect(() => {
    return () => {
      clearTimers();
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, [clearTimers]);

  return {
    phase,
    setPhase,
    currentEar,
    currentFreqIndex,
    currentDbIndex,
    thresholds,
    isPlaying,
    waitingForResponse,
    startTest,
    handleHeard,
    handleNotHeard,
    replayTone,
    restartTest,
  };
};
