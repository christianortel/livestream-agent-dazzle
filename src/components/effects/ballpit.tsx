import { useEffect, useMemo, useRef } from "react";
import "@/components/effects/ballpit.css";

type BallpitProps = {
  ambientIntensity?: number;
  className?: string;
  count?: number;
  lightIntensity?: number;
  gravity?: number;
  friction?: number;
  wallBounce?: number;
  followCursor?: boolean;
  colors?: string[];
  minSize?: number;
  maxSize?: number;
};

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function Ballpit({
  ambientIntensity: _ambientIntensity,
  className = "",
  colors = ["#d8ecff", "#91e2ff", "#4f8df7", "#1f2b3d"],
  count = 64,
  followCursor = false,
  friction = 0.9975,
  gravity = 0.01,
  lightIntensity: _lightIntensity,
  maxSize = 0.9,
  minSize = 0.38,
  wallBounce = 0.95,
}: BallpitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameRef = useRef<number | null>(null);
  const ballsRef = useRef<Ball[]>([]);
  const pointerRef = useRef({ active: false, x: 0, y: 0 });

  const safeColors = useMemo(() => (colors.length ? colors : ["#d8ecff"]), [colors]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const context = canvas.getContext("2d");
    if (!context) return undefined;

    const resize = () => {
      const parent = canvas.parentElement;
      const width = parent?.clientWidth ?? window.innerWidth;
      const height = parent?.clientHeight ?? window.innerHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      context.setTransform(dpr, 0, 0, dpr, 0, 0);

      const nextBalls: Ball[] = Array.from({ length: count }, (_, index) => {
        const radius = minSize * 18 + Math.random() * (maxSize - minSize) * 28;
        const clusterBias = index / Math.max(count - 1, 1);
        return {
          alpha: 0.68 + Math.random() * 0.22,
          color: safeColors[Math.floor(Math.random() * safeColors.length)] ?? safeColors[0],
          radius,
          vx: (Math.random() - 0.5) * 0.6,
          vy: Math.random() * 0.35,
          x: Math.random() * width,
          y: height * (0.18 + clusterBias * 0.72) + (Math.random() - 0.5) * 80,
        };
      });

      ballsRef.current = nextBalls;
    };

    const drawBall = (ball: Ball) => {
      const gradient = context.createRadialGradient(
        ball.x - ball.radius * 0.32,
        ball.y - ball.radius * 0.4,
        ball.radius * 0.12,
        ball.x,
        ball.y,
        ball.radius,
      );
      gradient.addColorStop(0, "rgba(255,255,255,0.88)");
      gradient.addColorStop(0.22, `${ball.color}EE`);
      gradient.addColorStop(0.72, `${ball.color}B8`);
      gradient.addColorStop(1, "rgba(10,18,28,0.15)");

      context.beginPath();
      context.fillStyle = gradient;
      context.globalAlpha = ball.alpha;
      context.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      context.fill();

      context.beginPath();
      context.strokeStyle = "rgba(255,255,255,0.18)";
      context.lineWidth = 1;
      context.arc(ball.x, ball.y, ball.radius - 1, 0, Math.PI * 2);
      context.stroke();

      context.beginPath();
      context.fillStyle = "rgba(255,255,255,0.35)";
      context.globalAlpha = ball.alpha * 0.85;
      context.arc(ball.x - ball.radius * 0.28, ball.y - ball.radius * 0.32, ball.radius * 0.22, 0, Math.PI * 2);
      context.fill();
    };

    const step = () => {
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      context.clearRect(0, 0, width, height);

      for (const ball of ballsRef.current) {
        ball.vy += gravity;
        ball.vx *= friction;
        ball.vy *= friction;

        if (followCursor && pointerRef.current.active) {
          const dx = ball.x - pointerRef.current.x;
          const dy = ball.y - pointerRef.current.y;
          const distance = Math.hypot(dx, dy) || 1;
          if (distance < 160) {
            const force = (1 - distance / 160) * 0.08;
            ball.vx += (dx / distance) * force * 2.5;
            ball.vy += (dy / distance) * force * 2.5;
          }
        }

        ball.x += ball.vx;
        ball.y += ball.vy;

        if (ball.x - ball.radius < 0) {
          ball.x = ball.radius;
          ball.vx = Math.abs(ball.vx) * wallBounce;
        } else if (ball.x + ball.radius > width) {
          ball.x = width - ball.radius;
          ball.vx = -Math.abs(ball.vx) * wallBounce;
        }

        if (ball.y + ball.radius > height) {
          ball.y = height - ball.radius;
          ball.vy = -Math.abs(ball.vy) * wallBounce;
          ball.vx += (Math.random() - 0.5) * 0.06;
        } else if (ball.y - ball.radius < 0) {
          ball.y = ball.radius;
          ball.vy = Math.abs(ball.vy) * wallBounce;
        }

        ball.alpha = clamp(ball.alpha + (0.78 - ball.alpha) * 0.03, 0.56, 0.9);
        drawBall(ball);
      }

      context.globalAlpha = 1;
      frameRef.current = requestAnimationFrame(step);
    };

    const handleMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerRef.current = {
        active: true,
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      };
    };

    const handleLeave = () => {
      pointerRef.current.active = false;
    };

    resize();
    step();

    window.addEventListener("resize", resize);
    if (followCursor) {
      canvas.addEventListener("pointermove", handleMove);
      canvas.addEventListener("pointerleave", handleLeave);
    }

    return () => {
      if (frameRef.current) cancelAnimationFrame(frameRef.current);
      window.removeEventListener("resize", resize);
      if (followCursor) {
        canvas.removeEventListener("pointermove", handleMove);
        canvas.removeEventListener("pointerleave", handleLeave);
      }
    };
  }, [count, followCursor, friction, gravity, maxSize, minSize, safeColors, wallBounce]);

  return (
    <div className={`ballpit-container ${className}`.trim()}>
      <canvas className="ballpit-canvas" ref={canvasRef} />
    </div>
  );
}
