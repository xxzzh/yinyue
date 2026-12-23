import test from 'node:test';
import assert from 'node:assert/strict';
import { buildComposerScore, composerTemplates } from '../src/composer-model.ts';
import { findLesson } from '../src/data.ts';
import { isGradedInstrument } from '../src/curriculum.ts';
import { recommendInstruments } from '../src/instrument-wizard.ts';
import {
  barBeats,
  jianpuEvents,
  jianpuToMusicXml,
  measureBeats,
  measures,
  parseJianpu,
  parseSequence,
} from '../src/jianpu.ts';
import { repertoirePieces } from '../src/repertoire.ts';
import { parseTab, tabBars, tabEvents } from '../src/tab.ts';

test('A–B bar slicing selects exact bars for jianpu and tablature looping', () => {
  const score = parseJianpu("1=C 4/4 | 1 2 3 4 | 5 6 7 1' | 2' 1' 7 6 ||");
  const full = jianpuEvents(score);
  const bar2 = jianpuEvents(score, [2, 2]);
  assert.equal(full.length, 12);
  assert.equal(bar2.length, 4);
  assert.deepEqual(
    bar2.map(e => e.notes[0]),
    ['G4', 'A4', 'B4', 'C5'],
  );

  const tab = parseTab('4/4 5/3 5/3 3/0 3/0 | 3/2 3/2 3/0:2 | 4/3 4/3 4/2 4/2 ||');
  const tabBar2 = tabEvents(tab, [2, 2]);
  assert.equal(tabBar2.length, 3);
  assert.equal(
    tabBar2.reduce((sum, e) => sum + e.beats, 0),
    4,
  );
});

test('every starter repertoire piece has balanced bars and valid MusicXML or tablature', () => {
  assert.ok(repertoirePieces.length >= 6);
  for (const piece of repertoirePieces) {
    if (piece.kind === 'jianpu') {
      const ex = piece.jianpu!;
      const score = parseJianpu(ex.score);
      const expected = barBeats(score);
      const upperBars = measures(score);
      assert.ok(upperBars.length >= 8, piece.id);
      for (const bar of upperBars) assert.equal(measureBeats(bar), expected, piece.id);
      const left = ex.left ? parseJianpu(`1=${score.key} ${score.beats}/${score.beatType} ${ex.left}`) : undefined;
      if (left) {
        const lowerBars = measures(left);
        assert.equal(lowerBars.length, upperBars.length, piece.id);
        for (const bar of lowerBars) assert.equal(measureBeats(bar), expected, `${piece.id} left`);
      }
      const xml = jianpuToMusicXml(score, ex.title, { left, marks: ex.marks });
      assert.ok(xml.includes('<score-partwise'), piece.id);
    } else {
      const tab = parseTab(piece.tab!.score);
      const bars = tabBars(tab);
      assert.ok(bars.length >= 8, piece.id);
      for (const beats of bars) assert.equal(beats, (tab.beats * 4) / tab.beatType, piece.id);
    }
  }
});

test('30-second beginner wizard recommends three distinct graded instruments with playable previews', () => {
  const noises = ['quiet', 'moderate', 'any'] as const;
  const goals = ['accompany', 'melody', 'rhythm', 'explore'] as const;
  const setups = ['zero', 'portable', 'home'] as const;
  for (const noise of noises) {
    for (const goal of goals) {
      for (const setup of setups) {
        const picks = recommendInstruments({ noise, goal, setup }, 3);
        assert.equal(picks.length, 3);
        assert.equal(new Set(picks.map(p => p.id)).size, 3);
        for (const pick of picks) {
          assert.equal(isGradedInstrument(pick.id), true, pick.id);
          assert.ok(findLesson(pick.firstLessonId), pick.firstLessonId);
          assert.ok(parseSequence(pick.previewSeq).length > 0, pick.id);
          assert.ok(pick.reasons.length >= 1, pick.id);
        }
      }
    }
  }
  // Zero-equipment preference should surface voice or drums or piano at the top.
  const zeroPicks = recommendInstruments({ noise: 'quiet', goal: 'explore', setup: 'zero' }, 3);
  assert.ok(zeroPicks.some(p => p.id === 'voice'));
});

test('composer model aligns incomplete bars and exports valid MusicXML with optional bass', () => {
  for (const tpl of composerTemplates) {
    const built = buildComposerScore(tpl.draft);
    const score = parseJianpu(built.score);
    const expected = barBeats(score);
    for (const bar of measures(score)) assert.equal(measureBeats(bar), expected, tpl.id);
    const left = built.left ? parseJianpu(built.left) : undefined;
    const xml = jianpuToMusicXml(score, tpl.draft.title, { left });
    assert.ok(xml.includes('<score-partwise'), tpl.id);
  }
  // Partial bar with an eighth note pads cleanly to 4 beats.
  const partial = buildComposerScore({
    title: '草稿',
    key: 'C',
    meter: 4,
    tempo: 80,
    instrument: 'piano',
    notes: [
      { degree: '1', accidental: '', octave: 0, beats: 1.5 },
      { degree: '2', accidental: '', octave: 0, beats: 1 },
    ],
    bass: ['1,'],
  });
  const parsed = parseJianpu(partial.score);
  assert.equal(measureBeats(measures(parsed)[0]), 4);
  assert.ok(jianpuToMusicXml(parsed, '草稿', { left: parseJianpu(partial.left!) }).includes('<score-partwise'));
});
