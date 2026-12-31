import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Reusable debounced autosave hook for Course Builder editors.
 * Prevents overlapping/stale saves, resets cleanly on scopeKey changes,
 * and warns before leaving with unsaved changes.
 */
export function useCourseAutosave({ onSave, scopeKey = 'default', debounceMs = 1800, enabled = true }) {
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'dirty' | 'saving' | 'saved' | 'error'
  const [lastSavedAt, setLastSavedAt] = useState(null);
  const [saveError, setSaveError] = useState('');

  const inFlightRef = useRef(false);
  const queuedRef = useRef(false);
  const latestDataRef = useRef(null);
  const timerRef = useRef(null);
  const scopeRef = useRef(scopeKey);
  const seqRef = useRef(0);

  // Reset pending timers and stale state when switching courses
  useEffect(() => {
    scopeRef.current = scopeKey;
    seqRef.current += 1;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    inFlightRef.current = false;
    queuedRef.current = false;
    latestDataRef.current = null;
  }, [scopeKey]);

  const executeSave = useCallback(
    async (payloadToSave) => {
      if (!enabled || !payloadToSave) return { ok: false };
      if (inFlightRef.current) {
        queuedRef.current = true;
        latestDataRef.current = payloadToSave;
        return { ok: false, queued: true };
      }

      const activeScope = scopeRef.current;
      inFlightRef.current = true;
      setSaveStatus('saving');
      setSaveError('');

      let currentPayload = payloadToSave;
      let lastResult = { ok: false };

      try {
        while (currentPayload) {
          queuedRef.current = false;
          const mySeq = ++seqRef.current;
          const result = await onSave(currentPayload);

          // Ignore stale response if course changed or a newer request superseded
          if (scopeRef.current !== activeScope || mySeq !== seqRef.current) {
            inFlightRef.current = false;
            return { ok: false, stale: true };
          }

          if (result?.error) {
            setSaveStatus('error');
            setSaveError(result.error.message || 'Could not save changes.');
            inFlightRef.current = false;
            return { ok: false, error: result.error };
          }

          lastResult = { ok: true, data: result?.data };
          if (queuedRef.current && latestDataRef.current) {
            currentPayload = latestDataRef.current;
          } else {
            currentPayload = null;
          }
        }

        setSaveStatus('saved');
        setLastSavedAt(new Date());
        inFlightRef.current = false;
        return lastResult;
      } catch (err) {
        if (scopeRef.current === activeScope) {
          setSaveStatus('error');
          setSaveError(err?.message || 'Unexpected error while saving.');
        }
        inFlightRef.current = false;
        return { ok: false, error: err };
      }
    },
    [enabled, onSave]
  );

  const scheduleAutosave = useCallback(
    (nextPayload) => {
      if (!enabled) return;
      latestDataRef.current = nextPayload;
      setSaveStatus('dirty');
      setSaveError('');

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        executeSave(latestDataRef.current);
      }, debounceMs);
    },
    [debounceMs, enabled, executeSave]
  );

  const saveNow = useCallback(
    async (overridePayload = null) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      const target = overridePayload ?? latestDataRef.current;
      if (!target) return { ok: true };
      latestDataRef.current = target;
      return executeSave(target);
    },
    [executeSave]
  );

  const retrySave = useCallback(() => {
    if (!latestDataRef.current) return Promise.resolve({ ok: false });
    return executeSave(latestDataRef.current);
  }, [executeSave]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const hasUnsaved = saveStatus === 'dirty' || saveStatus === 'saving';
    const handleBeforeUnload = (e) => {
      if (!hasUnsaved) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [saveStatus]);

  return {
    saveStatus,
    lastSavedAt,
    saveError,
    hasUnsavedChanges: saveStatus === 'dirty' || saveStatus === 'saving',
    scheduleAutosave,
    saveNow,
    retrySave,
    resetStatus: () => setSaveStatus('idle'),
  };
}
