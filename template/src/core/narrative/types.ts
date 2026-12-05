export type Box4 = [number, number, number, number];

export type ActMoodId =
  | 'dusk-amber'
  | 'midnight-slate'
  | 'memory-warm'
  | 'crisis-crimson'
  | 'dawn-gold'
  | 'deep-space'
  | 'blueprint-navy'
  | 'underworld-jade';

export interface ActMoodSpec {
  readonly id: ActMoodId;
  readonly bgTop: string;
  readonly bgMid: string;
  readonly bgHorizon: string;
  readonly fog: string;
  readonly accent: string;
  readonly accentSoft: string;
  readonly rimLight: string;
  readonly textPrimary: string;
  readonly textAccent: string;
  readonly inkShadow: string;
}

export interface ActPaletteKey {
  readonly frame: number;
  readonly mood: ActMoodId;
  readonly transitionFrames?: number;
}

export type ChronicleStampSpec =
  | {
      readonly variant: 'location-dash';
      readonly id: string;
      readonly text: string;
      readonly fromFrame: number;
      readonly toFrame: number;
      readonly color?: string;
    }
  | {
      readonly variant: 'date-countdown';
      readonly id: string;
      readonly dateText: string;
      readonly subText: string;
      readonly fromFrame: number;
      readonly toFrame: number;
      readonly accentColor?: string;
    }
  | {
      readonly variant: 'chapter-era';
      readonly id: string;
      readonly chapterText: string;
      readonly eraText: string;
      readonly disclaimerTag?: string;
      readonly fromFrame: number;
      readonly toFrame: number;
      readonly accentColor?: string;
    };

export interface StatSeriesKey {
  readonly frame: number;
  readonly value: number;
  readonly displayOverride?: string;
}

export type StatCurveMode = 'linear' | 'ease' | 'exp' | 'step';

export interface StatEntrySpec {
  readonly label: string;
  readonly prefix?: string;
  readonly suffix?: string;
  readonly decimals?: number;
  readonly groupThousands?: boolean;
  readonly mode?: StatCurveMode;
  readonly accent?: boolean;
  readonly keys: readonly StatSeriesKey[];
}

export interface VersusSideSpec {
  readonly label: string;
  readonly keys: readonly StatSeriesKey[];
  readonly decimals?: number;
  readonly colorFrom: string;
  readonly colorTo: string;
}

export type LiveStatHudSpec =
  | {
      readonly variant: 'single-ticker';
      readonly id: string;
      readonly fromFrame: number;
      readonly toFrame: number;
      readonly stripeColor?: string;
      readonly entries: readonly StatEntrySpec[];
    }
  | {
      readonly variant: 'versus-bars';
      readonly id: string;
      readonly fromFrame: number;
      readonly toFrame: number;
      readonly title: string;
      readonly subtitle?: string;
      readonly yearKeys?: readonly StatSeriesKey[];
      readonly maxScale: number;
      readonly left: VersusSideSpec;
      readonly right: VersusSideSpec;
      readonly subCounter?: {
        readonly label: string;
        readonly unit?: string;
        readonly keys: readonly StatSeriesKey[];
        readonly accentColor?: string;
      };
    };

export interface BriefingBarSpec {
  readonly id: string;
  readonly headline: string;
  readonly subline?: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly placement: 'top-center' | 'mid-left' | 'upper-left';
  readonly variant: 'tactical-stripe' | 'poetic-serif' | 'system-alert';
  readonly accentColor?: string;
}

export interface MilestoneCardSpec {
  readonly id: string;
  readonly fromFrame: number;
  readonly toFrame: number;
  readonly headline: string;
  readonly badge?: string;
  readonly subtitle: string;
  readonly variant: 'system-toast' | 'versus-summary' | 'artifact-banner';
  readonly accentColor?: string;
  readonly rightValue?: string;
  readonly rightLabel?: string;
  readonly takeaway?: string;
}

export interface NarrativeZones {
  readonly topLeft: Box4;
  readonly topCenter: Box4;
  readonly topRight: Box4;
  readonly midLeft: Box4;
  readonly milestoneLeft: Box4;
  readonly stage: Box4;
  readonly subtitle: Box4;
}
