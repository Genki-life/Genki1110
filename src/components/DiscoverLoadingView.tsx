import React from 'react';

export function DiscoverLoadingView() {
  return (
    <div
      id="discover-loading-view"
      role="status"
      aria-label="Loading discover"
      aria-busy="true"
      className="flex-1 overflow-y-auto px-5 pt-[12px] pb-[calc(100px+env(safe-area-inset-bottom,0px))] flex flex-col gap-3"
    >
      <span className="sr-only">Loading discover…</span>
      <div
        aria-hidden="true"
        className="grid grid-cols-2 gap-x-[10px] items-start w-full min-w-0"
      >
        <div className="flex flex-col gap-[12px] min-w-0">
          {[0, 1, 2].map((idx) => (
            <div
              key={`left-${idx}`}
              className="w-full aspect-[9/10] rounded-[18px] bg-[#5E5BAE]/10 motion-safe:animate-pulse"
            />
          ))}
        </div>
        <div className="flex flex-col gap-[12px] min-w-0 mt-[16px]">
          {[0, 1, 2].map((idx) => (
            <div
              key={`right-${idx}`}
              className="w-full aspect-[9/10] rounded-[18px] bg-[#5E5BAE]/10 motion-safe:animate-pulse"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
