import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { addActivity, completeLesson, readProgress, STORAGE_KEY } from './progress';
import type { Progress } from './progress';
import { setVolume } from './audio';
import { LearningActionsContext, LearningContext } from './learning';

/** Flush active study seconds to React state & localStorage at most once every 30s (plus on pause/hide). */
const FLUSH_SECONDS = 30;

export function LearningProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(readProgress);
  const [progress, setProgress] = useState(initial.progress);
  const [toast, setToast] = useState(initial.warning ?? '');
  const [dirty, setDirty] = useState(false);
  const [activeIds, setActiveIds] = useState<Set<string>>(() => new Set());
  const lastWarning = useRef('');
  const pendingSeconds = useRef(0);
  const latestProgress = useRef(progress);

  const notify = useCallback((message: string) => setToast(message), []);
  const update = useCallback((action: (previous: Progress) => Progress) => {
    setDirty(true);
    setProgress(action);
  }, []);
  const activity = useCallback(
    (id: string, active: boolean) =>
      setActiveIds(previous => {
        if (active === previous.has(id)) return previous;
        const next = new Set(previous);
        if (active) next.add(id);
        else next.delete(id);
        return next;
      }),
    [],
  );

  const flushPending = useCallback(
    (syncStorage = false) => {
      const seconds = pendingSeconds.current;
      if (seconds <= 0) return;
      pendingSeconds.current = 0;
      if (syncStorage) {
        const next = addActivity(latestProgress.current, { seconds });
        latestProgress.current = next;
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore storage failure on pagehide
        }
      }
      update(state => addActivity(state, { seconds }));
    },
    [update],
  );

  const studying = activeIds.size > 0;
  useEffect(() => {
    if (!studying) return;
    let previous = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const elapsed = Math.min(2, (now - previous) / 1000);
      previous = now;
      if (document.visibilityState === 'visible' && document.hasFocus()) {
        pendingSeconds.current += elapsed;
        if (pendingSeconds.current >= FLUSH_SECONDS) flushPending();
      }
    }, 1000);
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushPending(true);
    };
    const onPageHide = () => flushPending(true);
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      flushPending();
    };
  }, [studying, flushPending]);

  useEffect(() => {
    setVolume(progress.volume);
  }, [progress.volume]);

  useEffect(() => {
    latestProgress.current = progress;
    if (!dirty) return;
    try {
      if (initial.warning && !localStorage.getItem(`${STORAGE_KEY}.recovery`)) {
        const old = localStorage.getItem(STORAGE_KEY);
        if (old) localStorage.setItem(`${STORAGE_KEY}.recovery`, old);
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      const warning = '浏览器未允许保存记录；本次进度仍可查看，请及时导出备份。';
      if (lastWarning.current !== warning) {
        lastWarning.current = warning;
        setToast(warning);
      }
    }
  }, [progress, dirty, initial.warning]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(''), 6000);
    return () => clearTimeout(timer);
  }, [toast]);

  const complete = useCallback((id: string) => update(previous => completeLesson(previous, id)), [update]);
  const exercise = useCallback(() => update(previous => addActivity(previous, { exercises: 1 })), [update]);

  const actions = useMemo(
    () => ({ update, complete, exercise, notify, activity }),
    [update, complete, exercise, notify, activity],
  );
  const completedSet = useMemo(() => new Set(progress.completed), [progress.completed]);
  const state = useMemo(() => ({ progress, completedSet, ...actions }), [progress, completedSet, actions]);

  return (
    <LearningActionsContext.Provider value={actions}>
      <LearningContext.Provider value={state}>
        {children}
        <div className={`toast ${toast ? 'visible' : ''}`} role="status" aria-live="polite">
          {toast}
        </div>
      </LearningContext.Provider>
    </LearningActionsContext.Provider>
  );
}
