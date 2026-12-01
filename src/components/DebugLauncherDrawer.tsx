import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, LogOut, Search, X } from 'lucide-react';
import {
  DEBUG_GROUP_ORDER,
  DEBUG_SCENARIOS,
  type DebugGroupId,
  type DebugScenarioItem,
} from '../utils/debugScenarios';

export interface DebugLauncherDrawerProps {
  isOpen: boolean;
  isDebugMode: boolean;
  activeScenarioId: string | null;
  shouldReduceMotion: boolean;
  onSelectScenario: (scenarioId: string) => void;
  onExitDebugMode: () => void;
  onClosePanel: () => void;
}

export const DebugLauncherDrawer: React.FC<DebugLauncherDrawerProps> = ({
  isOpen,
  isDebugMode,
  activeScenarioId,
  shouldReduceMotion,
  onSelectScenario,
  onExitDebugMode,
  onClosePanel,
}) => {
  const [query, setQuery] = useState('');
  const [selectedGroup, setSelectedGroup] = useState<'All' | DebugGroupId>('All');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const filteredScenarios = useMemo(() => {
    return DEBUG_SCENARIOS.filter((item) => {
      if (selectedGroup !== 'All' && item.group !== selectedGroup) {
        return false;
      }
      if (!normalizedQuery) return true;
      const haystack = [
        item.group,
        item.subGroup ?? '',
        item.pageLabel,
        item.stateLabel,
        item.description,
        ...item.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [normalizedQuery, selectedGroup]);

  const groupedSections = useMemo(() => {
    const groups: Array<{
      group: DebugGroupId;
      sections: Array<{ title: string; items: DebugScenarioItem[] }>;
    }> = [];

    for (const groupId of DEBUG_GROUP_ORDER) {
      const itemsInGroup = filteredScenarios.filter((s) => s.group === groupId);
      if (itemsInGroup.length === 0) continue;

      if (groupId === 'Today') {
        const todayItems = itemsInGroup.filter((s) => s.subGroup !== '练习工具');
        const runnerItems = itemsInGroup.filter((s) => s.subGroup === '练习工具');
        const subSections: Array<{ title: string; items: DebugScenarioItem[] }> = [];
        if (todayItems.length > 0) subSections.push({ title: 'Today', items: todayItems });
        if (runnerItems.length > 0) subSections.push({ title: '练习工具', items: runnerItems });
        groups.push({ group: groupId, sections: subSections });
      } else {
        groups.push({ group: groupId, sections: [{ title: groupId, items: itemsInGroup }] });
      }
    }

    return groups;
  }, [filteredScenarios]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id="debug-launcher-overlay"
          role="dialog"
          aria-modal="true"
          aria-label="Debug state launcher"
          className="absolute inset-0 z-[130] flex flex-col justify-end overflow-hidden font-[-apple-system,BlinkMacSystemFont,'SF_Pro_Text','Segoe_UI',sans-serif]"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: shouldReduceMotion ? 0.01 : 0.16 }}
            onClick={onClosePanel}
            className="absolute inset-0 bg-black/30 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          {/* Main Sheet */}
          <motion.div
            id="debug-launcher-sheet"
            initial={shouldReduceMotion ? { opacity: 0 } : { y: '100%' }}
            animate={shouldReduceMotion ? { opacity: 1 } : { y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { y: '100%' }}
            transition={
              shouldReduceMotion
                ? { duration: 0.01 }
                : { type: 'spring', damping: 30, stiffness: 320 }
            }
            className="relative z-10 w-full h-[90%] bg-[#F7F6FA] rounded-t-[28px] shadow-[0_-12px_40px_rgba(24,20,40,0.22)] border-t border-white flex flex-col overflow-hidden text-[#1C1C1E]"
          >
            {/* Header */}
            <div className="shrink-0 bg-white/95 backdrop-blur-md border-b border-black/[0.06] px-4 pt-3.5 pb-3 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex items-center gap-2">
                  <h2 className="text-[17px] leading-[22px] font-semibold tracking-[-0.015em] text-[#1C1C1E] m-0">
                    Debug · 页面与状态
                  </h2>
                  {isDebugMode && (
                    <span
                      data-debug-mode-badge="true"
                      className="px-2 py-0.5 rounded-full bg-[#EFEBF9] text-[#5E5BAE] text-[11px] leading-[15px] font-semibold"
                    >
                      测试数据隔离中
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {isDebugMode && (
                    <button
                      type="button"
                      id="debug-exit-mode-btn"
                      onClick={onExitDebugMode}
                      className="h-[34px] px-2.5 rounded-full bg-[#F3EFEF] hover:bg-[#EAE2E2] active:scale-95 text-[#A43B3B] text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 stroke-[2.2]" />
                      <span>退出 Debug</span>
                    </button>
                  )}

                  <button
                    type="button"
                    id="debug-close-panel-btn"
                    onClick={onClosePanel}
                    aria-label="Close Debug panel"
                    className="w-[34px] h-[34px] rounded-full bg-[#F2F2F7] hover:bg-[#E5E5EA] flex items-center justify-center text-[#6C6C70] hover:text-[#1C1C1E] transition-colors cursor-pointer"
                  >
                    <X className="w-4 h-4 stroke-[2.2]" />
                  </button>
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-[#8E8E93] absolute left-3 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  id="debug-search-input"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="搜索页面名或状态名（如：计时剩 2 秒、Last week、收藏为空）"
                  className="w-full h-[38px] pl-9 pr-8 rounded-[12px] bg-[#F2F2F7] border border-black/[0.04] text-[13.5px] leading-[18px] text-[#1C1C1E] placeholder-[#8E8E93] outline-none focus:border-[#5E5BAE]/50 focus:bg-white transition-colors"
                />
                {query && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setQuery('')}
                    className="absolute right-2 w-6 h-6 rounded-full flex items-center justify-center text-[#8E8E93] hover:text-[#1C1C1E] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5 stroke-[2.2]" />
                  </button>
                )}
              </div>

              {/* Group Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
                {(['All', ...DEBUG_GROUP_ORDER] as const).map((group) => {
                  const active = selectedGroup === group;
                  return (
                    <button
                      key={group}
                      type="button"
                      data-debug-group-filter={group}
                      onClick={() => setSelectedGroup(group)}
                      className={`h-[30px] px-3 rounded-full text-[12.5px] leading-[16px] font-semibold shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#5E5BAE] text-white shadow-[0_2px_8px_rgba(94,91,174,0.22)]'
                          : 'bg-[#F2F2F7] text-[#5B586B] hover:bg-[#E7E5F1]'
                      }`}
                    >
                      {group === 'All' ? `全部 (${DEBUG_SCENARIOS.length})` : group}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scenario List */}
            <div
              id="debug-scenario-list"
              className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(24px+env(safe-area-inset-bottom,0px))] flex flex-col gap-4"
            >
              {groupedSections.length === 0 ? (
                <div className="py-12 text-center text-[13.5px] text-[#6E6E78]">
                  没有匹配的页面或状态，请尝试其他关键词。
                </div>
              ) : (
                groupedSections.map((groupBlock) => (
                  <div key={groupBlock.group} className="flex flex-col gap-3">
                    {groupBlock.sections.map((section) => (
                      <section
                        key={`${groupBlock.group}-${section.title}`}
                        data-debug-section={section.title}
                        className="flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between px-1">
                          <h3 className="text-[12px] leading-[16px] font-semibold uppercase tracking-[0.03em] text-[#6E6A7C] m-0">
                            {section.title}
                          </h3>
                          <span className="text-[11px] leading-[14px] text-[#8E8A9C] tabular-nums">
                            {section.items.length}
                          </span>
                        </div>

                        <div className="rounded-[18px] bg-white border border-black/[0.05] shadow-[0_2px_10px_-4px_rgba(24,20,40,0.06)] overflow-hidden divide-y divide-black/[0.05]">
                          {section.items.map((item) => {
                            const isCurrent = isDebugMode && activeScenarioId === item.id;
                            return (
                              <button
                                key={item.id}
                                type="button"
                                data-debug-scenario={item.id}
                                onClick={() => onSelectScenario(item.id)}
                                className={`w-full px-3.5 py-2.5 text-left flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                                  isCurrent
                                    ? 'bg-[#F3F0FA]'
                                    : 'bg-white hover:bg-[#FAF9FD] active:bg-[#F1EFF8]'
                                }`}
                              >
                                <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span className="text-[12px] leading-[16px] font-medium text-[#706A7C]">
                                      {item.pageLabel}
                                    </span>
                                    <span className="text-[11px] text-[#AEAAC0]">→</span>
                                    <span className="text-[14px] leading-[19px] font-semibold text-[#1C1C1E]">
                                      {item.stateLabel}
                                    </span>
                                    {isCurrent && (
                                      <span className="px-1.5 py-0.5 rounded-full bg-[#5E5BAE] text-white text-[10px] leading-[12px] font-semibold">
                                        当前
                                      </span>
                                    )}
                                  </div>
                                  <span className="text-[12px] leading-[16px] text-[#7A7688] truncate">
                                    {item.description}
                                  </span>
                                </div>

                                <ChevronRight className="w-4 h-4 text-[#B1ADC0] shrink-0" />
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                ))
              )}

              <p className="text-[11.5px] leading-[16px] text-[#8E8A9C] text-center px-2 pt-1 pb-2 m-0">
                Debug 使用独立测试数据；在 Debug 中的练习、收藏或偏好修改不会影响正式数据，退出后自动恢复。
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
