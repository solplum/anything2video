export type GlassPoint = {x: number; y: number};
export type GlassBounds = GlassPoint & {width: number; height: number};
export type CursorTarget = GlassPoint & {frame: number; click?: boolean};
