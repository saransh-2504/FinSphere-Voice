'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { apiClient, ApiError } from '@/lib/api-client';
import { useAuthStore } from '@/lib/stores/auth-store';
import { useMicrophoneLevels, type MicPermissionState } from './use-microphone-levels';
import type { SpeechRecognitionLike, SpeechRecognitionErrorEventLike } from '@/lib/speech-recognition';

export interface VoiceDraft {
  type: string;
  amountMinor: string;
  currency: string;
  customerId?: string;
  customerName?: string;
  transactionDate: string;
  source: 'VOICE';
  requiresConfirmation: true;
}

export interface SavedTransactionInfo {
  type: string;
  amountMinor: string;
  currency: string;
  customerName?: string;
  autoCreated: boolean;
}

interface ProcessResult {
  conversationId: string;
  transcript: string;
  extraction: {
    intent: string;
    amountMinor?: string;
    paidAmountMinor?: string;
    pendingAmountMinor?: string;
    correctedAmountMinor?: string;
    confidence: { intent: number; customer: number; amount: number };
  };
  candidateCustomers?: { id: string; name: string }[];
  fuzzyAlternatives?: { id: string; name: string }[];
  autoCreatedCustomer?: boolean;
  draft: VoiceDraft | null;
}

export type MicModalState = 'hidden' | 'request' | 'denied';

// ── Language detection ────────────────────────────────────────────────────────

function detectTranscriptLanguage(text: string): 'hi-IN' | 'en-IN' | 'hi-en' {
  if (!text) return 'hi-en';
  const devChars = (text.match(/[\u0900-\u097F]/g) ?? []).length;
  const latChars = (text.match(/[a-zA-Z]/g) ?? []).length;
  const total = devChars + latChars;
  if (total === 0) return 'hi-en';
  const r = devChars / total;
  if (r > 0.7) return 'hi-IN';
  if (r < 0.1) return 'en-IN';
  return 'hi-en';
}

// Always use en-IN so browser returns Hinglish/Latin, never Devanagari
function toBrowserLang(_lang: 'hi-IN' | 'en-IN' | 'hi-en'): string {
  return 'en-IN';
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useVoiceAssistant() {
  const activeWorkspaceId = useAuthStore((s) => s.activeWorkspaceId);
  const mic = useMicrophoneLevels();

  const [status, setStatus] = useState<
    'idle' | 'listening' | 'processing' | 'speaking' | 'success' | 'error'
  >('idle');
  const [transcript, setTranscript] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState<'hi-IN' | 'en-IN' | 'hi-en'>('hi-en');
  const [result, setResult]           = useState<ProcessResult | null>(null);
  const [savedTxn, setSavedTxn]       = useState<SavedTransactionInfo | null>(null);
  const [error, setError]             = useState<string | null>(null);
  const [micModal, setMicModal]       = useState<MicModalState>('hidden');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  // On mount: check if mic is already blocked
  useEffect(() => {
    mic.checkExistingPermission().then((existing) => {
      if (existing === 'denied') setMicModal('denied');
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Core: process transcript → auto-post or show fuzzy picker ──────────────
  const processTranscript = useCallback(
    async (text: string) => {
      if (!activeWorkspaceId || !text.trim()) return;
      setStatus('processing');
      try {
        const res = await apiClient.post<ProcessResult>(
          `/voice/transcript?workspaceId=${activeWorkspaceId}`,
          { transcript: text },
        );

        // No actionable draft
        if (!res.data.draft) {
          setStatus('idle');
          if (res.data.extraction.intent === 'unknown') {
            const lang = detectTranscriptLanguage(text);
            setError(
              lang === 'en-IN'
                ? `I heard: "${text.slice(0, 50)}" — couldn't identify transaction type. Try: "Prem ko 500 udhaar diya" or "sold 300 today".`
                : `Samjha: "${text.slice(0, 50)}" — transaction type clear nahi hua. Try: "Ramesh ko 500 udhaar diya" ya "aaj 300 ka maal becha".`,
            );
          }
          return;
        }

        // Fuzzy name match — show picker before saving
        if (res.data.fuzzyAlternatives && res.data.fuzzyAlternatives.length > 0) {
          setResult(res.data);
          setStatus('speaking');
          return;
        }

        // Multiple exact customers — show picker
        if (res.data.candidateCustomers && res.data.candidateCustomers.length > 1) {
          setResult(res.data);
          setStatus('speaking');
          return;
        }

        // ── Auto-post — no confirm step ───────────────────────────────────
        await doAutoPost(res.data.draft, activeWorkspaceId);

        setSavedTxn({
          type: res.data.draft.type,
          amountMinor: res.data.draft.amountMinor,
          currency: res.data.draft.currency,
          customerName: res.data.draft.customerName,
          autoCreated: res.data.autoCreatedCustomer ?? false,
        });
        setResult(null);
        setTranscript('');
        setStatus('success');
        setTimeout(() => { setStatus('idle'); setSavedTxn(null); }, 4000);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Unable to process your request.');
        setStatus('error');
      }
    },
    [activeWorkspaceId],
  );

  // Helper: call auto-post endpoint
  async function doAutoPost(draft: VoiceDraft, wsId: string) {
    await apiClient.post(`/voice/auto-post?workspaceId=${wsId}`, {
      type: draft.type,
      amountMinor: draft.amountMinor,
      currency: draft.currency,
      customerId: draft.customerId ?? undefined,
      customerName: draft.customerName ?? undefined,
      transactionDate: draft.transactionDate,
    });
  }

  // ── Confirm after fuzzy/ambiguous picker ───────────────────────────────────
  const confirmWithCustomer = useCallback(
    async (customerId: string) => {
      if (!result?.draft || !activeWorkspaceId) return;
      const draft = { ...result.draft, customerId };
      await doAutoPost(draft, activeWorkspaceId);
      setSavedTxn({
        type: draft.type,
        amountMinor: draft.amountMinor,
        currency: draft.currency,
        customerName: draft.customerName,
        autoCreated: false,
      });
      setResult(null);
      setTranscript('');
      setStatus('success');
      setTimeout(() => { setStatus('idle'); setSavedTxn(null); }, 4000);
    },
    [result, activeWorkspaceId],
  );

  // ── Keep for correction panel (still needs explicit confirm) ───────────────
  const confirmDraft = useCallback(
    async (overrides?: Partial<VoiceDraft> & { idempotencyKey: string }) => {
      if (!result?.draft || !activeWorkspaceId) return;
      const draft = result.draft;
      await apiClient.post(`/voice/confirm?workspaceId=${activeWorkspaceId}`, {
        type: draft.type,
        amount: (Number(draft.amountMinor) / 100).toFixed(2),
        currency: draft.currency ?? 'INR',
        customerId: draft.customerId ?? undefined,
        transactionDate: draft.transactionDate,
        source: 'VOICE',
        idempotencyKey: overrides?.idempotencyKey ?? crypto.randomUUID(),
      });
      setResult(null);
      setTranscript('');
      setStatus('success');
      setTimeout(() => setStatus('idle'), 2500);
    },
    [result, activeWorkspaceId],
  );

  // ── Orb tap / permission flow ──────────────────────────────────────────────
  const startRecordingRef = useRef<() => Promise<void>>(async () => {});

  const requestOrStart = useCallback(async () => {
    setError(null);
    const existing = await mic.checkExistingPermission();
    if (existing === 'unsupported') {
      setError('Microphone not supported. Use Chrome or Edge, or type below.');
      return;
    }
    if (existing === 'denied') { setMicModal('denied'); return; }
    if (existing === 'granted') { await startRecordingRef.current(); return; }
    setMicModal('request');
  }, [mic]);

  const handleModalAllow = useCallback(async () => {
    setMicModal('hidden');
    await startRecordingRef.current();
  }, []);

  const handleModalDeny  = useCallback(() => setMicModal('hidden'), []);
  const handleModalClose = useCallback(() => setMicModal('hidden'), []);

  const startRecording = useCallback(async () => {
    setTranscript('');
    setResult(null);
    setSavedTxn(null);

    // Check if permission is already granted (e.g. modal already called getUserMedia)
    const existing = await mic.checkExistingPermission();

    let micResult: MicPermissionState;
    if (existing === 'granted') {
      // Permission already open — just start mic levels for orb reactivity
      micResult = await mic.start();
    } else {
      micResult = await mic.start();
    }

    if (micResult === 'denied') { setMicModal('denied'); return; }
    if (micResult === 'unsupported') {
      setError('Microphone not available. Use Chrome or Edge, or type below.');
      return;
    }

    const Ctor = typeof window !== 'undefined'
      ? (window.SpeechRecognition ?? window.webkitSpeechRecognition)
      : null;

    if (!Ctor) {
      mic.stop();
      setStatus('idle');
      setError('Voice recognition not supported. Please use Chrome or Edge, or type below.');
      return;
    }

    const r = new Ctor();
    r.lang = toBrowserLang(detectedLanguage);
    r.interimResults = true;
    r.continuous = false;
    recognitionRef.current = r;

    // Auto-stop after 8 seconds so the user isn't stuck listening forever
    const autoStopTimer = setTimeout(() => {
      try { r.stop(); } catch { /* ignore */ }
    }, 8000);

    r.onresult = (event) => {
      const text = Array.from(event.results).map((x) => x[0].transcript).join(' ');
      setTranscript(text);
      setDetectedLanguage(detectTranscriptLanguage(text));
      // If we have a final result, stop immediately — don't wait for silence
      if (event.results[event.results.length - 1]?.isFinal) {
        clearTimeout(autoStopTimer);
        try { r.stop(); } catch { /* ignore */ }
      }
    };

    r.onend = () => {
      clearTimeout(autoStopTimer);
      mic.stop();
      setTranscript((finalText) => {
        if (finalText.trim()) processTranscript(finalText);
        return finalText;
      });
    };

    r.onerror = (event: SpeechRecognitionErrorEventLike) => {
      clearTimeout(autoStopTimer);
      mic.stop();
      const e = event.error ?? '';
      if (e === 'not-allowed') { setMicModal('denied'); setStatus('idle'); }
      else if (e === 'no-speech') { setStatus('idle'); setError('No speech detected. Try again or type below.'); }
      else { setStatus('error'); setError('Voice error. Try again or type instead.'); }
    };

    setStatus('listening');

    try {
      r.start();
    } catch {
      // SpeechRecognition can throw if already started
      mic.stop();
      setStatus('idle');
      setError('Could not start voice recognition. Try tapping the orb again.');
    }
  }, [mic, processTranscript, detectedLanguage]);

  useEffect(() => { startRecordingRef.current = startRecording; }, [startRecording]);

  const stop = useCallback(() => {
    try { recognitionRef.current?.stop(); } catch { /* ignore */ }
    mic.stop();
    setStatus('idle');
  }, [mic]);

  const submitManualText = useCallback(
    (text: string) => { setTranscript(text); processTranscript(text); },
    [processTranscript],
  );

  const dismissError = useCallback(() => { setError(null); setStatus('idle'); }, []);

  const resetVoice = useCallback(() => {
    setResult(null); setTranscript(''); setError(null); setSavedTxn(null); setStatus('idle');
  }, []);

  return {
    status,
    micLevel: mic.level,
    micPermission: mic.permission,
    micModal,
    transcript,
    detectedLanguage,
    result,
    savedTxn,
    error,
    start: requestOrStart,
    stop,
    onModalAllow: handleModalAllow,
    onModalDeny: handleModalDeny,
    onModalClose: handleModalClose,
    submitManualText,
    confirmDraft,
    confirmWithCustomer,
    dismissError,
    resetVoice,
  };
}
