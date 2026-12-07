import { Capacitor, registerPlugin } from '@capacitor/core';
import { DictationRecord, DictionaryWord, Snippet, UserSettings } from '../types';

export interface NativeSystemStatus {
  isNativeAndroid: boolean;
  microphoneGranted: boolean;
  overlayGranted: boolean;
  accessibilityEnabled: boolean;
  notificationsGranted: boolean;
  bubbleRunning: boolean;
}

interface FlowNativePluginInterface {
  getStatus(): Promise<NativeSystemStatus>;
  requestMicrophonePermission(): Promise<{ requested: boolean }>;
  requestOverlayPermission(): Promise<{ overlayGranted: boolean }>;
  openAccessibilitySettings(): Promise<{ opened: boolean }>;
  startFloatingBubble(): Promise<{ started: boolean; reason?: string }>;
  stopFloatingBubble(): Promise<{ stopped: boolean }>;
  syncConfig(options: {
    preferredLanguage: string;
    outputScript: string;
    cleanupIntensity: string;
    preferredStyle: string;
    autoPunctuation: boolean;
    historyEnabled: boolean;
    dictionaryJson: string;
    snippetsJson: string;
    apiBaseUrl: string;
  }): Promise<{ synced: boolean }>;
  consumeNativeHistory(): Promise<{ recordsJson: string }>;
}

const FlowNative = registerPlugin<FlowNativePluginInterface>('FlowNative');

export const LIVE_API_BASE =
  'https://ais-pre-ugahy7im7blsup7ihyqoxo-1048607977525.asia-southeast1.run.app';

export function isAndroidNativeApp(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function getNativeStatus(): Promise<NativeSystemStatus> {
  if (!isAndroidNativeApp()) {
    let micGranted = false;
    try {
      if (navigator.permissions) {
        const perm = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        micGranted = perm.state === 'granted';
      }
    } catch {
      micGranted = false;
    }
    return {
      isNativeAndroid: false,
      microphoneGranted: micGranted,
      overlayGranted: true,
      accessibilityEnabled: true,
      notificationsGranted: true,
      bubbleRunning: false,
    };
  }
  try {
    return await FlowNative.getStatus();
  } catch {
    return {
      isNativeAndroid: true,
      microphoneGranted: false,
      overlayGranted: false,
      accessibilityEnabled: false,
      notificationsGranted: false,
      bubbleRunning: false,
    };
  }
}

export async function requestNativeMicrophone(): Promise<void> {
  if (isAndroidNativeApp()) {
    await FlowNative.requestMicrophonePermission();
    return;
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  stream.getTracks().forEach((t) => t.stop());
}

export async function requestNativeOverlay(): Promise<void> {
  if (isAndroidNativeApp()) {
    await FlowNative.requestOverlayPermission();
  }
}

export async function openNativeAccessibility(): Promise<void> {
  if (isAndroidNativeApp()) {
    await FlowNative.openAccessibilitySettings();
  }
}

export async function startNativeFloatingBubble(): Promise<{ started: boolean; reason?: string }> {
  if (!isAndroidNativeApp()) {
    return { started: true };
  }
  return await FlowNative.startFloatingBubble();
}

export async function stopNativeFloatingBubble(): Promise<void> {
  if (isAndroidNativeApp()) {
    await FlowNative.stopFloatingBubble();
  }
}

export async function syncNativeConfig(
  settings: UserSettings,
  dictionary: DictionaryWord[],
  snippets: Snippet[]
): Promise<void> {
  if (!isAndroidNativeApp()) return;
  try {
    await FlowNative.syncConfig({
      preferredLanguage: settings.preferredLanguage,
      outputScript: settings.outputScript,
      cleanupIntensity: settings.cleanupIntensity,
      preferredStyle: settings.preferredStyle,
      autoPunctuation: settings.autoPunctuation,
      historyEnabled: settings.historyEnabled,
      dictionaryJson: JSON.stringify(dictionary),
      snippetsJson: JSON.stringify(snippets),
      apiBaseUrl: LIVE_API_BASE,
    });
  } catch {
    // ignore if bridge not ready
  }
}

export async function pullNativeDictationHistory(): Promise<DictationRecord[]> {
  if (!isAndroidNativeApp()) return [];
  try {
    const res = await FlowNative.consumeNativeHistory();
    if (!res?.recordsJson) return [];
    const parsed = JSON.parse(res.recordsJson);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
