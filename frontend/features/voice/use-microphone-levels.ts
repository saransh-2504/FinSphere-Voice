'use client';

/// <reference path="../../lib/speech-recognition.d.ts" />
import { useCallback, useEffect, useRef, useState } from 'react';

export type MicPermissionState =
  | 'idle'        // never requested
  | 'requesting'  // browser prompt open
  | 'granted'     // stream active
  | 'denied'      // user blocked
  | 'unsupported'; // API not available

/**
 * Captures REAL microphone amplitude via the Web Audio API.
 * PRD 14.4: "Do not simulate audio reactivity with random waveform
 * movements when actual audio data is available."
 * PRD 0: "Microphone access must be user-initiated. No hidden ambient
 * recording." Nothing here runs until the user explicitly calls start().
 *
 * Additionally exposes `checkExistingPermission()` so the voice page can
 * query whether permission was already granted/denied before showing the
 * UI prompt, without triggering the browser permission dialog.
 */
export function useMicrophoneLevels() {
  const [permission, setPermission] = useState<MicPermissionState>('idle');
  const [level, setLevel] = useState(0); // 0..1 normalized amplitude
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((track) => track.stop());
    audioContextRef.current?.close().catch(() => undefined);
    streamRef.current = null;
    audioContextRef.current = null;
    analyserRef.current = null;
    setLevel(0);
  }, []);

  /**
   * Silently check the Permissions API (Chrome/Edge) to see if mic
   * is already granted or denied — WITHOUT triggering the browser prompt.
   * Falls back to 'idle' on Firefox or older browsers.
   */
  const checkExistingPermission = useCallback(async (): Promise<MicPermissionState> => {
    if (typeof navigator === 'undefined') return 'unsupported';
    if (!navigator.mediaDevices?.getUserMedia) return 'unsupported';
    // Permissions API available on Chrome/Edge
    if (navigator.permissions) {
      try {
        const result = await navigator.permissions.query({ name: 'microphone' as PermissionName });
        if (result.state === 'granted') return 'granted';
        if (result.state === 'denied') return 'denied';
        return 'idle'; // 'prompt' — not yet asked
      } catch {
        // Firefox doesn't support querying microphone permission
        return 'idle';
      }
    }
    return 'idle';
  }, []);

  const start = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setPermission('unsupported');
      return;
    }

    setPermission('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      streamRef.current = stream;

      const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        setPermission('unsupported');
        return;
      }
      const audioContext: AudioContext = new AudioCtx();
      audioContextRef.current = audioContext;

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = analyser;

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(dataArray);
        const average = dataArray.reduce((sum, v) => sum + v, 0) / dataArray.length;
        setLevel(Math.min(1, average / 128));
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      setPermission('granted');
    } catch (err: unknown) {
      const name = err instanceof Error ? (err as { name?: string }).name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setPermission('denied');
      } else if (name === 'NotFoundError') {
        setPermission('unsupported'); // no mic device
      } else {
        setPermission('denied');
      }
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => stop, [stop]);

  return { permission, level, start, stop, checkExistingPermission };
}
