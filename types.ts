export interface Window {
  Hands: any;
  Camera: any;
  drawConnectors: any;
  drawLandmarks: any;
  HAND_CONNECTIONS: any;
}

export enum HandState {
  DISPERSED = 'DISPERSED',
  CONVERGED = 'CONVERGED', // Fist
}

export interface Particle {
  x: number;
  y: number;
  tx: number; // target x
  ty: number; // target y
  vx: number;
  vy: number;
  size: number;
  color: string;
  speed: number;
}
