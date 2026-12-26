import { createContext, useContext, useEffect, useId } from 'react';
import type { Progress } from './progress';

export interface LearningActions {
  update: (action: (previous: Progress) => Progress) => void;
  complete: (id: string) => void;
  exercise: () => void;
  notify: (message: string) => void;
  activity: (id: string, active: boolean) => void;
}

export interface LearningState extends LearningActions {
  progress: Progress;
  completedSet: ReadonlySet<string>;
}

export const LearningActionsContext = createContext<LearningActions | null>(null);
export const LearningContext = createContext<LearningState | null>(null);

/** Stable action dispatchers that never re-render when progress or study time ticks. */
export function useLearningActions(): LearningActions {
  const context = useContext(LearningActionsContext);
  if (!context) throw new Error('LearningProvider missing');
  return context;
}

export function useLearning(): LearningState {
  const context = useContext(LearningContext);
  if (!context) throw new Error('LearningProvider missing');
  return context;
}

export function useStudyClock(active: boolean) {
  const { activity } = useLearningActions();
  const id = useId();
  useEffect(() => {
    activity(id, active);
    return () => activity(id, false);
  }, [active, activity, id]);
}
