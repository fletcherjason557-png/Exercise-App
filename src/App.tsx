import React, { useState, useEffect } from 'react';
import { WorkoutPlan, Exercise, PlanEnvironment, SwimCoachingLesson } from './types';
import {
  getAllPlans,
  getActivePlanEnv,
  setActivePlanEnv,
  getActiveSession,
} from './utils/storage';
import { Header, TabType } from './components/Header';
import { ActiveWorkout } from './components/ActiveWorkout';
import { SwimmingTracker } from './components/SwimmingTracker';
import { PlanEditor } from './components/PlanEditor';
import { Analytics } from './components/Analytics';
import { HistoryLog } from './components/HistoryLog';
import { YouTubeModal } from './components/YouTubeModal';

export default function App() {
  const [activeEnv, setActiveEnv] = useState<PlanEnvironment>(() => getActivePlanEnv());
  const [allPlans, setAllPlans] = useState<Record<PlanEnvironment, WorkoutPlan>>(() => getAllPlans());
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [videoModalExercise, setVideoModalExercise] = useState<Exercise | null>(null);
  const [videoModalSwimLesson, setVideoModalSwimLesson] = useState<SwimCoachingLesson | null>(null);
  const [hasActiveSession, setHasActiveSession] = useState<boolean>(false);

  const plan = allPlans[activeEnv];

  // Check for active session status
  const refreshActiveSessionStatus = () => {
    const active = getActiveSession();
    setHasActiveSession(!!active && !active.isFinished);
  };

  useEffect(() => {
    refreshActiveSessionStatus();
  }, [activeTab]);

  const handleRefreshData = () => {
    const env = getActivePlanEnv();
    setActiveEnv(env);
    setAllPlans(getAllPlans());
    refreshActiveSessionStatus();
  };

  const handleSwitchEnv = (nextEnv: PlanEnvironment) => {
    setActivePlanEnv(nextEnv);
    setActiveEnv(nextEnv);
  };

  const handlePlanUpdated = (updated: WorkoutPlan) => {
    const targetEnv: PlanEnvironment = updated.environment || activeEnv;
    setAllPlans((prev) => ({
      ...prev,
      [targetEnv]: updated,
    }));
  };

  return (
    <div className="min-h-screen text-[#111318] font-sans antialiased selection:bg-[#111318] selection:text-white flex flex-col">
      {/* Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeEnv={activeEnv}
        onSwitchEnv={handleSwitchEnv}
        hasActiveSession={hasActiveSession}
        onRefreshData={handleRefreshData}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        {activeTab === 'active' && (
          <ActiveWorkout
            plan={plan}
            allPlans={allPlans}
            activeEnv={activeEnv}
            onSwitchEnv={handleSwitchEnv}
            onPlanUpdated={handlePlanUpdated}
            onOpenVideo={(ex) => {
              setVideoModalSwimLesson(null);
              setVideoModalExercise(ex);
            }}
            onWorkoutFinished={() => {
              refreshActiveSessionStatus();
              setActiveTab('history');
            }}
          />
        )}

        {activeTab === 'swim' && (
          <SwimmingTracker
            onOpenSwimVideo={(lesson) => {
              setVideoModalExercise(null);
              setVideoModalSwimLesson(lesson);
            }}
          />
        )}

        {activeTab === 'plan' && (
          <PlanEditor
            plan={plan}
            activeEnv={activeEnv}
            onSwitchEnv={handleSwitchEnv}
            onPlanUpdated={handlePlanUpdated}
            onOpenVideo={(ex) => {
              setVideoModalSwimLesson(null);
              setVideoModalExercise(ex);
            }}
          />
        )}

        {activeTab === 'analytics' && <Analytics plan={plan} allPlans={allPlans} />}

        {activeTab === 'history' && (
          <HistoryLog
            plan={plan}
            allPlans={allPlans}
            onPlanUpdated={handlePlanUpdated}
            onOpenVideo={(ex) => {
              setVideoModalSwimLesson(null);
              setVideoModalExercise(ex);
            }}
            onDataChanged={handleRefreshData}
          />
        )}
      </main>

      {/* YouTube Embedded Video Modal (Gym/Home Exercises + Front Crawl Coaching) */}
      <YouTubeModal
        exercise={videoModalExercise}
        swimLesson={videoModalSwimLesson}
        onClose={() => {
          setVideoModalExercise(null);
          setVideoModalSwimLesson(null);
        }}
      />

      {/* Refined Minimal Footer */}
      <footer className="border-t border-slate-900/[0.07] bg-white/70 backdrop-blur-sm py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-2 font-semibold text-slate-700">
            <span>IronLog Pro</span>
            <span className="text-slate-300">/</span>
            <span className="font-normal text-slate-500">Gym, Gymproluxe Home &amp; Front Crawl Swim Tracker</span>
          </div>
          <span className="text-[11px] text-slate-400">Local-first storage &middot; Video form guides &middot; Mass &amp; swim tracking</span>
        </div>
      </footer>
    </div>
  );
}
