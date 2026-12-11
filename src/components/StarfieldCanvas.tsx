import { useEffect, useRef } from 'react';

interface Star {
  x: number;
  y: number;
  r: number;
  alpha: number;
}

export function StarfieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.clearRect(0, 0, width, height);

      // Deep celestial radial gradient
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.35,
        20,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.85
      );
      grad.addColorStop(0, 'rgba(24, 38, 72, 0.42)');
      grad.addColorStop(0.55, 'rgba(10, 15, 30, 0.18)');
      grad.addColorStop(1, 'rgba(5, 7, 14, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      const count = Math.min(160, Math.max(70, Math.floor((width * height) / 12000)));
      const stars: Star[] = Array.from({ length: count }, (_, i) => {
        const s1 = Math.sin(i * 12.9898) * 43758.5453;
        const s2 = Math.sin(i * 78.233 + 1.5) * 43758.5453;
        const s3 = Math.sin(i * 39.425 + 3.1) * 43758.5453;
        const rx = s1 - Math.floor(s1);
        const ry = s2 - Math.floor(s2);
        const rz = s3 - Math.floor(s3);
        return {
          x: rx * width,
          y: ry * height,
          r: 0.55 + rz * 1.35,
          alpha: 0.25 + rz * 0.6,
        };
      });

      for (const star of stars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    draw();
    window.addEventListener('resize', draw);
    return () => window.removeEventListener('resize', draw);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      data-testid="starfield-canvas"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0"
    />
  );
}
