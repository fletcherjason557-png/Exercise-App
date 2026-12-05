import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  TrendingUp, 
  Award, 
  Flame, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle,
  Dumbbell,
  Home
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
  Cell 
} from 'recharts';
import { WorkoutSession, WorkoutPlan, PlanEnvironment } from '../types';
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
    const sessionEnv: PlanEnvironment = s.environment || (s.planId.includes('home') || s.planId.includes('gymproluxe') ? 'home' : 'gym');
    return sessionEnv === envFilter;
  });

  // Collect list of all unique exercise names from matching plans and sessions
  const plansForFilter =
    envFilter === 'all'
      ? [allPlans.gym, allPlans.home]
      : [allPlans[envFilter] || plan];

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

  // Overall Statistics
  const totalSessions = sessions.length;
  const totalVolume = sessions.reduce((acc, s) => {
    return acc + s.exerciseLogs.reduce((sub, log) => sub + log.totalVolume, 0);
  }, 0);

  const totalSeconds = sessions.reduce((acc, s) => acc + (s.durationSeconds || 0), 0);
  const totalHours = (totalSeconds / 3600).toFixed(1);

  // Total exercise completion ratios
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

  // Chart Data 1: Session Volume Over Time (Chronological order)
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

  // Chart Data 2: Individual Exercise Weight Trend over time
  const exerciseProgressData = [...sessions].reverse().map((s) => {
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
  }).filter((d) => d.maxWeight > 0);

  // Pie Chart Data: Completion breakdown
  const pieData = [
    { name: 'Completed Fully', value: fullyCompletedCount, color: '#10b981' },
    { name: 'Modified/Partial', value: modifiedCount, color: '#f59e0b' },
    { name: 'Skipped', value: skippedCount, color: '#ef4444' },
  ].filter((d) => d.value > 0);

  return (
    <div className="space-y-5 pb-12 text-slate-900">
      {/* Analytics Header & Environment Filter */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 tracking-tight">
            <BarChart3 className="w-4 h-4 text-indigo-600" /> Training Analytics &amp; Mass Progression
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Compare volume and strength mass trends across your Gym and Gymproluxe Home sessions.
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200 self-start sm:self-auto">
          <button
            onClick={() => setEnvFilter('all')}
            className={`px-2.5 py-1 rounded text-xs font-bold transition-all ${
              envFilter === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({allSessions.length})
          </button>
          <button
            onClick={() => setEnvFilter('gym')}
            className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 ${
              envFilter === 'gym' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Dumbbell className="w-3 h-3" /> Gym
          </button>
          <button
            onClick={() => setEnvFilter('home')}
            className={`px-2.5 py-1 rounded text-xs font-bold transition-all flex items-center gap-1 ${
              envFilter === 'home' ? 'bg-teal-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Home className="w-3 h-3" /> Home · Gymproluxe
          </button>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Workouts Done</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totalSessions}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Total completed sessions</div>
          </div>
          <div className="w-8 h-8 bg-indigo-50 text-indigo-600 rounded flex items-center justify-center border border-indigo-200">
            <Award className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Volume</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totalVolume.toLocaleString()} kg</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Weight lifted across sets</div>
          </div>
          <div className="w-8 h-8 bg-amber-50 text-amber-600 rounded flex items-center justify-center border border-amber-200">
            <Flame className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Completion Rate</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{completionPercent}%</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Fully completed exercises</div>
          </div>
          <div className="w-8 h-8 bg-emerald-50 text-emerald-600 rounded flex items-center justify-center border border-emerald-200">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Time Trained</div>
            <div className="text-xl font-extrabold text-slate-900 mt-0.5">{totalHours} hrs</div>
            <div className="text-[10px] text-slate-500 mt-0.5">In-gym active time</div>
          </div>
          <div className="w-8 h-8 bg-purple-50 text-purple-600 rounded flex items-center justify-center border border-purple-200">
            <Clock className="w-4 h-4" />
          </div>
        </div>
      </div>

      {sessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center shadow-sm">
          <BarChart3 className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <h3 className="text-sm font-bold text-slate-800">No Workout Data Recorded Yet</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
            Complete your first workout session in the Workout tab to unlock detailed volume charts, exercise strength progression lines, and completion analytics.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chart 1: Workout Volume Progression */}
          <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <TrendingUp className="w-4 h-4 text-indigo-600" /> Session Volume Progression
                </h3>
                <p className="text-[11px] text-slate-500">Total volume (kg) lifted per completed workout</p>
              </div>
            </div>

            <div className="h-60 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={sessionVolumeData}>
                  <defs>
                    <linearGradient id="volGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                  <YAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }}
                    labelStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="volume" stroke="#4f46e5" strokeWidth={2.5} fillOpacity={1} fill="url(#volGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: Completion Breakdown Pie */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Exercise Completion Rate
              </h3>
              <p className="text-[11px] text-slate-500">Ratio of fully done vs modified vs skipped</p>
            </div>

            {pieData.length > 0 ? (
              <div className="h-48 w-full flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={70}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : null}

            <div className="space-y-1.5 text-xs pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Completed Fully
                </span>
                <span className="font-bold text-slate-900">{fullyCompletedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Partial / Modified
                </span>
                <span className="font-bold text-slate-900">{modifiedCount}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-slate-600">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> Skipped
                </span>
                <span className="font-bold text-slate-900">{skippedCount}</span>
              </div>
            </div>
          </div>

          {/* Chart 3: Exercise Weight Progression Line Chart */}
          <div className="lg:col-span-3 bg-white border border-slate-200 rounded-lg p-5 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Dumbbell className="w-4 h-4 text-indigo-600" /> Exercise Strength Progression
                </h3>
                <p className="text-[11px] text-slate-500">Track maximum weight lifted for a specific exercise across workouts</p>
              </div>

              {/* Exercise Dropdown */}
              <select
                value={selectedExerciseName}
                onChange={(e) => setSelectedExerciseName(e.target.value)}
                className="bg-white border border-slate-200 rounded px-3 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600"
              >
                {allExerciseNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            {exerciseProgressData.length === 0 ? (
              <div className="p-6 text-center bg-slate-50 rounded border border-slate-200 text-xs text-slate-500">
                No recorded logs for "{selectedExerciseName}" yet. Complete this exercise in a session to track progress.
              </div>
            ) : (
              <div className="h-60 w-full pt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={exerciseProgressData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={10} />
                    <YAxis stroke="#94a3b8" fontSize={10} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', fontSize: '11px', color: '#0f172a' }}
                    />
                    <Line type="monotone" dataKey="maxWeight" name="Max Weight (kg)" stroke="#4f46e5" strokeWidth={2.5} dot={{ r: 4 }} />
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
