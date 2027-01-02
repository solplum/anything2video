export * from './types';
export {directAction, ACTION_DIRECTIONS} from './direction';
export {actionAt, ACTION_PROFILES, type ActionKind, type ActionOptions} from './action';
export {ACT_MOODS, lerpHex, resolveActMood} from './mood';
export {evalStatSeries, formatStatNumber} from './stats';
export {
  getNarrativeZones,
  getStampLayout,
  getBriefingLayout,
  getMilestoneLayout,
  registerNarrativeText,
  registerBriefingText,
  registerMilestoneText,
  registerStampText,
  registerStatHudText,
  type RegisterNarrativeTextOpts,
} from './zones';
export {
  resolveHybridPlate,
  DeterministicStagedPlate,
  type HybridPlateKind,
  type ResolvedHybridPlate,
  type DeterministicStagedPlateProps,
} from './hybridAsset';
export {ChronicleStamp, type ChronicleStampProps} from './ChronicleStamp';
export {LiveStatHUD, type LiveStatHUDProps} from './LiveStatHUD';
export {StoryBriefingBar, type StoryBriefingBarProps} from './StoryBriefingBar';
export {MilestoneCard, type MilestoneCardProps} from './MilestoneCard';
export {NarrativeSubtitles, type NarrativeSubtitlesProps} from './NarrativeSubtitles';
export {
  InkPortraitPVStage,
  InkPortraitLayer,
  InkCalligraphyImpact,
  InkWashWipe,
  emitInkPvEvents,
  type InkPvSound,
  type InkPortraitPVStageProps,
  type InkPortraitLayerProps,
  type InkCalligraphyImpactProps,
} from './inkPv';
export {
  evaluateShotTrack,
  checkShotMotionCoverage,
  svgCameraTransform,
  parallaxOffset,
  type ShotScale,
  type ShotMotion,
  type StoryShot,
  type CameraShakeSpec,
  type EvaluatedShot,
  type ShotMotionCoverageResult,
} from './staging';
export {
  collectFootstepFrames,
  evalWalkCycle,
  evalDramaPose,
  evalWritingMotion,
  evalPageFlip,
  type WalkSpec,
  type FootContactEvent,
  type WalkPose,
  type ExpressionId,
  type DramaKey,
  type DramaPose,
  type WritingSpec,
  type WritingState,
  type PageFlipSpec,
  type PageFlipState,
} from './kinetics';
export {
  evalStrikeAction,
  evalClashReaction,
  evalSeverableChain,
  type StrikePhase,
  type StrikeSpec,
  type SparkParticle,
  type StrikePose,
  type ClashReactionSpec,
  type ClashReactionPose,
  type ChainSpec,
  type ChainLinkPose,
  type ChainState,
} from './combat';
export {
  SlashArcVfx,
  ImpactBurstVfx,
  FootstepGroundVfx,
  SeverableChainProp,
  type SlashArcVfxProps,
  type ImpactBurstVfxProps,
  type FootstepGroundVfxProps,
  type SeverableChainPropProps,
} from './effects';
export {
  MAX_NATIVE_MA_FRAMES,
  MAX_BURST_SLASH_FRAMES,
  validateMaWindow,
  evalMaWindow,
  buildMaLockedShot,
  buildMaMusicVacuum,
  type MaWindowSpec,
  type MaPhase,
  type MaBeatState,
  type MaMusicVacuum,
} from './ma';
export {
  ImpactNotanFrame,
  ForegroundOcclusionLayer,
  EcuInsertFrame,
  MatchCutIris,
  DiegeticCalligraphyOverlay,
  type ImpactVariant,
  type ImpactNotanFrameProps,
  type OcclusionPreset,
  type ForegroundOcclusionLayerProps,
  type EcuInsertFrameProps,
  type MatchCutIrisProps,
  type DiegeticCalligraphyOverlayProps,
} from './cinemaTension';
export {
  powerIn,
  powerOut,
  rushCurve,
  snapOutCurve,
  impactKick,
  energyPulse,
  evalImpactImpulse,
  composeImpact,
  evalActionShot,
  type ImpactImpulseSpec,
  type ImpactImpulseState,
  type ActionShotSpec,
  type EvaluatedActionShot,
} from './dynamics';
export {
  evalFlyby,
  evalSweepWipe,
  type FlybyDirection,
  type FlybyPhase,
  type FlybySpec,
  type FlybyState,
  type SweepWipeSpec,
  type SweepWipeState,
} from './occlusion';
