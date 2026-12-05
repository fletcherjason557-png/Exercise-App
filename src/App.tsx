import React, { useState, useEffect } from 'react';
import { WorkoutPlan, Exercise } from './types';
import { getWorkoutPlan, getActiveSession } from './utils/storage';
import { Header, TabType } from './components/Header';
import { ActiveWorkout } from './components/ActiveWorkout';
import { PlanEditor } from './components/PlanEditor';
import { Analytics } from './components/Analytics';
import { HistoryLog } from './components/HistoryLog';
import { YouTubeModal } from './components/YouTubeModal';

export default function App() {
  const [plan, setPlan] = useState<WorkoutPlan>(getWorkoutPlan());
  const [activeTab, setActiveTab] = useState<TabType>('active');
  const [videoModalExercise, setVideoModalExercise] = useState<Exercise | null>(null);
  const [hasActiveSession, setHasActiveSession] = useState<boolean>(false);

  // Check for active session status
  const refreshActiveSessionStatus = () => {
    const active = getActiveSession();
    setHasActiveSession(!!active && !active.isFinished);
  };

  useEffect(() => {
    refreshActiveSessionStatus();
  }, [activeTab]);

  const handleRefreshData = () => {
    const reloaded = getWorkoutPlan();
    setPlan(reloaded);
    refreshActiveSessionStatus();
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-sans antialiased selection:bg-indigo-600 selection:text-white flex flex-col">
      {/* Navigation Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        hasActiveSession={hasActiveSession}
        onRefreshData={handleRefreshData}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'active' && (
          <ActiveWorkout
            plan={plan}
            onPlanUpdated={(updated) => setPlan(updated)}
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
            onPlanUpdated={(updated) => setPlan(updated)}
            onOpenVideo={(ex) => setVideoModalExercise(ex)}
          />
        )}

        {activeTab === 'analytics' && <Analytics plan={plan} />}

        {activeTab === 'history' && (
          <HistoryLog
            plan={plan}
            onPlanUpdated={(updated) => setPlan(updated)}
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
        <p>IronLog Pro &bull; High Density Workout Tracker with YouTube Video Guides & Mandatory Logs</p>
      </footer>
    </div>
  );
}
