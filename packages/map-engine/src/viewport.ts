import type { MapGeometry, Point } from './projection';
export type RegionMap = MapGeometry & { id: string; image: string; calibration: 'candidate' };
export type Registry = { schema: 1; maps: Record<string, RegionMap> };
export function parseRegistry(input: unknown): Registry {
  if (!input || typeof input !== 'object') throw new Error('Registro inválido');
  const r = input as Record<string, unknown>;
  if (r.schema !== 1 || !r.maps || typeof r.maps !== 'object' || Array.isArray(r.maps)) throw new Error('Registro inválido');
  const maps: Record<string, RegionMap> = Object.create(null);
  for (const [id, raw] of Object.entries(r.maps)) {
    if (!/^[a-z0-9_]+$/.test(id) || !raw || typeof raw !== 'object') throw new Error('Región inválida');
    const m = raw as Record<string, unknown>;
    const b = m.bounds;
    if (m.id !== id || m.image !== `/maps/${id}.webp` || m.calibration !== 'candidate' ||
      typeof m.width !== 'number' || !Number.isSafeInteger(m.width) || m.width <= 0 ||
      typeof m.height !== 'number' || !Number.isSafeInteger(m.height) || m.height <= 0 ||
      !Array.isArray(b) || b.length !== 4 || !b.every(v=>typeof v==='number'&&Number.isFinite(v)) || b[0]>=b[2] || b[1]>=b[3]) throw new Error(`Geometría inválida: ${id}`);
    maps[id] = { id, image: m.image, width:m.width, height:m.height, bounds:[b[0],b[1],b[2],b[3]], calibration:'candidate' };
  }
  return {schema:1,maps};
}
export function viewport(g: MapGeometry, aspect: number, zoom: number, center: Point) {
  const width = Math.max(g.width, g.height*aspect)/zoom;
  const height = width/aspect;
  const clamp = (c:number,span:number,limit:number) => span>=limit ? limit/2 : Math.max(span/2,Math.min(limit-span/2,c));
  const cx=clamp(center.x,width,g.width), cy=clamp(center.y,height,g.height);
  return {x:cx-width/2,y:cy-height/2,width,height,cx,cy};
}
export const clampZoom=(zoom:number)=>Math.max(1,Math.min(16,zoom));
