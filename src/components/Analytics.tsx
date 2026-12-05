import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  TrendingUp,
  Award,
  Flame,
  Clock,
  CheckCircle2,
  Dumbbell,
  Home,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { WorkoutPlan, PlanEnvironment } from '../types';
import { getWorkoutSessions } from '../utils/storage';

interface AnalyticsProps {
  plan: WorkoutPlan;
  allPlans: Record<PlanEnvironment, WorkoutPlan>;
}

export const Analytics: React.FC<AnalyticsProps> = ({ plan, allPlans }) => {
  const allSessions = getWorkoutSessions();
  const [envFilter, setEnvFilter] = useState<'all' | PlanEnvironment>('all');

  const sessions = allSessions.filter((s) => {
    if (envFilter === 'all') return true;
    const sessionEnv: PlanEnvironment =
      s.environment || (s.planId.includes('home') || s.planId.includes('gymproluxe') ? 'home' : 'gym');
    return sessionEnv === envFilter;
  });

  const plansForFilter = envFilter === 'all' ? [allPlans.gym, allPlans.home] : [allPlans[envFilter] || plan];

  const allExerciseNames = Array.from(
    new Set([
      ...plansForFilter.flatMap((p) => p.days.flatMap((d) => d.exercises.map((e) => e.name))),
      ...sessions.flatMap((s) => s.exerciseLogs.map((l) => l.exerciseName)),
    ])
  );

  const [selectedExerciseName, setSelectedExerciseName] = useState<string>(allExerciseNames[0] || '');

  useEffect(() => {
    if (allExerciseNames.length > 0 && !allExerciseNames.includes(selectedExerciseName)) {
      setSelectedExerciseName(allExerciseNames[0]);
    }
  }, [envFilter, allExerciseNames.join('|')]);

  const totalSessions = sessions.length;
  const totalVolume = sessions.reduce(
    (acc, s) => acc + s.exerciseLogs.reduce((sub, log) => sub + log.totalVolume, 0),
    0
  );
  const totalSeconds = sessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
  const totalHours = (totalSeconds / 3600).toFixed(1);

  let totalExCount = 0;
  let fullyCompletedCount = 0;
  let modifiedCount = 0;
  let skippedCount = 0;

  sessions.forEach((s) => {
    s.exerciseLogs.forEach((l) => {
      totalExCount++;
      if (l.status === 'completed') fullyCompletedCount++;
      else if (l.status === 'modified') modifiedCount++;
      else if (l.status === 'skipped') skippedCount++;
    });
  });

  const completionPercent = totalExCount > 0 ? Math.round((fullyCompletedCount / totalExCount) * 100) : 100;

  const sessionVolumeData = [...sessions].reverse().map((s) => {
    const vol = s.exerciseLogs.reduce((sum, l) => sum + l.totalVolume, 0);
    const dateStr = new Date(s.startTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return {
      date: dateStr,
      volume: vol,
      dayName: s.dayName,
      durationMins: Math.round(s.durationSeconds / 60),
    };
  });

  const exerciseProgressData = [...sessions]
    .reverse()
    .map((s) => {
      const log = s.exerciseLogs.find((l) => l.exerciseName === selectedExerciseName);
      const dateStr = new Date(s.startTime).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      if (!log || log.status === 'skipped') {
        return { date: dateStr, maxWeight: 0, totalVol: 0 };
      }
      const maxW = log.sets.reduce((max, set) => Math.max(max, set.actualWeight), 0);
      return {
        date: dateStr,
        maxWeight: maxW,
        totalVol: log.totalVolume,
      };
    })
    .filter((d) => d.maxWeight > 0);

  const pieData = [
    { name: 'Completed', value: fullyCompletedCount, color: '#059669' },
    { name: 'Modified', value: modifiedCount, color: '#d97706' },
    { name: 'Skipped', value: skippedCount, color: '#dc2626' },
  ].filter((d) => d.value > 0);

  const chartAccent = envFilter === 'home' ? '#0f766e' : '#111318';

  return (
    <div className="space-y-6 pb-12 text-[#111318]">
      {/* Page Header & Environment Filter */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
            Performance Telemetry
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111318]">
            Analytics &amp; Mass Trends
          </h1>
          <p className="text-sm text-slate-500">
            Track cumulative volume, consistency, and top-set mass across Gym and Gymproluxe Home sessions.
          </p>
        </div>

        <div className="flex items-center bg-[#f1f1ed] p-0.5 rounded-lg border border-slate-900/[0.06] self-start sm:self-auto">
          <button
            onClick={() => setEnvFilter('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
              envFilter === 'all'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            All ({allSessions.length})
          </button>
          <button
            onClick={() => setEnvFilter('gym')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              envFilter === 'gym'
                ? 'bg-white text-[#111318] shadow-xs border border-slate-900/[0.06]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Dumbbell className="w-3.5 h-3.5" /> Gym
          </button>
          <button
            onClick={() => setEnvFilter('home')}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all flex items-center gap-1.5 ${
              envFilter === 'home'
                ? 'bg-white text-teal-800 shadow-xs border border-teal-900/[0.1]'
                : 'text-slate-500 hover:text-slate-800 border border-transparent'
            }`}
          >
            <Home className="w-3.5 h-3.5" /> Home
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Sessions</span>
            <Award className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#111318] tabular-nums">
            {totalSessions}
          </div>
          <div className="text-xs text-slate-500">Completed workouts</div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Volume</span>
            <Flame className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#111318] tabular-nums">
            {totalVolume.toLocaleString()}
            <span className="text-sm font-medium text-slate-400 ml-1">kg</span>
          </div>
          <div className="text-xs text-slate-500">Logged resistance mass</div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Adherence</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#111318] tabular-nums">
            {completionPercent}%
          </div>
          <div className="text-xs text-slate-500">Completed as planned</div>
        </div>

        <div className="surface-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Time</span>
            <Clock className="w-4 h-4" />
          </div>
          <div className="text-2xl sm:text-3xl font-mono font-bold text-[#111318] tabular-nums">
            {totalHours}
            <span className="text-sm font-medium text-slate-400 ml-1">hrs</span>
          </div>
          <div className="text-xs text-slate-500">Cumulative training time</div>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <BarChart3 className="w-8 h-8 text-slate-300 mx-auto mb-3" />
          <h2 className="text-sm font-bold text-[#111318]">No Workout Data Recorded Yet</h2>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
            Finish a session in the Workout tab to populate your volume progression, completion breakdown, and exercise mass charts.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Session Volume Chart */}
          <div className="lg:col-span-2 surface-card rounded-2xl p-5 space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#111318] flex items-center gap-2 tracking-tight">
                <TrendingUp className="w-4 h-4 text-slate-500" /> Session Volume Progression
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Total resistance volume (kg) moved per session</p>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sessionVolumeData}>
                  <defs>
                    <linearGradient id="volGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={chartAccent} stopOpacity={0.18} />
                      <stop offset="95%" stopColor={chartAccent} stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" vertical={false} />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderColor: 'rgba(15, 23, 42, 0.1)',
                      borderRadius: '10px',
                      fontSize: '12px',
                      boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.12)',
                    }}
                    labelStyle={{ color: '#111318', fontWeight: 700 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="volume"
                    name="Volume (kg)"
                    stroke={chartAccent}
                    strokeWidth={2.2}
                    fillOpacity={1}
                    fill="url(#volGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Completion Breakdown */}
          <div className="surface-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
            <div>
              <h2 className="text-sm font-bold text-[#111318] tracking-tight">Exercise Completion</h2>
              <p className="text-xs text-slate-500 mt-0.5">Completed vs. modified vs. skipped</p>
            </div>

            {pieData.length > 0 && (
              <div className="h-44 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={72}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: 'rgba(15, 23, 42, 0.1)',
                        borderRadius: '10px',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}

            <div className="space-y-2 text-xs pt-3 border-t border-slate-900/[0.06] tabular-nums">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-600" /> Completed
                </span>
                <span className="font-mono font-bold text-[#111318]">{fullyCompletedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-amber-600" /> Modified
                </span>
                <span className="font-mono font-bold text-[#111318]">{modifiedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-slate-600">
                  <span className="w-2 h-2 rounded-full bg-red-600" /> Skipped
                </span>
                <span className="font-mono font-bold text-[#111318]">{skippedCount}</span>
              </div>
            </div>
          </div>

          {/* Individual Exercise Mass Trend */}
          <div className="lg:col-span-3 surface-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#111318] tracking-tight">
                  Exercise Mass Progression
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Top logged mass (kg) per session for a specific exercise
                </p>
              </div>

              <select
                value={selectedExerciseName}
                onChange={(e) => setSelectedExerciseName(e.target.value)}
                className="input-pro px-3 py-2 text-xs font-semibold min-w-[220px]"
              >
                {allExerciseNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {exerciseProgressData.length === 0 ? (
              <div className="p-8 text-center bg-[#f6f6f3] rounded-xl text-xs text-slate-500">
                No recorded mass logs for “{selectedExerciseName}” yet. Complete this movement in a workout to chart progress.
              </div>
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={exerciseProgressData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ecece8" vertical={false} />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        borderColor: 'rgba(15, 23, 42, 0.1)',
                        borderRadius: '10px',
                        fontSize: '12px',
                        boxShadow: '0 8px 24px -6px rgba(15, 23, 42, 0.12)',
                      }}
                    />
                    <Line
                      type="monotone"
                      dataKey="maxWeight"
                      name="Max Mass (kg)"
                      stroke={chartAccent}
                      strokeWidth={2.5}
                      dot={{ r: 4, fill: chartAccent }}
                      activeDot={{ r: 6 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
