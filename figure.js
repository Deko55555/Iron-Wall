/* Iron Wall: draws the exercise demonstration as a clothed person instead of a stick figure.
   It uses the joint positions IWFig.solve() already computes. Original artwork made for this app.
   (c) 2026 Mohamed Reda Morsy */
(function () {
  'use strict';
  var G = 196;
  var C = {
    skin: '#e3a882', skinEdge: '#d2946d', skinFar: '#b98263', farEdge: '#aa7152',
    top: '#e8623f', topEdge: '#d65232', topShade: '#c2492c',
    short: '#2f3542', shortEdge: '#222733', shortFar: '#1f242e',
    shoe: '#262a33', sole: '#ffffff', hair: '#35241b', mat: '#b7c9d8', matEdge: '#93a9bc'
  };
  /* Exercises whose figure faces the other way (default: faces right when standing). */
  var FACE = { 'pull-row-high': -1, 'pull-row': -1, 'pull-row-feet': -1, 'abs-knee': -1, 'abs-leg': -1, 'abs-hollow': -1, 'hp-bridge': -1, 'hp-bridge1': -1 };

  function f(n) { return Math.round(n * 10) / 10; }
  function pt(p) { return f(p[0]) + ' ' + f(p[1]); }
  function at(p, v, k) { return [p[0] + v[0] * k, p[1] + v[1] * k]; }
  function unit(a, b) { var x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }
  function lerp(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  /* Tapered limb: radius r1 at a, radius r2 at b. */
  function limb(a, b, r1, r2) {
    var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
    if (d <= Math.abs(r1 - r2) + 0.1) {
      var r = Math.max(r1, r2);
      return 'M' + pt([a[0] - r, a[1]]) + 'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + ' 0Z';
    }
    var g = Math.atan2(dy, dx), th = Math.acos((r1 - r2) / d);
    function on(c, rad, ang) { return [c[0] + rad * Math.cos(ang), c[1] + rad * Math.sin(ang)]; }
    return 'M' + pt(on(a, r1, g + th)) + 'L' + pt(on(b, r2, g + th)) +
      'A' + r2 + ' ' + r2 + ' 0 ' + (th > Math.PI / 2 ? 1 : 0) + ' 0 ' + pt(on(b, r2, g - th)) +
      'L' + pt(on(a, r1, g - th)) +
      'A' + r1 + ' ' + r1 + ' 0 ' + (th < Math.PI / 2 ? 1 : 0) + ' 0 ' + pt(on(a, r1, g + th)) + 'Z';
  }
  /* Smooth closed shape through points (Catmull-Rom). */
  function smooth(p) {
    var n = p.length, d = 'M' + pt(p[0]);
    for (var i = 0; i < n; i++) {
      var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
      d += 'C' + pt([b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6]) + ' ' +
        pt([c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6]) + ' ' + pt(c);
    }
    return d + 'Z';
  }
  /* Several shapes drawn as one body part: one outline around all of them. */
  function part(shapes, fill, edge) {
    var under = '', over = '';
    shapes.forEach(function (d) {
      under += '<path d="' + d + '" fill="' + edge + '" stroke="' + edge + '" stroke-width=".9" stroke-linejoin="round"/>';
      over += '<path d="' + d + '" fill="' + fill + '"/>';
    });
    return under + over;
  }

  /* The same poses drawn as a woman: slimmer build, short-sleeved top, full leggings and a ponytail. */
  var W = { top: '#e8623f', leg: '#4b3556', legEdge: '#382742', legFar: '#35263e', hair: '#3b2418', tie: '#ffd0c2' };
  function isFemale() { return !!(window.IWProfile && window.IWProfile.sex() === 'f'); }

  function arm(S, el, wr, dirX, far, fem) {
    if (Math.abs(wr[0] - el[0]) > 12) dirX = wr[0] > el[0] ? 1 : -1;
    var m = lerp(el, wr, 0.32), shapes = [
      limb(S, lerp(S, el, 0.4), 6.8, 5), limb(S, el, 6, 3.9), limb(el, m, 4, 4.5), limb(m, wr, 4.5, 2.4)
    ];
    if (fem) shapes = [limb(S, lerp(S, el, 0.4), 5.4, 3.9), limb(S, el, 4.8, 3.2), limb(el, m, 3.3, 3.6), limb(m, wr, 3.6, 2)];
    if (wr[1] > G - 9) shapes.push(limb(wr, [wr[0] + dirX * 8, Math.min(G - 1.5, wr[1] + 1.5)], 2.8, 1.9));
    else shapes.push(limb(wr, at(wr, unit(el, wr), 4), 2.8, 3.4));
    var out = part(shapes, far ? C.skinFar : C.skin, far ? C.farEdge : C.skinEdge);
    if (fem) out += part([limb(S, lerp(S, el, 0.45), 5.8, 4.3)], far ? C.topShade : W.top, C.topEdge);
    return out;
  }
  function leggings(hip, kn, an, far) {
    var m = lerp(kn, an, 0.3);
    return part([limb(hip, kn, 9.4, 4.9), limb(kn, m, 4.9, 5.2), limb(m, lerp(m, an, 0.82), 5.2, 3)],
      far ? W.legFar : W.leg, far ? W.legFar : W.legEdge);
  }

  function legSkin(hip, kn, an, far) {
    var m = lerp(kn, an, 0.3);
    return part([limb(hip, kn, 9, 5.4), limb(kn, m, 5.4, 6), limb(m, an, 6, 2.8)],
      far ? C.skinFar : C.skin, far ? C.farEdge : C.skinEdge);
  }
  function shoe(kn, an, toe) {
    var u = unit(an, toe), n = [-u[1], u[0]];
    if (n[0] * (kn[0] - an[0]) + n[1] * (kn[1] - an[1]) > 0) n = [-n[0], -n[1]];
    var heel = at(an, u, -2);
    return part([limb(heel, toe, 4.2, 2.8), limb(at(an, unit(an, kn), 2.5), an, 3.4, 3.8)], C.shoe, C.shortEdge) +
      '<path d="M' + pt(at(heel, n, 3.6)) + 'L' + pt(at(toe, n, 2.3)) + '" stroke="' + C.sole + '" stroke-width="1.7" stroke-linecap="round" fill="none"/>';
  }
  function shortLeg(hip, kn) { return limb(hip, lerp(hip, kn, 0.56), 8.8, 6.8); }

  function draw(j, hasSecondLeg, pose) {
    var face = (pose && pose.face) || 1;
    var fem = isFemale();
    var u = unit(j.hip, j.S), n = [-u[1] * face, u[0] * face];
    function T(t, s) { return [j.hip[0] + u[0] * t + n[0] * s, j.hip[1] + u[1] * t + n[1] * s]; }
    function shape(list) { return smooth(list.map(function (q) { return T(q[0], q[1]); })); }
    var lying = Math.abs(u[0]) > 0.75, dirX = lying ? (u[0] > 0 ? 1 : -1) : face;
    var off = lying ? [-5 * dirX, -3] : [4.5 * face, -2];
    function far(p, k) { var m = k == null ? 1 : k; return [p[0] + off[0] * m, p[1] + off[1] * m]; }

    var o = '<path d="M30 196.5H298L288 205H20Z" fill="' + C.mat + '" stroke="' + C.matEdge + '" stroke-width="1"/>';
    [j.wr, j.toe, j.toe2, j.hip].forEach(function (p) {
      if (p && p[1] > G - 14) o += '<ellipse cx="' + f(p[0]) + '" cy="198.5" rx="11" ry="2.4" fill="#1d2b3a" opacity=".2"/>';
    });

    /* far side, darker and slightly behind */
    var two = hasSecondLeg && j.kn2;
    var k2 = two ? j.kn2 : far(j.kn, 0.8), a2 = two ? j.an2 : far(j.an), t2 = two ? j.toe2 : far(j.toe), h2 = far(j.hip, 0);
    o += legSkin(h2, k2, a2, true) + (fem ? leggings(h2, k2, a2, true) : part([limb(h2, lerp(h2, k2, 0.56), 7.8, 6.2)], C.shortFar, C.shortFar)) + shoe(k2, a2, t2);
    if (!(pose && pose.oneArm)) o += arm(far(j.S, 0.2), far(j.el, 0.7), far(j.wr), dirX, true, fem);

    var uh = unit(j.S, j.head), nh = [-uh[1] * face, uh[0] * face];
    /* Keep the gaze natural: look ahead, not into the floor, when the chest faces down or the body leans. */
    var tilt = n[1] > 0 ? Math.min(Math.asin(Math.min(1, n[1])), 1.2) : (Math.abs(u[1]) > 0.7 && n[1] > -0.35 ? Math.asin(n[1]) : 0);
    var cos = Math.cos(tilt), sin = Math.sin(tilt), crown = uh, gaze = nh;
    nh = [gaze[0] * cos + crown[0] * sin, gaze[1] * cos + crown[1] * sin];
    uh = [crown[0] * cos - gaze[0] * sin, crown[1] * cos - gaze[1] * sin];
    function H(t, s) { return [j.head[0] + uh[0] * t + nh[0] * s, j.head[1] + uh[1] * t + nh[1] * s]; }
    o += part([limb(at(j.S, u, 1), H(-5, 0), 5, 4.2)], C.skin, C.skinEdge);

    /* torso and tank top */
    if (fem) {
      o += part([shape([[0, 7], [6, 7.2], [20, 5.4], [34, 6.8], [43, 12], [50, 11.2], [58, 7], [64, 2.5], [64, -3.5], [56, -8.6],
        [44, -8.2], [28, -5.6], [17, -5.8], [6, -10], [0, -8.8]])], W.top, C.topEdge);
      o += '<path d="' + shape([[55, -7.6], [43, -7.2], [28, -4.8], [16, -4.8], [18, -1.6], [32, -2], [47, -3.6]]) + '" fill="' + C.topShade + '" opacity=".75"/>';
      o += '<path d="M' + pt(T(41, 11)) + 'Q' + pt(T(39, 5)) + ' ' + pt(T(43, 1)) + '" stroke="' + C.topEdge + '" stroke-width="1" opacity=".6" fill="none"/>';
      o += legSkin(j.hip, j.kn, j.an, false) + leggings(j.hip, j.kn, j.an, false);
      o += part([shape([[15, 5.8], [6, 7.4], [-3, 5], [-5, -3], [-2, -10], [5, -11], [15, -5.8], [16, 0]]), limb(j.hip, lerp(j.hip, j.kn, 0.5), 9.2, 7)], W.leg, W.legEdge);
    } else {
    o += part([shape([[0, 7.6], [6, 8.6], [20, 7.6], [34, 9.6], [48, 12.4], [58, 9.5], [65, 3], [65, -4], [57, -10.4],
      [44, -11], [28, -8], [14, -7.4], [3, -9.4], [-1, -6]])], C.top, C.topEdge);
    o += '<path d="' + shape([[56, -9.5], [44, -10], [28, -7], [14, -6.4], [16, -2], [32, -3], [48, -5]]) + '" fill="' + C.topShade + '" opacity=".8"/>';
    o += '<path d="M' + pt(T(47, 11)) + 'Q' + pt(T(43, 5)) + ' ' + pt(T(46, -1)) + '" stroke="' + C.topEdge + '" stroke-width="1" opacity=".55" fill="none"/>';

    /* near leg, shorts, shoe */
    o += legSkin(j.hip, j.kn, j.an, false);
    o += part([shape([[14, 7.6], [5, 8.4], [-3, 5], [-4, -2], [-1, -8], [4, -10], [14, -7.6], [15, 0]]), shortLeg(j.hip, j.kn)], C.short, C.shortEdge);
    }
    o += shoe(j.kn, j.an, j.toe);

    /* head: face, nose, hair, ear, eye */
    if (fem) {
      /* The ponytail hangs from the back of the head, pulled down by its weight. */
      var A0 = H(4.5, -8), M0 = [A0[0] - nh[0] * 7, Math.min(G - 4, A0[1] - nh[1] * 7 + 5)], E0 = [A0[0] - nh[0] * 8, Math.min(G - 2, A0[1] - nh[1] * 8 + 18)];
      o += part([limb(A0, M0, 3.4, 4.6), limb(M0, E0, 4.6, 1.2)], W.hair, W.hair);
    }
    o += part([limb(H(0.5, 0.5), H(0.5, 0.5), 8.6, 8.6), limb(H(-1, 1), H(-4.6, 2.8), 6.6, 3.8)], C.skin, C.skinEdge);
    if (fem) {
      o += '<path d="' + smooth([H(5, 7.8), H(10.6, 2), H(10, -6), H(4, -10.8), H(-4.8, -8.8), H(-3.2, -4), H(1.4, -2), H(3.6, 3)]) + '" fill="' + W.hair + '"/>';
      o += '<circle cx="' + f(H(4.5, -9)[0]) + '" cy="' + f(H(4.5, -9)[1]) + '" r="1.9" fill="' + W.tie + '"/>';
    } else
    o += '<path d="' + smooth([H(5.8, 7.4), H(10.4, 1.5), H(9.4, -5.8), H(3.6, -10), H(-4, -8.4), H(-1.4, -4.4), H(2.6, -2.4), H(4.6, 2.6)]) + '" fill="' + C.hair + '"/>';

    return o + arm(j.S, j.el, j.wr, dirX, false, fem);
  }

  window.IWHuman = draw;

  if (window.IWM) window.IWM.all.forEach(function (ex) {
    var face = FACE[ex.id];
    if (!face) return;
    [ex.start, ex.end].concat(ex.keys || []).forEach(function (p) { if (p) p.face = face; });
  });
})();
