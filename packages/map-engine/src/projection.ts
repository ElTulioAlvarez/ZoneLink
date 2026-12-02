export type Bounds = readonly [number, number, number, number]; // xMin, zMin, xMax, zMax
export type MapGeometry = { bounds: Bounds; width: number; height: number };
export type Point = { x: number; y: number };
function geometry(g: MapGeometry) {
  const [xmin,zmin,xmax,zmax] = g.bounds;
  const dx=xmax-xmin, dz=zmax-zmin;
  if (![xmin,zmin,xmax,zmax,dx,dz,g.width,g.height].every(Number.isFinite) || dx<=0 || dz<=0 || g.width<=0 || g.height<=0) throw new RangeError('Invalid map geometry');
  return {xmin,zmax,dx,dz};
}
/** Continuous image coordinates (edges at 0 and width/height); no clamping. */
export function worldToPixel(g: MapGeometry, x: number, z: number): Point & { inside: boolean } {
  const {xmin,zmax,dx,dz}=geometry(g);
  if (![x,z].every(Number.isFinite)) throw new RangeError('Invalid world point');
  const u=(x-xmin)/dx, v=(zmax-z)/dz;
  return {x:u*g.width,y:v*g.height,inside:u>=0&&u<=1&&v>=0&&v<=1};
}
export function pixelToWorld(g: MapGeometry, p: Point): {x:number;z:number} {
  const {xmin,zmax,dx,dz}=geometry(g);
  if (![p.x,p.y].every(Number.isFinite)) throw new RangeError('Invalid pixel point');
  return {x:xmin+p.x/g.width*dx,z:zmax-p.y/g.height*dz};
}
/** Clockwise from image up (+Z); accounts for non-square pixel scaling. */
export function mapHeading(g: MapGeometry, x: number, z: number): number | null {
  const {dx,dz}=geometry(g);
  if (![x,z].every(Number.isFinite)) throw new RangeError('Invalid direction');
  if (Math.hypot(x,z)<1e-9) return null;
  return (Math.atan2(x*g.width/dx,z*g.height/dz)*180/Math.PI+360)%360;
}
