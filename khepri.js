// The Khepri Labs emblem, moving as it does on the app's About screen
// (lib/Widgets/Common/khepri_emblem.dart): the wings unfold (0.9 s), beat
// twice with golden rays from the sun disk (3.8 s), then rest. Select the
// emblem to play it again. With reduced motion, or without this script, the
// still picture stays.
(function () {
  "use strict";
  var box = document.getElementById("emblem");
  if (!box) return;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  var root = document.documentElement;
  var isDark = function () { return root.getAttribute("data-theme") === "dark"; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var cubicOut = function (t) { return 1 - Math.pow(1 - t, 3); };
  var backOut = function (t) {
    var c = 1.70158;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  };

  var canvas = document.createElement("canvas");
  var layers = ["wing_left", "wing_right", "body"].map(function (name) {
    var img = new Image();
    img.src = "images/khepri_" + name + ".webp";
    img.alt = "";
    return img;
  });
  var start = 0, entered = false, running = false;

  function gold(rgb, alpha) { return "rgba(" + rgb + "," + clamp(alpha, 0, 1) + ")"; }

  function rays(flight, power, glow) {
    var w = box.clientWidth, h = box.clientHeight, pad = h;
    var ratio = window.devicePixelRatio || 1, c = canvas.getContext("2d");
    var pw = Math.round((w + 2 * pad) * ratio), ph = Math.round((h + 2 * pad) * ratio);
    if (canvas.width !== pw || canvas.height !== ph) { canvas.width = pw; canvas.height = ph; }
    c.setTransform(ratio, 0, 0, ratio, pad * ratio, pad * ratio);
    c.clearRect(-pad, -pad, w + 2 * pad, h + 2 * pad);

    var d = isDark(), x = w * 0.5, y = h * 0.19, r = h * 0.135;
    var bright = d ? "255,234,158" : "240,190,69", rich = d ? "229,184,75" : "212,154,36";
    var aura = r * (2.2 + 0.9 * power);
    var alpha = (d ? 0.24 : 0.18) * glow + (d ? 0.28 : 0.24) * power;
    var g = c.createRadialGradient(x, y, 0, x, y, aura);
    g.addColorStop(0, gold(bright, alpha));
    g.addColorStop(0.5, gold(rich, alpha * 0.35));
    g.addColorStop(1, gold(rich, 0));
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, aura, 0, 7); c.fill();
    if (power <= 0.005) return;

    for (var beat = 0; beat < 2; beat++) {
      var local = clamp(flight * 2 - beat, 0, 1);
      if (local <= 0 || local >= 1) continue;
      var e = cubicOut(local);
      c.lineWidth = 1.4 * (1 - e * 0.5);
      c.strokeStyle = gold(bright, (1 - e) * (d ? 0.48 : 0.42));
      c.beginPath(); c.arc(x, y, r * (1.1 + 1.85 * e), 0, 7); c.stroke();
    }

    c.lineCap = "round";
    for (var i = 0; i < 16; i++) {
      var major = i % 2 === 0;
      var a = i * Math.PI / 8 - Math.PI / 2 + flight * 0.28;
      var up = 0.45 + 0.55 * clamp(0.5 - 0.5 * Math.sin(a), 0, 1);
      var from = r * (1.02 + 0.12 * (1 - power));
      var to = from + r * (major ? 1.45 : 0.85) * power * up;
      var x1 = x + Math.cos(a) * from, y1 = y + Math.sin(a) * from;
      var x2 = x + Math.cos(a) * to, y2 = y + Math.sin(a) * to;
      var line = c.createLinearGradient(x1, y1, x2, y2);
      line.addColorStop(0, gold(bright, (major ? (d ? 0.78 : 0.7) : (d ? 0.48 : 0.42)) * power * up));
      line.addColorStop(1, gold(rich, 0));
      c.lineWidth = major ? 2.1 : 1.3;
      c.strokeStyle = line;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    }
  }

  function draw(entrance, flight) {
    var unfold = clamp(backOut(clamp(entrance / 0.88, 0, 1)), 0, 1.03);
    var fade = cubicOut(clamp(entrance / 0.42, 0, 1));
    var envelope = Math.sin(flight * Math.PI);
    var flap = Math.sin(flight * 4 * Math.PI) * envelope;
    var power = clamp((0.55 + 0.45 * Math.sin(flight * 4 * Math.PI - Math.PI / 4)) * envelope, 0, 1);
    var angle = -0.24 * (1 - unfold) + flap * 0.095;
    var scale = (0.86 + 0.14 * unfold) * (1 - 0.055 * Math.abs(flap));
    box.style.opacity = fade;
    box.style.transform = "translateY(" + (-flap * 2) + "px)";
    layers[0].style.transform = "rotate(" + (-angle) + "rad) scaleX(" + scale + ")";
    layers[1].style.transform = "rotate(" + angle + "rad) scaleX(" + scale + ")";
    rays(flight, power, fade);
  }

  function frame(now) {
    if (!start) start = now;
    var t = now - start, entrance = entered ? 1 : clamp(t / 900, 0, 1);
    var flight = clamp((t - (entered ? 0 : 900)) / 3800, 0, 1);
    draw(entrance, flight);
    if (flight < 1) { requestAnimationFrame(frame); return; }
    entered = true; running = false;
    draw(1, 0);
  }
  function play() {
    if (running) return;
    running = true; start = 0;
    requestAnimationFrame(frame);
  }

  Promise.all(layers.map(function (img) { return img.decode(); })).then(function () {
    layers[0].style.transformOrigin = "39% 58%";
    layers[1].style.transformOrigin = "61% 58%";
    box.textContent = "";
    box.appendChild(canvas);
    layers.forEach(function (img) { box.appendChild(img); });
    box.parentNode.addEventListener("click", play);
    // At rest, redraw the glow in the new theme's colours.
    new MutationObserver(function () { if (entered && !running) draw(1, 0); })
      .observe(root, {attributes: true, attributeFilter: ["data-theme"]});
    // Start when the emblem can be seen, so the first flight isn't missed.
    if (!("IntersectionObserver" in window)) { play(); return; }
    draw(0, 0);
    var seen = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) { seen.disconnect(); play(); }
    }, {threshold: 0.4});
    seen.observe(box.parentNode);
  }).catch(function () { /* the still picture stays */ });
})();
