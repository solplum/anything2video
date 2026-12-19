import {useEffect} from 'react';
import {useThree} from '@react-three/fiber';
import {MeshStandardMaterial, type MeshStandardMaterialParameters, type WebGLRenderer} from 'three';
import {DIORAMA} from './palette';
import {createSurface, type SurfaceKind} from './textures';

const FINISHES = {
  paint: {color: '#df6246', roughness: 0.31, metalness: 0.18},
  glass: {color: '#38556a', roughness: 0.21, metalness: 0.28, emissive: '#304b61', emissiveIntensity: 0.28},
  brass: {color: '#e4af5e', roughness: 0.33, metalness: 0.58},
  opal: {color: '#fff1cb', roughness: 0.42, emissive: '#ffca71', emissiveIntensity: 0.92},
  iron: {color: '#344453', roughness: 0.47, metalness: 0.28},
  rubber: {color: '#302e30', roughness: 0.94},
  trim: {color: DIORAMA.cream, roughness: 0.76},
  tail: {color: '#9b2820', emissive: '#c32c12', emissiveIntensity: 0.24, roughness: 0.32},
} satisfies Record<string, MeshStandardMaterialParameters>;

export type Finish = keyof typeof FINISHES | SurfaceKind;

class StudioMaterials {
  users = 0;
  private surfaces = new Map<SurfaceKind, ReturnType<typeof createSurface>>();
  private materials = new Map<string, MeshStandardMaterial>();

  get(kind: Finish, color?: string, roughness?: number) {
    const key = [kind, color, roughness].join('/');
    const cached = this.materials.get(key);
    if (cached) return cached;
    let params: MeshStandardMaterialParameters;
    if (kind === 'wood' || kind === 'asphalt' || kind === 'plaster' || kind === 'clay') {
      let surface = this.surfaces.get(kind);
      if (!surface) {
        surface = createSurface(kind);
        this.surfaces.set(kind, surface);
      }
      params = {...surface, roughness: 0.94};
    } else {
      params = FINISHES[kind];
    }
    const material = new MeshStandardMaterial(params);
    if (color !== undefined) material.color.set(color);
    if (roughness !== undefined) material.roughness = roughness;
    this.materials.set(key, material);
    return material;
  }

  dispose() {
    for (const material of this.materials.values()) material.dispose();
    for (const {map, bumpMap} of this.surfaces.values()) {
      map.dispose();
      bumpMap.dispose();
    }
  }
}

// Mesh props reference shared resources. Only the last user on this canvas may release them.
const pools = new WeakMap<WebGLRenderer, StudioMaterials>();

export function useStudioMaterials() {
  const gl = useThree((state) => state.gl);
  let pool = pools.get(gl);
  if (!pool) {
    pool = new StudioMaterials();
    pools.set(gl, pool);
  }
  const active = pool;
  useEffect(() => {
    active.users++;
    return () => {
      if (--active.users !== 0) return;
      // React may reattach the same pool during this commit (including Strict Mode).
      queueMicrotask(() => {
        if (active.users === 0) {
          active.dispose();
          pools.delete(gl);
        }
      });
    };
  }, [active, gl]);
  return active;
}
