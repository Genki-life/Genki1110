import React from 'react';
import { type ActivityStepIconKind } from '../utils/todayComboPlans';

interface ActivityStepIconBadgeProps {
  kind: ActivityStepIconKind;
  className?: string;
}

const KIND_SURFACE: Record<ActivityStepIconKind, { bg: string; stroke: string; accent: string }> = {
  shoulders: {
    bg: 'bg-[#F2F0FA] border-[#5E5BAE]/[0.10]',
    stroke: '#5E5BAE',
    accent: '#9C96D6',
  },
  walk: {
    bg: 'bg-[#EEF5F2] border-[#3F7B64]/[0.11]',
    stroke: '#3D7862',
    accent: '#82B5A0',
  },
  stretch: {
    bg: 'bg-[#F4F1FA] border-[#6A5CB8]/[0.10]',
    stroke: '#6356AD',
    accent: '#A99FE0',
  },
  yoga: {
    bg: 'bg-[#F6F1F8] border-[#7B5EA6]/[0.11]',
    stroke: '#75589E',
    accent: '#B79DD8',
  },
  cycle: {
    bg: 'bg-[#EEF3FA] border-[#4B6CA8]/[0.11]',
    stroke: '#4667A2',
    accent: '#8CA8D9',
  },
  strength: {
    bg: 'bg-[#F7F2EE] border-[#8A654A]/[0.11]',
    stroke: '#825F46',
    accent: '#C19D83',
  },
  breath: {
    bg: 'bg-[#EEF6F7] border-[#457C85]/[0.11]',
    stroke: '#3F7680',
    accent: '#85B6BE',
  },
};

export const ActivityStepIconBadge: React.FC<ActivityStepIconBadgeProps> = ({
  kind,
  className = '',
}) => {
  const palette = KIND_SURFACE[kind] ?? KIND_SURFACE.stretch;

  return (
    <span
      aria-hidden="true"
      data-activity-icon-kind={kind}
      className={`w-[40px] h-[40px] rounded-full border shrink-0 flex items-center justify-center ${palette.bg} ${className}`}
    >
      {kind === 'shoulders' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="7.5" r="2.6" stroke={palette.stroke} />
          <path d="M7 18c.5-3 2.3-4.6 5-4.6s4.5 1.6 5 4.6" stroke={palette.stroke} />
          <path d="M5.2 12.6a3.2 3.2 0 0 1 2.2-3.4" stroke={palette.accent} />
          <path d="M18.8 12.6a3.2 3.2 0 0 0-2.2-3.4" stroke={palette.accent} />
        </svg>
      )}
      {kind === 'walk' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="13.5" cy="5.5" r="2.1" stroke={palette.stroke} />
          <path d="M11.6 10.2l2.1 2.4 2.8.8" stroke={palette.accent} />
          <path d="M12.5 9.8l-1.3 4.4 2.7 2.5.8 3.6" stroke={palette.stroke} />
          <path d="M10.8 14.3l-2.6 3.5-.6 2.5" stroke={palette.stroke} />
        </svg>
      )}
      {kind === 'stretch' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="14.5" cy="6.2" r="2.1" stroke={palette.stroke} />
          <path d="M12.6 10.2l-3.4 4.1 5.6 1.5 2.7 3.7" stroke={palette.stroke} />
          <path d="M9.2 14.3l-3.7 4.7" stroke={palette.stroke} />
          <path d="M13.5 10.6l4-2.1" stroke={palette.accent} />
        </svg>
      )}
      {kind === 'yoga' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="5.8" r="2.1" stroke={palette.stroke} />
          <path d="M12 9.4v5.2" stroke={palette.stroke} />
          <path d="M6.8 11.4c1.6 1 3.3 1.4 5.2 1.4s3.6-.4 5.2-1.4" stroke={palette.accent} />
          <path d="M7 18.6c1.5-2.1 3.2-3.2 5-3.2s3.5 1.1 5 3.2" stroke={palette.stroke} />
          <path d="M6.2 18.8h11.6" stroke={palette.stroke} />
        </svg>
      )}
      {kind === 'cycle' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="6.8" cy="16.2" r="3.2" stroke={palette.stroke} />
          <circle cx="17.2" cy="16.2" r="3.2" stroke={palette.stroke} />
          <path d="M6.8 16.2l4.4-5.7h4.2l1.8 5.7" stroke={palette.stroke} />
          <path d="M11.2 10.5l1.2 5.7h-5.6" stroke={palette.accent} />
          <path d="M14.2 8.2h2.4" stroke={palette.accent} />
        </svg>
      )}
      {kind === 'strength' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6.5 9.2v5.6M17.5 9.2v5.6" stroke={palette.stroke} />
          <path d="M4.2 10.6v2.8M19.8 10.6v2.8" stroke={palette.accent} />
          <path d="M6.5 12h11" stroke={palette.stroke} />
        </svg>
      )}
      {kind === 'breath' && (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4.5 10.5c2.2-2.2 4.8-2.2 7 0s4.8 2.2 7 0" stroke={palette.stroke} />
          <path d="M4.5 15c2.2-2.2 4.8-2.2 7 0s4.8 2.2 7 0" stroke={palette.accent} />
        </svg>
      )}
    </span>
  );
};
