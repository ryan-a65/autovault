import { useEffect, useRef } from "react";

function LiveBackground() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let animationId;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const particleCount = 45;
    const particles = Array.from({ length: particleCount }, (_, idx) => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 2.2 + 0.8,
      vx: (Math.random() - 0.5) * 0.45,
      vy: (Math.random() - 0.5) * 0.35 - 0.15,
      alpha: Math.random() * 0.5 + 0.2,
      color: idx % 3 === 0 ? "245, 158, 11" : idx % 3 === 1 ? "56, 189, 248" : "226, 232, 240",
    }));

    const streaks = Array.from({ length: 4 }, (_, i) => ({
      x: Math.random() * canvas.width,
      y: (canvas.height / 4) * i + 80,
      length: 220 + Math.random() * 180,
      speed: 0.7 + Math.random() * 0.6,
      color: i % 2 === 0 ? "245, 158, 11" : "56, 189, 248",
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle drifting light streaks (headlight/showroom sweep)
      streaks.forEach((s) => {
        s.x += s.speed;
        if (s.x - s.length > canvas.width) {
          s.x = -s.length;
        }
        const grad = ctx.createLinearGradient(s.x - s.length, s.y, s.x, s.y);
        grad.addColorStop(0, `rgba(${s.color}, 0)`);
        grad.addColorStop(0.7, `rgba(${s.color}, 0.08)`);
        grad.addColorStop(1, `rgba(${s.color}, 0.22)`);

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(s.x - s.length, s.y);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      });

      // Floating ambient particles
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
        ctx.fill();
      });

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <div className="live-bg-wrapper" aria-hidden="true">
      <div className="live-orb live-orb-gold" />
      <div className="live-orb live-orb-blue" />
      <div className="live-orb live-orb-emerald" />
      <canvas ref={canvasRef} className="live-bg-canvas" />
    </div>
  );
}

export default LiveBackground;
