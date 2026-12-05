import React from 'react';
import { X, ExternalLink, Play, AlertCircle, CheckCircle2, Waves } from 'lucide-react';
import { getYouTubeEmbedUrl, getYouTubeWatchUrl } from '../utils/youtube';
import { Exercise, SwimCoachingLesson, isNoWeightExercise } from '../types';

interface YouTubeModalProps {
  exercise: Exercise | null;
  swimLesson?: SwimCoachingLesson | null;
  onClose: () => void;
}

export const YouTubeModal: React.FC<YouTubeModalProps> = ({ exercise, swimLesson, onClose }) => {
  if (!exercise && !swimLesson) return null;

  const isSwim = !!swimLesson;
  const title = isSwim ? swimLesson!.title : exercise!.name;
  const youtubeSource = isSwim
    ? swimLesson!.youtubeVideoId || swimLesson!.youtubeUrl
    : exercise!.youtubeVideoId || exercise!.youtubeUrl;
  const embedUrl = getYouTubeEmbedUrl(youtubeSource);
  const watchUrl = getYouTubeWatchUrl(youtubeSource);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4">
      <div
        id="youtube-modal-container"
        className="surface-modal rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto flex flex-col text-[#111318]"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 py-4 border-b border-slate-900/[0.07] bg-white sticky top-0 z-10 gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                isSwim ? 'bg-sky-50 text-sky-700' : 'bg-red-50 text-red-600'
              }`}
            >
              {isSwim ? <Waves className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-[#111318] tracking-tight">{title}</h2>
                {isSwim ? (
                  <>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-900/[0.08]">
                      {swimLesson!.pillar}
                    </span>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                      {swimLesson!.level}
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#f1f1ed] text-slate-600">
                      {exercise!.category}
                    </span>
                    {exercise!.equipmentSetup && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-900/[0.08]">
                        {exercise!.equipmentSetup}
                      </span>
                    )}
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSwim ? (
                  <span>Coach: {swimLesson!.channel}</span>
                ) : (
                  <span className="font-mono tabular-nums">
                    {exercise!.targetSets} sets × {exercise!.targetReps}
                    {exercise!.targetWeight && !isNoWeightExercise(exercise!.name)
                      ? ` @ ${exercise!.targetWeight} ${exercise!.weightUnit}`
                      : ''}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            id="close-youtube-modal-btn"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-[#111318] hover:bg-slate-100 rounded-lg transition-colors shrink-0"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Video + Cues */}
        <div className="p-6 space-y-5">
          {embedUrl ? (
            <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-black shadow-sm">
              <iframe
                src={embedUrl}
                title={`${title} Video Guide`}
                className="absolute inset-0 w-full h-full border-0"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <div className="p-8 text-center bg-[#f6f6f3] rounded-xl space-y-2">
              <AlertCircle className="w-7 h-7 text-amber-500 mx-auto" />
              <p className="text-sm font-bold text-[#111318]">No Video Configured</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Add a YouTube link for this item, or search directly on YouTube.
              </p>
              <a
                href={`https://www.youtube.com/results?search_query=${encodeURIComponent(title + ' technique guide')}`}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition-colors"
              >
                Search on YouTube <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}

          {isSwim ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Key Front Crawl Cues
                </span>
                {watchUrl && (
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-slate-500 hover:text-red-600 flex items-center gap-1 transition-colors"
                  >
                    Open in YouTube <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{swimLesson!.summary}</p>

              <ul className="space-y-2">
                {swimLesson!.keyCues.map((cue, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#111318]">
                    <span className="font-mono text-[11px] font-bold text-sky-700 bg-sky-50 px-1.5 py-0.5 rounded mt-0.5 shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="leading-relaxed">{cue}</span>
                  </li>
                ))}
              </ul>

              <div className="p-4 bg-sky-950/[0.035] border border-sky-900/[0.1] rounded-xl">
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800">
                  Recommended Pool Drill
                </div>
                <p className="text-xs sm:text-sm font-semibold text-[#111318] mt-1">
                  {swimLesson!.poolDrill}
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Form Cues &amp; Setup
                </span>
                {watchUrl && (
                  <a
                    href={watchUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-semibold text-slate-500 hover:text-red-600 flex items-center gap-1 transition-colors"
                  >
                    Open in YouTube <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {exercise!.notes || 'Focus on controlled tempo, full range of motion, and stable posture throughout every rep.'}
              </p>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-900/[0.06]">
                <div className="p-3 bg-[#f6f6f3] rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Rest Interval</div>
                  <div className="text-sm font-mono font-bold text-[#111318] mt-0.5 tabular-nums">
                    {exercise!.restSeconds || 60}s
                  </div>
                </div>
                <div className="p-3 bg-[#f6f6f3] rounded-xl">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target Mass</div>
                  <div className="text-sm font-mono font-bold text-[#111318] mt-0.5 tabular-nums">
                    {isNoWeightExercise(exercise!.name)
                      ? 'Cardio / Distance'
                      : `${exercise!.targetWeight || 0} ${exercise!.weightUnit}`}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-900/[0.07] bg-[#fafaf8] flex justify-end">
          <button
            id="done-watching-video-btn"
            onClick={onClose}
            className="px-4 py-2 bg-[#111318] hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-all flex items-center gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> {isSwim ? 'Back to Swim Coach' : 'Back to Workout'}
          </button>
        </div>
      </div>
    </div>
  );
};
