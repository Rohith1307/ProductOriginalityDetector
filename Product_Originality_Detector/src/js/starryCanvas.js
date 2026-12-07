/**
 * Starry Glitter Particle Canvas & Interactive Background
 * Provides twinkling stars, glittering dust, and interactive cursor physics
 */
(function() {
    function initStarryGlitter() {
        var canvas = document.getElementById('starry-canvas');
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.id = 'starry-canvas';
            canvas.className = 'starry-canvas-bg';
            document.body.prepend(canvas);
        }

        var ctx = canvas.getContext('2d');
        var width, height;
        var stars = [];
        var numStars = 90;
        var mouse = { x: -1000, y: -1000, radius: 120 };

        function resize() {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        }
        window.addEventListener('resize', resize);
        resize();

        window.addEventListener('mousemove', function(e) {
            mouse.x = e.clientX;
            mouse.y = e.clientY;
        });

        window.addEventListener('mouseout', function() {
            mouse.x = -1000;
            mouse.y = -1000;
        });

        // Initialize starry glitter particles
        for (var i = 0; i < numStars; i++) {
            stars.push({
                x: Math.random() * width,
                y: Math.random() * height,
                size: Math.random() * 2.2 + 0.6,
                baseAlpha: Math.random() * 0.7 + 0.3,
                twinkleSpeed: Math.random() * 0.04 + 0.015,
                twinklePhase: Math.random() * Math.PI * 2,
                vx: (Math.random() - 0.5) * 0.35,
                vy: (Math.random() - 0.5) * 0.35,
                color: ['#38bdf8', '#818cf8', '#facc15', '#ffffff', '#22d3ee'][Math.floor(Math.random() * 5)]
            });
        }

        function draw() {
            ctx.clearRect(0, 0, width, height);

            for (var i = 0; i < stars.length; i++) {
                var s = stars[i];

                // Drift
                s.x += s.vx;
                s.y += s.vy;
                if (s.x < 0) s.x = width;
                if (s.x > width) s.x = 0;
                if (s.y < 0) s.y = height;
                if (s.y > height) s.y = 0;

                // Mouse interaction
                var dx = mouse.x - s.x;
                var dy = mouse.y - s.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                var pushX = 0;
                var pushY = 0;
                if (dist < mouse.radius && dist > 0) {
                    var force = (mouse.radius - dist) / mouse.radius;
                    pushX = -(dx / dist) * force * 1.5;
                    pushY = -(dy / dist) * force * 1.5;
                }

                // Twinkle
                s.twinklePhase += s.twinkleSpeed;
                var alpha = s.baseAlpha + Math.sin(s.twinklePhase) * 0.35;
                if (alpha < 0.1) alpha = 0.1;
                if (alpha > 1) alpha = 1;

                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.fillStyle = s.color;
                ctx.shadowBlur = s.size * 5;
                ctx.shadowColor = s.color;

                ctx.beginPath();
                ctx.arc(s.x + pushX, s.y + pushY, s.size, 0, Math.PI * 2);
                ctx.fill();

                // Cross sparkle for larger stars
                if (s.size > 2.0 && alpha > 0.6) {
                    ctx.strokeStyle = s.color;
                    ctx.lineWidth = 0.6;
                    ctx.beginPath();
                    ctx.moveTo(s.x + pushX - s.size * 2, s.y + pushY);
                    ctx.lineTo(s.x + pushX + s.size * 2, s.y + pushY);
                    ctx.moveTo(s.x + pushX, s.y + pushY - s.size * 2);
                    ctx.lineTo(s.x + pushX, s.y + pushY + s.size * 2);
                    ctx.stroke();
                }

                ctx.restore();
            }

            requestAnimationFrame(draw);
        }

        requestAnimationFrame(draw);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initStarryGlitter);
    } else {
        initStarryGlitter();
    }
})();
