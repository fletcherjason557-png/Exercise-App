import React, { useState, useMemo } from 'react';
import {
  Waves,
  Plus,
  Youtube,
  CheckCircle2,
  Clock,
  Target,
  Trash2,
  Edit3,
  X,
  Save,
  TrendingUp,
  Award,
  Sparkles,
  Calendar,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import confetti from 'canvas-confetti';
import {
  SwimSession,
  SwimCoachingLesson,
  SwimFocusArea,
  SwimBreathingPattern,
} from '../types';
import {
  SWIM_GOAL_MINUTES,
  FRONT_CRAWL_LESSONS,
  ROAD_TO_30_STAGES,
} from '../data/swimCoaching';
import { getSwimSessions, saveSwimSession, deleteSwimSession } from '../utils/storage';

interface SwimmingTrackerProps {
  onOpenSwimVideo: (lesson: SwimCoachingLesson) => void;
}

const FOCUS_AREAS: SwimFocusArea[] = [
  'Breathing',
  'Body Position',
  'Catch & Pull',
  '2-Beat Kick',
  'Pacing & Endurance',
];

const BREATHING_PATTERNS: SwimBreathingPattern[] = [
  'Every 2',
  'Every 3 (Bilateral)',
  'Every 4',
  'Mixed',
];

const EFFORT_LABELS: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: '1 · Effortless',
  2: '2 · Calm Aerobic',
  3: '3 · Steady',
  4: '4 · Hard',
  5: '5 · Breathless',
};

function formatPacePer100m(distanceMeters: number, totalMinutes: number): string {
  if (!distanceMeters || distanceMeters <= 0 || !totalMinutes || totalMinutes <= 0) return '—';
  const secsPer100m = (totalMinutes * 60) / (distanceMeters / 100);
  const mins = Math.floor(secsPer100m / 60);
  const secs = Math.round(secsPer100m % 60);
  if (secs === 60) return `${mins + 1}:00 /100m`;
  return `${mins}:${secs.toString().padStart(2, '0')} /100m`;
}

export const SwimmingTracker: React.FC<SwimmingTrackerProps> = ({ onOpenSwimVideo }) => {
  const [sessions, setSessions] = useState<SwimSession[]>(() => getSwimSessions());
  const [activeSubTab, setActiveSubTab] = useState<'log' | 'videos' | 'roadmap'>('log');
  const [pillarFilter, setPillarFilter] = useState<'All' | SwimFocusArea>('All');

  // Modal state for logging/editing a swim session
  const [showLogModal, setShowLogModal] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [dateInput, setDateInput] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [poolLength, setPoolLength] = useState<number>(25);
  const [totalMinutes, setTotalMinutes] = useState<number>(20);
  const [continuousMins, setContinuousMins] = useState<number>(5);
  const [lengthsCompleted, setLengthsCompleted] = useState<number>(20);
  const [frontCrawlOnly, setFrontCrawlOnly] = useState<boolean>(true);
  const [breathingPattern, setBreathingPattern] = useState<SwimBreathingPattern>('Every 3 (Bilateral)');
  const [effortRating, setEffortRating] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [focusArea, setFocusArea] = useState<SwimFocusArea>('Breathing');
  const [notes, setNotes] = useState<string>('');

  // Telemetry & Progress calculations
  const bestContinuousMins = useMemo(
    () => sessions.reduce((max, s) => Math.max(max, s.continuousFrontCrawlMins || 0), 0),
    [sessions]
  );

  const totalDistanceMeters = useMemo(
    () => sessions.reduce((sum, s) => sum + (s.totalDistanceMeters || 0), 0),
    [sessions]
  );

  const totalSwimMinutes = useMemo(
    () => sessions.reduce((sum, s) => sum + (s.totalMinutes || 0), 0),
    [sessions]
  );

  const avgPace = formatPacePer100m(totalDistanceMeters, totalSwimMinutes);
  const goalProgressPct = Math.min(100, Math.round((bestContinuousMins / SWIM_GOAL_MINUTES) * 100));

  const currentStage = useMemo(() => {
    const nextUnfinished = ROAD_TO_30_STAGES.find((st) => bestContinuousMins < st.targetContinuousMins);
    return nextUnfinished || ROAD_TO_30_STAGES[ROAD_TO_30_STAGES.length - 1];
  }, [bestContinuousMins]);

  const currentStageLesson = useMemo(
    () => FRONT_CRAWL_LESSONS.find((l) => l.id === currentStage.recommendedLessonId) || FRONT_CRAWL_LESSONS[0],
    [currentStage]
  );

  const filteredLessons = useMemo(
    () =>
      pillarFilter === 'All'
        ? FRONT_CRAWL_LESSONS
        : FRONT_CRAWL_LESSONS.filter((l) => l.pillar === pillarFilter),
    [pillarFilter]
  );

  const progressChartData = useMemo(
    () =>
      [...sessions]
        .reverse()
        .map((s) => ({
          date: new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          continuous: s.continuousFrontCrawlMins,
          total: s.totalMinutes,
          distance: s.totalDistanceMeters,
        })),
    [sessions]
  );

  const openNewSessionModal = () => {
    setEditingSessionId(null);
    setDateInput(new Date().toISOString().slice(0, 10));
    setPoolLength(sessions[0]?.poolLengthMeters || 25);
    setTotalMinutes(sessions[0]?.totalMinutes || 20);
    setContinuousMins(sessions[0]?.continuousFrontCrawlMins || 5);
    setLengthsCompleted(sessions[0]?.lengthsCompleted || 20);
    setFrontCrawlOnly(true);
    setBreathingPattern(sessions[0]?.breathingPattern || 'Every 3 (Bilateral)');
    setEffortRating(3);
    setFocusArea(currentStageLesson.pillar);
    setNotes('');
    setShowLogModal(true);
  };

  const openEditSessionModal = (s: SwimSession) => {
    setEditingSessionId(s.id);
    setDateInput(s.date.slice(0, 10));
    setPoolLength(s.poolLengthMeters);
    setTotalMinutes(s.totalMinutes);
    setContinuousMins(s.continuousFrontCrawlMins);
    setLengthsCompleted(s.lengthsCompleted);
    setFrontCrawlOnly(s.frontCrawlOnly);
    setBreathingPattern(s.breathingPattern);
    setEffortRating(s.effortRating);
    setFocusArea(s.focusArea);
    setNotes(s.notes || '');
    setShowLogModal(true);
  };

  const handleSaveSession = () => {
    const safePool = Math.max(10, poolLength || 25);
    const safeLengths = Math.max(0, lengthsCompleted || 0);
    const safeTotalMins = Math.max(1, totalMinutes || 1);
    const safeContMins = Math.min(safeTotalMins, Math.max(0, continuousMins || 0));

    const entry: SwimSession = {
      id: editingSessionId || `swim-${Date.now()}`,
      date: new Date(`${dateInput}T12:00:00`).toISOString(),
      poolLengthMeters: safePool,
      totalMinutes: safeTotalMins,
      continuousFrontCrawlMins: safeContMins,
      lengthsCompleted: safeLengths,
      totalDistanceMeters: safeLengths * safePool,
      frontCrawlOnly,
      breathingPattern,
      effortRating,
      focusArea,
      notes: notes.trim() || undefined,
    };

    const previousBest = bestContinuousMins;
    const updated = saveSwimSession(entry);
    setSessions(updated);
    setShowLogModal(false);

    // Celebrate reaching the 30-min front crawl goal or setting a new milestone!
    if (safeContMins >= SWIM_GOAL_MINUTES && previousBest < SWIM_GOAL_MINUTES) {
      try {
        confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } });
      } catch {
        // fallback
      }
    }
  };

  const handleDeleteSession = (id: string) => {
    if (confirm('Delete this swim session from your log?')) {
      setSessions(deleteSwimSession(id));
    }
  };

  const computedModalDistance = Math.max(0, lengthsCompleted || 0) * Math.max(10, poolLength || 25);

  return (
    <div className="space-y-6 pb-12 text-[#111318]">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-sky-700">
            Front Crawl Endurance &middot; 30-Minute Goal
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
            Swimming &amp; Technique Coach
          </h1>
          <p className="text-sm text-slate-500 max-w-2xl leading-relaxed">
            Log your pool sessions, build unbroken front crawl endurance toward 30 minutes nonstop, and study curated technique videos and pool drills.
          </p>
        </div>

        <button
          id="log-swim-session-btn"
          onClick={openNewSessionModal}
          className="px-5 py-2.5 bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center gap-2 self-start md:self-auto"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" /> Log Swim Session
        </button>
      </div>

      {/* 30-Minute Continuous Front Crawl Goal Card */}
      <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Target className="w-3.5 h-3.5 text-sky-700" />
                30-Minute Continuous Front Crawl Target
              </span>
              <span className="font-mono text-xs font-bold text-sky-800 tabular-nums">
                {goalProgressPct}% Complete
              </span>
            </div>

            <div className="flex items-baseline gap-2">
              <span className="text-3xl sm:text-4xl font-mono font-extrabold text-[#111318] tabular-nums">
                {bestContinuousMins}
              </span>
              <span className="text-sm font-mono font-semibold text-slate-400">
                / {SWIM_GOAL_MINUTES} mins unbroken
              </span>
              {bestContinuousMins >= SWIM_GOAL_MINUTES && (
                <span className="ml-2 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold">
                  <Award className="w-3.5 h-3.5" /> Goal Achieved
                </span>
              )}
            </div>

            <div className="h-2.5 w-full bg-[#f1f1ed] rounded-full overflow-hidden">
              <div
                className="h-full bg-sky-700 rounded-full transition-all duration-500"
                style={{ width: `${goalProgressPct}%` }}
              />
            </div>

            {/* Milestone ticks */}
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 pt-0.5">
              <span>0m</span>
              <span>5m</span>
              <span>10m</span>
              <span>15m</span>
              <span>20m</span>
              <span className="font-bold text-sky-700">30m</span>
            </div>
          </div>

          <div className="hidden lg:block h-20 w-px bg-slate-900/[0.08]" />

          {/* Swim Telemetry Summary */}
          <div className="grid grid-cols-3 gap-4 lg:min-w-[320px]">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Distance</div>
              <div className="text-lg font-mono font-bold text-[#111318] tabular-nums mt-0.5">
                {totalDistanceMeters >= 1000
                  ? `${(totalDistanceMeters / 1000).toFixed(2)} km`
                  : `${totalDistanceMeters} m`}
              </div>
              <div className="text-[11px] text-slate-500">{sessions.length} sessions</div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Avg Pace</div>
              <div className="text-lg font-mono font-bold text-[#111318] tabular-nums mt-0.5">
                {avgPace.replace(' /100m', '')}
              </div>
              <div className="text-[11px] text-slate-500">per 100m</div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Focus Stage</div>
              <div className="text-lg font-mono font-bold text-sky-800 tabular-nums mt-0.5">
                Stage {currentStage.stage}
              </div>
              <div className="text-[11px] text-slate-500">Target {currentStage.targetContinuousMins}m</div>
            </div>
          </div>
        </div>

        {/* Next Recommended Pool Focus Strip */}
        <div className="pt-4 border-t border-slate-900/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-800 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Next Pool Focus · Stage {currentStage.stage}: {currentStage.title}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-[#111318]">Main Set:</strong> {currentStage.mainSet}
            </p>
          </div>
          <button
            onClick={() => onOpenSwimVideo(currentStageLesson)}
            className="px-3.5 py-2 bg-white hover:bg-red-50 text-[#111318] hover:text-red-700 border border-slate-900/[0.12] hover:border-red-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
          >
            <Youtube className="w-3.5 h-3.5 text-red-600" /> Watch Priority Video
          </button>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06]">
          <button
            id="swim-subtab-log"
            onClick={() => setActiveSubTab('log')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSubTab === 'log'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            Sessions &amp; Progress ({sessions.length})
          </button>
          <button
            id="swim-subtab-videos"
            onClick={() => setActiveSubTab('videos')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              activeSubTab === 'videos'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Youtube className="w-3.5 h-3.5 text-red-600" /> Technique Videos ({FRONT_CRAWL_LESSONS.length})
          </button>
          <button
            id="swim-subtab-roadmap"
            onClick={() => setActiveSubTab('roadmap')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all ${
              activeSubTab === 'roadmap'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            30-Min Pool Plan (6 Stages)
          </button>
        </div>
      </div>

      {/* TAB 1: SESSIONS & PROGRESS */}
      {activeSubTab === 'log' && (
        <div className="space-y-5">
          {/* Continuous Front Crawl Trend Chart */}
          {progressChartData.length > 0 && (
            <div className="surface-card rounded-2xl p-5 space-y-4">
              <div>
                <h2 className="text-sm font-bold text-[#111318] flex items-center gap-2 tracking-tight">
                  <TrendingUp className="w-4 h-4 text-sky-700" /> Continuous Front Crawl Progression
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Longest unbroken front crawl duration (mins) per swim toward your 30-minute target
                </p>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={progressChartData}>
                    <defs>
                      <linearGradient id="swimGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0369a1" stopOpacity={0.2} />
                        <stop offset="95%" stopColor="#0369a1" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis
                      stroke="#94a3b8"
                      fontSize={11}
                      tickLine={false}
                      axisLine={false}
                      domain={[0, Math.max(30, bestContinuousMins + 2)]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: 'rgba(15, 23, 42, 0.1)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.12)',
                      }}
                    />
                    <ReferenceLine
                      y={SWIM_GOAL_MINUTES}
                      stroke="#059669"
                      strokeDasharray="4 4"
                      label={{ value: '30m Goal', position: 'insideTopRight', fill: '#059669', fontSize: 11 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="continuous"
                      name="Continuous Front Crawl (min)"
                      stroke="#0369a1"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#swimGrad)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {/* Swim Session Log */}
          {sessions.length === 0 ? (
            <div className="surface-card rounded-2xl p-12 text-center space-y-3">
              <Waves className="w-8 h-8 text-sky-700/40 mx-auto" />
              <div>
                <h2 className="text-sm font-bold text-[#111318]">No Swim Sessions Logged Yet</h2>
                <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
                  Log your first pool swim to track your longest unbroken front crawl block, pace per 100m, breathing cadence, and distance.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1">
                <button
                  onClick={openNewSessionModal}
                  className="px-4 py-2 bg-sky-700 hover:bg-sky-800 text-white text-xs font-semibold rounded-xl transition-colors"
                >
                  Log First Swim
                </button>
                <button
                  onClick={() => setActiveSubTab('videos')}
                  className="px-4 py-2 bg-white hover:bg-slate-50 text-[#111318] text-xs font-semibold rounded-xl border border-slate-900/[0.12] transition-colors"
                >
                  Watch Front Crawl Guides
                </button>
              </div>
            </div>
          ) : (
            <div className="surface-card rounded-2xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-900/[0.06] flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#111318] tracking-tight">Recorded Swim Sessions</h2>
                <span className="text-xs font-mono text-slate-400 tabular-nums">{sessions.length} total</span>
              </div>

              <div className="divide-y divide-slate-900/[0.06]">
                {sessions.map((s) => {
                  const dateLabel = new Date(s.date).toLocaleDateString(undefined, {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  });
                  const paceStr = formatPacePer100m(s.totalDistanceMeters, s.totalMinutes);

                  return (
                    <div
                      key={s.id}
                      className="px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#fafaf8] transition-colors"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-[#111318] flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" /> {dateLabel}
                          </span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-900/[0.08]">
                            Focus: {s.focusArea}
                          </span>
                          {s.frontCrawlOnly && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                              100% Front Crawl
                            </span>
                          )}
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                            Breathing: {s.breathingPattern}
                          </span>
                        </div>

                        {s.notes && (
                          <p className="text-xs text-slate-600 leading-relaxed">{s.notes}</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between lg:justify-end gap-5 shrink-0">
                        <div className="grid grid-cols-4 gap-4 text-left sm:text-right font-mono tabular-nums">
                          <div>
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">
                              Unbroken
                            </div>
                            <div className="text-sm font-bold text-sky-800">{s.continuousFrontCrawlMins}m</div>
                          </div>
                          <div>
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">
                              Total
                            </div>
                            <div className="text-sm font-semibold text-[#111318]">{s.totalMinutes}m</div>
                          </div>
                          <div>
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">
                              Distance
                            </div>
                            <div className="text-sm font-semibold text-[#111318]">
                              {s.totalDistanceMeters}m
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {s.lengthsCompleted}×{s.poolLengthMeters}m
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-sans font-bold uppercase tracking-wider text-slate-400">
                              Pace
                            </div>
                            <div className="text-sm font-semibold text-[#111318]">
                              {paceStr.replace(' /100m', '')}
                            </div>
                            <div className="text-[10px] text-slate-400">RPE {s.effortRating}/5</div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => openEditSessionModal(s)}
                            className="p-1.5 text-slate-400 hover:text-[#111318] hover:bg-slate-100 rounded-lg transition-colors"
                            title="Edit Swim Session"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteSession(s.id)}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Swim Session"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: TECHNIQUE VIDEO GUIDANCE */}
      {activeSubTab === 'videos' && (
        <div className="space-y-5">
          {/* Pillar Filter Strip */}
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', ...FOCUS_AREAS] as const).map((pillar) => {
              const active = pillarFilter === pillar;
              return (
                <button
                  key={pillar}
                  onClick={() => setPillarFilter(pillar)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
                    active
                      ? 'bg-[#111318] text-white border-[#111318]'
                      : 'bg-white text-slate-600 border-slate-900/[0.1] hover:border-slate-900/25 hover:text-[#111318]'
                  }`}
                >
                  {pillar}
                </button>
              );
            })}
          </div>

          {/* Coaching Video Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredLessons.map((lesson) => (
              <div
                key={lesson.id}
                className="surface-card-interactive rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-900/[0.08]">
                        {lesson.pillar}
                      </span>
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                        {lesson.level}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium text-slate-400">{lesson.channel}</span>
                  </div>

                  <div>
                    <h3 className="text-[15px] font-bold text-[#111318] tracking-tight">{lesson.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed mt-1">{lesson.summary}</p>
                  </div>

                  <ul className="space-y-1.5 pt-1">
                    {lesson.keyCues.map((cue, idx) => (
                      <li key={idx} className="text-xs text-slate-700 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-sky-700 mt-1.5 shrink-0" />
                        <span className="leading-relaxed">{cue}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="px-3.5 py-2.5 bg-[#f6f6f3] rounded-xl text-xs text-slate-700">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-0.5">
                      Pool Drill
                    </span>
                    <span className="font-medium text-[#111318]">{lesson.poolDrill}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-900/[0.06] flex items-center justify-between">
                  <span className="text-[11px] text-slate-400">Embedded coaching video</span>
                  <button
                    onClick={() => onOpenSwimVideo(lesson)}
                    className="px-3.5 py-2 bg-[#111318] hover:bg-slate-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Youtube className="w-3.5 h-3.5 text-red-400" /> Watch Video Guide
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: 6-STAGE ROAD TO 30-MINUTE FRONT CRAWL */}
      {activeSubTab === 'roadmap' && (
        <div className="space-y-4">
          {ROAD_TO_30_STAGES.map((stage) => {
            const isCompleted = bestContinuousMins >= stage.targetContinuousMins;
            const isCurrent = stage.stage === currentStage.stage && !isCompleted;
            const lesson =
              FRONT_CRAWL_LESSONS.find((l) => l.id === stage.recommendedLessonId) || FRONT_CRAWL_LESSONS[0];

            return (
              <div
                key={stage.stage}
                className={`surface-card rounded-2xl p-5 sm:p-6 space-y-4 relative overflow-hidden ${
                  isCurrent ? 'ring-1 ring-sky-700/25' : ''
                }`}
              >
                {isCurrent && <div className="absolute top-0 inset-x-0 h-[3px] bg-sky-700" />}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center font-mono text-xs font-bold shrink-0 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isCurrent
                          ? 'bg-sky-700 text-white'
                          : 'bg-[#f1f1ed] text-slate-500'
                      }`}
                    >
                      {isCompleted ? <CheckCircle2 className="w-4 h-4" /> : `0${stage.stage}`}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-[#111318] tracking-tight">{stage.title}</h3>
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-700">
                          Target: {stage.targetContinuousMins} min continuous
                        </span>
                        {isCurrent && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-900/[0.08]">
                            Current Stage
                          </span>
                        )}
                        {isCompleted && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                            Unlocked
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">{stage.goalSummary}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => onOpenSwimVideo(lesson)}
                    className="px-3.5 py-2 bg-white hover:bg-red-50 text-[#111318] hover:text-red-700 border border-slate-900/[0.12] hover:border-red-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 self-start sm:self-auto"
                  >
                    <Youtube className="w-3.5 h-3.5 text-red-600" /> {lesson.pillar} Video
                  </button>
                </div>

                {/* Pool Session Blueprint */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 border-t border-slate-900/[0.06] text-xs">
                  <div className="p-3 bg-[#f6f6f3] rounded-xl space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">1. Warm-Up</div>
                    <p className="text-slate-700 leading-relaxed">{stage.warmUp}</p>
                  </div>
                  <div className="p-3 bg-[#f6f6f3] rounded-xl space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-700">2. Technique Drills</div>
                    <p className="text-slate-700 leading-relaxed">{stage.drillSet}</p>
                  </div>
                  <div className="p-3 bg-sky-950/[0.035] border border-sky-900/[0.08] rounded-xl space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800">3. Main Set</div>
                    <p className="text-[#111318] font-medium leading-relaxed">{stage.mainSet}</p>
                  </div>
                  <div className="p-3 bg-[#f6f6f3] rounded-xl space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">4. Cool-Down</div>
                    <p className="text-slate-700 leading-relaxed">{stage.coolDown}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LOG / EDIT SWIM SESSION MODAL */}
      {showLogModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
          <div className="surface-modal rounded-2xl max-w-xl w-full p-6 space-y-5 max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-900/[0.07]">
              <div>
                <h3 className="text-base font-bold text-[#111318] tracking-tight">
                  {editingSessionId ? 'Edit Swim Session' : 'Log Swim Session'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Track your continuous front crawl progress toward 30 minutes.
                </p>
              </div>
              <button
                onClick={() => setShowLogModal(false)}
                className="p-1.5 text-slate-400 hover:text-[#111318] hover:bg-slate-100 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Date
                  </label>
                  <input
                    type="date"
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="w-full input-pro px-3 py-2 text-xs font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Pool Length
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[25, 50].map((len) => (
                      <button
                        key={len}
                        type="button"
                        onClick={() => setPoolLength(len)}
                        className={`flex-1 py-2 rounded-lg text-xs font-mono font-semibold border transition-colors ${
                          poolLength === len
                            ? 'bg-[#111318] text-white border-[#111318]'
                            : 'bg-white text-slate-700 border-slate-900/[0.12] hover:bg-slate-50'
                        }`}
                      >
                        {len}m
                      </button>
                    ))}
                    <input
                      type="number"
                      min="10"
                      value={poolLength}
                      onChange={(e) => setPoolLength(parseInt(e.target.value, 10) || 25)}
                      className="w-16 input-pro px-2 py-2 text-xs font-mono font-bold text-center"
                      title="Custom pool length in meters"
                    />
                  </div>
                </div>
              </div>

              {/* Primary Goal Metric + Total Duration + Lengths */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-sky-800 uppercase tracking-wider text-[11px] mb-1.5">
                    Unbroken Front Crawl (min) *
                  </label>
                  <input
                    id="swim-continuous-mins-input"
                    type="number"
                    min="0"
                    max="180"
                    value={continuousMins}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                      setContinuousMins(val);
                      if (val > totalMinutes) setTotalMinutes(val);
                    }}
                    className="w-full input-pro px-3 py-2 text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Total Swim Time (min)
                  </label>
                  <input
                    id="swim-total-mins-input"
                    type="number"
                    min="1"
                    max="240"
                    value={totalMinutes}
                    onChange={(e) => setTotalMinutes(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-full input-pro px-3 py-2 text-sm font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Lengths ({computedModalDistance}m)
                  </label>
                  <input
                    id="swim-lengths-input"
                    type="number"
                    min="0"
                    value={lengthsCompleted}
                    onChange={(e) => setLengthsCompleted(Math.max(0, parseInt(e.target.value, 10) || 0))}
                    className="w-full input-pro px-3 py-2 text-sm font-mono font-bold"
                  />
                </div>
              </div>

              {/* Live Calculated Pace Preview */}
              <div className="px-3.5 py-2.5 bg-[#f6f6f3] rounded-xl flex items-center justify-between text-xs font-mono tabular-nums">
                <span className="font-sans text-slate-500">
                  Distance: <strong className="font-mono text-[#111318]">{computedModalDistance} m</strong>
                </span>
                <span className="font-sans text-slate-500">
                  Est. Pace:{' '}
                  <strong className="font-mono text-[#111318]">
                    {formatPacePer100m(computedModalDistance, totalMinutes)}
                  </strong>
                </span>
              </div>

              {/* Stroke Purity & Focus */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Technique Focus Pillar
                  </label>
                  <select
                    value={focusArea}
                    onChange={(e) => setFocusArea(e.target.value as SwimFocusArea)}
                    className="w-full input-pro px-3 py-2 text-xs font-semibold"
                  >
                    {FOCUS_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {area}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Breathing Pattern
                  </label>
                  <select
                    value={breathingPattern}
                    onChange={(e) => setBreathingPattern(e.target.value as SwimBreathingPattern)}
                    className="w-full input-pro px-3 py-2 text-xs font-semibold"
                  >
                    {BREATHING_PATTERNS.map((bp) => (
                      <option key={bp} value={bp}>
                        {bp}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Front Crawl Only Checkbox & Effort Selector */}
              <div className="space-y-3">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={frontCrawlOnly}
                    onChange={(e) => setFrontCrawlOnly(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#111318]"
                  />
                  <span className="text-xs font-semibold text-[#111318]">
                    Swam 100% Front Crawl only (no breaststroke / backstroke recovery lengths)
                  </span>
                </label>

                <div>
                  <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                    Breathing &amp; Effort Feel ({EFFORT_LABELS[effortRating]})
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {([1, 2, 3, 4, 5] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setEffortRating(lvl)}
                        className={`py-2 rounded-lg font-mono text-xs font-bold border transition-all ${
                          effortRating === lvl
                            ? 'bg-sky-700 text-white border-sky-700'
                            : 'bg-white text-slate-600 border-slate-900/[0.1] hover:bg-slate-50'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-500 uppercase tracking-wider text-[11px] mb-1.5">
                  Technique Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g., Slowing down the first 4 lengths kept breathing calm; 2-beat kick felt much easier."
                  className="w-full input-pro p-2.5 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-900/[0.07]">
              <button
                onClick={() => setShowLogModal(false)}
                className="px-4 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl border border-slate-900/[0.1]"
              >
                Cancel
              </button>
              <button
                id="save-swim-session-btn"
                onClick={handleSaveSession}
                className="px-5 py-2 bg-sky-700 hover:bg-sky-800 text-white font-semibold text-xs rounded-xl shadow-xs flex items-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" /> Save Swim Session
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
