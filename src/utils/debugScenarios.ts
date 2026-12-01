import {
  addLocalDays,
  getLastCompletedWeekBounds,
  getLocalWeekBounds,
  toLocalDateKey,
} from './weeklyPlanStore';
import {
  DEFAULT_HABIT_EASE_QUESTION_ID,
  PlanFoundationStore,
  WEEKLY_REVIEW_FIT_QUESTION_ID,
  WEEKLY_REVIEW_SELF_REPORT_QUESTION_ID,
  recordLifecycleEvent,
  upsertWeeklyReviewAnswer,
} from './planDataFoundation';
import { createIsolatedPlanPreviewFixture } from './prototypeDemoSeed';
import type { PreferenceItem } from './preferencesStore';

export type DebugGroupId = 'Today' | 'Plan' | 'Discover' | 'Nova Chat';

export interface DebugScenarioItem {
  id: string;
  group: DebugGroupId;
  subGroup?: string;
  pageLabel: string;
  stateLabel: string;
  description: string;
  keywords: string[];
}

export interface RunnerDebugInitialState {
  nonce: number;
  stepIndex: number;
  remainingSeconds?: number;
  isPaused?: boolean;
  openExitConfirm?: boolean;
  initialPhase?: 'active' | 'save_error';
  simulateSaveErrorOnRetry?: boolean;
  /** Seeds elapsed seconds for step 0..stepIndex so early exit / save error shows realistic progress */
  prefillPreviousStepsDone?: boolean;
}

export interface DiscoverDebugOverride {
  nonce: number;
  feedStatus: 'ready' | 'loading' | 'empty' | 'error';
  openDetailItemId?: string | null;
}

export interface PlanDebugDirective {
  nonce: number;
  module: null | 'goal' | 'journey' | 'weekly_review' | 'history' | 'preferences' | 'health';
  /** Optional Nova sub-action triggered immediately for Goal edit/review */
  goalNovaAction?: 'adjust' | 'review' | null;
  /** Opens the This week activity sheet when true */
  openWeekSheet?: boolean;
  /** 0 = current week, -1 = last week */
  weekSheetOffset?: 0 | -1;
  /** Optional specific YYYY-MM-DD date to select in This week sheet or History */
  selectedDateKey?: string | null;
  /** Preferences unsaved vs saved */
  preferencesMode?: 'saved' | 'unsaved';
  /** Health data connected vs unconnected */
  healthConnected?: boolean;
}

export const DEBUG_GROUP_ORDER: DebugGroupId[] = [
  'Today',
  'Plan',
  'Discover',
  'Nova Chat',
];

export const DEBUG_SCENARIOS: readonly DebugScenarioItem[] = [
  // ─── Today ────────────────────────────────────────────────────────────────
  {
    id: 'today-card-1',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: '建议卡 1 · 待开始',
    description: 'Lunch break reset（首卡，Start 按钮）',
    keywords: ['today', 'card 1', 'pending', '待开始', '建议卡', '第一张', 'lunch'],
  },
  {
    id: 'today-card-2',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: '建议卡 2 · 待开始',
    description: 'Desk stiffness relief（第二张建议卡）',
    keywords: ['today', 'card 2', 'pending', '待开始', '建议卡', '第二张', 'desk'],
  },
  {
    id: 'today-card-3',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: '建议卡 3 · 待开始',
    description: 'Evening unwind / 建议卡 3',
    keywords: ['today', 'card 3', 'pending', '待开始', '建议卡', '第三张', 'evening'],
  },
  {
    id: 'today-in-progress',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: '进行中（部分练习）',
    description: '已有部分练习记录，卡片待继续完成',
    keywords: ['today', 'in progress', '进行中', 'partial', '部分'],
  },
  {
    id: 'today-completed',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: '已完成（Completed）',
    description: '卡片显示带勾 Completed 徽标',
    keywords: ['today', 'completed', '已完成', 'done', '完成'],
  },
  {
    id: 'today-restart',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: 'Restart 状态',
    description: '已完成卡片显示 Restart 主按钮，可再次练习',
    keywords: ['today', 'restart', '重新开始', '再练一次', '已完成'],
  },
  {
    id: 'today-rest',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: 'Today',
    stateLabel: '休息页（Rest day）',
    description: '今日已选择休息的 Today 状态',
    keywords: ['today', 'rest', '休息', '休息页', 'rest day'],
  },
  {
    id: 'today-movement-video',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: '单个动作详情',
    stateLabel: '有视频示范（Shoulder rolls）',
    description: '打开带真实示范视频的动作二级页',
    keywords: ['today', 'movement', 'video', '动作详情', '视频', 'shoulder rolls'],
  },
  {
    id: 'today-movement-no-video',
    group: 'Today',
    subGroup: 'Today',
    pageLabel: '单个动作详情',
    stateLabel: '无视频（示意图状态）',
    description: '打开无视频动作的示意图详情页',
    keywords: ['today', 'movement', 'no video', '动作详情', '无视频', '示意图', 'diagram'],
  },

  // ─── 练习工具 (Exercise Session Runner) ────────────────────────────────────
  {
    id: 'runner-step-first',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '首项（1 of 3）',
    description: '练习第 1 项，上一项置灰不可点',
    keywords: ['runner', '练习工具', 'first', '首项', '1 of 3', 'timer'],
  },
  {
    id: 'runner-step-middle',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '中间项（2 of 3）',
    description: '练习中间步骤，支持上一项与下一项',
    keywords: ['runner', '练习工具', 'middle', '中间项', '2 of 3'],
  },
  {
    id: 'runner-step-last',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '末项（3 of 3）',
    description: '最后一项，完成后自动保存并返回原卡',
    keywords: ['runner', '练习工具', 'last', '末项', '3 of 3'],
  },
  {
    id: 'runner-guidance-breath',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '呼吸引导（Breath orb）',
    description: '圆形呼吸球与吸气／呼气节拍提示',
    keywords: ['runner', '练习工具', 'breath', '呼吸', '呼吸引导', 'rhythm_orb'],
  },
  {
    id: 'runner-guidance-stretch',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '拉伸示范（含换边提示）',
    description: '拉伸动作示范与 Switch sides 中点提示',
    keywords: ['runner', '练习工具', 'stretch', '拉伸', '拉伸示范', 'pose_loop', '换边'],
  },
  {
    id: 'runner-guidance-walk',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '步行引导（Walk ambient）',
    description: '轻运动步行引导视图',
    keywords: ['runner', '练习工具', 'walk', '步行', '步行引导', 'pocket_ambient'],
  },
  {
    id: 'runner-running',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '运行中',
    description: '倒计时正常递减、进度环同步推进',
    keywords: ['runner', '练习工具', 'running', '运行中', '倒计时'],
  },
  {
    id: 'runner-paused',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '暂停',
    description: '计时器已暂停，中央显示播放按钮',
    keywords: ['runner', '练习工具', 'paused', '暂停'],
  },
  {
    id: 'runner-2s-left',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '计时剩 2 秒（即将归零）',
    description: '倒计时剩余 0:02，可直观验证归零与切换',
    keywords: ['runner', '练习工具', '计时剩 2 秒', '2秒', '2s', '即将归零', 'zero', 'countdown'],
  },
  {
    id: 'runner-auto-advance',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '自动换项',
    description: '第 1 项剩余 0:02，归零后自动进入第 2 项',
    keywords: ['runner', '练习工具', '自动换项', 'auto advance', '下一项'],
  },
  {
    id: 'runner-ended-early',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '提前结束确认',
    description: '弹出 End this session 确认浮层',
    keywords: ['runner', '练习工具', '提前结束', 'end early', 'exit confirm'],
  },
  {
    id: 'runner-save-error',
    group: 'Today',
    subGroup: '练习工具',
    pageLabel: '练习工具',
    stateLabel: '保存失败与重试',
    description: '展示保存失败状态与 Retry 重试按钮',
    keywords: ['runner', '练习工具', '保存失败', '重试', 'save error', 'retry'],
  },

  // ─── Plan ─────────────────────────────────────────────────────────────────
  {
    id: 'plan-home',
    group: 'Plan',
    pageLabel: 'Plan',
    stateLabel: '首页总览',
    description: 'Plan 一级页（含目标、节律、本周与上周）',
    keywords: ['plan', 'overview', '首页', '总览'],
  },
  {
    id: 'plan-goal-view',
    group: 'Plan',
    pageLabel: 'Plan · Goal',
    stateLabel: 'Goal 查看',
    description: '打开 About this goal 二级详情页',
    keywords: ['plan', 'goal', '查看', '目标', 'about this goal'],
  },
  {
    id: 'plan-goal-edit',
    group: 'Plan',
    pageLabel: 'Plan · Goal',
    stateLabel: 'Goal 编辑',
    description: '直达目标调整（Adjust goal in Nova）',
    keywords: ['plan', 'goal', '编辑', 'edit', 'adjust', '目标'],
  },
  {
    id: 'plan-goal-review',
    group: 'Plan',
    pageLabel: 'Plan · Goal',
    stateLabel: 'Goal 回顾',
    description: '直达目标回顾（Review goal in Nova）',
    keywords: ['plan', 'goal', '回顾', 'review', '目标'],
  },
  {
    id: 'plan-rhythm-detail',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '周期节律图（28天 · 第14天 · 9次）',
    description: 'T=28, R=14, N=9（4.5 sessions/week · 18 projected）',
    keywords: ['plan', 'rhythm', 'your rhythm', 'current cycle', 'cycle', '节律', '详情', '28', '14', '9'],
  },
  {
    id: 'plan-cycle-avg-pace',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '无逐日明细（Average pace 直线）',
    description: '仅有累计次数，绘制起点到当前点的平均节律直线',
    keywords: ['plan', 'cycle', 'rhythm', 'average pace', '累计', '无逐日'],
  },
  {
    id: 'plan-cycle-early',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '不足7天（第5天 · 隐藏预测线）',
    description: 'Day 5（E<7），仅展示已完成实线，隐藏预测虚线',
    keywords: ['plan', 'cycle', 'rhythm', 'early', 'day 5', '不足7天', '隐藏预测'],
  },
  {
    id: 'plan-cycle-zero',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '完成 0 次（隐藏预测线）',
    description: '有完整记录但 N=0，显示 0 且不显示预测虚线',
    keywords: ['plan', 'cycle', 'rhythm', 'zero', '0次', '无完成'],
  },
  {
    id: 'plan-cycle-missing',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '记录缺失（显示 — · 隐藏预测线）',
    description: '周期内存在未知区间，显示 — 而非估算值',
    keywords: ['plan', 'cycle', 'rhythm', 'missing', '缺失', 'incomplete'],
  },
  {
    id: 'plan-cycle-paused',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '周期已暂停（Paused · 隐藏预测线）',
    description: '周期处于暂停状态，隐藏终点预测虚线',
    keywords: ['plan', 'cycle', 'rhythm', 'paused', '暂停'],
  },
  {
    id: 'plan-cycle-ended',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '周期已结束（Day 28 · 显示实际总次数）',
    description: '周期最后一天（R=0），显示实际完成总次数 17',
    keywords: ['plan', 'cycle', 'rhythm', 'ended', 'completed', '结束'],
  },
  {
    id: 'plan-cycle-below-band',
    group: 'Plan',
    pageLabel: 'Plan · Current cycle',
    stateLabel: '低于参考带（含调整建议入口）',
    description: '第14天完成 3 次（低于 6–10），展示可选 Adjust 入口',
    keywords: ['plan', 'cycle', 'rhythm', 'below', 'adjust', '低于参考带', '调整'],
  },
  {
    id: 'plan-cycle-day7-neck',
    group: 'Plan',
    pageLabel: 'Plan · 周期回顾',
    stateLabel: '第 7 天首周回顾（Daily Neck & Shoulder Relief）',
    description: '14 天周期第 7 天，Last week 展示 How did this fit into your week?，支持提前 Review goal 含 Estimate',
    keywords: ['plan', 'cycle', 'day 7', 'neck', 'shoulder', 'review', 'hard to fit', '首周回顾', '周期回顾'],
  },
  {
    id: 'plan-cycle-expired-review',
    group: 'Plan',
    pageLabel: 'Plan · 周期回顾',
    stateLabel: '周期到期待确认（不自动完成）',
    description: '14 天周期第 14 天到期，仅触发回顾入口，需用户自主确认达成或 Decide later',
    keywords: ['plan', 'cycle', 'expired', 'review', '周期到期', '达成确认', '周期回顾'],
  },
  {
    id: 'plan-cycle-target-reached',
    group: 'Plan',
    pageLabel: 'Plan · 周期回顾',
    stateLabel: '达到可选次数待确认（8/8 · 不自动完成）',
    description: '第 10 天完成 8/8 次，仅触发回顾入口，需用户自主确认目标是否达成',
    keywords: ['plan', 'cycle', 'target', 'reached', 'review', '次数达标', '周期回顾'],
  },
  {
    id: 'plan-this-week-current',
    group: 'Plan',
    pageLabel: 'Plan · This week',
    stateLabel: '当前周',
    description: '打开 This week 本周活动详情面板',
    keywords: ['plan', 'this week', '当前周', '本周', 'current week'],
  },
  {
    id: 'plan-this-week-past',
    group: 'Plan',
    pageLabel: 'Plan · This week',
    stateLabel: '往周（上周）',
    description: '切换到上周的 This week 活动详情',
    keywords: ['plan', 'this week', '往周', '上周', 'past week'],
  },
  {
    id: 'plan-this-week-selected-day',
    group: 'Plan',
    pageLabel: 'Plan · This week',
    stateLabel: '所选日期',
    description: 'This week 定位到有练习记录的具体日期',
    keywords: ['plan', 'this week', '所选日期', 'selected date', 'day'],
  },
  {
    id: 'plan-last-week-unanswered',
    group: 'Plan',
    pageLabel: 'Plan · Last week',
    stateLabel: 'Last week 未回答',
    description: '上周复盘二级页，尚未选择任何答案',
    keywords: ['plan', 'last week', 'weekly review', '未回答', 'unanswered', '上周'],
  },
  {
    id: 'plan-last-week-answered',
    group: 'Plan',
    pageLabel: 'Plan · Last week',
    stateLabel: 'Last week 已回答',
    description: '上周复盘二级页，已保存 About right 与感受记录',
    keywords: ['plan', 'last week', 'weekly review', '已回答', 'answered', '上周'],
  },
  {
    id: 'plan-history-active',
    group: 'Plan',
    pageLabel: 'Plan · History',
    stateLabel: 'History 有记录',
    description: '日历选中包含运动记录的日期',
    keywords: ['plan', 'history', '有记录', 'active', '历史'],
  },
  {
    id: 'plan-history-rest',
    group: 'Plan',
    pageLabel: 'Plan · History',
    stateLabel: 'History 休息日',
    description: '日历选中标记为 Rest 的日期',
    keywords: ['plan', 'history', '休息', 'rest', '历史'],
  },
  {
    id: 'plan-history-empty',
    group: 'Plan',
    pageLabel: 'Plan · History',
    stateLabel: 'History 无记录',
    description: '日历选中 No record 空日期',
    keywords: ['plan', 'history', '无记录', 'empty', 'no record', '历史'],
  },
  {
    id: 'plan-preferences-unsaved',
    group: 'Plan',
    pageLabel: 'Plan · Preferences',
    stateLabel: 'Preferences 未保存',
    description: '已有草稿修改，底部展示 Save changes 保存栏',
    keywords: ['plan', 'preferences', '未保存', 'unsaved', 'dirty', '偏好'],
  },
  {
    id: 'plan-preferences-saved',
    group: 'Plan',
    pageLabel: 'Plan · Preferences',
    stateLabel: 'Preferences 已保存',
    description: '已保存的干净偏好配置页',
    keywords: ['plan', 'preferences', '已保存', 'saved', '偏好'],
  },
  {
    id: 'plan-health-connected',
    group: 'Plan',
    pageLabel: 'Plan · Apple Health',
    stateLabel: 'Apple Health 已连接',
    description: 'Apple Health 已连接设置页（Manage Access）',
    keywords: ['plan', 'health', 'health data', '已连接', 'connected', 'apple health', 'manage access'],
  },
  {
    id: 'plan-health-unconnected',
    group: 'Plan',
    pageLabel: 'Plan · Apple Health',
    stateLabel: 'Apple Health 未连接',
    description: 'Apple Health 未连接设置页（Connect Apple Health）',
    keywords: ['plan', 'health', 'health data', '未连接', 'unconnected', 'apple health', 'connect'],
  },

  // ─── Discover ─────────────────────────────────────────────────────────────
  {
    id: 'discover-feed',
    group: 'Discover',
    pageLabel: 'Discover',
    stateLabel: '内容流（Feed）',
    description: '双列瀑布流内容列表',
    keywords: ['discover', 'feed', '内容流', '发现'],
  },
  {
    id: 'discover-saved-empty',
    group: 'Discover',
    pageLabel: 'Discover · Saved',
    stateLabel: 'Discover 收藏为空',
    description: '打开 Saved 抽屉且当前无任何收藏项',
    keywords: ['discover', 'saved', '收藏为空', 'empty', '收藏', 'bookmark'],
  },
  {
    id: 'discover-saved-items',
    group: 'Discover',
    pageLabel: 'Discover · Saved',
    stateLabel: 'Discover 有收藏',
    description: '打开 Saved 抽屉，展示 3 条已收藏内容',
    keywords: ['discover', 'saved', '有收藏', 'items', '收藏', 'bookmark'],
  },
  {
    id: 'discover-detail',
    group: 'Discover',
    pageLabel: 'Discover · Detail',
    stateLabel: '内容详情',
    description: '直达 Discover 文章／视频详情弹层',
    keywords: ['discover', 'detail', '内容详情', '详情'],
  },
  {
    id: 'discover-loading',
    group: 'Discover',
    pageLabel: 'Discover',
    stateLabel: '加载状态（Loading）',
    description: 'Discover 骨架屏加载视图',
    keywords: ['discover', 'loading', '加载', 'skeleton'],
  },
  {
    id: 'discover-empty',
    group: 'Discover',
    pageLabel: 'Discover',
    stateLabel: '空状态（Empty）',
    description: 'Discover 内容流为空状态',
    keywords: ['discover', 'empty', '空状态', '无内容'],
  },
  {
    id: 'discover-error',
    group: 'Discover',
    pageLabel: 'Discover',
    stateLabel: '错误状态（Error）',
    description: 'Discover 加载失败与重试按钮',
    keywords: ['discover', 'error', '错误', '失败', 'retry'],
  },

  // ─── Nova Chat ────────────────────────────────────────────────────────────
  {
    id: 'nova-empty',
    group: 'Nova Chat',
    pageLabel: 'Nova Chat',
    stateLabel: '空会话',
    description: '无历史对话记录的全新 Nova 聊天抽屉',
    keywords: ['nova', 'chat', '空会话', 'empty', '对话'],
  },
  {
    id: 'nova-history',
    group: 'Nova Chat',
    pageLabel: 'Nova Chat',
    stateLabel: '历史消息',
    description: '包含多轮用户与 Nova 历史消息的会话',
    keywords: ['nova', 'chat', '历史消息', 'history', 'messages'],
  },
  {
    id: 'nova-typing-input',
    group: 'Nova Chat',
    pageLabel: 'Nova Chat',
    stateLabel: '输入中（草稿内容）',
    description: '输入框已填好草稿、发送按钮高亮可用',
    keywords: ['nova', 'chat', '输入中', 'input', 'draft', '草稿'],
  },
  {
    id: 'nova-attachment-added',
    group: 'Nova Chat',
    pageLabel: 'Nova Chat',
    stateLabel: 'Nova 附件已添加',
    description: '输入框上方展示已选图片与文档附件预览条',
    keywords: ['nova', 'chat', '附件', '附件已添加', 'attachment', 'file', 'image'],
  },
  {
    id: 'nova-replying',
    group: 'Nova Chat',
    pageLabel: 'Nova Chat',
    stateLabel: 'Nova 回复中',
    description: '展示 Nova 正在输入的加载气泡',
    keywords: ['nova', 'chat', '回复中', 'replying', 'typing', 'thinking'],
  },
  {
    id: 'nova-confirm-card',
    group: 'Nova Chat',
    pageLabel: 'Nova Chat',
    stateLabel: '确认卡状态',
    description: '展示带快捷操作选项的 Nova 建议与计划确认卡',
    keywords: ['nova', 'chat', '确认卡', 'confirm', 'options', 'card'],
  },
];

/* ============================================================================
   Debug Fixture Builders (Strictly Isolated From Real User Data)
   ============================================================================ */

export interface DebugPlanBundle {
  store: PlanFoundationStore;
  activeDateKey: string;
  restDateKey: string;
  emptyDateKey: string;
  lastWeekStartKey: string;
  currentWeekStartKey: string;
}

export function buildDebugPlanBundle(options?: {
  lastWeekAnswered?: boolean;
  referenceDate?: Date;
}): DebugPlanBundle {
  const now = options?.referenceDate ?? new Date();
  const localToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const fixture = createIsolatedPlanPreviewFixture(localToday);
  let store = fixture.store;

  const currentWeek = getLocalWeekBounds(localToday);
  const lastWeek = getLastCompletedWeekBounds(localToday);

  // Guarantee explicit rest day & empty day in the current/recent month for History debug states
  const activeCandidate =
    store.exerciseSessions.find((s) => s.dateKey <= toLocalDateKey(localToday))?.dateKey ??
    toLocalDateKey(addLocalDays(localToday, -1));

  // Find a date in the past 10 days that has no exercise sessions to designate as Rest day
  const sessionDateSet = new Set(store.exerciseSessions.map((s) => s.dateKey));
  let restDateKey = toLocalDateKey(addLocalDays(localToday, -2));
  for (let offset = -1; offset >= -14; offset--) {
    const candidate = toLocalDateKey(addLocalDays(localToday, offset));
    if (!sessionDateSet.has(candidate)) {
      restDateKey = candidate;
      break;
    }
  }

  // Ensure restDateKey actually has a rest lifecycle event in the debug store
  const alreadyHasRest = store.lifecycleEvents.some(
    (e) => e.type === 'rest' && e.dateKey === restDateKey
  );
  if (!alreadyHasRest) {
    store = recordLifecycleEvent(store, {
      type: 'rest',
      dateKey: restDateKey,
      source: 'plan',
      note: 'Debug rest day — taking it easy',
      occurredAt: new Date(
        Number(restDateKey.slice(0, 4)),
        Number(restDateKey.slice(5, 7)) - 1,
        Number(restDateKey.slice(8, 10)),
        10,
        30
      ).toISOString(),
    }).store;
  }

  // Find a nearby past day with neither activity nor rest for History Empty
  const restDateSet = new Set(
    store.lifecycleEvents.filter((e) => e.type === 'rest').map((e) => e.dateKey)
  );
  let emptyDateKey = toLocalDateKey(addLocalDays(localToday, -5));
  for (let offset = -1; offset >= -20; offset--) {
    const candidate = toLocalDateKey(addLocalDays(localToday, offset));
    if (!sessionDateSet.has(candidate) && !restDateSet.has(candidate)) {
      emptyDateKey = candidate;
      break;
    }
  }

  if (options?.lastWeekAnswered) {
    const answeredTs = new Date(localToday.getTime() - 12 * 3600 * 1000).toISOString();
    store = upsertWeeklyReviewAnswer(store, {
      weekStartKey: lastWeek.weekStartKey,
      questionId: WEEKLY_REVIEW_FIT_QUESTION_ID,
      rawAnswer: 'about_right',
      habitVersion: 'v2',
      timestamp: answeredTs,
    }).store;
    store = upsertWeeklyReviewAnswer(store, {
      weekStartKey: lastWeek.weekStartKey,
      questionId: DEFAULT_HABIT_EASE_QUESTION_ID,
      rawAnswer: 'easier',
      habitVersion: 'v2',
      timestamp: answeredTs,
    }).store;
    store = upsertWeeklyReviewAnswer(store, {
      weekStartKey: lastWeek.weekStartKey,
      questionId: WEEKLY_REVIEW_SELF_REPORT_QUESTION_ID,
      rawAnswer: 'Short walks after lunch felt easy to stick with this week.',
      habitVersion: 'v2',
      timestamp: answeredTs,
    }).store;
  } else {
    // Ensure last week's review entries are cleared for explicit unanswered state
    const cleanedReviews: PlanFoundationStore['weeklyReviews'] = {};
    for (const [k, v] of Object.entries(store.weeklyReviews)) {
      if (v.weekStartKey !== lastWeek.weekStartKey) {
        cleanedReviews[k] = v;
      }
    }
    store = {
      ...store,
      weeklyReviews: cleanedReviews,
    };
  }

  return {
    store,
    activeDateKey: activeCandidate,
    restDateKey,
    emptyDateKey,
    lastWeekStartKey: lastWeek.weekStartKey,
    currentWeekStartKey: currentWeek.weekStartKey,
  };
}

export type CycleDebugPreset =
  | 'standard'
  | 'avg_pace'
  | 'early'
  | 'zero'
  | 'missing'
  | 'paused'
  | 'ended'
  | 'below_band'
  | 'day7_neck'
  | 'expired_review'
  | 'target_reached';

export function buildCycleDebugStore(
  preset: CycleDebugPreset,
  referenceDate?: Date
): PlanFoundationStore {
  const now = referenceDate ?? new Date();
  const localToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const base = buildDebugPlanBundle({ referenceDate: localToday }).store;

  const isNeckCyclePreset =
    preset === 'day7_neck' || preset === 'expired_review' || preset === 'target_reached';

  const T = isNeckCyclePreset ? 14 : 28;
  const startOffsetDays =
    preset === 'early'
      ? -4
      : preset === 'ended'
      ? -27
      : preset === 'day7_neck'
      ? -6
      : preset === 'expired_review'
      ? -13
      : preset === 'target_reached'
      ? -9
      : -13;
  const cycleStartDateKey = toLocalDateKey(addLocalDays(localToday, startOffsetDays));
  const trackingStartDateKey = toLocalDateKey(addLocalDays(localToday, -42));

  const dayOffsetsMap: Record<CycleDebugPreset, number[]> = {
    // 9 sessions spread across Day 1..Day 14 (offsets 0..13 from start)
    standard: [0, 2, 3, 5, 7, 8, 10, 12, 13],
    avg_pace: [],
    // 2 sessions in Day 1..Day 5
    early: [1, 3],
    zero: [],
    missing: [0, 3, 6],
    paused: [0, 2, 3, 5, 7, 8, 10, 12, 13],
    // 17 sessions across Day 1..Day 28
    ended: [0, 1, 3, 5, 6, 8, 10, 11, 13, 15, 16, 18, 20, 21, 23, 25, 27],
    // 3 sessions in Day 1..Day 14 (< 6 lower bound)
    below_band: [1, 6, 11],
    // Day 7 of 14: 4 sessions completed
    day7_neck: [0, 2, 4, 6],
    // Day 14 of 14: 7 sessions completed (cycle ended, unconfirmed!)
    expired_review: [0, 2, 4, 6, 8, 10, 12],
    // Day 10 of 14: 8/8 target reached (unconfirmed!)
    target_reached: [0, 1, 2, 4, 5, 6, 8, 9],
  };

  const cycleStartDate = addLocalDays(localToday, startOffsetDays);
  const targetOffsets = dayOffsetsMap[preset];
  const baseCommitment = base.commitment!;
  const neckCommitmentId = `commitment::cycle::neck-${preset}`;
  const effectiveCommitmentId = isNeckCyclePreset ? neckCommitmentId : baseCommitment.id;
  const primaryHabitId = isNeckCyclePreset
    ? `habit::neck-${preset}`
    : baseCommitment.strategies?.[0]?.habitId ?? 'habit-debug-walk';

  const generatedCompletions: PlanFoundationStore['taskCompletions'] = targetOffsets.map(
    (dayOffset, idx) => {
      const dateObj = addLocalDays(cycleStartDate, dayOffset);
      const dKey = toLocalDateKey(dateObj);
      const completedAt = new Date(
        dateObj.getFullYear(),
        dateObj.getMonth(),
        dateObj.getDate(),
        15,
        10
      ).toISOString();
      return {
        id: `debug-cycle-tc-${preset}-${idx + 1}`,
        logicalTaskId: `debug-cycle-logical-${preset}-${idx + 1}`,
        dateKey: dKey,
        completedAt,
        hasExactTimestamp: true,
        status: 'done',
        cardId: isNeckCyclePreset ? 'desk_stiffness_relief' : 'lunch_break_reset',
        planId: isNeckCyclePreset ? 'desk_stiffness_relief' : 'lunch_break_reset',
        originalPlanId: isNeckCyclePreset ? 'desk_stiffness_relief' : 'lunch_break_reset',
        replacedFromPlanIds: [],
        title: isNeckCyclePreset ? '3-min seated desk release' : 'Lunch break reset',
        exerciseSegments: [
          {
            exerciseType: isNeckCyclePreset ? 'stretch' : 'walk',
            title: isNeckCyclePreset ? 'Upper trap stretch' : 'Easy walk',
            plannedDurationMinutes: isNeckCyclePreset ? 3 : 8,
            actualDurationMinutes: isNeckCyclePreset ? 3 : 8,
            durationTrust: 'measured',
            linkedHabitId: primaryHabitId,
          },
        ],
        linkedHabitIds: [primaryHabitId],
        commitmentId: isNeckCyclePreset ? effectiveCommitmentId : undefined,
        actionTier: 'regular',
        actionVersion: 'v1',
        source: 'today',
      };
    }
  );

  // Preserve a Day 0 standalone first practice record to verify strict isolation across cycle transitions
  if (isNeckCyclePreset) {
    const day0Date = addLocalDays(cycleStartDate, -1);
    const day0Key = toLocalDateKey(day0Date);
    generatedCompletions.unshift({
      id: `debug-day0-standalone-${preset}`,
      logicalTaskId: `debug-day0-standalone-logical-${preset}`,
      dateKey: day0Key,
      completedAt: new Date(
        day0Date.getFullYear(),
        day0Date.getMonth(),
        day0Date.getDate(),
        14,
        0
      ).toISOString(),
      hasExactTimestamp: true,
      status: 'done',
      cardId: 'day0_first_practice',
      planId: 'day0_first_practice',
      originalPlanId: 'day0_first_practice',
      replacedFromPlanIds: [],
      title: 'Day 0 first seated release',
      exerciseSegments: [
        {
          exerciseType: 'stretch',
          title: 'Neck roll',
          plannedDurationMinutes: 3,
          actualDurationMinutes: 3,
          durationTrust: 'measured',
        },
      ],
      linkedHabitIds: [],
      isFirstPracticeStandalone: true,
      actionTier: 'regular',
      actionVersion: 'v1',
      source: 'today',
    });
  }

  // Add one duplicate logicalTaskId and one undone record on standard to prove exact deduplication (N stays 9)
  if (preset === 'standard' && generatedCompletions.length > 0) {
    generatedCompletions.push({
      ...generatedCompletions[0],
      id: 'debug-cycle-tc-standard-dup',
      completedAt: new Date(cycleStartDate.getTime() + 14 * 3600 * 1000).toISOString(),
    });
    generatedCompletions.push({
      ...generatedCompletions[1],
      id: 'debug-cycle-tc-standard-undone',
      logicalTaskId: 'debug-cycle-logical-standard-undone',
      status: 'undone',
      undoneAt: new Date(cycleStartDate.getTime() + 36 * 3600 * 1000).toISOString(),
    });
  }

  const updatedCommitment: PlanFoundationStore['commitment'] = isNeckCyclePreset
    ? {
        ...baseCommitment,
        id: effectiveCommitmentId,
        summary: 'Daily Neck & Shoulder Relief',
        originalIntent: 'Need something quick to loosen my shoulders without leaving my chair.',
        strategySummary: '3-min seated desk release · Weekday afternoon breaks',
        whenCue: 'Weekday afternoon breaks',
        whatYouDo: '3-min seated desk release',
        movements: [
          { name: 'Upper trap stretch', durationSeconds: 60 },
          { name: 'Chest opener', durationSeconds: 60 },
          { name: 'Wrist release', durationSeconds: 60 },
        ],
        durationMinutes: 3,
        seatedOnly: true,
        strategies: [
          {
            habitId: primaryHabitId,
            label: '3-min seated desk release',
            regularAction: '3-min seated desk release',
            minimumAction: '2-min seated desk release',
            cueTiming: 'Weekday afternoon breaks',
            frequencyDescription: 'Weekday afternoon breaks',
            frequencyIsDescriptiveOnly: true,
            version: 'v1',
            confirmedAt: cycleStartDate.toISOString(),
          },
        ],
        status: 'active',
        completedAt: null,
        completedCycleSummary: null,
        observationWindow: '14 days',
        cycleLengthDays: 14,
        cycleStartDateKey,
        targetSessions: 8,
        dailyBreakdownKnown: true,
        cumulativeCompletedOverride: null,
        source: 'user',
      }
    : {
        ...baseCommitment,
        status:
          preset === 'paused'
            ? 'paused'
            : preset === 'ended'
            ? 'completed'
            : 'active',
        completedAt: preset === 'ended' ? localToday.toISOString() : null,
        observationWindow: '28 days',
        cycleLengthDays: T,
        cycleStartDateKey,
        targetSessions: 16,
        dailyBreakdownKnown: preset === 'avg_pace' ? false : true,
        cumulativeCompletedOverride: preset === 'avg_pace' ? 9 : null,
      };

  const unknownRanges =
    preset === 'missing'
      ? [
          {
            startDateKey: toLocalDateKey(addLocalDays(localToday, -8)),
            endDateKey: toLocalDateKey(addLocalDays(localToday, -5)),
            reason: 'sync_gap',
          },
        ]
      : [];

  return {
    ...base,
    commitment: updatedCommitment,
    pastCommitments: isNeckCyclePreset ? [] : base.pastCommitments,
    taskCompletions: generatedCompletions,
    coverage: {
      ...base.coverage,
      trackingStartDateKey,
      trackingStartSource: 'commitment_created',
      unknownRanges,
      failedLoadRanges: [],
    },
  };
}

export function buildDebugPreferences(): PreferenceItem[] {
  return [
    {
      id: 'debug-pref-session-length',
      category: 'feels_right',
      title: 'Session length',
      summary: '10–15 min',
      shortTag: '10–15 min',
      howItHelps: 'Guides default movement duration.',
      learnedFrom: 'Saved by you.',
      updatedAt: 'Saved in Debug',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'session_length',
      sessionLength: { mode: 'range', minMinutes: 10, maxMinutes: 15 },
    },
    {
      id: 'debug-pref-best-time',
      category: 'feels_right',
      title: 'Best time',
      summary: '12:00–14:00',
      shortTag: '12:00–14:00',
      howItHelps: 'Helps suggest movement when it fits best.',
      learnedFrom: 'Saved by you.',
      updatedAt: 'Saved in Debug',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'best_time',
      bestTime: { mode: 'window', startMinutes: 12 * 60, endMinutes: 14 * 60 },
    },
    {
      id: 'debug-pref-where',
      category: 'feels_right',
      title: 'Where',
      summary: 'Home · Outdoors',
      shortTag: 'Home · Outdoors',
      howItHelps: 'Prioritizes spaces you like to move in.',
      learnedFrom: 'Saved by you.',
      updatedAt: 'Saved in Debug',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'where',
      where: { places: ['home', 'outdoors'] },
    },
    {
      id: 'debug-pref-activities',
      category: 'feels_right',
      title: 'Activities',
      summary: 'Everyday Movement & Play, Stretch & Release',
      shortTag: 'Everyday Movement & Play, Stretch & Release',
      howItHelps: 'Leans toward movement styles you enjoy.',
      learnedFrom: 'Saved by you.',
      updatedAt: 'Saved in Debug',
      isConfirmed: true,
      source: 'user_explicit',
      prefKind: 'activities',
      activities: { selected: ['walking', 'flexibility'] },
    },
  ];
}

export const DEBUG_NOVA_ATTACHMENT_IMAGE_DATA_URL =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#D7D3FA"/>
          <stop offset="100%" stop-color="#6F6AC4"/>
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="20" fill="url(#g)"/>
      <circle cx="42" cy="42" r="14" fill="#FFFFFF" fill-opacity="0.82"/>
      <path d="M16 96 L48 64 L70 84 L86 68 L104 96 Z" fill="#FFFFFF" fill-opacity="0.72"/>
    </svg>`
  );

/* ============================================================================
   LocalStorage Sandbox Snapshot (Belt-and-Suspenders Isolation for Debug Mode)
   ============================================================================ */

export interface LocalStorageSnapshot {
  entries: Record<string, string>;
}

export function captureLocalStorageSnapshot(): LocalStorageSnapshot {
  const entries: Record<string, string> = {};
  if (typeof window === 'undefined' || !window.localStorage) {
    return { entries };
  }
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key !== null) {
        const val = window.localStorage.getItem(key);
        if (val !== null) {
          entries[key] = val;
        }
      }
    }
  } catch {
    // ignore storage access issues
  }
  return { entries };
}

export function restoreLocalStorageSnapshot(snapshot: LocalStorageSnapshot | null): void {
  if (!snapshot || typeof window === 'undefined' || !window.localStorage) return;
  try {
    const existingKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key !== null) existingKeys.push(key);
    }
    for (const key of existingKeys) {
      if (!(key in snapshot.entries)) {
        window.localStorage.removeItem(key);
      }
    }
    for (const [key, value] of Object.entries(snapshot.entries)) {
      if (window.localStorage.getItem(key) !== value) {
        window.localStorage.setItem(key, value);
      }
    }
  } catch {
    // ignore storage restore issues
  }
}
