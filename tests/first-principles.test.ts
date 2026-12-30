import test from 'node:test';
import assert from 'node:assert/strict';
import { noteToFreq } from '../src/audio.ts';
import { parseJianpu, parseSequence } from '../src/jianpu.ts';
import { diatonicStep, keySignatureGlyphs, layoutStaff, ledgerYs, stepToY } from '../src/staff-layout.ts';
import { unifiedSearch } from '../src/search-engine.ts';
import {
  annotateGlossaryTerms,
  detectLessonTerms,
  findGlossaryTerm,
  glossaryTerms,
  searchGlossary,
} from '../src/glossary.ts';
import { buildComposerScore, composerTemplates } from '../src/composer-model.ts';
import { encodeWavPcm16, renderEventsToSamples, renderEventsToWav } from '../src/wav-export.ts';
import { matchesTargetTransposed, nearestNote } from '../src/pitch.ts';
import { buildQwertyKeyboard, keycapForMidi, lookupQwertyKey, pickBestBaseOctave } from '../src/keyboard-map.ts';
import { allLessons, courses, findCourse, findLesson, lessonCourse } from '../src/course-index.ts';
import { findLine, isGradedInstrument, lessonPlace, lines } from '../src/curriculum.ts';
import { allLessons as fullLessons } from '../src/data.ts';
import { repertoirePieces } from '../src/repertoire.ts';

test('native Web Audio noteToFreq computes accurate equal-temperament frequencies', () => {
  assert.equal(noteToFreq('A4'), 440);
  assert.equal(noteToFreq('A3'), 220);
  assert.equal(noteToFreq('A5'), 880);
  assert.ok(Math.abs(noteToFreq('C4') - 261.6256) < 0.001);
  assert.ok(Math.abs(noteToFreq('F#4') - noteToFreq('Gb4')) < 0.0001);
  assert.ok(Math.abs(noteToFreq('F♯4') - noteToFreq('G♭4')) < 0.0001);
  assert.ok(Math.abs(noteToFreq('C##4') - noteToFreq('D4')) < 0.0001);
  assert.ok(Math.abs(noteToFreq('Bbb4') - noteToFreq('A4')) < 0.0001);
  assert.equal(noteToFreq('c4'), noteToFreq('C4'));
  assert.equal(noteToFreq('not-a-note'), 440);
});

test('staff-layout computes clef positions, ledger lines, and key signatures accurately', () => {
  assert.equal(diatonicStep('E', 4), 30);
  // E4 sits on the bottom line of treble clef (y = 40)
  assert.equal(stepToY(diatonicStep('E', 4), 'treble'), 40);
  // C4 (middle C) sits one ledger line below treble clef (y = 50)
  assert.deepEqual(ledgerYs(diatonicStep('C', 4), 'treble'), [50]);
  // A5 sits one ledger line above treble clef (y = -10)
  assert.deepEqual(ledgerYs(diatonicStep('A', 5), 'treble'), [-10]);
  // G2 sits on the bottom line of bass clef (y = 40)
  assert.equal(stepToY(diatonicStep('G', 2), 'bass'), 40);
  // F3 sits on the bottom line of alto clef (y = 40)
  assert.equal(stepToY(diatonicStep('F', 3), 'alto'), 40);

  assert.equal(keySignatureGlyphs('C', 'treble').length, 0);
  assert.equal(keySignatureGlyphs('G', 'treble').length, 1);
  assert.equal(keySignatureGlyphs('G', 'treble')[0].symbol, '♯');
  assert.equal(keySignatureGlyphs('Bb', 'bass').length, 2);
  assert.equal(keySignatureGlyphs('Bb', 'bass')[0].symbol, '♭');
  assert.equal(keySignatureGlyphs('D', 'alto').length, 2);
});

test('layoutStaff renders every jianpu lesson and repertoire piece cleanly with finite geometry', () => {
  const jianpuExamples = [
    ...fullLessons.flatMap(l => (l.jianpu ?? []).map((example, i) => ({ id: `${l.id}#${i}`, example }))),
    ...repertoirePieces.filter(p => p.jianpu).map(p => ({ id: `rep:${p.id}`, example: p.jianpu! })),
  ];
  assert.ok(jianpuExamples.length >= 100, `expected >= 100 jianpu scores, got ${jianpuExamples.length}`);

  const started = performance.now();
  for (const { id, example } of jianpuExamples) {
    const score = parseJianpu(example.score);
    const left = example.left
      ? parseJianpu(
          /^\s*1=/.test(example.left)
            ? example.left
            : `1=${score.key} ${score.beats}/${score.beatType} | ${example.left}`,
        )
      : undefined;
    const layout = layoutStaff(score, { clef: example.clef, left, marks: example.marks });
    assert.ok(layout.width > 0 && Number.isFinite(layout.width), `${id}: width`);
    assert.ok(layout.height > 0 && Number.isFinite(layout.height), `${id}: height`);
    assert.ok(layout.systems.length >= 1, `${id}: systems`);
    let barCount = 0;
    for (const sys of layout.systems) {
      assert.ok(sys.bars.length >= 1, `${id}: system bars`);
      for (const bar of sys.bars) {
        barCount += 1;
        assert.equal(bar.barNumber, barCount, `${id}: barNumber`);
        assert.ok(bar.width > 0 && Number.isFinite(bar.x), `${id}: bar bounds`);
        for (const item of bar.upper) {
          assert.ok(Number.isFinite(item.x) && Number.isFinite(item.y), `${id}: upper xy`);
        }
        if (left) {
          assert.ok(Array.isArray(bar.lower), `${id}: grand staff lower bar`);
          for (const item of bar.lower ?? []) {
            assert.ok(Number.isFinite(item.x) && Number.isFinite(item.y), `${id}: lower xy`);
          }
        }
      }
    }
    assert.ok(barCount >= 1, `${id}: total bars`);
  }
  const elapsed = performance.now() - started;
  assert.ok(
    elapsed < 1000,
    `Expected layout of ${jianpuExamples.length} scores < 1000ms, took ${elapsed.toFixed(1)}ms`,
  );
});

test('layoutStaff handles triplets, rehearsal marks, alto/bass clefs, and grand staff', () => {
  const score = parseJianpu('1=D 3/4 | {1_ 2_ 3_} 4 5 | 6. 5_ 4 ||');
  const layout = layoutStaff(score, { clef: 'alto', marks: [{ bar: 1, label: 'A' }] });
  assert.equal(layout.systems[0].clef, 'alto');
  assert.equal(layout.systems[0].bars[0].mark, 'A');
  const triplets = layout.systems[0].bars[0].upper.filter(item => item.tuplet);
  assert.equal(triplets.length, 3);
  assert.equal(triplets[0].tuplet, 'start');
  assert.equal(triplets[2].tuplet, 'stop');

  const grandUpper = parseJianpu('1=G 4/4 | 1 2 3 4 ||');
  const grandLower = parseJianpu('1=G 4/4 | 1, - 5,, - ||');
  const grand = layoutStaff(grandUpper, { left: grandLower });
  assert.equal(grand.systems[0].grand, true);
  assert.ok((grand.systems[0].bars[0].lower?.length ?? 0) >= 2);
});

test('unifiedSearch returns direct hits across tools, repertoire, courses, and all 1,534 lessons', () => {
  assert.deepEqual(unifiedSearch(''), []);
  assert.deepEqual(unifiedSearch('   '), []);

  const queries: { q: string; expectPathPrefix: string }[] = [
    { q: '切分音', expectPathPrefix: '/lesson/' },
    { q: '茉莉花', expectPathPrefix: '/practice/repertoire' },
    { q: '五度圈', expectPathPrefix: '/practice/dictation' },
    { q: '四部和声', expectPathPrefix: '/practice/chorale' },
    { q: '大横按', expectPathPrefix: '/lesson/' },
    { q: '摇指', expectPathPrefix: '/lesson/' },
    { q: '小星星', expectPathPrefix: '/practice/repertoire' },
    { q: '欢乐颂', expectPathPrefix: '/practice/repertoire' },
    { q: '调音', expectPathPrefix: '/practice/tuner' },
    { q: '三连音', expectPathPrefix: '/lesson/' },
    { q: '布鲁斯', expectPathPrefix: '/lesson/' },
    { q: '呼吸', expectPathPrefix: '/lesson/' },
    { q: '写谱', expectPathPrefix: '/practice/compose' },
    { q: '选乐器', expectPathPrefix: '/choose' },
  ];

  for (const { q, expectPathPrefix } of queries) {
    const hits = unifiedSearch(q, 24);
    assert.ok(hits.length > 0, `Query "${q}" returned no hits`);
    assert.ok(
      hits.some(hit => hit.path.startsWith(expectPathPrefix)),
      `Query "${q}" did not include path starting with ${expectPathPrefix}; got ${hits
        .slice(0, 4)
        .map(h => h.path)
        .join(', ')}`,
    );
  }
});

test('O(1) Map indexes in course-index and curriculum stay exact across all courses and lessons', () => {
  for (const course of courses) {
    assert.equal(findCourse(course.id)?.id, course.id);
    for (const lesson of course.lessons) {
      assert.equal(findLesson(lesson.id)?.id, lesson.id);
      assert.equal(lessonCourse(lesson.id)?.id, course.id);
    }
  }
  assert.equal(allLessons.length, 1534);
  for (const line of lines) {
    assert.equal(findLine(line.id)?.id, line.id);
    assert.equal(isGradedInstrument(line.id), line.id !== 'core');
  }
  assert.equal(lessonPlace('rh1-05')?.line, 'core');
  assert.equal(lessonPlace('piano-1')?.line, 'piano');
});

test('music glossary covers core terms with valid playable demos, search, and lesson auto-detection', () => {
  assert.ok(glossaryTerms.length >= 45);
  const seen = new Set<string>();
  for (const item of glossaryTerms) {
    assert.ok(!seen.has(item.id), `duplicate glossary id ${item.id}`);
    seen.add(item.id);
    assert.ok(item.plain.length >= 10, item.id);
    assert.ok(item.example.length >= 8, item.id);
    assert.equal(findGlossaryTerm(item.id)?.term, item.term);
    if (item.demo) {
      const events = parseSequence(item.demo.seq);
      assert.ok(events.length >= 2, `demo seq for ${item.id}`);
    }
  }
  assert.ok(searchGlossary('切分音').some(t => t.id === 'syncopation'));
  assert.ok(searchGlossary('F和弦').some(t => t.id === 'barre-chord'));
  assert.ok(searchGlossary('', 'rhythm').every(t => t.category === 'rhythm'));

  const detected = detectLessonTerms('本课学习附点二分音符与延音线，注意 4/4 拍号和小节线。');
  assert.ok(detected.some(t => t.id === 'dotted-note'));
  assert.ok(detected.some(t => t.id === 'tie'));

  // Ctrl+K unified search surfaces glossary hits directly
  const hits = unifiedSearch('附点', 18);
  assert.ok(hits.some(h => h.kind === 'glossary' && h.path === '/glossary/dotted-note'));

  // All composer motif templates build balanced, parseable jianpu scores
  for (const tpl of composerTemplates) {
    const built = buildComposerScore(tpl.draft);
    const parsed = parseJianpu(built.score);
    assert.ok(parsed.tokens.length >= 1, tpl.id);
  }
});

test('annotateGlossaryTerms highlights first occurrence only and preserves exact text', () => {
  const sample = '这节课先认识附点音符和延音线，再复习一次附点音符，看看五度圈和切分音。';
  const segments = annotateGlossaryTerms(sample, new Set());
  assert.equal(segments.map(s => s.text).join(''), sample);
  const terms = segments.filter(s => s.kind === 'term');
  // 附点音符 appears twice in sample but must only be highlighted once.
  assert.equal(terms.filter(t => t.term.id === 'dotted-note').length, 1);
  assert.ok(terms.some(t => t.term.id === 'tie'));
  assert.ok(terms.some(t => t.term.id === 'circle-of-fifths'));
  assert.ok(terms.some(t => t.term.id === 'syncopation'));
});

test('pure-TS WAV exporter produces valid RIFF/WAVE PCM16 binaries with non-silent audio', () => {
  const events = parseSequence('C4:1 E4:1 G4:1 C5:2');
  for (const voice of ['piano', 'guitar', 'wind', 'kalimba'] as const) {
    const samples = renderEventsToSamples(events, 120, voice, 8000);
    assert.ok(samples.length > 8000, `${voice}: duration`);
    let energy = 0;
    for (let i = 0; i < samples.length; i++) {
      assert.ok(Number.isFinite(samples[i]) && samples[i] >= -1 && samples[i] <= 1, `${voice}: sample bounds`);
      energy += samples[i] * samples[i];
    }
    assert.ok(energy > 1, `${voice}: non-silent audio`);
    const wav = renderEventsToWav(events, 120, voice, 8000);
    assert.equal(wav.length, 44 + samples.length * 2);
    assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
    assert.equal(String.fromCharCode(...wav.slice(8, 12)), 'WAVE');
    assert.equal(String.fromCharCode(...wav.slice(12, 16)), 'fmt ');
    assert.equal(String.fromCharCode(...wav.slice(36, 40)), 'data');
  }
  const tiny = encodeWavPcm16(new Float32Array([0, 0.5, -0.5, 1, -1]), 22050);
  assert.equal(tiny.length, 54);
  assert.ok(repertoirePieces.length >= 20);
});

test('staff-layout computes publication-style eighth and sixteenth note beams cleanly', () => {
  const score = parseJianpu('1=C 4/4 | 1_ 2_ 3_ 4_ 5__ 6__ 5__ 4__ 3. 2__ 1_ ||');
  const layout = layoutStaff(score);
  const bar = layout.systems[0].bars[0];
  assert.ok(bar.upperBeams.length >= 3, `expected >= 3 beam groups, got ${bar.upperBeams.length}`);
  // Every beamed note must have a finite aligned stemEndY and primary beam segment.
  for (const group of bar.upperBeams) {
    assert.ok(group.indices.length >= 2);
    assert.ok(group.segments.some(seg => seg.level === 1));
    for (const idx of group.indices) {
      assert.equal(bar.upper[idx].beamed, true);
      assert.ok(Number.isFinite(bar.upper[idx].stemEndY));
    }
  }
  // 16th-note run must emit at least one secondary (level 2) beam segment.
  assert.ok(bar.upperBeams.some(g => g.segments.some(seg => seg.level === 2)));

  // Triplet beams all 3 notes together.
  const tripletLayout = layoutStaff(parseJianpu('1=C 4/4 | {1_ 2_ 3_} 4 5 6 ||'));
  assert.equal(tripletLayout.systems[0].bars[0].upperBeams.length, 1);
  assert.equal(tripletLayout.systems[0].bars[0].upperBeams[0].indices.length, 3);
});

test('matchesTargetTransposed supports C, B-flat, G, and F instruments across octaves', () => {
  // B-flat hulusi playing written C4 sounds Bb3 (233.08 Hz) -> transposeSemitones = -2.
  const bb3 = nearestNote(233.08);
  assert.equal(matchesTargetTransposed(bb3, 'C4', { transposeSemitones: -2, anyOctave: true }), true);
  assert.equal(matchesTargetTransposed(bb3, 'C4', { transposeSemitones: -2, anyOctave: false }), true);
  assert.equal(matchesTargetTransposed(bb3, 'C4', { transposeSemitones: 0, anyOctave: true }), false);

  // G hulusi playing written C4 sounds G3 (196 Hz) -> transposeSemitones = -5.
  const g4 = nearestNote(392.0);
  assert.equal(matchesTargetTransposed(g4, 'C4', { transposeSemitones: -5, anyOctave: true }), true);
  assert.equal(matchesTargetTransposed(g4, 'C4', { transposeSemitones: -5, anyOctave: false }), false);

  // Out-of-tune reading (> tolerance cents) is rejected.
  assert.equal(
    matchesTargetTransposed({ note: 'C4', midi: 60, cents: 45 }, 'C4', { tolerance: 35, transposeSemitones: 0 }),
    false,
  );
});

test('29-key QWERTY electronic keyboard map covers 2+ octaves with unique keys and auto octave picking', () => {
  const keys = buildQwertyKeyboard(3);
  assert.equal(keys.length, 29);
  assert.equal(new Set(keys.map(k => k.key)).size, 29);
  assert.equal(lookupQwertyKey('z', 3)?.note, 'C3');
  assert.equal(lookupQwertyKey('q', 3)?.note, 'C4');
  assert.equal(lookupQwertyKey('2', 3)?.note, 'C#4');
  assert.equal(lookupQwertyKey('t', 3)?.note, 'G4');
  assert.equal(lookupQwertyKey('p', 3)?.note, 'E5');
  assert.equal(keycapForMidi(60, 3), 'Q');
  assert.equal(keycapForMidi(67, 3), 'T');
  assert.equal(keycapForMidi(48, 3), 'Z');
  // Shifting base octave to 2 starts at C2.
  assert.equal(lookupQwertyKey('z', 2)?.note, 'C2');
  assert.equal(pickBestBaseOctave([60, 62, 64, 67, 72]), 3);
  assert.equal(pickBestBaseOctave([72, 74, 76, 84]), 4);
});
