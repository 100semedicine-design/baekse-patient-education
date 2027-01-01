// 운동 그림 그리기. figureSvg(종류, 시각)이 그 순간의 자세를 SVG 문자열로 돌려줍니다.
// 관절 길이는 고정이고, 손발이 닿는 곳을 정하면 팔꿈치와 무릎 위치는 계산으로 나옵니다.
const FIG = { thigh: 38, shin: 36, trunk: 45, upper: 25, fore: 23, ankle: 7 };
const LOOK = {
 woman: { top: '#79947f', topFar: '#5f7866', shirt: '#f7efe2', legs: '#55494d', legsFar: '#43393d', hair: '#5b4741', shine: '#9a8880', long: true },
 man: { top: '#4f7cae', topFar: '#3d6390', shirt: '#4f7cae', legs: '#5d6470', legsFar: '#4a505b', hair: '#8d8f94', shine: '#c3c5c9', long: false }
};
const INK = '#2b2527', SKIN = '#f6cba9', SKIN_FAR = '#e9b892', SHOE = '#f6efe4', SHOE_FAR = '#e2d8c9';
const f1 = n => Math.round(n * 10) / 10;
const mix = (a, b, t) => a + (b - a) * t;
const ease = t => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
const rad = d => d * Math.PI / 180;
function joint(a, b, l1, l2, side) {
 const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - .05) || .01;
 const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)), n = Math.hypot(dx, dy) || 1;
 return [a[0] + dx / n * k - dy / n * h * side, a[1] + dy / n * k + dx / n * h * side];
}
function hull(a, ra, b, rb) {
 const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || .01, t = Math.atan2(dy, dx), s = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / d)));
 const p = (c, r, q) => f1(c[0] + r * Math.cos(q)) + ' ' + f1(c[1] + r * Math.sin(q));
 return 'M' + p(a, ra, t + s) + 'A' + ra + ' ' + ra + ' 0 ' + (s < Math.PI / 2 ? 1 : 0) + ' 1 ' + p(a, ra, t - s) + 'L' + p(b, rb, t - s) + 'A' + rb + ' ' + rb + ' 0 ' + (s > Math.PI / 2 ? 1 : 0) + ' 1 ' + p(b, rb, t + s) + 'Z';
}
const inked = (d, fill) => '<path d="' + d + '" fill="' + INK + '" stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round"/><path d="' + d + '" fill="' + fill + '"/>';
const at = (p, deg, body) => '<g transform="translate(' + f1(p[0]) + ' ' + f1(p[1]) + ') rotate(' + f1(deg) + ')">' + body + '</g>';
function shoe(ankle, pitch, far) {
 return at(ankle, pitch, '<path d="M-5.5 -3C-8 0 -8.3 3.5 -7.6 6.6H15C16.6 3.2 13.6 1.2 9.6 .2C7 -.6 5.4 -2 4.4 -3.6Z" fill="' + (far ? SHOE_FAR : SHOE) + '" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/><path d="M-7.6 4.8H15.2" stroke="#b9a994" stroke-width="1.1"/>');
}
function leg(hip, foot, look, far, top = 9.6) {
 const knee = joint(hip, foot.p, FIG.thigh, FIG.shin, -1), c = far ? look.legsFar : look.legs;
 return shoe(foot.p, foot.a || 0, far) + inked(hull(hip, top, knee, 7.2) + hull(knee, 7.2, [foot.p[0] + (knee[0] - foot.p[0]) * .1, foot.p[1] + (knee[1] - foot.p[1]) * .1], 5.6), c);
}
function arm(sh, hand, look, far, side = 1) {
 const el = joint(sh, hand, FIG.upper, FIG.fore, side), c = far ? look.topFar : look.top, w = [mix(el[0], hand[0], .82), mix(el[1], hand[1], .82)];
 const palm = '<circle cx="' + f1(hand[0]) + '" cy="' + f1(hand[1]) + '" r="4" fill="' + (far ? SKIN_FAR : SKIN) + '" stroke="' + INK + '" stroke-width="1.2"/>';
 return palm + inked(hull(sh, 6.3, el, 5.3) + hull(el, 5.3, w, 4.3), c);
}
function head(neck, tilt, look) {
 const hair = look.long
  ? '<path d="M8.6 -24.6C4 -30.5 -8.5 -30 -11.4 -22C-14.6 -17.5 -14 -8.6 -8.6 -6.2C-5.4 -5 -3.2 -7 -3 -10.2C-2.6 -13.4 -1 -14.8 .4 -17.4C3.4 -18.4 6.4 -20 8.6 -24.6Z" fill="' + look.hair + '" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M-8.6 -20C-5 -25 .6 -26.4 5 -25.2M-10.6 -14C-9.4 -17.6 -6.6 -20 -3.4 -21" fill="none" stroke="' + look.shine + '" stroke-width="1" stroke-linecap="round"/>'
  : '<path d="M9 -24C5 -30.4 -8 -30 -10.4 -22C-12 -17.4 -11 -12.6 -8.4 -10.4C-6.6 -11.6 -5.6 -13.4 -5 -16.4C-2.6 -18.6 1 -20 4 -21.4C6 -21.8 7.8 -22.6 9 -24Z" fill="' + look.hair + '" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M-7 -21.6C-4 -25.4 1 -26.4 5 -25.4" fill="none" stroke="' + look.shine + '" stroke-width="1" stroke-linecap="round"/>';
 return at(neck, tilt, '<g transform="scale(1.1)"><path d="M-4.4 3L-4 -9H3.6L4 3Z" fill="' + SKIN + '" stroke="' + INK + '" stroke-width="1.2"/><path d="M-8 -17C-8 -25 -2 -27.4 2.4 -26.8C7.4 -26.2 9.4 -22.4 9.2 -18.6L11.2 -14.8C11.3 -14.1 10.4 -13.8 9.6 -13.8L9.3 -10C8.8 -6.6 5.6 -5.8 1.8 -6C-4.4 -6.4 -8 -10.6 -8 -17Z" fill="' + SKIN + '" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/><path d="M6.2 -18.4V-16.6" stroke="' + INK + '" stroke-width="1.5" stroke-linecap="round"/><path d="M9 -10.9C7.6 -10 6.2 -10.2 5.2 -11" fill="none" stroke="#a8503f" stroke-width="1.1" stroke-linecap="round"/>' + hair + '<path d="M-2.6 -14.8C-.4 -16.4 .6 -12.6 -1.6 -11.6" fill="' + SKIN + '" stroke="' + INK + '" stroke-width="1"/></g>');
}
function person(s, look) {
 const t = rad(s.lean), dir = [Math.sin(t), -Math.cos(t)], sh = [s.hip[0] + dir[0] * FIG.trunk, s.hip[1] + dir[1] * FIG.trunk];
 const neck = [sh[0] + dir[0] * 5.5, sh[1] + dir[1] * 5.5], out = [];
 const off = s.spread || 0, hands = s.hands(sh);
 out.push(arm(sh, hands[1], look, true, s.elbow), leg([s.hip[0] + off, s.hip[1]], s.feet[1], look, true, off > 3 ? 6 : 9.6), leg(s.hip, s.feet[0], look, false), head(neck, s.nod || 0, look));
 const coat = 'M-11.4 5L-11.2 -18C-12 -36 -9.4 -49 -2 -53.4H4C10 -49 11.2 -36 11 -24L11.6 5Q11.6 8 8.8 8H-8.6Q-11.4 8 -11.4 5Z';
 out.push(at(s.hip, s.lean, '<path d="' + coat + '" fill="' + look.top + '" stroke="' + INK + '" stroke-width="1.3" stroke-linejoin="round"/>'
  + (look.long ? '<path d="M3 -53C8.6 -46 9.8 -34 9.8 -24L10.4 7.4H7L6.6 -24C6.4 -36 5 -46 .6 -52.8Z" fill="' + look.shirt + '"/>' : '<path d="M-3 -53.2L.8 -49.6 4.6 -53.2" fill="none" stroke="' + INK + '" stroke-width="1.2" stroke-linejoin="round"/>')
  + '<path d="M-11 3.4H' + (look.long ? 6.6 : 11.2) + '" stroke="' + INK + '" stroke-width=".8" opacity=".55"/>'));
 out.push(arm(sh, hands[0], look, false, s.elbow));
 return out.join('');
}
// ---------- 걷기 ----------
// φ는 한 발이 땅에 닿은 뒤 다시 닿을 때까지를 0~1로 본 값입니다. 땅에 닿은 발은 땅과 같은 속도로 뒤로 갑니다.
function walkFoot(phi, step, ground) {
 const heel0 = .39 * step, ball = 17.5, pitch = p => p < .08 ? mix(-20, 0, ease(p / .08)) : p < .34 ? 0 : 44 * Math.pow((p - .34) / .28, 1.9);
 const plant = p => {
  const a = rad(pitch(p)), back = heel0 - 2 * step * p;
  if (p < .08) return [back + 5 * Math.cos(a) + 7 * Math.sin(a), ground - 7 * Math.cos(a) + 5 * Math.sin(a)];
  const bx = back + ball; return [bx - 12.5 * Math.cos(a) + 7 * Math.sin(a), ground - 7 * Math.cos(a) - 12.5 * Math.sin(a)];
 };
 if (phi <= .62) return { p: plant(phi), a: pitch(phi) };
 const s = (phi - .62) / .38, p0 = plant(.62), v0 = plant(.61), p1 = plant(0), e = .38;
 const m0 = [(p0[0] - v0[0]) / .01 * e, (p0[1] - v0[1]) / .01 * e * .5], m1 = [-2 * step * e * .6, 3];
 const h = [2 * s ** 3 - 3 * s * s + 1, s ** 3 - 2 * s * s + s, -2 * s ** 3 + 3 * s * s, s ** 3 - s * s];
 const q = i => h[0] * p0[i] + h[1] * m0[i] + h[2] * p1[i] + h[3] * m1[i];
 return { p: [q(0), Math.min(q(1), ground - 7.6)], a: s < .55 ? mix(44, -6, ease(s / .55)) : mix(-6, -20, ease((s - .55) / .45)) };
}
function walker(phi, step, brisk, look, cx, ground) {
 const reach = .39 * step + 5, low = Math.sqrt(73.8 ** 2 - reach ** 2) + 8.1, high = 80.6, c = Math.cos(4 * Math.PI * (phi - .3));
 const hip = [cx, ground - mix(low, Math.min(high, low + 5), (c + 1) / 2)], foot = p => { const w = walkFoot(((p % 1) + 1) % 1, step, ground); return { p: [w.p[0] + cx, w.p[1]], a: w.a }; };
 const swing = Math.cos(2 * Math.PI * phi) * (brisk ? 27 : 19), bend = brisk ? 44 : 20;
 const hand = (sh, a) => { const u = rad(a), b = rad(a + bend + (a > 0 ? a * .35 : 0)); return [sh[0] + FIG.upper * Math.sin(u) + FIG.fore * Math.sin(b), sh[1] + FIG.upper * Math.cos(u) + FIG.fore * Math.cos(b)]; };
 return person({ hip, lean: brisk ? 5 : 2, spread: 0, elbow: 1, feet: [foot(phi), foot(phi + .5)], hands: sh => [hand(sh, -swing - 4), hand(sh, swing - 4)] }, look);
}
function scenery(travel, w, ground) {
 const loop = (gap, k, fn) => { let o = ''; const s = ((travel * k) % gap + gap) % gap; for (let x = -s - gap; x < w + gap; x += gap) o += fn(x); return o; };
 return loop(130, .3, x => '<path d="M' + f1(x + 30) + ' ' + ground + 'v-34" stroke="#b9a58d" stroke-width="5"/><circle cx="' + f1(x + 30) + '" cy="' + (ground - 52) + '" r="25" fill="#cfe0cf"/><circle cx="' + f1(x + 92) + '" cy="' + (ground - 12) + '" r="17" fill="#dbe7d8"/>')
  + '<path d="M0 ' + ground + 'H' + w + 'V' + (ground + 30) + 'H0Z" fill="#dfe3ea"/>' + loop(44, 1, x => '<path d="M' + f1(x) + ' ' + (ground + 9) + 'h20" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>');
}
const ROOM = (w, g) => '<path d="M0 ' + g + 'H' + w + 'V' + (g + 30) + 'H0Z" fill="#dfe3ea"/>';
const WALL = (x, g) => '<path d="M' + x + ' 0h12V' + g + 'h-12Z" fill="#c9b79f"/><path d="M' + x + ' 0V' + g + '" stroke="#8b7357" stroke-width="2"/>';
// ---------- 근력운동: u가 0이면 준비 자세, 1이면 힘을 다 쓴 자세 ----------
const MOVES = {
 chair(u, g) {
  const ax = 118, lean = u < .42 ? mix(4, 38, ease(u / .42)) : mix(38, 2, ease((u - .42) / .58)), r = ease((u - .22) / .78), s = ease(u / .5);
  const hip = [mix(mix(ax - 42, ax - 33, s), ax, ease((u - .3) / .7)), mix(g - 47.5, g - 80.85, r)];
  const reach = mix(74, 62, u), look = LOOK.woman;
  const seat = '<path d="M50 ' + (g - 37) + 'V' + (g - 92) + '" stroke="#8a5a34" stroke-width="6" stroke-linecap="round"/><path d="M52 ' + (g - 34) + 'V' + g + 'M94 ' + (g - 34) + 'V' + g + '" stroke="#8a5a34" stroke-width="6"/><path d="M48 ' + (g - 36) + 'H98" stroke="#a9713f" stroke-width="8" stroke-linecap="round"/><path d="M54 ' + (g - 14) + 'H92" stroke="#8a5a34" stroke-width="3.5"/>';
  return ROOM(230, g) + seat + person({ hip, lean, nod: lean * .25, spread: 2, elbow: 1, feet: [{ p: [ax, g - 7] }, { p: [ax + 7, g - 8] }], hands: sh => [[sh[0] + 43 * Math.sin(rad(reach)), sh[1] + 43 * Math.cos(rad(reach))], [sh[0] + 45 * Math.sin(rad(reach + 4)), sh[1] + 45 * Math.cos(rad(reach + 4))]] }, look);
 },
 wall(u, g) {
  // u=0 팔을 편 자세, u=1 가슴이 벽에 가까워진 자세. 몸은 발목에서 머리까지 일직선입니다.
  const ax = 78, a = mix(11, 21.5, u), d = rad(a), body = 74, hip = [ax + Math.sin(d) * body, g - 7 - Math.cos(d) * body];
  const s0 = rad(11), wx = ax + Math.sin(s0) * (body + 45) + 48.5, hy = g - 7 - Math.cos(s0) * (body + 45) + 6;
  return ROOM(230, g) + WALL(wx + 4, g) + person({ hip, lean: a, nod: -a * .5, spread: 5, elbow: 1, feet: [{ p: [ax, g - 7] }, { p: [ax + 5, g - 7.6] }], hands: () => [[wx, hy], [wx, hy - 3]] }, LOOK.man);
 },
 heel(u, g) {
  const ax = 108, a = 34 * u, r = rad(a), ball = [ax + 12.5, g], ank = [ball[0] - 12.5 * Math.cos(r) + 7 * Math.sin(r), g - 7 * Math.cos(r) - 12.5 * Math.sin(r)];
  const hip = [ank[0] + .8 + 1.5 * u, ank[1] - 73.85], wx = ax + 46;
  const mark = '<path d="M' + (ax - 34) + ' ' + g + 'v-' + f1(1 + 14 * u) + '" stroke="#0b5cc4" stroke-width="3.4" stroke-linecap="round" opacity="' + f1(Math.min(1, u * 3)) + '"/><path d="M' + (ax - 39) + ' ' + f1(g - 1 - 14 * u) + 'l5 -5.4 5 5.4" fill="none" stroke="#0b5cc4" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="' + f1(Math.min(1, u * 3)) + '"/><path d="M' + (ax - 40) + ' ' + (g - 18) + 'H' + (ax - 6) + '" stroke="#90949d" stroke-width="1.4" stroke-dasharray="3 3"/>';
  return ROOM(230, g) + WALL(wx + 4, g) + mark + person({ hip, lean: 1.5, spread: 5, elbow: 1, feet: [{ p: ank, a }, { p: [ank[0] + 5, ank[1]], a }], hands: () => [[wx, g - 113], [wx, g - 117]] }, LOOK.woman);
 },
 band(u, g) {
  const ax = 84, hip = [ax, g - 80.1], wx = 186, hy = g - 80.1 - 45 + 21;
  const hand = sh => [[mix(sh[0] + 45, sh[0] + 9, u), mix(sh[1] + 15, sh[1] + 21, u)], [mix(sh[0] + 46, sh[0] + 12, u), mix(sh[1] + 13, sh[1] + 19, u)]];
  const sh = [hip[0] + Math.sin(rad(1)) * 45, hip[1] - Math.cos(rad(1)) * 45], h = hand(sh)[0];
  const strap = '<path d="M' + f1(h[0]) + ' ' + f1(h[1]) + 'L' + wx + ' ' + f1(hy) + '" stroke="#c4532f" stroke-width="' + f1(mix(5, 3, u)) + '" stroke-linecap="round"/><path d="M' + (wx - 1) + ' ' + f1(hy - 8) + 'v16" stroke="#5b5e66" stroke-width="6" stroke-linecap="round"/>';
  return ROOM(230, g) + WALL(wx + 2, g) + strap + person({ hip, lean: 1, spread: 2, elbow: 1, feet: [{ p: [ax - 9, g - 7] }, { p: [ax + 11, g - 7] }], hands: hand }, LOOK.man);
 }
};
const frameSvg = (w, h, body, extra = '') => '<svg viewBox="0 0 ' + w + ' ' + h + '" aria-hidden="true" focusable="false"' + extra + '>' + body + '</svg>';
const MOTION_GROUND = 176;
const WALKS = { warm: { step: 52, brisk: false }, main: { step: 66, brisk: true }, cool: { step: 54, brisk: false } };
const walkFrame = (kind, phi, travel, step = WALKS[kind].step) => scenery(travel, 180, MOTION_GROUND) + walker(phi, step, WALKS[kind].brisk, LOOK.woman, 90, MOTION_GROUND);
const moveFrame = (kind, u) => MOVES[kind](u, MOTION_GROUND);
// 인쇄물과 '움직임 줄이기' 설정에서 보이는 멈춘 그림
function stillSvg(kind) {
 if (WALKS[kind]) return frameSvg(180, 200, walkFrame(kind, .02, 0), ' class="motion-still" data-move="' + kind + '"');
 const arrow = '<path d="M236 96h34m-12-11 12 11-12 11" stroke="#0b5cc4" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
 const pose = (x, u) => '<svg x="' + x + '" width="230" height="200" viewBox="0 0 230 200">' + moveFrame(kind, u) + '</svg>';
 return frameSvg(506, 200, pose(0, 0) + arrow + pose(276, 1), ' class="motion-still motion-still-pair" data-move="' + kind + '"');
}
// ---------- 움직이기 ----------
// 화면에 보이는 그림만 1초에 30번 새 자세로 다시 그립니다.
(() => {
 const TEMPO = [3, 1, 3, 1];   // 힘쓰기 3초, 멈추기 1초, 돌아오기 3초, 쉬기 1초
 const CUES = {
  chair: [['일어서기', '숨 내쉬기', 0, 1], ['멈추기', '', 1, 1], ['천천히 앉기', '숨 들이쉬기', 1, 0], ['준비', '', 0, 0]],
  wall: [['벽 쪽으로', '숨 들이쉬기', 0, 1], ['멈추기', '', 1, 1], ['벽 밀기', '숨 내쉬기', 1, 0], ['준비', '', 0, 0]],
  heel: [['뒤꿈치 들기', '숨 내쉬기', 0, 1], ['멈추기', '', 1, 1], ['천천히 내리기', '숨 들이쉬기', 1, 0], ['준비', '', 0, 0]],
  band: [['당기기', '숨 내쉬기', 0, 1], ['멈추기', '', 1, 1], ['천천히 풀기', '숨 들이쉬기', 1, 0], ['준비', '', 0, 0]]
 };
 const WALK_CUES = { warm: '편한 속도', main: '1분에 100걸음', cool: '점점 천천히' };
 const SHEET = { src: '/assets/chair-rise-sheet.webp', room: '/assets/chair-rise-room.webp', frames: 49, cols: 7, w: 360, h: 576, x: 150 };
 const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; };
 const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
 const state = { started: !reduced, playing: !reduced, slow: false };
 const stages = [], bars = [];

 function phaseAt(t) {
  let s = t % 8, i = 0;
  while (s >= TEMPO[i]) s -= TEMPO[i++];
  return { i, k: s / TEMPO[i], count: Math.floor(s) + 1, length: TEMPO[i] };
 }
 function cueFor(box, kind) {
  const name = make('b'), count = make('span', 'motion-count'), breath = make('span', 'motion-breath');
  for (let i = 1; i <= 3; i++) count.append(make('i', '', String(i)));
  box.append(name, count, breath);
  let last = '';
  return p => {
   const key = p.i + '-' + p.count;
   if (key === last) return;
   last = key;
   name.textContent = CUES[kind][p.i][0];
   breath.textContent = CUES[kind][p.i][1];
   [...count.children].forEach((dot, n) => { dot.hidden = false; dot.style.visibility = p.length === 1 ? 'hidden' : ''; dot.toggleAttribute('data-on', n < p.count); });
  };
 }
 function liveBox(still) {
  const box = make('div', 'motion-live');
  box.dataset.motionUi = '';
  box.setAttribute('aria-hidden', 'true');
  still.after(box);
  return box;
 }
 function svgStage(still, kind) {
  const box = liveBox(still), wide = CUES[kind] ? 230 : 180;
  box.innerHTML = frameSvg(wide, 200, '<g></g>');
  const scene = box.querySelector('g'), cue = make('p', 'motion-cue');
  box.append(cue);
  let draw;
  if (CUES[kind]) {
   const show = cueFor(cue, kind);
   draw = t => { const p = phaseAt(t), c = CUES[kind][p.i], k = kind === 'chair' ? p.k : ease(p.k); scene.innerHTML = moveFrame(kind, mix(c[2], c[3], k)); show(p); };
  } else {
   cue.append(make('b', '', WALK_CUES[kind]));
   const feet = [make('i'), make('i')], beat = make('span', 'motion-beat');
   beat.append(...feet); cue.append(beat);
   let phi = 0, travel = 0, lastT = 0;
   draw = t => {
    const dt = Math.max(0, t - lastT); lastT = t;
    // 정리운동은 12초에 걸쳐 느려졌다가 처음 빠르기로 돌아갑니다.
    const c = t % 15, slowing = c < 12 ? ease(c / 12) : 1 - ease((c - 12) / 3);
    const pace = kind === 'main' ? 100 : kind === 'warm' ? 80 : mix(92, 58, slowing), step = kind === 'cool' ? mix(58, 44, slowing) : WALKS[kind].step;
    phi = (phi + dt * pace / 120) % 1; travel += dt * pace / 60 * step;
    scene.innerHTML = walkFrame(kind, phi, travel, step);
    feet[0].toggleAttribute('data-on', phi < .5); feet[1].toggleAttribute('data-on', phi >= .5);
   };
  }
  stages.push({ box, draw, t: 0, seen: false });
  draw(0);
 }
 // 의자 사진풍 그림: 세 장의 원본 사이를 이어 만든 49장면을 차례로 보여 줍니다.
 function photoStage(holder) {
  const box = make('div', 'motion-live chair-motion'), canvas = make('canvas'), side = make('div', 'chair-motion-side'), cue = make('p', 'motion-cue');
  box.dataset.motionUi = '';
  canvas.width = canvas.height = 600;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '의자에 앉은 여성이 상체를 기울여 3초 동안 일어서고, 다시 3초 동안 천천히 앉는 움직임');
  cue.setAttribute('aria-hidden', 'true');
  side.append(cue, make('p', 'chair-motion-note', '속으로 셋을 세며 일어서고, 1초 멈췄다가, 다시 셋을 세며 앉으세요.'));
  box.append(canvas, side);
  holder.append(box);
  const ctx = canvas.getContext?.('2d'), room = new Image(), sheet = new Image(), show = cueFor(cue, 'chair');
  let asked = false, last = -1;
  const draw = t => {
   const p = phaseAt(t), c = CUES.chair[p.i];
   show(p);
   if (!asked) { asked = true; room.src = SHEET.room; sheet.src = SHEET.src; }
   const n = Math.round(mix(c[2], c[3], p.k) * (SHEET.frames - 1));
   if (n === last || !ctx || !room.complete || !room.naturalWidth || !sheet.complete || !sheet.naturalWidth) return;
   last = n;
   ctx.drawImage(room, 0, 0, 600, 600);
   ctx.drawImage(sheet, n % SHEET.cols * SHEET.w, Math.floor(n / SHEET.cols) * SHEET.h, SHEET.w, SHEET.h, SHEET.x, 0, SHEET.w, SHEET.h);
   canvas.dataset.ready = '';
  };
  const stage = { box, draw, t: 0, seen: false, photo: true };
  sheet.onload = room.onload = () => { last = -1; draw(stage.t); };
  stages.push(stage);
 }
 function bar(before) {
  const box = make('div', 'motion-bar'), play = make('button'), slow = make('button', '', '느리게 보기'), note = make('span');
  box.dataset.motionUi = '';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', '움직이는 그림 조절');
  play.type = slow.type = 'button';
  note.setAttribute('role', 'status');
  play.onclick = () => { state.playing = !state.playing; state.started = true; sync(); };
  slow.onclick = () => { state.slow = !state.slow; sync(); };
  box.append(play, slow, note);
  before.before(box);
  bars.push({ play, slow, note });
 }
 let raf = 0, prev = 0;
 function sync() {
  document.documentElement.classList.toggle('motion-started', state.started);
  for (const b of bars) {
   b.play.textContent = state.playing ? '그림 멈추기' : '움직임 보기';
   b.slow.setAttribute('aria-pressed', String(state.slow));
   b.note.textContent = state.slow ? '절반 속도로 보고 있어요' : '';
  }
  prev = 0;
  if (state.playing && !raf) raf = requestAnimationFrame(tick);
 }
 function tick(now) {
  raf = 0;
  const live = stages.filter(s => s.seen);
  if (!state.playing || !live.length || document.hidden) { prev = 0; return; }
  if (!prev) prev = now;
  if (now - prev >= 31) {
   const dt = Math.min(.1, (now - prev) / 1000) * (state.slow ? .5 : 1);
   prev = now;
   for (const s of live) s.draw(s.t += dt);
  }
  raf = requestAnimationFrame(tick);
 }
 for (const still of document.querySelectorAll('.motion-still')) svgStage(still, still.dataset.move);
 for (const holder of document.querySelectorAll('[data-chair-motion]')) photoStage(holder);
 for (const spot of document.querySelectorAll('[data-motion-bar]')) bar(spot);
 const wake = () => { if (state.playing && !raf) { prev = 0; raf = requestAnimationFrame(tick); } };
 if ('IntersectionObserver' in window) {
  const watch = new IntersectionObserver(list => {
   for (const e of list) { const s = stages.find(x => x.box === e.target); s.seen = e.isIntersecting; if (s.seen && s.photo) s.draw(s.t); }
   wake();
  }, { rootMargin: '120px' });
  for (const s of stages) watch.observe(s.box);
 } else for (const s of stages) s.seen = true;
 document.addEventListener('visibilitychange', wake);
 sync();
})();
