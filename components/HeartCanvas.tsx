import React, { useEffect, useRef, useState, useCallback } from 'react';
import { HandState, Particle } from '../types';
import { PARTICLE_COUNT, COLORS, LERP_FACTOR, HEART_SCALE } from '../constants';

// MediaPipe globals usually attached to window via CDN
declare global {
  interface Window {
    Hands: any;
    Camera: any;
    HAND_CONNECTIONS: any;
  }
}

interface HeartCanvasProps {
  isActive: boolean;
  videoRef: React.RefObject<HTMLVideoElement>;
  onHeartFormed: () => void;
  onStateChange: (state: HandState) => void;
}

const HeartCanvas: React.FC<HeartCanvasProps> = ({ isActive, videoRef, onHeartFormed, onStateChange }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<Particle[]>([]);
  const requestRef = useRef<number>();
  const [handState, setHandState] = useState<HandState>(HandState.DISPERSED);
  const [arrowProgress, setArrowProgress] = useState(0);
  const [showArrow, setShowArrow] = useState(false);
  const heartFormedRef = useRef(false);

  // Initialize Particles
  const initParticles = useCallback((width: number, height: number) => {
    const p: Particle[] = [];
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      p.push({
        x: Math.random() * width,
        y: Math.random() * height,
        tx: Math.random() * width,
        ty: Math.random() * height,
        vx: 0,
        vy: 0,
        size: Math.random() * 2 + 1,
        color: Math.random() > 0.8 ? COLORS.heart : COLORS.star,
        speed: Math.random() * 0.02 + 0.02
      });
    }
    particles.current = p;
  }, []);

  // Hand Detection Logic
  const checkHandState = useCallback((landmarks: any[]) => {
    if (!landmarks || landmarks.length === 0) return HandState.DISPERSED;

    // Simple fist detection: Average distance of finger tips to wrist (landmark 0)
    const wrist = landmarks[0];
    const tips = [8, 12, 16, 20]; // Index, Middle, Ring, Pinky tips
    let totalDist = 0;

    tips.forEach(idx => {
      const dx = landmarks[idx].x - wrist.x;
      const dy = landmarks[idx].y - wrist.y;
      totalDist += Math.sqrt(dx * dx + dy * dy);
    });

    const avgDist = totalDist / tips.length;
    // Threshold determined experimentally (normalized coords 0-1)
    return avgDist < 0.25 ? HandState.CONVERGED : HandState.DISPERSED;
  }, []);

  // Initialize MediaPipe
  useEffect(() => {
    if (!isActive || !videoRef.current) return;

    const onResults = (results: any) => {
      let newState = HandState.DISPERSED;
      if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
        newState = checkHandState(results.multiHandLandmarks[0]);
      }
      
      setHandState(prev => {
        if (prev !== newState) {
           onStateChange(newState);
           if (newState === HandState.CONVERGED && !heartFormedRef.current) {
             heartFormedRef.current = true;
             setShowArrow(true);
             onHeartFormed();
           }
           if (newState === HandState.DISPERSED) {
             heartFormedRef.current = false;
             setShowArrow(false);
             setArrowProgress(0);
           }
        }
        return newState;
      });
    };

    const hands = new window.Hands({
      locateFile: (file: string) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      }
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.5,
      minTrackingConfidence: 0.5
    });

    hands.onResults(onResults);

    if (videoRef.current) {
      const camera = new window.Camera(videoRef.current, {
        onFrame: async () => {
          if(videoRef.current) await hands.send({image: videoRef.current});
        },
        width: 1280,
        height: 720
      });
      camera.start();
    }
  }, [isActive, videoRef, checkHandState, onHeartFormed, onStateChange]);


  // Canvas Loop
  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Update Arrow
    if (showArrow && arrowProgress < 1.5) { // 1.5 to fly past screen
      setArrowProgress(prev => prev + 0.02);
    }

    // Update Particles
    particles.current.forEach((p, i) => {
      if (handState === HandState.DISPERSED) {
        // Drifting starfield
        p.tx = p.tx + (Math.random() - 0.5) * 5;
        p.ty = p.ty + (Math.random() - 0.5) * 5;
        
        // Wrap around screen
        if (p.tx < 0) p.tx = canvas.width;
        if (p.tx > canvas.width) p.tx = 0;
        if (p.ty < 0) p.ty = canvas.height;
        if (p.ty > canvas.height) p.ty = 0;

      } else {
        // Heart formation
        // Parametric Heart: 
        // x = 16sin^3(t)
        // y = 13cos(t) - 5cos(2t) - 2cos(3t) - cos(4t)
        // Distribute 't' based on particle index
        const t = (i / particles.current.length) * Math.PI * 2;
        
        // Scale and center
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); // Invert Y for canvas
        
        // Add pulsing effect
        const pulse = 1 + 0.1 * Math.sin(Date.now() / 300);
        
        p.tx = (canvas.width / 2) + (hx * HEART_SCALE * pulse);
        p.ty = (canvas.height / 2) + (hy * HEART_SCALE * pulse) - 50; // Move up slightly
      }

      // Linear interpolation (Lerp)
      p.x += (p.tx - p.x) * LERP_FACTOR;
      p.y += (p.ty - p.y) * LERP_FACTOR;

      // Draw Particle
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fillStyle = handState === HandState.CONVERGED ? COLORS.heart : p.color;
      ctx.globalAlpha = 0.8;
      ctx.fill();
    });

    // Draw Arrow
    if (showArrow) {
      const startX = -100 + (canvas.width + 200) * arrowProgress;
      const y = canvas.height / 2 - 50;
      
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(startX - 100, y);
      ctx.strokeStyle = COLORS.arrow;
      ctx.lineWidth = 4;
      ctx.shadowBlur = 20;
      ctx.shadowColor = COLORS.arrow;
      ctx.stroke();
      ctx.shadowBlur = 0;
      
      // Arrow head
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(startX - 20, y - 10);
      ctx.lineTo(startX - 20, y + 10);
      ctx.fillStyle = COLORS.arrow;
      ctx.fill();
    }

    requestRef.current = requestAnimationFrame(animate);
  }, [handState, showArrow, arrowProgress]);

  // Setup Canvas Size
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        initParticles(window.innerWidth, window.innerHeight);
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize(); // Init

    return () => window.removeEventListener('resize', handleResize);
  }, [initParticles]);

  // Start Loop
  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  return <canvas ref={canvasRef} className="absolute inset-0 z-10 pointer-events-none" />;
};

export default HeartCanvas;
