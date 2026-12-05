import React, { useState, useEffect } from 'react';
import { WorkoutPlan, Exercise, PlanEnvironment } from './types';
import {
  getAllPlans,
  getActivePlanEnv,
  setActivePlanEnv,
  getActiveSession,
} from './utils/storage';
import { Header, TabType } from './components/Header';
import { ActiveWorkout } from './components/ActiveWorkout';
import { PlanEditor } from './components/PlanEditor';
import { Analytics } from './components/Analytics';
import { HistoryLog } from './components/HistoryLog';
import { YouTubeModal } from './components/YouTubeModal';

export default function App() {
  const [activeEnv, setActiveEnv] = useState<PlanEnvironment>(() => getActivePlanEnv());
  const [allPlans, setAllPlans] = useState<Record<PlanEnvironment, WorkoutPlan>>(() => getAllPlans());
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [videoModalExercise, setVideoModalExercise] = useState<Exercise | null>(null);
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
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-indigo-600 selection:text-white flex flex-col">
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
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'active' && (
          <ActiveWorkout
            plan={plan}
            allPlans={allPlans}
            activeEnv={activeEnv}
            onSwitchEnv={handleSwitchEnv}
            onPlanUpdated={handlePlanUpdated}
            onOpenVideo={(ex) => setVideoModalExercise(ex)}
            onWorkoutFinished={() => {
              refreshActiveSessionStatus();
              setActiveTab('history');
            }}
          />
        )}

        {activeTab === 'plan' && (
          <PlanEditor
            plan={plan}
            activeEnv={activeEnv}
            onSwitchEnv={handleSwitchEnv}
            onPlanUpdated={handlePlanUpdated}
            onOpenVideo={(ex) => setVideoModalExercise(ex)}
          />
        )}

        {activeTab === 'analytics' && <Analytics plan={plan} allPlans={allPlans} />}

        {activeTab === 'history' && (
          <HistoryLog
            plan={plan}
            allPlans={allPlans}
            onPlanUpdated={handlePlanUpdated}
            onOpenVideo={(ex) => setVideoModalExercise(ex)}
            onDataChanged={handleRefreshData}
          />
        )}
      </main>

      {/* YouTube Embedded Video Modal */}
      <YouTubeModal
        exercise={videoModalExercise}
        onClose={() => setVideoModalExercise(null)}
      />

      {/* Clean High Density Footer */}
      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500 font-medium">
        <p>IronLog Pro &bull; Gym &amp; Gymproluxe All-In-One Home Workout Tracker with Video Guides &amp; Mandatory Logs</p>
      </footer>
    </div>
  );
}
