/**
 * Extracts a YouTube Video ID from various URL formats:
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - https://www.youtube.com/embed/VIDEO_ID
 * - https://www.youtube.com/shorts/VIDEO_ID
 * - Raw 11-character video ID string
 */
export function extractYouTubeId(urlOrId: string): string {
  if (!urlOrId) return '';
  const trimmed = urlOrId.trim();

  // If it's already an 11-char ID without slashes or special characters
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Standard watch URL: youtube.com/watch?v=ID
  const watchMatch = trimmed.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/|youtube\.com\/shorts\/)([^"&?\/\s]{11})/i);
  if (watchMatch && watchMatch[1]) {
    return watchMatch[1];
  }

  return '';
}

/**
 * Returns a clean iframe embed URL for a given YouTube Video ID or URL
 */
export function getYouTubeEmbedUrl(urlOrId: string): string {
  const videoId = extractYouTubeId(urlOrId);
  if (!videoId) return '';
  return `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0&modestbranding=1`;
}

/**
 * Returns a direct YouTube video web link
 */
export function getYouTubeWatchUrl(urlOrId: string): string {
  const videoId = extractYouTubeId(urlOrId);
  if (!videoId) return urlOrId || '';
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export const SPREADSHEET_YOUTUBE_VIDEOS: Record<string, string> = {
  'bb bench press': 'https://www.youtube.com/watch?v=rT7DgCr-3pg',
  'incline db bench press': 'https://www.youtube.com/watch?v=8iPEnn-ltC8',
  'cable fly': 'https://www.youtube.com/watch?v=Iwe6AmxVf7o',
  'lat pulldown ( any grip)': 'https://www.youtube.com/watch?v=CAwf7n6Luuc',
  'lat pulldown': 'https://www.youtube.com/watch?v=CAwf7n6Luuc',
  'seated cable row': 'https://www.youtube.com/watch?v=GZbfZ033fBo',
  'chest supported row': 'https://www.youtube.com/watch?v=0UBRfiO4zE8',
  'decline leg press': 'https://www.youtube.com/watch?v=IZxyjW7MPJQ',
  'lunge walk': 'https://www.youtube.com/watch?v=D7KaRcUTQeE',
  'pin loaded hamstring curl': 'https://www.youtube.com/watch?v=1Tq3QdYUuHs',
  'pin loaded leg extension': 'https://www.youtube.com/watch?v=YyvSfVjQeL0',
  'back supported knee raise': 'https://www.youtube.com/watch?v=hdng3Nm1x_E',
  'knee raise': 'https://www.youtube.com/watch?v=hdng3Nm1x_E',
  'cable wood chops': 'https://www.youtube.com/watch?v=pZapBM5213k',
  '500m row': 'https://www.youtube.com/watch?v=H0r_Zp_5B6U',
  '250m ski erg': 'https://www.youtube.com/watch?v=pIsIeP49wzM',
  'ski erg': 'https://www.youtube.com/watch?v=pIsIeP49wzM',
};

export function getSpreadsheetYouTubeUrl(exerciseName: string): string | null {
  if (!exerciseName) return null;
  const lower = exerciseName.toLowerCase().trim();
  for (const [key, url] of Object.entries(SPREADSHEET_YOUTUBE_VIDEOS)) {
    if (lower.includes(key) || key.includes(lower)) {
      return url;
    }
  }
  return null;
}

/**
 * Returns YouTube thumbnail image URL
 */
export function getYouTubeThumbnailUrl(urlOrId: string): string {
  const videoId = extractYouTubeId(urlOrId);
  if (!videoId) return 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?auto=format&fit=crop&w=400&q=80';
  return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
}
