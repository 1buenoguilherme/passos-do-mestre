// Aparelho de toque usa materiais mais baratos; o visual vem das texturas e da luz, não de reflexos caros.
import * as THREE from 'three';
export const leve = matchMedia('(pointer:coarse)').matches || (navigator.deviceMemory || 8) < 4;
// luz do céu e do chão que chega às sombras; faz, sem custo, o papel do mapa de ambiente
export const CLARO = { CLARO: '' };
THREE.ShaderChunk.lights_fragment_end = '#ifdef CLARO\nirradiance+=mix(vec3(1.25,1.02,.78),vec3(1.22,1.32,1.5),dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))*.5+.5);\n#endif\n' + THREE.ShaderChunk.lights_fragment_end;
export function Fosco(o = {}) {
  if (!leve) return new THREE.MeshStandardMaterial(o);
  const { roughness, metalness, envMapIntensity, ...r } = o; const m = new THREE.MeshLambertMaterial(r); m.defines = { ...CLARO }; return m;
}
