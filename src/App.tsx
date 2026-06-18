import { useState, useEffect, useCallback } from 'react';
import { DeviceSetup } from './components/DeviceSetup';
import { MainPanel } from './components/MainPanel';
import { AppSettings, DEFAULT_EFFECTS, DEFAULT_AUTOTUNE } from './types';
import { AudioEngine } from './audio/AudioEngine';

const STORAGE_KEY = 'mic-studio-settings';

function loadSettings(): Partial<AppSettings> | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSettings(settings: AppSettings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
}

export default function App() {
  const [setupComplete, setSetupComplete] = useState(false);
  const [settings, setSettings] = useState<AppSettings>({
    micDeviceId: '',
    outputDeviceId: '',
    activePresetId: 'normal',
    effects: DEFAULT_EFFECTS,
    autoTune: DEFAULT_AUTOTUNE,
    monitorEnabled: true,
    monitorVolume: 70,
    virtualMicEnabled: false,
    virtualMicDeviceId: '',
    virtualMicVolume: 85,
  });
  const [engineReady, setEngineReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const engine = AudioEngine.getInstance();

  useEffect(() => {
    const saved = loadSettings();
    if (saved?.micDeviceId && saved?.outputDeviceId) {
      setSettings((prev) => ({
        ...prev,
        ...saved,
        effects: { ...DEFAULT_EFFECTS, ...saved.effects },
        autoTune: { ...DEFAULT_AUTOTUNE, ...saved.autoTune },
        activePresetId: saved.activePresetId ?? 'normal',
        virtualMicEnabled: saved.virtualMicEnabled ?? false,
        virtualMicDeviceId: saved.virtualMicDeviceId ?? '',
        virtualMicVolume: saved.virtualMicVolume ?? 85,
      }));
    }
  }, []);

  const handleSetupComplete = useCallback(
    async (micId: string, outputId: string) => {
      setError(null);
      const newSettings: AppSettings = {
        ...settings,
        micDeviceId: micId,
        outputDeviceId: outputId,
      };
      setSettings(newSettings);
      saveSettings(newSettings);

      try {
        await engine.start(micId, outputId);
        engine.applyEffects(newSettings.effects);
        engine.applyAutoTune(newSettings.autoTune);
        await engine.setMonitor(true);
        setEngineReady(true);
        setSetupComplete(true);
        saveSettings({ ...newSettings, monitorEnabled: true });
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Failed to start audio. Check your microphone permissions.',
        );
      }
    },
    [engine, settings],
  );

  const updateSettings = useCallback(
    (partial: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...partial };
        saveSettings(next);
        return next;
      });
    },
    [],
  );

  if (!setupComplete) {
    return (
      <DeviceSetup
        onComplete={handleSetupComplete}
        savedMicId={settings.micDeviceId}
        savedOutputId={settings.outputDeviceId}
        error={error}
      />
    );
  }

  return (
    <MainPanel
      settings={settings}
      onSettingsChange={updateSettings}
      engine={engine}
      engineReady={engineReady}
    />
  );
}
