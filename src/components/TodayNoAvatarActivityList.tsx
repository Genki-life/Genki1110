import React, { useRef } from 'react';
import {
  type PlanActivityStep,
  formatStepTargetLabel,
  inferActivityStepIconKind,
  resolveStepMovementId,
} from '../utils/todayComboPlans';
import { ActivityStepIconBadge } from './ActivityStepIconBadge';

interface TodayNoAvatarActivityListProps {
  activities: readonly PlanActivityStep[];
  isInteractive: boolean;
  isShortViewport: boolean;
  didSwipeCarouselRef: React.MutableRefObject<boolean>;
  lastCarouselSwipeTimeRef: React.MutableRefObject<number>;
  onListScroll?: () => void;
  onSelectMovement: (step: PlanActivityStep) => void;
}

export const TodayNoAvatarActivityList: React.FC<TodayNoAvatarActivityListProps> = ({
  activities,
  isInteractive,
  isShortViewport,
  didSwipeCarouselRef,
  lastCarouselSwipeTimeRef,
  onListScroll,
  onSelectMovement,
}) => {
  const rowPressOriginRef = useRef<{ x: number; y: number; movedOver8px: boolean } | null>(null);

  if (!activities || activities.length === 0) {
    return null;
  }

  return (
    <div
      data-no-avatar-activity-list="true"
      onScroll={onListScroll}
      style={{
        touchAction: 'pan-y',
        WebkitOverflowScrolling: 'touch',
      }}
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-[20px]"
    >
      <ol className="divide-y divide-black/[0.06] border-t border-black/[0.06] pb-3">
        {activities.map((step, idx) => {
          const iconKind = inferActivityStepIconKind(step);
          const durationText = formatStepTargetLabel(step);
          const movementId = resolveStepMovementId(step);

          const rowInner = (
            <div
              className={`w-full flex items-start gap-3 text-left ${
                isShortViewport ? 'py-[11px]' : 'py-[13px]'
              }`}
            >
              <ActivityStepIconBadge kind={iconKind} className="mt-0.5" />

              <div className="flex-1 min-w-0">
                <div className="text-[14.5px] leading-[20px] font-semibold tracking-[-0.012em] text-[#1C1C1E] break-words">
                  {step.name}
                </div>
                <p
                  data-activity-step-instruction="true"
                  className="mt-0.5 text-[13px] leading-[18px] font-normal text-[#6E6A7C] break-words m-0"
                >
                  {step.instruction}
                </p>
              </div>

              <span
                data-activity-step-duration="true"
                className="shrink-0 min-w-[44px] text-right mt-[1px] pl-1 text-[13px] leading-[18px] font-medium tabular-nums whitespace-nowrap text-[#5E5BAE]"
              >
                {durationText}
              </span>
            </div>
          );

          return (
            <li
              key={step.id || `${idx}-${step.name}`}
              data-no-avatar-step-index={idx}
              data-movement-id={movementId}
              className="list-none"
            >
              {isInteractive ? (
                <button
                  type="button"
                  data-card-action="open-movement-detail"
                  data-movement-id={movementId}
                  onPointerDown={(e) => {
                    rowPressOriginRef.current = {
                      x: e.clientX,
                      y: e.clientY,
                      movedOver8px: false,
                    };
                  }}
                  onPointerMove={(e) => {
                    if (!rowPressOriginRef.current) return;
                    const dist = Math.hypot(
                      e.clientX - rowPressOriginRef.current.x,
                      e.clientY - rowPressOriginRef.current.y
                    );
                    if (dist > 8) {
                      rowPressOriginRef.current.movedOver8px = true;
                    }
                  }}
                  onTouchStart={(e) => {
                    const touch = e.touches[0];
                    if (!touch) return;
                    rowPressOriginRef.current = {
                      x: touch.clientX,
                      y: touch.clientY,
                      movedOver8px: false,
                    };
                  }}
                  onTouchMove={(e) => {
                    if (!rowPressOriginRef.current) return;
                    const touch = e.touches[0];
                    if (!touch) return;
                    const dist = Math.hypot(
                      touch.clientX - rowPressOriginRef.current.x,
                      touch.clientY - rowPressOriginRef.current.y
                    );
                    if (dist > 8) {
                      rowPressOriginRef.current.movedOver8px = true;
                    }
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    const origin = rowPressOriginRef.current;
                    rowPressOriginRef.current = null;
                    const movedFromOrigin =
                      origin &&
                      (origin.movedOver8px ||
                        (e.clientX !== 0 &&
                          e.clientY !== 0 &&
                          Math.hypot(e.clientX - origin.x, e.clientY - origin.y) > 8));
                    if (
                      movedFromOrigin ||
                      didSwipeCarouselRef.current ||
                      performance.now() - lastCarouselSwipeTimeRef.current < 240
                    ) {
                      e.preventDefault();
                      return;
                    }
                    onSelectMovement(step);
                  }}
                  aria-label={`${step.name}, ${durationText}. View movement details`}
                  className="w-full bg-transparent border-0 p-0 m-0 cursor-pointer active:opacity-75 transition-opacity focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#5E5BAE] rounded-[12px]"
                >
                  {rowInner}
                </button>
              ) : (
                rowInner
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
};
