import type { CustomTextConfig, DynamicFrameTemplate, FilterId, SessionStatus } from '../ids';

export interface FrameView {
  side: 'LEFT' | 'RIGHT';
  rowIndex: number;
  url: string;
}

export interface SessionView {
  shareSlug?: string;
  p1Email?: string | null;
  p2Email?: string | null;
  inviteSentAt?: string | null;
  hasHostEmail?: boolean;
  status: SessionStatus;
  frameTemplateId: string;
  dynamicTemplate?: DynamicFrameTemplate | null;
  customFrameUrl: string | null;
  frameBgColor: string;
  filterPreset: FilterId;
  customTexts: CustomTextConfig;
  showDateStamp: boolean;
  music: { trackId: string | null; startSec: number; durationSec: number };
  p1CompletedAt: string | null;
  p2CompletedAt: string | null;
  expiresAt: string;
  frames: FrameView[];
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  moodTag: string;
  durationSec: number;
  audioUrl: string;
}

export const columnUrls = (frames: FrameView[], side: 'LEFT' | 'RIGHT'): (string | null)[] =>
  [1, 2, 3, 4].map((r) => frames.find((f) => f.side === side && f.rowIndex === r)?.url ?? null);
