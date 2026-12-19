import * as THREE from 'three';
import {POPUP_LIGHT_PRESETS, type PopUpLightPreset} from './palette';
import {createPaperNormalCanvas, createPaperSheetCanvas} from './paperPrint';
import {TUNABLES} from './tunables';

const stock = TUNABLES.paper;

const LAMBERT_PAPER_PARS = /* glsl */ `
varying vec3 vViewPosition;
uniform float uPaperWrap;
uniform vec3 uPaperLeak;
uniform float uPaperTrans;
uniform vec3 uPaperTransTint;
float gPaperShadow = 1.0;
struct LambertMaterial {
  vec3 diffuseColor;
  float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  float nl = dot( geometryNormal, directLight.direction );
  float front = saturate( ( nl + uPaperWrap ) / ( 1.0 + uPaperWrap ) );
  vec3 irradiance = front * directLight.color * mix( uPaperLeak, vec3( 1.0 ), gPaperShadow );
  float back = saturate( ( - nl + 0.12 ) / 1.12 );
  irradiance += back * uPaperTrans * uPaperTransTint * directLight.color * gPaperShadow;
  float grazing = 1.0 - saturate( dot( geometryNormal, geometryViewDir ) );
  irradiance *= 1.0 + ${stock.sheen} * grazing * grazing * front * gPaperShadow;
  reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
  gPaperShadow = 1.0;
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
  reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert
`;

let patchedLightsBegin: string | null = null;

export function getPatchedLightsBeginChunk(): {chunk: string; patched: boolean} {
  if (patchedLightsBegin !== null) {
    return {chunk: patchedLightsBegin, patched: true};
  }
  const src = THREE.ShaderChunk.lights_fragment_begin;
  const targetPrefix = 'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]';
  const at = src.indexOf(targetPrefix);
  if (at < 0) {
    return {chunk: src, patched: false};
  }
  const end = src.indexOf(';', at) + 1;
  const shadowExpr = src.slice(at + 'directLight.color *= '.length, end);
  patchedLightsBegin = src.slice(0, at) + 'gPaperShadow = ' + shadowExpr + src.slice(end);
  return {chunk: patchedLightsBegin, patched: true};
}

export interface SharedPaperTextureBundle {
  readonly sheet: HTMLCanvasElement | null;
  readonly map: THREE.Texture;
  readonly normalMap: THREE.Texture | null;
}

const SHARED_TEX_CACHE = new Map<string, SharedPaperTextureBundle>();

export function createSharedPaperTextures({
  seed = 'base-sheet',
  color = '#f3ead9',
  unitsPerTile = stock.unitsPerTile,
  normalStrength = stock.normalStrength,
  fibres = stock.fibres,
  mottle = 0.07,
}: {
  seed?: string | number;
  color?: string;
  unitsPerTile?: number;
  normalStrength?: number;
  fibres?: number;
  mottle?: number;
} = {}): SharedPaperTextureBundle {
  const key = `${seed}:${color}:${unitsPerTile}:${normalStrength}:${fibres}:${mottle}`;
  const cached = SHARED_TEX_CACHE.get(key);
  if (cached) return cached;

  const pulp = {seed, fibres, mottle, direction: stock.direction};
  const sheet = createPaperSheetCanvas({...pulp, color});
  if (!sheet) {
    const tex = new THREE.DataTexture(new Uint8Array([243, 234, 217, 255]), 1, 1);
    tex.needsUpdate = true;
    const bundle = {sheet: null, map: tex, normalMap: null};
    SHARED_TEX_CACHE.set(key, bundle);
    return bundle;
  }

  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = stock.anisotropy;
  map.repeat.set(1 / unitsPerTile, 1 / unitsPerTile);
  map.needsUpdate = true;

  // Use unprinted, mid-tone pulp to retain raised fibres even on pale stock.
  const relief = createPaperSheetCanvas({...pulp, color: '#909090', grain: 0.03, tooth: 0.09})!;
  const normalCanvas = createPaperNormalCanvas(relief, normalStrength);
  let normalMap: THREE.Texture | null = null;
  if (normalCanvas) {
    normalMap = new THREE.CanvasTexture(normalCanvas);
    normalMap.wrapS = THREE.RepeatWrapping;
    normalMap.wrapT = THREE.RepeatWrapping;
    normalMap.anisotropy = stock.anisotropy;
    normalMap.repeat.set(1 / unitsPerTile, 1 / unitsPerTile);
    normalMap.needsUpdate = true;
  }

  const bundle = {sheet, map, normalMap};
  SHARED_TEX_CACHE.set(key, bundle);
  return bundle;
}

export interface PaperMaterialOptions {
  readonly color?: string;
  readonly map?: THREE.Texture | null;
  readonly normalMap?: THREE.Texture | null;
  readonly normalScale?: number;
  readonly lightPreset?: PopUpLightPreset;
  readonly side?: THREE.Side;
  readonly emissive?: string;
  readonly emissiveIntensity?: number;
  readonly transparent?: boolean;
  readonly opacity?: number;
  readonly depthWrite?: boolean;
}

export function createPaperMaterial({
  color = '#ffffff',
  map = null,
  normalMap = null,
  normalScale = stock.normalScale.card,
  lightPreset = 'golden-hour',
  side = THREE.FrontSide,
  emissive,
  emissiveIntensity = 0,
  transparent = false,
  opacity = 1,
  depthWrite = true,
}: PaperMaterialOptions = {}): THREE.MeshLambertMaterial {
  const cfg = POPUP_LIGHT_PRESETS[lightPreset];
  const mat = new THREE.MeshLambertMaterial({
    color,
    map,
    normalMap,
    side,
    transparent,
    opacity,
    depthWrite,
    ...(emissive ? {emissive: new THREE.Color(emissive), emissiveIntensity} : {}),
  });
  if (normalMap) {
    mat.normalScale.set(normalScale, normalScale);
  }

  const {chunk: patchedLights, patched} = getPatchedLightsBeginChunk();
  if (patched) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPaperWrap = {value: cfg.wrap};
      shader.uniforms.uPaperLeak = {value: new THREE.Color(cfg.leak)};
      shader.uniforms.uPaperTrans = {value: cfg.trans};
      shader.uniforms.uPaperTransTint = {value: new THREE.Color(cfg.transTint)};
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <lights_lambert_pars_fragment>', LAMBERT_PAPER_PARS)
        .replace('#include <lights_fragment_begin>', patchedLights);
    };
    mat.customProgramCacheKey = () => `popup-book-fibre-v2-${lightPreset}`;
  }
  return mat;
}
