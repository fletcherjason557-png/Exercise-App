import React from 'react';
import { X, ExternalLink, Play, Sparkles, AlertCircle, CheckCircle2 } from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from '../utils/youtube';
import { Exercise, isNoWeightExercise } from '../types';

interface YouTubeModalProps {
  exercise: Exercise | null;
  onClose: () => void;
}

export const YouTubeModal: React.FC<YouTubeModalProps> = ({ exercise, onClose }) => {
  if (!exercise) return null;

  const embedUrl = getYouTubeEmbedUrl(exercise.youtubeVideoId || exercise.youtubeUrl);
  const watchUrl = getYouTubeWatchUrl(exercise.youtubeVideoId || exercise.youtubeUrl);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div 
        id="youtube-modal-container" 
        className="bg-white border border-slate-200 rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl flex flex-col text-slate-900"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-white sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <div className="p-1.5 bg-red-50 text-red-600 rounded border border-red-200">
              <Play className="w-4 h-4 fill-current" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                {exercise.name}
                <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold border border-slate-200">
                  {exercise.category}
                </span>
                {exercise.equipmentSetup && (
                  <span className="text-[10px] px-2 py-0.5 rounded bg-teal-50 text-teal-700 font-bold border border-teal-200">
                    {exercise.equipmentSetup}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-500">
                Target: {exercise.targetSets} sets × {exercise.targetReps} {exercise.targetWeight && !isNoWeightExercise(exercise.name) ? `@ ${exercise.targetWeight} ${exercise.weightUnit}` : ''}
              </p>
            </div>
          </div>
          <button
            id="close-youtube-modal-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded transition-colors"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video Player Section */}
        <div className="p-5 space-y-4">
          {embedUrl ? (
            <div className="relative w-full aspect-video rounded overflow-hidden bg-black border border-slate-200 shadow-sm">
              <iframe
                src={embedUrl}
                title={`${exercise.name} Form Guide`}
                className="absolute inset-0 w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-6 text-center bg-slate-50 rounded border border-slate-200">
              <AlertCircle className="w-8 h-8 text-amber-500 mx-auto mb-2" />
              <p className="text-xs font-semibold text-slate-800">No Video URL Configured</p>
              <p className="text-[11px] text-slate-500 mt-0.5">You can add or update the YouTube video link for this exercise in the Plan Manager.</p>
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(exercise.name + ' form guide exercise')}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded transition-colors"
              >
                Search on YouTube <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* Technique Notes & Cues */}
          <div className="bg-slate-50 rounded p-3.5 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
              <span className="flex items-center gap-1.5 text-indigo-600 font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Form Cues & Technique
              </span>
              {watchUrl && (
                <a
                  href={watchUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-slate-500 hover:text-red-600 flex items-center gap-1 transition-colors"
                >
                  Open in YouTube <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {exercise.notes || 'Focus on controlled movement, full range of motion, and maintaining solid posture.'}
            </p>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="p-2.5 bg-white rounded border border-slate-200">
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Rest Interval</div>
                <div className="text-xs font-bold text-slate-800 mt-0.5">{exercise.restSeconds || 60} seconds</div>
              </div>
              <div className="p-2.5 bg-white rounded border border-slate-200">
                <div className="text-[10px] text-slate-400 font-medium uppercase tracking-wider">Target Load</div>
                <div className="text-xs font-bold text-slate-800 mt-0.5">
                  {isNoWeightExercise(exercise.name)
                    ? 'Cardio / Distance'
                    : `${exercise.targetWeight || 0} ${exercise.weightUnit}`}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex justify-end">
          <button
            id="done-watching-video-btn"
            onClick={onClose}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded shadow-sm transition-all flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Ready to Exercise
          </button>
        </div>
      </div>
    </div>
  );
};
