import React from 'react';
import WelcomeScreen from './components/WelcomeScreen';
import TestingScreen from './components/TestingScreen';
import ResultsScreen from './components/ResultsScreen';
import { useAudioTest } from './hooks/useAudioTest';
import './App.css';

function App() {
  const {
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
  } = useAudioTest();

  return (
    <>
      {phase === 'welcome' && (
        <WelcomeScreen onStart={startTest} />
      )}
      {phase === 'testing' && (
        <TestingScreen
          currentEar={currentEar}
          currentFreqIndex={currentFreqIndex}
          currentDbIndex={currentDbIndex}
          isPlaying={isPlaying}
          waitingForResponse={waitingForResponse}
          onHeard={handleHeard}
          onNotHeard={handleNotHeard}
          onReplay={replayTone}
        />
      )}
      {phase === 'results' && (
        <ResultsScreen
          thresholds={thresholds}
          onRestart={restartTest}
        />
      )}
    </>
  );
}

export default App;
