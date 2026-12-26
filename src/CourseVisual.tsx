import { lazy, Suspense } from 'react';
import { CourseArt } from './Art';
import { InstrumentImage } from './InstrumentImage';
import { instrumentImages } from './instrument-images';
import type { Track } from './data';

const InstrumentFigure = lazy(() => import('./InstrumentFigure').then(m => ({ default: m.InstrumentFigure })));

/** Renders the real attributed photo (or fallback vector art) for a course banner, loaded off the first screen. */
export function CourseVisual({ track }: { track: Track }) {
  if (!instrumentImages[track]) return <CourseArt track={track} />;
  return (
    <Suspense fallback={<InstrumentImage track={track} />}>
      <InstrumentFigure track={track} />
    </Suspense>
  );
}
