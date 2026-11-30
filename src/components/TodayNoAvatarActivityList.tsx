import React, { useRef } from 'react';
import {
  type PlanActivityStep,
  formatStepDuration,
  inferActivityStepIconKind,
} from '../utils/todayComboPlans';
import { ActivityStepIconBadge } from './ActivityStepIconBadge';

interface TodayNoAvatarActivityListProps {
  activities: readonly PlanActivityStep[];
  isInteractive: boolean;
  isShortViewport: boolean;
  didSwipeCarouselRef: React.MutableRefObject<boolean>;
  lastCarouselSwipeTimeRef: React.MutableRefObject<number>;
  onOpenDetail: () => void;
}

export const TodayNoAvatarActivityList: React.FC<TodayNoAvatarActivityListProps> = ({
  activities,
  isInteractive,
  isShortViewport,
  didSwipeCarouselRef,
  lastCarouselSwipeTimeRef,
  onOpenDetail,
}) => {
  const rowPressOriginRef = useRef<{ x: number; y: number; movedOver8px: boolean } | null>(null);

  if (!activities || activities.length === 0) {
    return null;
  }

  return (
    <div
      data-no-avatar-activity-list="true"
      style={{ touchAction: 'pan-y' }}
      className="flex-1 min-h-0 overflow-y-auto overscroll-contain no-scrollbar px-[20px]"
    >
      <ol className="divide-y divide-black/[0.06] border-t border-black/[0.06]">
        {activities.map((step, idx) => {
          const iconKind = inferActivityStepIconKind(step);
          const durationText = formatStepDuration(step.durationSeconds);

          const rowInner = (
            <div
              className={`w-full flex items-center gap-3 text-left ${
                isShortViewport ? 'py-[13px]' : 'py-[15px]'
              }`}
            >
              <ActivityStepIconBadge kind={iconKind} />

              <div className="flex-1 min-w-0">
                <div className="text-[15px] leading-[20px] font-semibold tracking-[-0.012em] text-[#1C1C1E] truncate">
                  {step.name}
                </div>
                <p className="mt-0.5 text-[13px] leading-[18px] text-[#6E6A7C] line-clamp-2 m-0">
                  {step.instruction}
                </p>
              </div>

              <span
                data-activity-step-duration="true"
                className="shrink-0 pl-1 text-[13px] leading-[18px] font-medium font-mono tabular-nums text-[#5E5BAE]"
              >
                {durationText}
              </span>
            </div>
          );

          return (
            <li
              key={step.id || `${idx}-${step.name}`}
              data-no-avatar-step-index={idx}
              className="list-none"
            >
              {isInteractive ? (
                <button
                  type="button"
                  data-card-action="open-step-detail"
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
                    onOpenDetail();
                  }}
                  aria-label={`${step.name}, ${durationText}. Open routine details`}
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
