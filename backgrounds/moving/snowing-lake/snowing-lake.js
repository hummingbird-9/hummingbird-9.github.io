(() => {
  'use strict';
  window.HBSnowingLakeBackground = function startSnow(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return null;
    let width = 0, height = 0, dpr = 0.72, flakes = [], frameId = 0, previous = 0, stopped = false;

    function makeFlake(randomY) {
      const rx = 0.28 + Math.random() * 0.78;
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -5 - Math.random() * 30,
        rx,
        ry: rx * (0.42 + Math.random() * 0.86),
        tilt: (Math.random() - 0.5) * 1.4,
        streak: Math.random() < 0.16,
        speed: 34 + Math.random() * 78,
        wind: -7 + Math.random() * 14,
        sway: 3 + Math.random() * 13,
        phase: Math.random() * Math.PI * 2,
        phaseSpeed: 0.35 + Math.random() * 0.85,
        opacity: 0.28 + Math.random() * 0.62,
        softness: Math.random() < 0.24 ? 1.1 + Math.random() * 1.2 : 0
      };
    }

    function resize() {
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      // Render below native resolution so the snow has a soft, slightly grainy texture.
      dpr = Math.min(window.devicePixelRatio || 1, 0.72);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.min(1400, Math.max(400, Math.round(width * height / 2200)));
      flakes = Array.from({ length: count }, () => makeFlake(true));
    }

    function draw(now) {
      if (stopped) return;
      frameId = requestAnimationFrame(draw);
      if (document.hidden) { previous = now; return; }
      const dt = previous ? Math.min(0.05, (now - previous) / 1000) : 1 / 60;
      previous = now;
      ctx.clearRect(0, 0, width, height);

      for (const flake of flakes) {
        flake.phase += dt * flake.phaseSpeed;
        flake.x += (flake.wind + Math.sin(flake.phase) * flake.sway) * dt;
        flake.y += flake.speed * dt;
        if (flake.y > height + 10 || flake.x < -20 || flake.x > width + 20) {
          Object.assign(flake, makeFlake(false));
        }

        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.tilt + Math.sin(flake.phase) * 0.12);
        ctx.beginPath();
        ctx.fillStyle = 'rgba(248,252,255,' + flake.opacity + ')';
        ctx.shadowColor = 'rgba(225,239,255,.48)';
        ctx.shadowBlur = flake.softness;
        if (flake.streak) {
          ctx.ellipse(0, 0, flake.rx * 0.62, flake.ry * 2.1, 0, 0, Math.PI * 2);
        } else {
          // Tiny uneven ellipses read more like soft snow grains than perfect dots.
          ctx.ellipse(0, 0, flake.rx, flake.ry, 0, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.restore();
      }
    }

    resize();
    window.addEventListener('resize', resize, { passive: true });
    frameId = requestAnimationFrame(draw);
    return () => {
      stopped = true;
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', resize);
    };
  };
})();
