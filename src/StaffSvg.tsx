import { useMemo, useState } from 'react';
import { playNote } from './audio';
import type { Voice } from './audio';
import type { Jianpu } from './jianpu';
import { keySignatureGlyphs, layoutStaff, LINE_GAP, STAFF_HEIGHT } from './staff-layout';
import type { ClefKind, StaffBeamGroup, StaffEventItem } from './staff-layout';

const solfegeNames = ['', 'do', 're', 'mi', 'fa', 'sol', 'la', 'si'];
const prettyPitch = (pitch: string) => pitch.replace('#', '♯').replace(/(?<=[A-G])b/, '♭');

function ClefGlyph({ clef }: { clef: ClefKind }) {
  if (clef === 'bass') {
    return (
      <g className="staff-clef" aria-hidden="true">
        <path
          d="M 10 11 C 10 5, 22 4, 22 14 C 22 23, 14 29, 7 34"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="11" cy="11" r="2.6" fill="currentColor" />
        <circle cx="26.5" cy="7" r="1.7" fill="currentColor" />
        <circle cx="26.5" cy="15" r="1.7" fill="currentColor" />
      </g>
    );
  }
  if (clef === 'alto') {
    return (
      <g className="staff-clef" aria-hidden="true">
        <line x1="9" y1="2" x2="9" y2="38" stroke="currentColor" strokeWidth="2.6" />
        <line x1="13.5" y1="2" x2="13.5" y2="38" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M 15 20 C 19 16, 24 14, 24 9 C 24 4, 19 2, 16 4 M 15 20 C 19 24, 24 26, 24 31 C 24 36, 19 38, 16 36"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </g>
    );
  }
  // Crisp vector Treble (G) clef centered on the G4 line (y = 30).
  return (
    <g className="staff-clef" aria-hidden="true">
      <path
        d="M 18 35 C 12 35, 9 30, 11 25 C 13 20, 21 20, 22 27 C 23 32, 17 36, 12 34 C 7 31, 8 22, 15 15 C 20 10, 21 3, 18 -3 C 15 -7, 13 -2, 14 6 L 17 42 C 17.5 47, 13 49, 10.5 46"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10.5" cy="46" r="1.8" fill="currentColor" />
    </g>
  );
}

function RestGlyph({ item }: { item: StaffEventItem }) {
  if (item.head === 'whole') {
    return <rect x={item.x - 5} y={10} width={10} height={4.5} fill="currentColor" />;
  }
  if (item.head === 'half') {
    return <rect x={item.x - 5} y={15.5} width={10} height={4.5} fill="currentColor" />;
  }
  if (item.flags === 0) {
    return (
      <path
        d={`M ${item.x - 2} 11 L ${item.x + 3} 17 L ${item.x - 2} 23 C ${item.x + 2} 25, ${item.x + 1} 29, ${item.x - 2} 31`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  }
  return (
    <g>
      <circle cx={item.x - 2} cy={17} r={2} fill="currentColor" />
      <path
        d={`M ${item.x - 1} 17 Q ${item.x + 3} 17 ${item.x + 2} 15 L ${item.x - 2} 28`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {item.flags === 2 && (
        <>
          <circle cx={item.x - 3} cy={22} r={1.8} fill="currentColor" />
          <path
            d={`M ${item.x - 2} 22 Q ${item.x + 2} 22 ${item.x + 1} 20`}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </>
      )}
    </g>
  );
}

function NoteGlyph({
  item,
  nextItem,
  active,
  selected,
  interactive,
  onSelect,
  onHover,
}: {
  item: StaffEventItem;
  nextItem?: StaffEventItem;
  active: boolean;
  selected: boolean;
  interactive: boolean;
  onSelect: (item: StaffEventItem) => void;
  onHover: (item: StaffEventItem | null) => void;
}) {
  if (item.kind === 'rest') {
    return (
      <g
        className={`staff-rest${active ? ' active' : ''}${selected ? ' selected' : ''}`}
        onClick={interactive ? () => onSelect(item) : undefined}
        onMouseEnter={() => onHover(item)}
        onMouseLeave={() => onHover(null)}
      >
        <rect x={item.x - 9} y={6} width={18} height={28} fill="transparent" />
        <RestGlyph item={item} />
        {item.dot && <circle cx={item.x + 8} cy={17} r={1.6} fill="currentColor" />}
      </g>
    );
  }
  const stemX = item.stemDir === -1 ? item.x + 4.8 : item.x - 4.8;
  const stemEndY = item.stemEndY ?? item.y + item.stemDir * 27;
  const tieDir = item.stemDir === -1 ? 1 : -1;
  return (
    <g
      className={`staff-note${active ? ' active' : ''}${selected ? ' selected' : ''}${interactive ? ' clickable' : ''}`}
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-label={item.pitch ? `${prettyPitch(item.pitch)}，简谱 ${item.degree}` : undefined}
      onClick={interactive ? () => onSelect(item) : undefined}
      onKeyDown={
        interactive
          ? event => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(item);
              }
            }
          : undefined
      }
      onMouseEnter={() => onHover(item)}
      onMouseLeave={() => onHover(null)}
    >
      <rect x={item.x - 11} y={item.y - 12} width={22} height={24} fill="transparent" />
      {item.ledgers.map(ly => (
        <line key={ly} x1={item.x - 9} y1={ly} x2={item.x + 9} y2={ly} className="staff-ledger" />
      ))}
      {item.accidental && (
        <text x={item.x - 12} y={item.y + 4} className="staff-accidental">
          {item.accidental}
        </text>
      )}
      {(active || selected) && <circle cx={item.x} cy={item.y} r={9.5} className="staff-note-halo" />}
      <ellipse
        cx={item.x}
        cy={item.y}
        rx={5.3}
        ry={3.8}
        transform={`rotate(-18 ${item.x} ${item.y})`}
        className={item.head === 'filled' ? 'staff-head filled' : 'staff-head hollow'}
      />
      {item.dot && <circle cx={item.x + 9} cy={item.y % 10 === 0 ? item.y - 3 : item.y} r={1.7} fill="currentColor" />}
      {item.head !== 'whole' && (
        <>
          <line x1={stemX} y1={item.y} x2={stemX} y2={stemEndY} className="staff-stem" />
          {!item.beamed && item.flags >= 1 && (
            <path
              d={
                item.stemDir === -1
                  ? `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY + 3}, ${stemX + 9} ${stemEndY + 11}, ${stemX + 3} ${stemEndY + 15}`
                  : `M ${stemX} ${stemEndY} C ${stemX + 8} ${stemEndY - 3}, ${stemX + 9} ${stemEndY - 11}, ${stemX + 3} ${stemEndY - 15}`
              }
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          )}
          {!item.beamed && item.flags === 2 && (
            <path
              d={
                item.stemDir === -1
                  ? `M ${stemX} ${stemEndY + 6} C ${stemX + 8} ${stemEndY + 9}, ${stemX + 9} ${stemEndY + 17}, ${stemX + 3} ${stemEndY + 21}`
                  : `M ${stemX} ${stemEndY - 6} C ${stemX + 8} ${stemEndY - 9}, ${stemX + 9} ${stemEndY - 17}, ${stemX + 3} ${stemEndY - 21}`
              }
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          )}
        </>
      )}
      {item.tie && nextItem && nextItem.kind === 'note' && (
        <path
          d={`M ${item.x + 4} ${item.y + tieDir * 5} Q ${(item.x + nextItem.x) / 2} ${item.y + tieDir * 14} ${nextItem.x - 4} ${nextItem.y + tieDir * 5}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.35"
        />
      )}
    </g>
  );
}

function BeamLines({ beams }: { beams: StaffBeamGroup[] }) {
  if (!beams.length) return null;
  return (
    <g className="staff-beams" aria-hidden="true">
      {beams.map((group, gi) =>
        group.segments.map((seg, si) => (
          <line
            key={`${gi}-${si}`}
            x1={seg.x1}
            y1={seg.y1}
            x2={seg.x2}
            y2={seg.y2}
            className="staff-beam"
            stroke="currentColor"
            strokeWidth={seg.level === 1 ? 3.3 : 2.5}
            strokeLinecap="butt"
          />
        )),
      )}
    </g>
  );
}

function TupletBrackets({ items }: { items: StaffEventItem[] }) {
  const brackets: { startX: number; endX: number; y: number; key: number }[] = [];
  let startItem: StaffEventItem | null = null;
  let minY = 40;
  for (const item of items) {
    if (item.tuplet === 'start') {
      startItem = item;
      minY = item.y;
    } else if (startItem) {
      minY = Math.min(minY, item.y);
      if (item.tuplet === 'stop') {
        brackets.push({
          startX: startItem.x - 4,
          endX: item.x + 4,
          y: Math.min(-6, minY - 18),
          key: startItem.tokenIndex,
        });
        startItem = null;
      }
    }
  }
  return (
    <>
      {brackets.map(b => {
        const mid = (b.startX + b.endX) / 2;
        return (
          <g key={b.key} className="staff-tuplet" aria-hidden="true">
            <path
              d={`M ${b.startX} ${b.y + 4} L ${b.startX} ${b.y} L ${mid - 7} ${b.y} M ${mid + 7} ${b.y} L ${b.endX} ${b.y} L ${b.endX} ${b.y + 4}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.1"
            />
            <text x={mid} y={b.y + 3.5} textAnchor="middle" fontSize="9.5" fill="currentColor">
              3
            </text>
          </g>
        );
      })}
    </>
  );
}

export function StaffSvg({
  score,
  left,
  clef = 'treble',
  marks,
  activeRight = -1,
  activeLeft = -1,
  loopRange,
  selectedOrdinal,
  instrument = 'piano',
  playOctave = 0,
  label = '五线谱',
  onSelectNote,
}: {
  score: Jianpu;
  left?: Jianpu;
  clef?: ClefKind;
  marks?: { bar: number; label: string }[];
  activeRight?: number;
  activeLeft?: number;
  loopRange?: [number, number];
  selectedOrdinal?: number;
  instrument?: Voice;
  playOctave?: number;
  label?: string;
  onSelectNote?: (ordinal: number, item: StaffEventItem) => void;
}) {
  const [hovered, setHovered] = useState<StaffEventItem | null>(null);
  const layout = useMemo(() => layoutStaff(score, { clef, left, marks }), [score, clef, left, marks]);

  function handleSelect(item: StaffEventItem, isUpper: boolean) {
    if (item.kind === 'note' && item.pitch) {
      const pitch =
        playOctave !== 0 ? item.pitch.replace(/(-?\d)$/, oct => String(Number(oct) + playOctave)) : item.pitch;
      void playNote(pitch, instrument).catch(() => undefined);
    }
    if (isUpper && onSelectNote) onSelectNote(item.noteOrdinal, item);
  }

  return (
    <div className="staff-svg-wrap">
      <svg className="staff-svg" viewBox={`0 0 ${layout.width} ${layout.height}`} role="img" aria-label={label}>
        {layout.systems.map(sys => {
          const upperSig = keySignatureGlyphs(sys.key, sys.clef);
          const lowerSig = sys.grand ? keySignatureGlyphs(sys.key, 'bass') : [];
          const lowerOffset = STAFF_HEIGHT + layout.staffGap;
          const totalStaffBottom = sys.grand ? lowerOffset + STAFF_HEIGHT : STAFF_HEIGHT;
          return (
            <g key={sys.index} transform={`translate(0, ${sys.y})`}>
              {/* Optional A–B loop shading */}
              {loopRange &&
                sys.bars.map(bar =>
                  bar.barNumber >= loopRange[0] && bar.barNumber <= loopRange[1] ? (
                    <rect
                      key={`loop-${bar.barNumber}`}
                      x={bar.x}
                      y={-10}
                      width={bar.width}
                      height={totalStaffBottom + 20}
                      rx={5}
                      className="staff-loop-band"
                    />
                  ) : null,
                )}

              {/* Grand staff left bracket */}
              {sys.grand && (
                <path
                  d={`M 4 0 L 4 ${totalStaffBottom} M 4 0 Q -2 ${totalStaffBottom / 2} 4 ${totalStaffBottom}`}
                  fill="none"
                  stroke="#53684c"
                  strokeWidth="2"
                />
              )}

              {/* Upper 5 staff lines */}
              {[0, 1, 2, 3, 4].map(line => (
                <line
                  key={`u-${line}`}
                  x1={4}
                  y1={line * LINE_GAP}
                  x2={sys.width}
                  y2={line * LINE_GAP}
                  className="staff-line"
                />
              ))}

              {/* Lower 5 staff lines (grand staff) */}
              {sys.grand &&
                [0, 1, 2, 3, 4].map(line => (
                  <line
                    key={`l-${line}`}
                    x1={4}
                    y1={lowerOffset + line * LINE_GAP}
                    x2={sys.width}
                    y2={lowerOffset + line * LINE_GAP}
                    className="staff-line"
                  />
                ))}

              {/* Clefs */}
              <ClefGlyph clef={sys.clef} />
              {sys.grand && (
                <g transform={`translate(0, ${lowerOffset})`}>
                  <ClefGlyph clef="bass" />
                </g>
              )}

              {/* Key signature */}
              {upperSig.map((glyph, i) => (
                <text key={`ks-u-${i}`} x={32 + i * 9} y={glyph.y + 4.5} className="staff-key-sig">
                  {glyph.symbol}
                </text>
              ))}
              {sys.grand &&
                lowerSig.map((glyph, i) => (
                  <text key={`ks-l-${i}`} x={32 + i * 9} y={lowerOffset + glyph.y + 4.5} className="staff-key-sig">
                    {glyph.symbol}
                  </text>
                ))}

              {/* Time signature on system 0 */}
              {sys.index === 0 && (
                <>
                  <g className="staff-time-sig" transform={`translate(${34 + upperSig.length * 9 + 6}, 0)`}>
                    <text x="0" y="16" textAnchor="middle">
                      {sys.beats}
                    </text>
                    <text x="0" y="36" textAnchor="middle">
                      {sys.beatType}
                    </text>
                  </g>
                  {sys.grand && (
                    <g
                      className="staff-time-sig"
                      transform={`translate(${34 + lowerSig.length * 9 + 6}, ${lowerOffset})`}
                    >
                      <text x="0" y="16" textAnchor="middle">
                        {sys.beats}
                      </text>
                      <text x="0" y="36" textAnchor="middle">
                        {sys.beatType}
                      </text>
                    </g>
                  )}
                </>
              )}

              {/* Bars, barlines, rehearsal marks, and notes */}
              {sys.bars.map(bar => {
                const barEnd = bar.x + bar.width;
                return (
                  <g key={bar.barNumber}>
                    {bar.mark && (
                      <g className="staff-mark" transform={`translate(${bar.x + 4}, -16)`}>
                        <rect x="0" y="-11" width={Math.max(18, bar.mark.length * 10 + 10)} height="15" rx="3" />
                        <text x={Math.max(18, bar.mark.length * 10 + 10) / 2} y="0" textAnchor="middle">
                          {bar.mark}
                        </text>
                      </g>
                    )}
                    {bar.leftRepeat && (
                      <g className="staff-barline">
                        <line x1={bar.x + 2} y1={0} x2={bar.x + 2} y2={totalStaffBottom} strokeWidth="3" />
                        <line x1={bar.x + 6.5} y1={0} x2={bar.x + 6.5} y2={totalStaffBottom} strokeWidth="1" />
                        <circle cx={bar.x + 10.5} cy={15} r={1.6} fill="currentColor" />
                        <circle cx={bar.x + 10.5} cy={25} r={1.6} fill="currentColor" />
                      </g>
                    )}
                    <TupletBrackets items={bar.upper} />
                    <BeamLines beams={bar.upperBeams} />
                    {bar.upper.map((item, idx) => (
                      <NoteGlyph
                        key={`u-${item.tokenIndex}`}
                        item={item}
                        nextItem={bar.upper[idx + 1]}
                        active={activeRight === item.tokenIndex}
                        selected={selectedOrdinal === item.noteOrdinal}
                        interactive
                        onSelect={clicked => handleSelect(clicked, true)}
                        onHover={setHovered}
                      />
                    ))}
                    {bar.lower && (
                      <g transform={`translate(0, ${lowerOffset})`}>
                        <TupletBrackets items={bar.lower} />
                        {bar.lowerBeams && <BeamLines beams={bar.lowerBeams} />}
                        {bar.lower.map((item, idx) => (
                          <NoteGlyph
                            key={`l-${item.tokenIndex}`}
                            item={item}
                            nextItem={bar.lower![idx + 1]}
                            active={activeLeft === item.tokenIndex}
                            selected={false}
                            interactive
                            onSelect={clicked => handleSelect(clicked, false)}
                            onHover={setHovered}
                          />
                        ))}
                      </g>
                    )}
                    {/* Right barline */}
                    {bar.rightBar === 'final' ? (
                      <g className="staff-barline">
                        <line x1={barEnd - 5} y1={0} x2={barEnd - 5} y2={totalStaffBottom} strokeWidth="1" />
                        <line x1={barEnd - 1} y1={0} x2={barEnd - 1} y2={totalStaffBottom} strokeWidth="3" />
                      </g>
                    ) : bar.rightBar === 'repeat-end' ? (
                      <g className="staff-barline">
                        <circle cx={barEnd - 10} cy={15} r={1.6} fill="currentColor" />
                        <circle cx={barEnd - 10} cy={25} r={1.6} fill="currentColor" />
                        <line x1={barEnd - 5.5} y1={0} x2={barEnd - 5.5} y2={totalStaffBottom} strokeWidth="1" />
                        <line x1={barEnd - 1.5} y1={0} x2={barEnd - 1.5} y2={totalStaffBottom} strokeWidth="3" />
                      </g>
                    ) : (
                      <line
                        x1={barEnd}
                        y1={0}
                        x2={barEnd}
                        y2={totalStaffBottom}
                        className="staff-barline"
                        strokeWidth="1.1"
                      />
                    )}
                  </g>
                );
              })}
            </g>
          );
        })}
      </svg>
      <div className="staff-tooltip-bar" aria-live="polite">
        {hovered ? (
          hovered.kind === 'note' && hovered.pitch ? (
            <span>
              当前指向：<strong>{prettyPitch(hovered.pitch)}</strong> · 简谱 <strong>{hovered.degree}</strong>（
              {solfegeNames[hovered.degree]}）· 点击即可试听
            </span>
          ) : (
            <span>休止符（占 {hovered.beats} 拍）</span>
          )
        ) : (
          <span>悬停或点击五线谱上任意音符，可听音高并对照唱名</span>
        )}
      </div>
    </div>
  );
}
