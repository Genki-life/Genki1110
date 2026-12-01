import React, { useMemo } from 'react';
import { type CycleRhythmModel } from '../utils/cycleRhythmModel';

export interface CycleRhythmCardProps {
  model: CycleRhythmModel;
  onAdjustPace?: () => void;
  variant?: 'standalone' | 'plan-inline';
  isGoalConfirmedCompleted?: boolean;
}

function formatBandCount(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

export const CycleRhythmCard: React.FC<CycleRhythmCardProps> = ({
  model,
  onAdjustPace,
  variant = 'standalone',
  isGoalConfirmedCompleted = false,
}) => {
  const isPlanInline = variant === 'plan-inline';
  const T = model.cycleLengthDays;
  const E = model.elapsedDays;
  const R = model.daysRemaining;
  const N = model.completedSessions;

  const dayKickerText = useMemo(() => {
    if (!model.hasCycle || T === null || E === null) {
      return 'Cycle rhythm';
    }
    if (model.isPaused) {
      return `Day ${E} of ${T} · Paused`;
    }
    if (isGoalConfirmedCompleted) {
      return `Day ${E} of ${T} · Completed`;
    }
    if (model.isCycleEnded) {
      return `Day ${E} of ${T} · Cycle ended`;
    }
    return `Day ${E} of ${T}`;
  }, [model.hasCycle, model.isPaused, model.isCycleEnded, isGoalConfirmedCompleted, T, E]);

  const primaryHeadline = useMemo(() => {
    if (!model.hasCycle || !model.isCoverageComplete || model.sessionsPerWeekDisplay === null) {
      return '—';
    }
    return `${model.sessionsPerWeekDisplay} sessions/week`;
  }, [model.hasCycle, model.isCoverageComplete, model.sessionsPerWeekDisplay]);

  const secondaryLine = useMemo(() => {
    if (!model.hasCycle) {
      return 'Set a cycle length in your goal to track your rhythm.';
    }
    if (!model.isCoverageComplete) {
      return 'Cycle records incomplete — missing data cannot be estimated.';
    }
    if (model.isPaused) {
      return N !== null
        ? `${N} completed so far · Estimate hidden while paused`
        : 'Paused · Estimate hidden';
    }
    if (model.isCycleEnded) {
      return N !== null
        ? `${N} completed total across this cycle`
        : 'Cycle ended';
    }
    if (model.showProjection && model.projectedEnd !== null) {
      return `${model.projectedEnd} projected by the end`;
    }
    if (N === 0) {
      return '0 completed so far · Projection starts after your first session';
    }
    if (E !== null && E < 7) {
      return `${N ?? 0} completed so far · Projection opens on Day 7`;
    }
    return `${N ?? 0} completed so far`;
  }, [model, N, E]);

  const refBandSummaryAtCurrent = useMemo(() => {
    if (model.refLowAtCurrent === null || model.refHighAtCurrent === null || E === null) {
      return null;
    }
    return `Day ${E} reference band: ${formatBandCount(model.refLowAtCurrent)}–${formatBandCount(
      model.refHighAtCurrent
    )} sessions`;
  }, [model.refLowAtCurrent, model.refHighAtCurrent, E]);

  // SVG Geometry (designed cleanly for 375px & 393px with zero overlapping labels)
  const chart = useMemo(() => {
    if (!model.hasCycle || T === null || T <= 0 || E === null) return null;

    const svgW = 320;
    const svgH = isPlanInline ? 163 : 192;
    const padL = isPlanInline ? 24 : 28;
    const padR = isPlanInline ? 304 : 294;
    const padT = isPlanInline ? 16 : 22;
    const padB = isPlanInline ? 140 : 154;
    const plotW = padR - padL;
    const plotH = padB - padT;

    const bandMaxAtEnd = (5 * T) / 7;
    const rawYMax = Math.max(
      bandMaxAtEnd,
      model.projectedEnd ?? 0,
      N ?? 0,
      model.targetSessions ?? 0,
      6
    );
    // Give ~15% vertical headroom above highest point and snap to even integer
    const yMax = Math.max(8, Math.ceil((rawYMax * 1.16) / 2) * 2);

    const xForDay = (d: number) => {
      if (T <= 1) return padL + plotW;
      const clamped = Math.max(0, Math.min(T, d));
      return padL + (clamped / T) * plotW;
    };

    const yForVal = (v: number) => {
      const clamped = Math.max(0, Math.min(yMax, v));
      return padB - (clamped / yMax) * plotH;
    };

    // Horizontal & vertical light grid ticks
    const yTicksCount = 4;
    const yGridLines = Array.from({ length: yTicksCount + 1 }, (_, i) => {
      const val = (yMax * i) / yTicksCount;
      return {
        y: yForVal(val),
        label: String(Math.round(val)),
      };
    });

    const xTickDays = Array.from(new Set([0, Math.round(T / 4), Math.round(T / 2), Math.round((T * 3) / 4), T]));

    // Reference band polygon: 3d/7 .. 5d/7 for d = 0..T
    const bandUpperStart = { x: xForDay(0), y: yForVal(0) };
    const bandUpperEnd = { x: xForDay(T), y: yForVal((5 * T) / 7) };
    const bandLowerEnd = { x: xForDay(T), y: yForVal((3 * T) / 7) };
    const bandLowerStart = { x: xForDay(0), y: yForVal(0) };
    const bandPointsAttr = [
      `${bandUpperStart.x.toFixed(1)},${bandUpperStart.y.toFixed(1)}`,
      `${bandUpperEnd.x.toFixed(1)},${bandUpperEnd.y.toFixed(1)}`,
      `${bandLowerEnd.x.toFixed(1)},${bandLowerEnd.y.toFixed(1)}`,
      `${bandLowerStart.x.toFixed(1)},${bandLowerStart.y.toFixed(1)}`,
    ].join(' ');

    // Solid line path up to current point (E, N)
    let solidPathD = '';
    const currX = xForDay(E);
    const currY = N !== null ? yForVal(N) : null;

    if (model.isCoverageComplete && N !== null && E > 0) {
      if (model.hasDailyRecords && model.dailyPoints.length > 0) {
        // Staircase step-after path starting from Day 0 -> Day 1..E
        const segments: string[] = [`M ${xForDay(0).toFixed(1)} ${yForVal(0).toFixed(1)}`];
        let prevY = yForVal(0);
        for (const pt of model.dailyPoints) {
          const px = xForDay(pt.day);
          const py = yForVal(pt.cumulativeCount);
          segments.push(`L ${px.toFixed(1)} ${prevY.toFixed(1)}`);
          if (Math.abs(py - prevY) > 0.1) {
            segments.push(`L ${px.toFixed(1)} ${py.toFixed(1)}`);
            prevY = py;
          }
        }
        solidPathD = segments.join(' ');
      } else {
        // Straight line from start to current point ("Average pace")
        solidPathD = `M ${xForDay(0).toFixed(1)} ${yForVal(0).toFixed(1)} L ${currX.toFixed(1)} ${yForVal(N).toFixed(1)}`;
      }
    }

    // Dashed projection path from (E, N) -> (T, projectedEnd)
    let dashedPathD = '';
    let endProjX = xForDay(T);
    let endProjY = padB;
    if (model.showProjection && model.projectedEnd !== null && currY !== null) {
      endProjX = xForDay(T);
      endProjY = yForVal(model.projectedEnd);
      dashedPathD = `M ${currX.toFixed(1)} ${currY.toFixed(1)} L ${endProjX.toFixed(1)} ${endProjY.toFixed(1)}`;
    }

    // X-axis label positions
    const showMiddleDayLabel = E > 4 && E < T - 4;
    const xDay1X = xForDay(1);
    const xDayCurrX = xForDay(E);
    const xDayEndX = xForDay(T);
    const xAxisLabelY = isPlanInline ? padB + 17 : padB + 18;

    // Label placement for `N completed` without overlapping axis, dashed line, or `projected`
    const isLowWithUpwardProjection = Boolean(
      model.showProjection && currY !== null && currY > padB - 36 && E >= T * 0.3
    );
    const completedLabelAnchor: 'start' | 'end' =
      E > T * 0.72 || isLowWithUpwardProjection ? 'end' : 'start';
    const completedLabelX =
      completedLabelAnchor === 'end'
        ? Math.max(padL + 6, currX - 9)
        : Math.min(padR - 64, currX + 9);
    const completedLabelY =
      currY !== null
        ? isLowWithUpwardProjection
          ? Math.max(padT + 12, currY - 9)
          : currY > padB - 28
          ? currY - 12
          : currY + 17
        : padB - 16;

    // Label placement for `projectedEnd projected` cleanly inside right margin
    const projLabelY = Math.max(padT + 10, Math.min(padB - 10, endProjY - 9));

    // Average pace midpoint coordinates when !hasDailyRecords (lifted clearly above slope)
    const avgMidX = (xForDay(0) + currX) / 2 - 6;
    const avgMidY = currY !== null ? (yForVal(0) + currY) / 2 - 14 : padB - 28;

    return {
      svgW,
      svgH,
      padL,
      padR,
      padT,
      padB,
      yMax,
      yGridLines,
      xTickDays,
      xForDay,
      yForVal,
      bandPointsAttr,
      solidPathD,
      dashedPathD,
      currX,
      currY,
      endProjX,
      endProjY,
      showMiddleDayLabel,
      xDay1X,
      xDayCurrX,
      xDayEndX,
      xAxisLabelY,
      completedLabelAnchor,
      completedLabelX,
      completedLabelY,
      projLabelY,
      avgMidX,
      avgMidY,
    };
  }, [model, T, E, N, isPlanInline]);

  const chartAriaSummary = useMemo(() => {
    const parts: string[] = [];
    parts.push(dayKickerText);
    if (primaryHeadline !== '—') parts.push(primaryHeadline);
    if (N !== null) parts.push(`${N} completed`);
    if (model.showProjection && model.projectedEnd !== null) {
      parts.push(`${model.projectedEnd} projected by the end`);
    }
    if (refBandSummaryAtCurrent) parts.push(refBandSummaryAtCurrent);
    return parts.join('. ');
  }, [dayKickerText, primaryHeadline, N, model.showProjection, model.projectedEnd, refBandSummaryAtCurrent]);

  return (
    <section
      id="goal-cycle-rhythm-card"
      aria-label="Cycle rhythm"
      data-cycle-variant={variant}
      data-cycle-paused={model.isPaused ? 'true' : 'false'}
      data-cycle-ended={model.isCycleEnded ? 'true' : 'false'}
      data-cycle-projection={model.showProjection ? 'visible' : 'hidden'}
      data-cycle-coverage-complete={model.isCoverageComplete ? 'true' : 'false'}
      className={
        isPlanInline
          ? 'mt-[12px] flex flex-col text-[#1C2326]'
          : 'rounded-[24px] bg-white border border-black/[0.06] shadow-[0_6px_24px_-8px_rgba(24,28,36,0.08)] overflow-hidden text-[#1C2326]'
      }
    >
      {/* 1. Pace Summary (standalone only; hidden in compact Plan inline view) */}
      {!isPlanInline && (
        <div className="px-4 pt-4 pb-1 flex flex-col">
          <span
            id="cycle-rhythm-day-kicker"
            className="text-[12.5px] leading-[17px] font-medium text-[#5A6D67] tabular-nums"
          >
            {dayKickerText}
          </span>

          <h3
            id="cycle-rhythm-pace-value"
            className="mt-1 text-[22px] leading-[28px] font-semibold tracking-[-0.02em] text-[#182224] tabular-nums m-0"
          >
            {primaryHeadline}
          </h3>

          <p
            id="cycle-rhythm-projection-text"
            className="mt-0.5 text-[14px] leading-[20px] font-normal text-[#566366] tabular-nums m-0"
          >
            {secondaryLine}
          </p>
        </div>
      )}

      {/* 2. Chart */}
      {chart ? (
        <div
          id="cycle-rhythm-chart-container"
          className={
            isPlanInline
              ? 'rounded-[16px] border border-black/[0.06] bg-white/85 px-3 pt-2.5 pb-2.5 flex flex-col gap-1.5'
              : 'px-3 pt-2 pb-2.5 flex flex-col gap-1.5'
          }
        >
          <div
            className={
              isPlanInline
                ? 'flex items-center justify-start text-[11.5px] leading-[15px] text-[#4E6C5B]'
                : 'flex items-center justify-between px-1.5 text-[11.5px] leading-[15px] text-[#4E6C5B]'
            }
          >
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                aria-hidden="true"
                className="w-2.5 h-2.5 rounded-[3px] bg-[#D4E7D8] border border-[#9EC3A8] shrink-0"
              />
              <span>Reference pace · 3–5 sessions/week</span>
            </span>
          </div>

          <svg
            id="cycle-rhythm-svg"
            viewBox={`0 0 ${chart.svgW} ${chart.svgH}`}
            role="img"
            aria-label={chartAriaSummary}
            className="w-full h-auto block select-none overflow-visible"
          >
            {/* Light Grid */}
            {chart.yGridLines.map((line, idx) => (
              <g key={`yg-${idx}`}>
                <line
                  x1={chart.padL}
                  y1={line.y}
                  x2={chart.padR}
                  y2={line.y}
                  stroke="rgba(20, 42, 46, 0.07)"
                  strokeWidth="1"
                />
                <text
                  x={chart.padL - 5}
                  y={line.y + 3.5}
                  textAnchor="end"
                  fontSize="9.5"
                  fill="#838E91"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {line.label}
                </text>
              </g>
            ))}

            {chart.xTickDays.map((dayTick) => {
              const tx = chart.xForDay(dayTick);
              return (
                <line
                  key={`xg-${dayTick}`}
                  x1={tx}
                  y1={chart.padT}
                  x2={tx}
                  y2={chart.padB}
                  stroke="rgba(20, 42, 46, 0.06)"
                  strokeWidth="1"
                />
              );
            })}

            {/* Light Green Diagonal Reference Band (3d/7 .. 5d/7) */}
            <polygon
              data-cycle-reference-band="true"
              points={chart.bandPointsAttr}
              fill="#DCEBDF"
              fillOpacity="0.82"
            />

            {/* Dashed Cyan Projection Line (only when >= Day 7, N > 0, complete coverage, active & not ended) */}
            {chart.dashedPathD && model.projectedEnd !== null && (
              <g data-cycle-dashed-projection="true">
                <path
                  d={chart.dashedPathD}
                  fill="none"
                  stroke="#1E8B92"
                  strokeWidth="2.2"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
                <circle
                  cx={chart.endProjX}
                  cy={chart.endProjY}
                  r="3.2"
                  fill="#1E8B92"
                />
                <text
                  x={chart.endProjX - 4}
                  y={chart.projLabelY}
                  textAnchor="end"
                  fontSize="11"
                  fontWeight="600"
                  fill="#17787E"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {`${model.projectedEnd} projected`}
                </text>
              </g>
            )}

            {/* Dark Teal Solid Line up to Current Day */}
            {chart.solidPathD && chart.currY !== null && N !== null && (
              <g data-cycle-solid-line="true">
                <path
                  d={chart.solidPathD}
                  fill="none"
                  stroke="#0E5B62"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {!model.hasDailyRecords && E !== null && E >= 3 && (
                  <text
                    x={chart.avgMidX}
                    y={chart.avgMidY}
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight="500"
                    fill="#3E6E72"
                  >
                    Average pace
                  </text>
                )}

                <circle
                  cx={chart.currX}
                  cy={chart.currY}
                  r="7"
                  fill="#23A49C"
                  fillOpacity="0.22"
                />
                <circle
                  cx={chart.currX}
                  cy={chart.currY}
                  r="4"
                  fill="#16928B"
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <text
                  x={chart.completedLabelX}
                  y={chart.completedLabelY}
                  textAnchor={chart.completedLabelAnchor}
                  fontSize="11.5"
                  fontWeight="600"
                  fill="#0E5B62"
                  style={{ fontVariantNumeric: 'tabular-nums' }}
                >
                  {`${N} completed`}
                </text>
              </g>
            )}

            {/* X-axis Labels (Day 1 / Day E / Day T — non-overlapping at 375px) */}
            <text
              x={chart.xDay1X}
              y={chart.xAxisLabelY}
              textAnchor="start"
              fontSize="10.5"
              fontWeight="500"
              fill="#7A8487"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              Day 1
            </text>

            {chart.showMiddleDayLabel && E !== null && (
              <text
                x={chart.xDayCurrX}
                y={chart.xAxisLabelY}
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="600"
                fill="#445256"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {`Day ${E}`}
              </text>
            )}

            {T !== null && T > 1 && (
              <text
                x={chart.xDayEndX}
                y={chart.xAxisLabelY}
                textAnchor="end"
                fontSize="10.5"
                fontWeight="500"
                fill="#7A8487"
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {`Day ${T}`}
              </text>
            )}
          </svg>

          {/* Same-definition accessible & visible text summary (standalone only) */}
          {!isPlanInline && (
            <p
              id="cycle-rhythm-text-summary"
              className="px-1.5 text-[12.5px] leading-[17px] text-[#667174] tabular-nums m-0"
            >
              {model.isCoverageComplete && refBandSummaryAtCurrent
                ? `${dayKickerText} · ${N ?? 0} completed · ${refBandSummaryAtCurrent}`
                : chartAriaSummary}
            </p>
          )}
        </div>
      ) : (
        <div className={isPlanInline ? 'py-3' : 'px-4 py-4'}>
          <p
            id="cycle-rhythm-text-summary"
            className="text-[13px] leading-[19px] text-[#667174] m-0"
          >
            No active cycle window configured yet.
          </p>
        </div>
      )}

      {/* Optional Gentle Adjustment Prompt when Below Reference Band (standalone only) */}
      {!isPlanInline && model.isBelowReferenceBand && onAdjustPace && (
        <div
          id="cycle-rhythm-below-band-suggestion"
          className="mx-4 mb-3 px-3.5 py-2.5 rounded-[14px] bg-[#F4F7F5] border border-[#C8DCD0] flex items-center justify-between gap-3"
        >
          <p className="text-[12.5px] leading-[17px] text-[#3B5246] m-0">
            Below the 3–5 sessions/week reference pace. Want to adjust this cycle gently?
          </p>
          <button
            type="button"
            id="cycle-rhythm-adjust-pace-btn"
            onClick={onAdjustPace}
            className="shrink-0 min-h-[34px] px-3 rounded-[10px] bg-white hover:bg-[#EDF3EF] border border-[#B8D0C2] text-[12.5px] font-semibold text-[#1D5C54] transition-colors cursor-pointer"
          >
            Adjust
          </button>
        </div>
      )}

      {/* 3. Bottom Three Columns with Thin Dividers (standalone only) */}
      {!isPlanInline && (
        <div
          id="cycle-rhythm-bottom-stats"
          className="grid grid-cols-3 divide-x divide-black/[0.08] border-t border-black/[0.06] bg-[#F7F8F8]"
        >
          <div className="px-2 py-3 flex flex-col items-center text-center min-w-0">
            <span className="text-[11.5px] leading-[15px] font-medium text-[#6C7679]">
              Cycle length
            </span>
            <span
              data-cycle-stat="length"
              className="mt-0.5 text-[14px] leading-[19px] font-semibold text-[#1C2326] tabular-nums"
            >
              {T !== null ? `${T} days` : '—'}
            </span>
          </div>

          <div className="px-2 py-3 flex flex-col items-center text-center min-w-0">
            <span className="text-[11.5px] leading-[15px] font-medium text-[#6C7679]">
              Days remaining
            </span>
            <span
              data-cycle-stat="remaining"
              className="mt-0.5 text-[14px] leading-[19px] font-semibold text-[#1C2326] tabular-nums"
            >
              {R !== null ? `${R} days` : '—'}
            </span>
          </div>

          <div className="px-2 py-3 flex flex-col items-center text-center min-w-0">
            <span className="text-[11.5px] leading-[15px] font-medium text-[#6C7679]">
              Completed
            </span>
            <span
              data-cycle-stat="completed"
              className="mt-0.5 text-[14px] leading-[19px] font-semibold text-[#1C2326] tabular-nums"
            >
              {N !== null ? `${N}` : '—'}
            </span>
          </div>
        </div>
      )}
    </section>
  );
};
