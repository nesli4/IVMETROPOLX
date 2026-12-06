/* İVMETROPOL — DENEY / TARİF laboratuvarı: 13 gerçek fizik deneyi */
(function () {
  'use strict';
  const IV = window.IV, U = IV.U, C = IV.C, D = IV.D, L = IV.L, G = IV.G;
  const f = (v, d = 2) => U.fmt(v, d);
  const T = (tr, en, de) => [tr, en, de];

  function toggle(api, label, options, value, onChange) {
    const wrap = U.el('div', { class: 'param tog' }); wrap.innerHTML = `<label>${label}</label><div class="seg">${options.map((o, i) => `<button type="button" data-i="${i}" class="${i === value ? 'on' : ''}">${o}</button>`).join('')}</div>`;
    api.controls.appendChild(wrap); const obj = { value, disable(b) { wrap.querySelectorAll('button').forEach((x) => (x.disabled = b)); } };
    wrap.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => { obj.value = +b.dataset.i; wrap.querySelectorAll('button').forEach((x) => x.classList.toggle('on', +x.dataset.i === obj.value)); IV.Sfx.play('click'); onChange && onChange(obj.value); }));
    return obj;
  }

  function lab(def) {
    return {
      canvas: true, howto: def.howto,
      create(api) {
        const R = IV.Rounds(api, def.rounds || 4); let task = null, P = {}, phase = 'set', anim = 0, res = null, t = 0;
        const vals = () => { const o = {}; for (const k in P) o[k] = P[k].value; return o; };
        function round() {
          R.begin(); task = def.gen(R.i); phase = 'set'; anim = 0; res = null; api.clearControls();
          P = def.controls(api, task, toggle);
          api.dbg = { task, P }; IV._lastDbg = api.dbg;
          const row = api.row(); api.button('▶ ' + IV.t('run'), run, { host: row, primary: true, key: 'Enter' });
        }
        function run() {
          if (phase !== 'set') return; phase = 'run'; anim = 0; res = def.simulate(task, vals());
          for (const k in P) P[k].disable && P[k].disable(true); api.sfx(def.sound || 'zap');
        }
        return {
          start: round,
          update(dt) {
            t += dt;
            if (phase === 'run') { anim += dt / (def.dur || 2); if (anim >= 1) { anim = 1; phase = 'done'; R.record(res.acc); api.grade(res.acc, res.px || 480, res.py || 160);
              setTimeout(() => api.feedback({ good: res.acc >= 0.8, title: res.acc >= 0.97 ? IV.t('lab_perfect') : res.acc >= 0.8 ? IV.t('lab_good') : res.acc >= 0.25 ? IV.t('lab_close') : IV.t('lab_fail'), body: res.body, onNext: () => R.next(round) }), 450); } }
          },
          draw(g) {
            if (!task) return; def.draw(g, task, vals(), phase, anim, res, t);
            const lines = def.taskText(task).map(L); const h = 30 + lines.length * 22;
            D.panel(g, 600, 12, 346, h, { stroke: C.orange, lw: 2 });
            D.text(g, IV.t('task'), 616, 30, { size: 11, color: C.orange, font: 'mono', weight: 700 });
            lines.forEach((ln, i) => D.text(g, ln, 616, 52 + i * 22, { size: i === 0 ? 17 : 14, weight: i === 0 ? 700 : 500, font: i === 0 ? 'display' : 'body', max: 320 }));
          },
        };
      },
    };
  }
  const bench = (g, top = '#FFFFFF', bot = '#E8EFF3') => { D.sky(g, 960, 540, top, bot); g.save(); g.strokeStyle = 'rgba(70,130,180,.08)'; g.lineWidth = 1; for (let x = 0; x <= 960; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 540); g.stroke(); } for (let y = 0; y <= 540; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(960, y); g.stroke(); } g.restore(); };

  const X = (IV.EXP = {});

  /* 1) DRON ROTASI — vektörler */
  X.vector = lab({
    howto: [T('Dronun gideceği vektörün büyüklüğünü ve yönünü (doğudan saat yönünün tersine açı) ayarla.', 'Set the size and direction (angle anticlockwise from east) of the drone’s vector.', 'Stelle Betrag und Richtung (Winkel gegen den Uhrzeigersinn ab Osten) des Drohnenvektors ein.'), T('Bazı turlarda dron önce rüzgârla bir A vektörü kadar sürüklenir: senin B vektörün A + B = hedef olmalı.', 'In some rounds wind first pushes the drone by vector A: your vector B must make A + B = target.', 'Manchmal schiebt Wind die Drohne zuerst um A: Dein B muss A + B = Ziel ergeben.')],
    gen(i) { const tg = U.pick([[3, 4], [4, 3], [6, 8], [8, 6], [-3, 4], [-4, -3], [5, 0], [0, -6]]); const wind = i > 2 ? U.pick([[2, 0], [0, 2], [-2, 0], [0, -1]]) : [0, 0]; return { tx: tg[0] + wind[0], ty: tg[1] + wind[1], wx: wind[0], wy: wind[1] }; },
    controls(api) { return { m: api.param({ label: L(T('Büyüklük', 'Magnitude', 'Betrag')), min: 0, max: 12, step: 0.1, value: 5, unit: L(T('br', 'u', 'E')) }), a: api.param({ label: L(T('Yön açısı', 'Direction angle', 'Richtungswinkel')), min: 0, max: 359, step: 1, value: 0, unit: '°' }) }; },
    simulate(t, v) { const bx = v.m * Math.cos(v.a * Math.PI / 180), by = v.m * Math.sin(v.a * Math.PI / 180); const ex = t.wx + bx, ey = t.wy + by; const dist = Math.hypot(ex - t.tx, ey - t.ty); const need = Math.hypot(t.tx - t.wx, t.ty - t.wy), ang = (Math.atan2(t.ty - t.wy, t.tx - t.wx) * 180 / Math.PI + 360) % 360;
      return { ex, ey, bx, by, acc: U.clamp(1 - (dist - 0.15) / 2.5, 0, 1), body: `<p>${L(T('Gereken B vektörü', 'Required vector B', 'Benötigter Vektor B'))}: (${f(t.tx - t.wx, 1)}, ${f(t.ty - t.wy, 1)}) → ${L(T('büyüklük', 'magnitude', 'Betrag'))} √(x² + y²) = <b>${f(need, 2)}</b>, ${L(T('açı', 'angle', 'Winkel'))} = <b>${f(ang, 0)}°</b>.</p><p>${L(T('Dron hedefe', 'The drone ended', 'Die Drohne landete'))} ${f(dist, 2)} ${L(T('birim uzağa indi.', 'units from the target.', 'Einheiten vom Ziel.'))}</p>` }; },
    draw(g, t, v, ph, an, r) {
      bench(g, '#EAF6FF', '#F8FCFF'); const O = { x: 300, y: 280 }, S = 24;
      g.strokeStyle = 'rgba(47,123,214,.15)'; for (let i = -11; i <= 11; i++) { g.beginPath(); g.moveTo(O.x + i * S, O.y - 10 * S); g.lineTo(O.x + i * S, O.y + 10 * S); g.stroke(); } for (let j = -10; j <= 10; j++) { g.beginPath(); g.moveTo(O.x - 11 * S, O.y + j * S); g.lineTo(O.x + 11 * S, O.y + j * S); g.stroke(); }
      g.strokeStyle = 'rgba(29,43,54,.5)'; g.beginPath(); g.moveTo(O.x - 11 * S, O.y); g.lineTo(O.x + 11 * S, O.y); g.moveTo(O.x, O.y - 10 * S); g.lineTo(O.x, O.y + 10 * S); g.stroke();
      [['D/E/O', 11.6, 0], ['B/W', -11.8, 0], ['K/N', 0, 10.6], ['G/S', 0, -10.6]].forEach(([s, a, b]) => D.text(g, s, O.x + a * S, O.y - b * S, { size: 11, color: C.dim, align: 'center', font: 'mono' }));
      const P = (x, y) => [O.x + x * S, O.y - y * S];
      const [tx, ty] = P(t.tx, t.ty); g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); g.arc(tx, ty, 12 + Math.sin(performance.now() / 200) * 2, 0, 7); g.stroke(); g.fillStyle = C.orange; g.beginPath(); g.arc(tx, ty, 4, 0, 7); g.fill();
      if (t.wx || t.wy) { const [wx, wy] = P(t.wx, t.wy); D.arrow(g, O.x, O.y, wx, wy, C.blue, 3, 10); D.text(g, 'A 🌬️', (O.x + wx) / 2 + 8, (O.y + wy) / 2 - 12, { size: 13, color: C.blue, weight: 700 }); }
      const bx = v.m * Math.cos(v.a * Math.PI / 180), by = v.m * Math.sin(v.a * Math.PI / 180);
      const [sx, sy] = P(t.wx, t.wy), [ex, ey] = P(t.wx + bx, t.wy + by);
      g.setLineDash([6, 5]); D.arrow(g, sx, sy, ex, ey, ph === 'set' ? 'rgba(106,75,214,.55)' : C.violet, 3, 12); g.setLineDash([]);
      let dx = O.x, dy = O.y; if (ph !== 'set') { const k = an; if (t.wx || t.wy) { if (k < 0.4) { dx = O.x + (sx - O.x) * k / 0.4; dy = O.y + (sy - O.y) * k / 0.4; } else { const q = (k - 0.4) / 0.6; dx = sx + (ex - sx) * q; dy = sy + (ey - sy) * q; } } else { dx = O.x + (ex - O.x) * k; dy = O.y + (ey - O.y) * k; } if (ph === 'done') { const [rx, ry] = P(t.tx, t.ty); D.arrow(g, O.x, O.y, rx, ry, C.green, 2, 9); } }
      g.save(); g.translate(dx, dy); g.fillStyle = C.teal; g.beginPath(); g.arc(0, 0, 9, 0, 7); g.fill(); g.strokeStyle = '#24364A'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); g.lineTo(Math.cos(a) * 16, Math.sin(a) * 16); g.stroke(); g.beginPath(); g.ellipse(Math.cos(a) * 17, Math.sin(a) * 17, 6, 2, performance.now() / 60, 0, 7); g.stroke(); } g.restore();
    },
    taskText: (t) => [T(`Hedef: (${t.tx}, ${t.ty})`, `Target: (${t.tx}, ${t.ty})`, `Ziel: (${t.tx}, ${t.ty})`), t.wx || t.wy ? T(`Rüzgâr önce A = (${t.wx}, ${t.wy}) iter.`, `Wind first pushes A = (${t.wx}, ${t.wy}).`, `Wind schiebt zuerst A = (${t.wx}, ${t.wy}).`) : T('Rüzgâr yok.', 'No wind.', 'Kein Wind.'), T('1 kare = 1 birim', '1 square = 1 unit', '1 Kästchen = 1 Einheit')],
  });

  /* 2) BATİSKAF — özkütle ve askıda kalma */
  const FL = [{ n: T('Tatlı su', 'Fresh water', 'Süßwasser'), d: 1000, c: '#6EC1EA' }, { n: T('Deniz suyu', 'Sea water', 'Meerwasser'), d: 1025, c: '#3E8FC4' }, { n: T('Tuz gölü', 'Salt lake', 'Salzsee'), d: 1200, c: '#7FB9B5' }];
  X.ballast = lab({
    dur: 2.4, sound: 'open',
    howto: [T('Batiskafın balast tankına su al: toplam kütle = sıvının özkütlesi × batiskafın hacmi olursa askıda kalır.', 'Fill the ballast tank: if total mass = fluid density × hull volume, the vessel hovers.', 'Fülle den Ballasttank: Ist Gesamtmasse = Dichte × Volumen, schwebt das Boot.'), T('Az alırsan yükselir, fazla alırsan batar.', 'Too little and it rises; too much and it sinks.', 'Zu wenig: es steigt. Zu viel: es sinkt.')],
    gen() { const fl = U.pick(FL), V = U.pick([1.5, 2, 2.5, 3]), m0 = U.pick([1100, 1300, 1500, 1700]); return { fl, V, m0, need: fl.d * V - m0 }; },
    controls(api, t) { return { mb: api.param({ label: L(T('Balast suyu', 'Ballast water', 'Ballastwasser')), min: 0, max: 2500, step: 5, value: 200, unit: 'kg' }) }; },
    simulate(t, v) { const m = t.m0 + v.mb, Fk = t.fl.d * t.V; const rel = (Fk - m) / Fk; const acc = U.clamp(1 - (Math.abs(rel) - 0.004) / 0.06, 0, 1);
      return { rel, acc, body: `<p>F<sub>k</sub> = V·d·g → ${L(T('askıda kalmak için', 'to hover', 'zum Schweben'))}: m<sub>${L(T('toplam', 'total', 'gesamt'))}</sub> = d·V = ${f(t.fl.d, 0)}·${f(t.V, 1)} = <b>${f(t.fl.d * t.V, 0)} kg</b>.</p><p>${L(T('Gereken balast', 'Ballast needed', 'Nötiger Ballast'))}: ${f(t.fl.d * t.V, 0)} − ${f(t.m0, 0)} = <b>${f(t.need, 0)} kg</b>. ${L(T('Sen', 'You:', 'Du:'))} ${f(v.mb, 0)} kg → ${Math.abs(rel) < 0.005 ? L(T('askıda kaldı!', 'it hovered!', 'es schwebte!')) : rel > 0 ? L(T('yükseldi.', 'it rose.', 'es stieg.')) : L(T('battı.', 'it sank.', 'es sank.'))}</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#CDEBFA', '#F4FBFF'); D.cloud(g, 120, 50, 0.8); D.cloud(g, 420, 40, 0.6);
      const top = 120; g.fillStyle = t.fl.c; g.globalAlpha = 0.85; g.fillRect(40, top, 520, 400); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 2; g.beginPath(); for (let x = 40; x <= 560; x += 10) g.lineTo(x, top + Math.sin(x / 30 + performance.now() / 400) * 3); g.stroke();
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.moveTo(40, 320); g.lineTo(560, 320); g.stroke(); g.setLineDash([]); D.text(g, L(T('hedef derinlik', 'target depth', 'Zieltiefe')), 60, 310, { size: 12, color: '#fff', weight: 700 });
      let y = 320; if (ph !== 'set' && r) { const sgn = Math.abs(r.rel) < 0.005 ? 0 : Math.sign(r.rel); y = 320 - sgn * Math.min(1, Math.abs(r.rel) * 12 + 0.2) * 170 * an; y = U.clamp(y, top + 30, 490) + Math.sin(performance.now() / 300) * 3; }
      g.save(); g.translate(300, y); g.fillStyle = '#F4C430'; D.rrect(g, -70, -26, 140, 52, 26); g.fill(); g.fillStyle = '#E0A800'; g.fillRect(-14, -44, 30, 20);
      g.fillStyle = '#9FE7FF'; [-36, -6, 24].forEach((x) => { g.beginPath(); g.arc(x, -4, 9, 0, 7); g.fill(); });
      const fr = U.clamp(v.mb / 2500, 0, 1); g.fillStyle = 'rgba(0,0,0,.15)'; D.rrect(g, -50, 12, 100, 10, 4); g.fill(); g.fillStyle = '#2F7BD6'; D.rrect(g, -50, 12, 100 * fr, 10, 4); g.fill(); g.restore();
      if (ph !== 'set' && r && Math.abs(r.rel) < 0.005) D.text(g, '✓', 380, y - 30, { size: 30, color: C.green, weight: 700 });
    },
    taskText: (t) => [T('Batiskafı askıda tut', 'Make the vessel hover', 'Lass das Boot schweben'), T(`${t.fl.n[0]}: d = ${f(t.fl.d, 0)} kg/m³`, `${t.fl.n[1]}: ρ = ${f(t.fl.d, 0)} kg/m³`, `${t.fl.n[2]}: ρ = ${f(t.fl.d, 0)} kg/m³`), T(`Hacim V = ${f(t.V, 1)} m³ · boş kütle ${f(t.m0, 0)} kg`, `Volume V = ${f(t.V, 1)} m³ · empty mass ${f(t.m0, 0)} kg`, `Volumen V = ${f(t.V, 1)} m³ · Leermasse ${f(t.m0, 0)} kg`)],
  });

  /* 3) ÇAY TARİFİ — ısı alışverişi */
  X.tea = lab({
    dur: 2.2, sound: 'open',
    howto: [T('Aşçı Kalori’nin tarifini tut: istenen sıcaklığa ulaşmak için miktarı ayarla.', 'Follow Chef Calorie’s recipe: set the amount to reach the target temperature.', 'Folge Köchin Kalories Rezept: Stelle die Menge für die Zieltemperatur ein.'), T('Isı alışverişi: alınan ısı = verilen ısı (Q = m·c·ΔT). Suyun öz ısısı c = 1 cal/g·°C, buzun erime ısısı 80 cal/g.', 'Heat exchange: heat gained = heat lost (Q = m·c·ΔT). Water c = 1 cal/g·°C, ice latent heat 80 cal/g.', 'Wärmeaustausch: aufgenommen = abgegeben (Q = m·c·ΔT). Wasser c = 1 cal/g·°C, Schmelzwärme Eis 80 cal/g.')],
    gen(i) { const type = ['mix', 'mix', 'ice', 'heat'][i - 1] || 'mix';
      if (type === 'mix') { for (;;) { const m1 = U.pick([150, 200, 250, 300]), T1 = U.pick([80, 90, 100]), T2 = U.pick([10, 20]), Tt = U.pick([50, 60, 70]); const m2 = m1 * (T1 - Tt) / (Tt - T2); if (m2 >= 20 && m2 <= 600 && Number.isInteger(m2)) return { type, m1, T1, T2, Tt, ans: m2 }; } }
      if (type === 'ice') { for (;;) { const m1 = U.pick([200, 300, 400]), T1 = U.pick([60, 80, 90]), Tt = U.pick([10, 20, 30, 40]); const mi = m1 * (T1 - Tt) / (80 + Tt); if (Number.isInteger(mi) && mi > 10) return { type, m1, T1, Tt, ans: mi }; } }
      for (;;) { const m = U.pick([200, 300, 400, 500]), T0 = U.pick([20, 25]), Tt = U.pick([75, 85, 95]), P = U.pick([200, 250, 400, 500]); const tt = m * (Tt - T0) / P; if (Number.isInteger(tt) && tt <= 300) return { type, m, T0, Tt, P, ans: tt }; } },
    controls(api, t) { if (t.type === 'mix') return { x: api.param({ label: L(T('Eklenecek soğuk su', 'Cold water to add', 'Kaltes Wasser dazu')), min: 0, max: 600, step: 1, value: 50, unit: 'g' }) }; if (t.type === 'ice') return { x: api.param({ label: L(T('Eklenecek buz (0 °C)', 'Ice to add (0 °C)', 'Eis dazu (0 °C)')), min: 0, max: 400, step: 1, value: 20, unit: 'g' }) }; return { x: api.param({ label: L(T('Isıtma süresi', 'Heating time', 'Heizdauer')), min: 0, max: 300, step: 1, value: 30, unit: 's' }) }; },
    simulate(t, v) { let Tf, body;
      if (t.type === 'mix') { Tf = (t.m1 * t.T1 + v.x * t.T2) / (t.m1 + v.x); body = `m₁·(T₁ − T) = m₂·(T − T₂) → ${t.m1}·(${t.T1} − ${t.Tt}) = m₂·(${t.Tt} − ${t.T2}) → m₂ = <b>${f(t.ans, 0)} g</b>`; }
      else if (t.type === 'ice') { const Q = t.m1 * t.T1, need = 80 * v.x; Tf = Q < need ? 0 : (Q - need) / (t.m1 + v.x); body = `${L(T('Sıcak suyun verdiği ısı = buzun erime ısısı + erimiş suyun ısınması', 'Heat lost by hot water = melting the ice + warming the melt', 'Abgegebene Wärme = Schmelzen + Erwärmen des Schmelzwassers'))}: ${t.m1}·(${t.T1} − ${t.Tt}) = m·80 + m·${t.Tt} → m = <b>${f(t.ans, 0)} g</b>`; }
      else { Tf = Math.min(100, t.T0 + t.P * v.x / t.m); body = `Q = m·c·ΔT = ${t.m}·1·(${t.Tt} − ${t.T0}) = ${f(t.m * (t.Tt - t.T0), 0)} cal → t = Q / P = <b>${f(t.ans, 0)} s</b>`; }
      const acc = U.clamp(1 - (Math.abs(Tf - t.Tt) - 0.5) / 8, 0, 1);
      return { Tf, acc, body: `<p>${body}.</p><p>${L(T('Senin çayının sıcaklığı', 'Your tea’s temperature', 'Temperatur deines Tees'))}: <b>${f(Tf, 1)} °C</b> (${L(T('hedef', 'target', 'Ziel'))} ${t.Tt} °C).</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#FFF4E3', '#FFE6C7'); g.fillStyle = '#C98B4B'; g.fillRect(0, 400, 960, 140); g.fillStyle = '#B07434'; g.fillRect(0, 400, 960, 8);
      // demlik
      g.save(); g.translate(150, 330); g.fillStyle = '#D93F45'; g.beginPath(); g.ellipse(0, 0, 70, 60, 0, 0, 7); g.fill(); g.fillRect(-20, -78, 40, 20); g.beginPath(); g.moveTo(60, -10); g.lineTo(110, -40); g.lineTo(100, -20); g.lineTo(60, 10); g.fill(); g.strokeStyle = '#B12B31'; g.lineWidth = 8; g.beginPath(); g.arc(-70, 0, 26, 1.6, 4.7); g.stroke(); g.restore();
      for (let i = 0; i < 3; i++) { const s = (performance.now() / 900 + i / 3) % 1; g.strokeStyle = `rgba(150,150,150,${0.5 * (1 - s)})`; g.lineWidth = 3; g.beginPath(); g.moveTo(140 + i * 12, 240 - s * 60); g.quadraticCurveTo(150 + i * 12, 230 - s * 60, 140 + i * 12, 220 - s * 60); g.stroke(); }
      // ince belli bardak
      const gx = 370, gy = 400; const temp = ph === 'set' || !r ? (t.type === 'heat' ? t.T0 : t.T1) : U.lerp(t.type === 'heat' ? t.T0 : t.T1, r.Tf, an);
      const col = `hsl(${U.lerp(25, 10, temp / 100)}, ${U.lerp(40, 85, temp / 100)}%, ${U.lerp(55, 35, temp / 100)}%)`;
      g.save(); g.fillStyle = col; g.beginPath(); g.moveTo(gx - 34, gy - 130); g.quadraticCurveTo(gx - 10, gy - 70, gx - 30, gy - 4); g.lineTo(gx + 30, gy - 4); g.quadraticCurveTo(gx + 10, gy - 70, gx + 34, gy - 130); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(gx - 40, gy - 150); g.quadraticCurveTo(gx - 12, gy - 70, gx - 34, gy); g.lineTo(gx + 34, gy); g.quadraticCurveTo(gx + 12, gy - 70, gx + 40, gy - 150); g.stroke(); g.restore();
      if (t.type === 'ice' && ph !== 'done') { const n = Math.min(6, Math.ceil(v.x / 25)); for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(220,245,255,.95)'; D.rrect(g, gx - 22 + (i % 3) * 15, gy - 128 + Math.floor(i / 3) * 14 + an * 60, 13, 13, 3); g.fill(); } }
      // termometre
      g.fillStyle = '#fff'; D.rrect(g, 470, 180, 26, 210, 13); g.fill(); g.strokeStyle = C.dim; g.lineWidth = 1.5; g.stroke(); g.fillStyle = C.red; const th = U.clamp(temp / 100, 0, 1) * 180; g.fillRect(479, 380 - th, 8, th); g.beginPath(); g.arc(483, 392, 14, 0, 7); g.fill();
      for (let k = 0; k <= 100; k += 20) { g.fillStyle = C.dim; g.fillRect(498, 380 - k * 1.8, 8, 1.5); D.text(g, `${k}`, 510, 380 - k * 1.8, { size: 11, color: C.dim, font: 'mono' }); }
      g.fillStyle = C.green; g.fillRect(462, 380 - t.Tt * 1.8, 40, 2); D.text(g, `${t.Tt}°`, 440, 380 - t.Tt * 1.8, { size: 12, color: C.green, weight: 700, align: 'right' });
      D.readout(g, 600, 300, L(T('SICAKLIK', 'TEMPERATURE', 'TEMPERATUR')), `${f(temp, 1)} °C`, C.red, 170);
    },
    taskText: (t) => t.type === 'mix' ? [T(`Çayı ${t.Tt} °C’ye getir`, `Bring the tea to ${t.Tt} °C`, `Bring den Tee auf ${t.Tt} °C`), T(`Demlikte ${t.m1} g su, ${t.T1} °C`, `Pot: ${t.m1} g water at ${t.T1} °C`, `Kanne: ${t.m1} g Wasser, ${t.T1} °C`), T(`Soğuk su: ${t.T2} °C`, `Cold water: ${t.T2} °C`, `Kaltes Wasser: ${t.T2} °C`)]
      : t.type === 'ice' ? [T(`Limonatayı ${t.Tt} °C’ye soğut`, `Cool the lemonade to ${t.Tt} °C`, `Kühle die Limonade auf ${t.Tt} °C`), T(`${t.m1} g sıvı, ${t.T1} °C (c = 1 cal/g°C)`, `${t.m1} g drink at ${t.T1} °C (c = 1 cal/g°C)`, `${t.m1} g Getränk, ${t.T1} °C (c = 1 cal/g°C)`), T('Buz 0 °C, erime ısısı 80 cal/g', 'Ice at 0 °C, latent heat 80 cal/g', 'Eis 0 °C, Schmelzwärme 80 cal/g')]
        : [T(`Suyu ${t.Tt} °C’ye ısıt`, `Heat the water to ${t.Tt} °C`, `Erhitze das Wasser auf ${t.Tt} °C`), T(`${t.m} g su, başta ${t.T0} °C`, `${t.m} g water, starting at ${t.T0} °C`, `${t.m} g Wasser, Start ${t.T0} °C`), T(`Isıtıcı saniyede ${t.P} cal verir`, `Heater gives ${t.P} cal per second`, `Heizer liefert ${t.P} cal pro Sekunde`)],
  });

  /* 4) SU KULESİ POMPASI — güç */
  X.pump = lab({
    dur: 2.4, sound: 'open',
    howto: [T('Pompanın gücünü seç: su, istenen sürede kuleye çıkmalı.', 'Choose the pump power: the water must reach the tower in the given time.', 'Wähle die Pumpenleistung: Das Wasser muss rechtzeitig oben sein.'), T('İş W = m·g·h, güç P = W / t. 1 m³ su = 1000 kg. g = 10 m/s².', 'Work W = m·g·h, power P = W / t. 1 m³ water = 1000 kg. g = 10 m/s².', 'Arbeit W = m·g·h, Leistung P = W / t. 1 m³ Wasser = 1000 kg. g = 10 m/s².')],
    gen() { for (;;) { const V = U.pick([2, 3, 4, 5, 6]), h = U.pick([10, 15, 20, 25, 30]), t = U.pick([60, 100, 120, 150, 200]); const P = V * 1000 * G * h / t; if (Number.isInteger(P / 10) && P <= 20000) return { V, h, t, ans: P }; } },
    controls(api) { return { P: api.param({ label: L(T('Pompa gücü', 'Pump power', 'Pumpenleistung')), min: 0, max: 20000, step: 10, value: 1000, unit: 'W' }) }; },
    simulate(t, v) { const time = v.P > 0 ? t.V * 1000 * G * t.h / v.P : Infinity; const late = time > t.t * 1.005; const acc = late ? U.clamp(1 - (time / t.t - 1) / 0.25, 0, 1) * 0.5 : U.accuracy(v.P, t.ans, 0.6, 0.02);
      return { time, late, acc, body: `<p>W = m·g·h = ${f(t.V * 1000, 0)}·10·${t.h} = ${f(t.V * 1000 * G * t.h, 0)} J → P = W/t = ${f(t.V * 1000 * G * t.h, 0)} / ${t.t} = <b>${f(t.ans, 0)} W</b>.</p><p>${L(T('Senin pompan', 'Your pump', 'Deine Pumpe'))}: ${f(v.P, 0)} W → ${L(T('dolum süresi', 'fill time', 'Füllzeit'))} ${f(time, 0)} s ${late ? L(T('(geç kaldı!)', '(too late!)', '(zu spät!)')) : v.P > t.ans * 1.05 ? L(T('(yetişti ama gereğinden güçlü, enerji israfı)', '(in time, but oversized – wasteful)', '(rechtzeitig, aber überdimensioniert)')) : ''}</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#BFE6FA', '#EAF7FC'); D.cloud(g, 160, 70, 1); D.cloud(g, 480, 50, 0.7);
      g.fillStyle = '#9ED39A'; g.fillRect(0, 440, 960, 100);
      const H = 30 * 9; g.fillStyle = '#8B97A1'; g.fillRect(400, 440 - H, 12, H); g.fillRect(488, 440 - H, 12, H);
      g.fillStyle = '#C9D3D9'; D.rrect(g, 380, 440 - H - 90, 140, 90, 10); g.fill(); g.strokeStyle = C.navy; g.lineWidth = 2; g.stroke();
      const fill = ph === 'set' || !r ? 0 : U.clamp(an * (r.late ? t.t / r.time : 1), 0, 1); g.fillStyle = '#4CA7E0'; g.fillRect(383, 440 - H - 3 - 84 * fill, 134, 84 * fill);
      g.fillStyle = '#5B7C99'; D.rrect(g, 120, 400, 90, 40, 8); g.fill(); g.strokeStyle = '#4CA7E0'; g.lineWidth = 8; g.beginPath(); g.moveTo(210, 420); g.lineTo(350, 420); g.lineTo(350, 440 - H - 50); g.lineTo(380, 440 - H - 50); g.stroke();
      D.text(g, '⚙️', 165, 420, { size: 24, align: 'center' });
      D.text(g, `h = ${t.h} m`, 540, 440 - H / 2, { size: 15, color: C.ink, weight: 700 });
      if (ph !== 'set' && r) D.readout(g, 600, 300, L(T('DOLUM SÜRESİ', 'FILL TIME', 'FÜLLZEIT')), `${f(r.time * an, 0)} s`, r.late ? C.red : C.green, 180);
    },
    taskText: (t) => [T(`${t.V} m³ suyu ${t.h} m yükseğe çıkar`, `Lift ${t.V} m³ of water ${t.h} m up`, `Hebe ${t.V} m³ Wasser ${t.h} m hoch`), T(`Süre: en fazla ${t.t} s`, `Time: at most ${t.t} s`, `Zeit: höchstens ${t.t} s`), T('Gereğinden güçlü pompa = israf', 'Oversized pump = waste', 'Zu starke Pumpe = Verschwendung')],
  });

  /* 5) DEVRE — Ohm yasası, seri/paralel */
  const RVALS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20];
  X.circuit = lab({
    dur: 1.6,
    howto: [T('Pil sayısını, iki direnci ve bağlantı türünü seç; lambadan istenen akım geçmeli.', 'Choose the number of cells, two resistors and the connection; the lamp needs the target current.', 'Wähle Zellenzahl, zwei Widerstände und die Schaltung; die Lampe braucht den Zielstrom.'), T('Her pil 1,5 V (seri bağlı). Seri: R = R₁ + R₂. Paralel: 1/R = 1/R₁ + 1/R₂. I = V / R.', 'Each cell is 1.5 V (in series). Series: R = R₁ + R₂. Parallel: 1/R = 1/R₁ + 1/R₂. I = V / R.', 'Jede Zelle 1,5 V (in Reihe). Reihe: R = R₁ + R₂. Parallel: 1/R = 1/R₁ + 1/R₂. I = U / R.')],
    gen(i) { const tasks = [{ cells: 4, R1: 2, conn: 0, I: U.pick([0.5, 0.75, 1, 1.5]), lock: ['cells', 'R1', 'conn'] }, { cells: 4, R1: 12, conn: 1, I: U.pick([1, 1.5, 2]), lock: ['cells', 'R1', 'conn'] }, { cells: null, R1: 3, conn: 0, I: U.pick([0.5, 1, 1.5]), lock: ['R1', 'conn'] }, { cells: null, R1: null, conn: null, I: U.pick([0.75, 1.25, 2, 2.5, 3]), lock: [] }];
      return tasks[(i - 1) % 4]; },
    controls(api, t, toggleFn) { const lk = (k) => t.lock.includes(k);
      const o = { cells: api.param({ label: L(T('Pil sayısı (×1,5 V)', 'Cells (×1.5 V)', 'Zellen (×1,5 V)')), min: 1, max: 8, step: 1, value: t.cells || 2, unit: '' }), R1: api.param({ label: 'R₁', min: 1, max: 20, step: 1, value: t.R1 || 4, unit: 'Ω' }), R2: api.param({ label: 'R₂', min: 1, max: 20, step: 1, value: 4, unit: 'Ω' }) };
      o.conn = toggleFn(api, L(T('Bağlantı', 'Connection', 'Schaltung')), [L(T('Seri', 'Series', 'Reihe')), L(T('Paralel', 'Parallel', 'Parallel'))], t.conn || 0);
      ['cells', 'R1', 'conn'].forEach((k) => { if (lk(k)) o[k].disable(true); }); return o; },
    simulate(t, v) { const V = 1.5 * v.cells, R = v.conn === 0 ? v.R1 + v.R2 : (v.R1 * v.R2) / (v.R1 + v.R2), I = V / R; const acc = U.accuracy(I, t.I, 0.3, 0.02);
      return { I, R, V, acc, px: 300, py: 120, body: `<p>V = ${v.cells}·1,5 = ${f(V, 2)} V · R<sub>${L(T('eş', 'eq', 'ers'))}</sub> = ${v.conn === 0 ? `${v.R1} + ${v.R2}` : `(${v.R1}·${v.R2})/(${v.R1} + ${v.R2})`} = ${f(R, 2)} Ω → I = V/R = <b>${f(I, 2)} A</b> (${L(T('hedef', 'target', 'Ziel'))} ${f(t.I, 2)} A).</p>` }; },
    draw(g, t, v, ph, an, r) {
      bench(g, '#FFFBEA', '#FFF3CC'); const lit = ph !== 'set' && r ? U.clamp(r.I / 3, 0.1, 1) * an : 0;
      g.strokeStyle = C.navy; g.lineWidth = 4; g.beginPath(); g.moveTo(80, 120); g.lineTo(520, 120); g.lineTo(520, 440); g.lineTo(80, 440); g.closePath(); g.stroke();
      // pil
      g.fillStyle = '#FFF'; g.fillRect(60, 240, 40, 80); for (let k = 0; k < Math.min(v.cells, 8); k++) { g.fillStyle = C.navy; g.fillRect(64, 246 + k * 9, 32, k % 2 ? 3 : 6); } D.text(g, `${f(1.5 * v.cells, 1)} V`, 110, 280, { size: 14, weight: 700 });
      // dirençler
      const res = (x, y, val, vert) => { g.save(); g.translate(x, y); if (vert) g.rotate(Math.PI / 2); g.fillStyle = '#FFF'; g.fillRect(-36, -10, 72, 20); g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(-32 + k * 8, k % 2 ? -8 : 8); g.stroke(); g.restore(); D.text(g, `${val} Ω`, x + (vert ? 22 : 0), y + (vert ? 0 : -22), { size: 14, weight: 700, align: vert ? 'left' : 'center' }); };
      if (v.conn === 0) { res(230, 120, v.R1); res(370, 120, v.R2); }
      else { g.strokeStyle = C.navy; g.lineWidth = 4; g.beginPath(); g.moveTo(220, 120); g.lineTo(220, 200); g.lineTo(400, 200); g.lineTo(400, 120); g.stroke(); g.fillStyle = '#FFFBEA'; g.fillRect(240, 112, 140, 16); g.beginPath(); g.moveTo(220, 120); g.lineTo(400, 120); g.stroke(); res(310, 120, v.R1); res(310, 200, v.R2); }
      // lamba
      const gr = g.createRadialGradient(520, 300, 4, 520, 300, 140); gr.addColorStop(0, `rgba(255,220,80,${0.9 * lit})`); gr.addColorStop(1, 'rgba(255,220,80,0)'); g.fillStyle = gr; g.fillRect(380, 160, 280, 280);
      g.fillStyle = lit > 0.05 ? '#FFE066' : '#F4F4F4'; g.beginPath(); g.arc(520, 290, 26, 0, 7); g.fill(); g.strokeStyle = C.navy; g.lineWidth = 2; g.stroke(); g.fillStyle = '#999'; g.fillRect(508, 314, 24, 16);
      // ampermetre
      g.fillStyle = '#FFF'; g.beginPath(); g.arc(300, 440, 30, 0, 7); g.fill(); g.strokeStyle = C.navy; g.lineWidth = 3; g.stroke(); D.text(g, 'A', 300, 440, { size: 22, weight: 700, align: 'center' });
      if (ph !== 'set' && r) { D.readout(g, 600, 300, L(T('AKIM', 'CURRENT', 'STROM')), `${f(r.I * an, 2)} A`, Math.abs(r.I - t.I) / t.I < 0.03 ? C.green : C.orange, 160); for (let k = 0; k < 8; k++) { const s = ((performance.now() / 1000) * r.I * 0.6 + k / 8) % 1; const pp = s * 4; let x, y; if (pp < 1) { x = 80 + 440 * pp; y = 120; } else if (pp < 2) { x = 520; y = 120 + 320 * (pp - 1); } else if (pp < 3) { x = 520 - 440 * (pp - 2); y = 440; } else { x = 80; y = 440 - 320 * (pp - 3); } g.fillStyle = C.blue; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); } }
    },
    taskText: (t) => [T(`Lambadan ${f(t.I, 2)} A geçsin`, `Make ${f(t.I, 2)} A flow through the lamp`, `Lass ${f(t.I, 2)} A durch die Lampe fließen`), t.lock.length ? T('Kilitli parçalar değiştirilemez 🔒', 'Locked parts cannot change 🔒', 'Gesperrte Teile bleiben 🔒') : T('Her şeyi sen seç!', 'You choose everything!', 'Du wählst alles!'), T('Lambanın direnci ihmal edilir', 'Lamp resistance is neglected', 'Lampenwiderstand vernachlässigt')],
  });

  /* 6) DALGA MAKİNESİ — v = λ·f */
  X.wave = lab({
    dur: 2,
    howto: [T('Dalga üretecinin frekansını ayarla: ip üzerinde istenen dalga boyu oluşmalı.', 'Set the generator frequency so the rope shows the target wavelength.', 'Stelle die Frequenz so ein, dass das Seil die Zielwellenlänge zeigt.'), T('Dalganın hızı ortama (ipin gerginliğine) bağlıdır: v = λ·f, T = 1/f.', 'Wave speed depends on the medium (rope tension): v = λ·f, T = 1/f.', 'Die Geschwindigkeit hängt vom Medium ab: v = λ·f, T = 1/f.')],
    gen(i) { for (;;) { const v = U.pick([2, 3, 4, 6, 8]), lam = U.pick([0.5, 0.8, 1, 1.5, 2]); const fq = v / lam; if (fq <= 12 && Number.isInteger(fq * 10)) return { v, lam, ans: fq, period: i > 2 }; } },
    controls(api, t) { return t.period ? { x: api.param({ label: L(T('Periyot T', 'Period T', 'Periode T')), min: 0.05, max: 2, step: 0.01, value: 0.5, unit: 's' }) } : { x: api.param({ label: L(T('Frekans f', 'Frequency f', 'Frequenz f')), min: 0.5, max: 12, step: 0.1, value: 2, unit: 'Hz' }) }; },
    simulate(t, vv) { const fq = t.period ? 1 / vv.x : vv.x; const lam = t.v / fq; const acc = U.accuracy(lam, t.lam, 0.25, 0.02);
      return { lam, fq, acc, body: `<p>λ = v / f → f = v / λ = ${f(t.v, 1)} / ${f(t.lam, 2)} = <b>${f(t.ans, 2)} Hz</b>${t.period ? ` → T = 1/f = <b>${f(1 / t.ans, 3)} s</b>` : ''}.</p><p>${L(T('Oluşan dalga boyu', 'Wavelength produced', 'Erzeugte Wellenlänge'))}: ${f(lam, 2)} m.</p>` }; },
    draw(g, t, vv, ph, an, r, tm) {
      D.sky(g, 960, 540, '#E6F7F5', '#FBFFFE'); const x0 = 80, x1 = 900, y0 = 300, ppm = 160;
      g.fillStyle = '#5B7C99'; D.rrect(g, 30, 250, 50, 100, 8); g.fill(); g.fillStyle = '#3A4650'; g.fillRect(900, 230, 14, 140);
      const fq = t.period ? 1 / vv.x : vv.x; const lam = t.v / fq; const kk = 2 * Math.PI / (lam * ppm), w = 2 * Math.PI * fq * 0.25; const amp = 44;
      g.strokeStyle = C.teal; g.lineWidth = 4; g.beginPath(); for (let x = x0; x <= x1; x += 3) { const front = ph === 'set' ? x1 : x0 + (x1 - x0) * Math.min(1, an * 1.2 + 0.05); const y = x <= front ? y0 - amp * Math.sin(kk * (x - x0) - w * tm * 4) : y0; x === x0 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
      for (let m = 0; m <= 5; m += 0.5) { g.fillStyle = C.dim; g.fillRect(x0 + m * ppm, 400, 1.5, m % 1 ? 6 : 12); if (m % 1 === 0) D.text(g, `${m} m`, x0 + m * ppm, 424, { size: 11, color: C.dim, align: 'center', font: 'mono' }); }
      g.fillStyle = 'rgba(232,118,10,.18)'; g.fillRect(x0 + 0.5 * ppm, 230, t.lam * ppm, 140); D.text(g, `λ = ${f(t.lam, 2)} m`, x0 + 0.5 * ppm + t.lam * ppm / 2, 220, { size: 14, color: C.orange, weight: 700, align: 'center' });
      if (ph !== 'set' && r) D.readout(g, 600, 440, L(T('DALGA BOYU', 'WAVELENGTH', 'WELLENLÄNGE')), `${f(r.lam, 2)} m`, C.teal, 170);
    },
    taskText: (t) => [T(`λ = ${f(t.lam, 2)} m olsun`, `Make λ = ${f(t.lam, 2)} m`, `Erzeuge λ = ${f(t.lam, 2)} m`), T(`Bu ipte dalga hızı v = ${f(t.v, 1)} m/s`, `Wave speed on this rope v = ${f(t.v, 1)} m/s`, `Wellengeschwindigkeit v = ${f(t.v, 1)} m/s`), t.period ? T('Bu kez periyodu ayarla', 'This time set the period', 'Diesmal die Periode einstellen') : T('Frekansı ayarla', 'Set the frequency', 'Stelle die Frequenz ein')],
  });

  /* 7) YARDIM PAKETİ — yatay atış */
  X.projectile = lab({
    dur: 2.6, sound: 'boost',
    howto: [T('Uçurumdaki fırlatıcının yatay hızını ayarla; paket kampın tam ortasına düşmeli.', 'Set the horizontal launch speed so the package lands in the middle of the camp.', 'Stelle die waagrechte Startgeschwindigkeit so ein, dass das Paket mitten im Lager landet.'), T('Düşeyde serbest düşme: t = √(2h/g). Yatayda sabit hız: x = v₀·t. g = 10 m/s².', 'Vertical free fall: t = √(2h/g). Horizontal constant speed: x = v₀·t. g = 10 m/s².', 'Senkrecht freier Fall: t = √(2h/g). Waagrecht konstant: x = v₀·t. g = 10 m/s².')],
    gen() { const h = U.pick([20, 45, 80, 125]), tf = Math.sqrt(2 * h / G), v = U.randInt(6, 22); return { h, tf, d: v * tf, ans: v }; },
    controls(api) { return { v: api.param({ label: L(T('Fırlatma hızı v₀', 'Launch speed v₀', 'Startgeschwindigkeit v₀')), min: 0, max: 40, step: 0.1, value: 10, unit: 'm/s' }) }; },
    simulate(t, v) { const x = v.v * t.tf, err = Math.abs(x - t.d); const acc = U.clamp(1 - (err - 0.03 * t.d) / (0.2 * t.d), 0, 1);
      return { x, acc, body: `<p>t = √(2·${t.h}/10) = ${f(t.tf, 2)} s → v₀ = x / t = ${f(t.d, 1)} / ${f(t.tf, 2)} = <b>${f(t.ans, 2)} m/s</b>.</p><p>${L(T('Paket', 'The package landed at', 'Das Paket landete bei'))} ${f(x, 1)} m${IV.lang === 'tr' ? '’ye düştü' : ''} (${L(T('hedef', 'target', 'Ziel'))} ${f(t.d, 1)} m).</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#9ED7F5', '#E6F6FD'); D.cloud(g, 300, 80, 1); D.cloud(g, 760, 60, 0.8); const gy = 470, W = Math.max(t.d * 1.4, 40); const sc = Math.min(800 / W, 380 / t.h); const PX = (x) => 90 + x * sc, PY = (y) => gy - y * sc;
      g.fillStyle = '#7CC36E'; g.fillRect(0, gy, 960, 70); g.fillStyle = '#8B6B4A'; g.fillRect(0, PY(t.h), 92, gy - PY(t.h)); g.fillStyle = '#6FB45F'; g.fillRect(0, PY(t.h) - 6, 92, 8);
      D.text(g, `h = ${t.h} m`, 10, PY(t.h) + 20, { size: 13, color: '#fff', weight: 700 });
      const cx = PX(t.d); g.fillStyle = '#F4F1E8'; g.beginPath(); g.moveTo(cx - 34, gy); g.lineTo(cx, gy - 40); g.lineTo(cx + 34, gy); g.fill(); g.strokeStyle = C.red; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, gy + 4, 0.03 * t.d * sc + 10, 5, 0, 0, 7); g.stroke(); D.text(g, '⛺', cx, gy - 54, { size: 22, align: 'center' });
      for (let x = 0; x <= W; x += W > 100 ? 20 : 10) { g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(PX(x), gy + 2, 1.5, 8); D.text(g, `${x}`, PX(x), gy + 22, { size: 11, color: '#fff', align: 'center', font: 'mono' }); }
      if (ph !== 'set' && r) { const tt = t.tf * an; const x = v.v * tt, y = t.h - 0.5 * G * tt * tt; g.fillStyle = 'rgba(232,118,10,.6)'; for (let k = 0; k <= 30; k++) { const q = tt * k / 30; g.fillRect(PX(v.v * q) - 1.5, PY(t.h - 0.5 * G * q * q) - 1.5, 3, 3); } D.text(g, '📦', PX(x), PY(Math.max(0, y)) - 8, { size: 22, align: 'center' }); }
      g.fillStyle = '#5B6B76'; D.rrect(g, 70, PY(t.h) - 22, 40, 14, 4); g.fill();
    },
    taskText: (t) => [T(`Kamp ${f(t.d, 1)} m ileride`, `The camp is ${f(t.d, 1)} m away`, `Das Lager ist ${f(t.d, 1)} m entfernt`), T(`Uçurum yüksekliği ${t.h} m`, `Cliff height ${t.h} m`, `Klippenhöhe ${t.h} m`), T('Hava direnci yok', 'No air resistance', 'Kein Luftwiderstand')],
  });

  /* 8) ELEKTROMIKNATIS VİNÇ — akım makarası manyetik alanı */
  X.magnet = lab({
    dur: 2.2,
    howto: [T('Vinçteki bobinin içinde istenen manyetik alanı oluştur: alan yetersizse hurda araba kalkmaz, fazlası enerji israfıdır.', 'Create the required magnetic field inside the crane coil: too weak and the scrap car won’t lift; too strong wastes energy.', 'Erzeuge das nötige Magnetfeld in der Kranspule: zu schwach – das Auto hebt nicht ab; zu stark – Verschwendung.'), T('Uzun bobin (akım makarası) ekseninde: B = μ₀·N·I / ℓ,  μ₀ = 4π·10⁻⁷ T·m/A.', 'Along a long coil (solenoid) axis: B = μ₀·N·I / ℓ,  μ₀ = 4π·10⁻⁷ T·m/A.', 'In einer langen Spule: B = μ₀·N·I / ℓ,  μ₀ = 4π·10⁻⁷ T·m/A.')],
    gen(i) { for (;;) { const N = U.pick([200, 400, 500, 800, 1000]), l = U.pick([0.2, 0.25, 0.4, 0.5]), I = U.pick([2, 4, 5, 8, 10]); const B = 4 * Math.PI * 1e-7 * N * I / l; if (B * 1000 >= 2 && B * 1000 <= 50) return { N, l, I, B, mode: i > 2 ? 'N' : 'I' }; } },
    controls(api, t) { return t.mode === 'I' ? { x: api.param({ label: L(T('Akım I', 'Current I', 'Strom I')), min: 0, max: 20, step: 0.1, value: 1, unit: 'A' }) } : { x: api.param({ label: L(T('Sarım sayısı N', 'Turns N', 'Windungen N')), min: 0, max: 2000, step: 10, value: 100, unit: '' }) }; },
    simulate(t, v) { const N = t.mode === 'N' ? v.x : t.N, I = t.mode === 'I' ? v.x : t.I; const B = 4 * Math.PI * 1e-7 * N * I / t.l; const low = B < t.B * 0.97; const acc = low ? 0 : U.accuracy(B, t.B, 0.4, 0.03);
      return { B, low, acc, body: `<p>B = μ₀·N·I/ℓ → ${t.mode === 'I' ? `I = B·ℓ/(μ₀·N) = <b>${f(t.I, 2)} A</b>` : `N = B·ℓ/(μ₀·I) = <b>${f(t.N, 0)}</b>`}.</p><p>${L(T('Senin bobinin', 'Your coil', 'Deine Spule'))}: B = ${f(B * 1000, 2)} mT (${L(T('gerekli', 'required', 'nötig'))} ${f(t.B * 1000, 2)} mT) → ${low ? L(T('araba kalkmadı.', 'the car did not lift.', 'das Auto hob nicht ab.')) : L(T('araba kalktı!', 'the car lifted!', 'das Auto hob ab!'))}</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#F3EEFF', '#FFF9F0'); g.fillStyle = '#C8B89A'; g.fillRect(0, 470, 960, 70);
      g.fillStyle = '#E0A800'; g.fillRect(120, 60, 20, 410); g.fillRect(120, 60, 360, 18); g.strokeStyle = '#555'; g.lineWidth = 2; g.beginPath(); g.moveTo(400, 78); g.lineTo(400, 180); g.stroke();
      g.fillStyle = '#7C5CBF'; D.rrect(g, 340, 180, 120, 60, 10); g.fill(); g.strokeStyle = '#C9A227'; g.lineWidth = 3; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(348 + k * 13, 182); g.lineTo(352 + k * 13, 238); g.stroke(); }
      const ok = ph !== 'set' && r && !r.low; const lift = ok ? Math.min(1, an * 1.4) : 0;
      if (ph !== 'set' && r) { g.strokeStyle = `rgba(106,75,214,${0.25 + 0.4 * Math.min(1, r.B / t.B)})`; g.lineWidth = 2; for (let k = 1; k <= 3; k++) { g.beginPath(); g.ellipse(400, 210, 70 + k * 18, 40 + k * 14, 0, 0, 7); g.stroke(); } }
      const cy = 430 - lift * 170; g.save(); g.translate(400, cy); g.fillStyle = '#8C9AA5'; D.rrect(g, -70, -18, 140, 36, 10); g.fill(); g.fillStyle = '#6B7880'; D.rrect(g, -40, -36, 80, 22, 8); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(-42, 20, 12, 0, 7); g.arc(42, 20, 12, 0, 7); g.fill(); g.restore();
      if (ph !== 'set' && r) D.readout(g, 600, 300, L(T('MANYETİK ALAN', 'MAGNETIC FIELD', 'MAGNETFELD')), `${f(r.B * 1000 * an, 2)} mT`, r.low ? C.red : C.violet, 190);
    },
    taskText: (t) => [T(`B = ${f(t.B * 1000, 2)} mT gerekli`, `B = ${f(t.B * 1000, 2)} mT needed`, `B = ${f(t.B * 1000, 2)} mT nötig`), T(`Bobin boyu ℓ = ${f(t.l, 2)} m`, `Coil length ℓ = ${f(t.l, 2)} m`, `Spulenlänge ℓ = ${f(t.l, 2)} m`), t.mode === 'I' ? T(`Sarım N = ${t.N} · akımı seç`, `Turns N = ${t.N} · choose current`, `Windungen N = ${t.N} · Strom wählen`) : T(`Akım I = ${t.I} A · sarım sayısını seç`, `Current I = ${t.I} A · choose turns`, `Strom I = ${t.I} A · Windungen wählen`)],
  });

  /* 9) SİNEMA PROJEKTÖRÜ — ince kenarlı mercek */
  X.lens = lab({
    dur: 1.8,
    howto: [T('Film şeridini mercekten ne kadar uzağa koyacağını seç; perdede net görüntü oluşmalı.', 'Choose how far from the lens to place the film so the screen image is sharp.', 'Wähle den Abstand des Films zur Linse, damit das Bild scharf ist.'), T('İnce kenarlı (yakınsak) mercek: 1/f = 1/d₀ + 1/dᵢ. Büyütme = dᵢ / d₀ (görüntü ters).', 'Converging lens: 1/f = 1/d₀ + 1/dᵢ. Magnification = dᵢ / d₀ (image inverted).', 'Sammellinse: 1/f = 1/g + 1/b. Vergrößerung = b / g (Bild umgekehrt).')],
    gen(i) { for (;;) { const fcm = U.pick([5, 8, 10, 12, 15, 20]), di = U.pick([30, 40, 60, 80, 100, 120]); if (di <= fcm * 1.5) continue; const d0 = 1 / (1 / fcm - 1 / di); if (Math.abs(d0 * 10 - Math.round(d0 * 10)) < 1e-6 && d0 <= 60) return { fcm, di, ans: d0 }; } },
    controls(api) { return { d0: api.param({ label: L(T('Film–mercek uzaklığı d₀', 'Film–lens distance d₀', 'Film–Linse-Abstand g')), min: 1, max: 60, step: 0.1, value: 20, unit: 'cm' }) }; },
    simulate(t, v) { const di = v.d0 > t.fcm ? 1 / (1 / t.fcm - 1 / v.d0) : Infinity; const blur = Math.abs(di - t.di); const acc = isFinite(di) ? U.clamp(1 - (blur - 0.02 * t.di) / (0.3 * t.di), 0, 1) : 0;
      return { di, blur, acc, body: `<p>1/d₀ = 1/f − 1/dᵢ = 1/${t.fcm} − 1/${t.di} → d₀ = <b>${f(t.ans, 1)} cm</b>. ${L(T('Büyütme', 'Magnification', 'Vergrößerung'))} = ${f(t.di / t.ans, 1)}×.</p><p>${L(T('Senin ayarında görüntü', 'With your setting the image forms at', 'Mit deiner Einstellung entsteht das Bild bei'))} ${isFinite(di) ? f(di, 1) + ' cm' : '∞'} (${L(T('perde', 'screen', 'Schirm'))} ${t.di} cm).</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#2D2440', '#4A3B66'); const ax = 300, ly = 270, cm = Math.min(5, 560 / (t.di + 60));
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.setLineDash([6, 6]); g.beginPath(); g.moveTo(20, ly); g.lineTo(940, ly); g.stroke(); g.setLineDash([]);
      [[t.fcm, 'F'], [-t.fcm, 'F'], [2 * t.fcm, '2F'], [-2 * t.fcm, '2F']].forEach(([x, s]) => { g.fillStyle = '#FFD166'; g.beginPath(); g.arc(ax + x * cm, ly, 3, 0, 7); g.fill(); D.text(g, s, ax + x * cm, ly + 16, { size: 11, color: '#FFD166', align: 'center', font: 'mono' }); });
      g.fillStyle = 'rgba(170,220,255,.5)'; g.beginPath(); g.ellipse(ax, ly, 12, 110, 0, 0, 7); g.fill(); g.strokeStyle = '#BEE3FF'; g.lineWidth = 2; g.stroke();
      const ox = ax - v.d0 * cm, oh = 40; g.fillStyle = '#F2A33A'; g.fillRect(ox - 6, ly - oh, 12, oh); D.text(g, '🎞️', ox, ly - oh - 14, { size: 20, align: 'center' });
      const sx = ax + t.di * cm; g.fillStyle = '#EEE'; g.fillRect(sx, ly - 150, 10, 300);
      if (ph !== 'set' && r && isFinite(r.di)) {
        const ix = ax + r.di * cm, ih = -oh * r.di / v.d0; g.strokeStyle = `rgba(255,230,120,${0.8 * an})`; g.lineWidth = 2;
        g.beginPath(); g.moveTo(ox, ly - oh); g.lineTo(ax, ly - oh); g.lineTo(ix, ly - ih); g.stroke();
        g.beginPath(); g.moveTo(ox, ly - oh); g.lineTo(ix, ly - ih); g.stroke();
        const blurPx = Math.min(30, r.blur * cm * 0.4); const scrH = -oh * t.di / v.d0;
        g.save(); g.filter = `blur(${blurPx}px)`; g.fillStyle = `rgba(242,163,58,${an})`; g.fillRect(sx - 14, ly, 6, Math.max(-140, Math.min(140, -scrH))); g.restore();
        D.text(g, blurPx < 2 ? L(T('NET ✓', 'SHARP ✓', 'SCHARF ✓')) : L(T('bulanık', 'blurry', 'unscharf')), sx + 20, ly - 160, { size: 15, color: blurPx < 2 ? '#7CF0A0' : '#FF9A9A', weight: 700 });
      }
      D.text(g, L(T('perde', 'screen', 'Schirm')), sx + 5, ly + 168, { size: 12, color: '#DDD', align: 'center' });
    },
    taskText: (t) => [T('Perdede net görüntü', 'Sharp image on the screen', 'Scharfes Bild auf dem Schirm'), T(`Odak uzaklığı f = ${t.fcm} cm`, `Focal length f = ${t.fcm} cm`, `Brennweite f = ${t.fcm} cm`), T(`Perde mercekten ${t.di} cm uzakta`, `Screen is ${t.di} cm from the lens`, `Schirm ${t.di} cm hinter der Linse`)],
  });

  /* 10) TAHTEREVALLİ — tork dengesi */
  X.seesaw = lab({
    dur: 1.8, sound: 'click',
    howto: [T('Sağdaki çocuğun destekten uzaklığını ayarla; tahterevalli dengede kalmalı.', 'Set the right-hand child’s distance from the pivot to balance the seesaw.', 'Stelle den Abstand des rechten Kindes so ein, dass die Wippe im Gleichgewicht ist.'), T('Dönme dengesi: saat yönündeki torklar = ters yöndeki torklar (τ = F·d). Bazı turlarda tahtanın ağırlığı da hesaba katılır.', 'Rotational balance: clockwise torques = anticlockwise torques (τ = F·d). Sometimes the plank’s weight counts too.', 'Drehgleichgewicht: Drehmomente im und gegen den Uhrzeigersinn gleich (τ = F·d). Manchmal zählt auch das Brett.')],
    gen(i) { for (;;) { const W1 = U.pick([200, 300, 400, 500]), d1 = U.pick([1, 1.5, 2, 2.5, 3]), W2 = U.pick([250, 300, 400, 600]); const Wl = i > 2 ? U.pick([150, 200, 300]) : 0, dl = i > 2 ? U.pick([0.5, 1]) : 0; // dl: tahta ağırlık merkezinin sola kayması (destek ortada değil)
      const d2 = (W1 * d1 + Wl * dl) / W2; if (d2 >= 0.5 && d2 <= 3.8 && Number.isInteger(d2 * 100)) return { W1, d1, W2, Wl, dl, ans: d2 }; } },
    controls(api) { return { d2: api.param({ label: L(T('Sağdaki çocuğun uzaklığı', 'Right child’s distance', 'Abstand rechtes Kind')), min: 0, max: 4, step: 0.01, value: 1, unit: 'm' }) }; },
    simulate(t, v) { const tau = t.W2 * v.d2 - t.W1 * t.d1 - t.Wl * t.dl; const ref = t.W1 * t.d1 + t.Wl * t.dl; const acc = U.clamp(1 - (Math.abs(tau) / ref - 0.01) / 0.2, 0, 1);
      return { tau, acc, body: `<p>${t.W1}·${f(t.d1, 1)}${t.Wl ? ` + ${t.Wl}·${f(t.dl, 1)} (${L(T('tahta', 'plank', 'Brett'))})` : ''} = ${t.W2}·d → d = <b>${f(t.ans, 2)} m</b>.</p><p>${L(T('Net tork', 'Net torque', 'Netto-Drehmoment'))}: ${f(tau, 1)} N·m.</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#FFE9F2', '#FFF8E8'); g.fillStyle = '#9ED39A'; g.fillRect(0, 430, 960, 110); D.text(g, '🎡', 820, 300, { size: 110, align: 'center' });
      const cx = 380, cy = 360, S = 70; const ang = ph === 'set' || !r ? 0 : U.clamp(r.tau / 600, -1, 1) * 0.22 * Math.min(1, an * 2);
      g.fillStyle = '#5B6B76'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx - 34, 430); g.lineTo(cx + 34, 430); g.fill();
      g.save(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = '#C98B4B'; D.rrect(g, -4.3 * S, -9, 8.6 * S, 18, 6); g.fill();
      if (t.Wl) { g.fillStyle = C.orange; g.beginPath(); g.arc(-t.dl * S, 0, 5, 0, 7); g.fill(); D.arrow(g, -t.dl * S, 0, -t.dl * S, 44, C.orange, 3, 9); D.text(g, `${t.Wl} N`, -t.dl * S + 8, 34, { size: 12, color: C.orange, weight: 700 }); }
      for (let k = -4; k <= 4; k++) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(k * S - 1, -9, 2, 18); }
      D.text(g, '🧒', -t.d1 * S, -30, { size: 36, align: 'center' }); D.text(g, `${t.W1} N`, -t.d1 * S, -62, { size: 13, weight: 700, align: 'center' });
      D.text(g, '👧', v.d2 * S, -30, { size: 36, align: 'center' }); D.text(g, `${t.W2} N`, v.d2 * S, -62, { size: 13, weight: 700, align: 'center' });
      g.restore();
      for (let k = -4; k <= 4; k++) D.text(g, `${Math.abs(k)}`, cx + k * S, 452, { size: 11, color: C.dim, align: 'center', font: 'mono' });
      if (ph === 'done' && r && Math.abs(r.tau) / (t.W1 * t.d1 + t.Wl * t.dl) < 0.01) D.text(g, L(T('DENGEDE ✓', 'BALANCED ✓', 'IM GLEICHGEWICHT ✓')), cx, 120, { size: 30, color: C.green, weight: 700, align: 'center', font: 'display' });
    },
    taskText: (t) => [T('Tahterevalliyi dengele', 'Balance the seesaw', 'Bring die Wippe ins Gleichgewicht'), T(`Sol: ${t.W1} N, destekten ${f(t.d1, 1)} m`, `Left: ${t.W1} N at ${f(t.d1, 1)} m`, `Links: ${t.W1} N bei ${f(t.d1, 1)} m`), t.Wl ? T(`Tahta ${t.Wl} N, ağırlık merkezi ${f(t.dl, 1)} m solda`, `Plank ${t.Wl} N, centre of mass ${f(t.dl, 1)} m left`, `Brett ${t.Wl} N, Schwerpunkt ${f(t.dl, 1)} m links`) : T('Tahtanın ağırlığı ihmal', 'Plank weight neglected', 'Brettgewicht vernachlässigt')],
  });

  /* 11) YAY MANCINIĞI — esneklik potansiyel enerjisi ve verim */
  X.spring = lab({
    dur: 2,
    howto: [T('Yayı ne kadar sıkıştıracağını seç; top tam hedef çanın hizasına çıkıp geri düşmeli.', 'Choose how much to compress the spring so the ball rises exactly to the bell.', 'Wähle die Stauchung, damit der Ball genau bis zur Glocke steigt.'), T('η·½·k·x² = m·g·h (+ sürtünme işi). Sıkışma mesafesinin yüksekliğe katkısı ihmal. g = 10 m/s².', 'η·½·k·x² = m·g·h (+ friction work). Ignore the compression distance in the height. g = 10 m/s².', 'η·½·k·x² = m·g·h (+ Reibungsarbeit). Stauchweg in der Höhe vernachlässigen. g = 10 m/s².')],
    gen(i) { for (;;) { const k = U.pick([200, 400, 500, 800, 1000, 1600]), m = U.pick([0.1, 0.2, 0.25, 0.5]), h = U.randInt(1, 8); let eta = 1, Wf = 0; if (i === 3) eta = U.pick([0.5, 0.75, 0.8]); if (i === 4) Wf = U.pick([0.5, 1, 2]); const E = (m * G * h + Wf) / eta; const x = Math.sqrt(2 * E / k) * 100; if (x >= 3 && x <= 50) return { k, m, h, eta, Wf, ans: x }; } },
    controls(api) { return { x: api.param({ label: L(T('Sıkışma x', 'Compression x', 'Stauchung x')), min: 0, max: 60, step: 0.1, value: 10, unit: 'cm' }) }; },
    simulate(t, v) { const x = v.x / 100, hmax = Math.max(0, (t.eta * 0.5 * t.k * x * x - t.Wf) / (t.m * G)); const acc = U.accuracy(hmax, t.h, 0.2, 0.02);
      return { hmax, acc, body: `<p>${t.eta < 1 ? `η·½·k·x² = m·g·h → ½·k·x² = ${f(t.m * G * t.h, 2)} / ${f(t.eta, 2)}` : t.Wf ? `½·k·x² = m·g·h + W<sub>s</sub> = ${f(t.m * G * t.h, 2)} + ${f(t.Wf, 1)}` : `½·k·x² = m·g·h = ${f(t.m * G * t.h, 2)} J`} → x = <b>${f(t.ans, 1)} cm</b>.</p><p>${L(T('Topun çıktığı yükseklik', 'Height reached', 'Erreichte Höhe'))}: ${f(hmax, 2)} m (${L(T('hedef', 'target', 'Ziel'))} ${t.h} m).</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#FFF0F7', '#F3ECFF'); const base = 480, ppm = 45, tx = 300;
      for (let hh = 0; hh <= 9; hh++) { g.fillStyle = 'rgba(29,43,54,.15)'; g.fillRect(tx - 70, base - hh * ppm, 160, 1); D.text(g, `${hh} m`, tx - 80, base - hh * ppm, { size: 11, color: C.dim, align: 'right', font: 'mono' }); }
      g.strokeStyle = 'rgba(14,147,132,.5)'; g.lineWidth = 3; g.strokeRect(tx - 18, base - 9.3 * ppm, 56, 9.3 * ppm + 40);
      const hy = base - t.h * ppm; D.text(g, '🔔', tx + 10, hy - 18, { size: 26, align: 'center' }); g.strokeStyle = C.orange; g.lineWidth = 3; g.beginPath(); g.moveTo(tx - 30, hy); g.lineTo(tx + 50, hy); g.stroke();
      const comp = ph === 'set' ? v.x / 60 : 0, sh = 40 * (1 - comp * 0.75), sy = base + 40; g.strokeStyle = '#7C8B94'; g.lineWidth = 3; g.beginPath(); for (let k = 0; k <= 10; k++) g.lineTo(tx + 10 + (k % 2 ? -14 : 14), sy - (sh * k) / 10); g.stroke();
      let by = sy - sh - 10; if (ph !== 'set' && r) { const k = an; const hh = k < 0.6 ? r.hmax * (1 - Math.pow(1 - k / 0.6, 2)) : r.hmax * (1 - Math.pow((k - 0.6) / 0.4, 2) * 0.3); by = base - Math.min(9.5, hh) * ppm - 10; }
      g.fillStyle = C.pink; g.beginPath(); g.arc(tx + 10, by, 11, 0, 7); g.fill();
      if (ph === 'done' && r) { g.setLineDash([4, 4]); g.strokeStyle = C.green; g.beginPath(); g.moveTo(tx - 40, base - r.hmax * ppm); g.lineTo(tx + 70, base - r.hmax * ppm); g.stroke(); g.setLineDash([]); }
    },
    taskText: (t) => [T(`Topu ${t.h} m yükseğe fırlat`, `Launch the ball ${t.h} m high`, `Schieße den Ball ${t.h} m hoch`), T(`k = ${t.k} N/m · m = ${f(t.m, 2)} kg`, `k = ${t.k} N/m · m = ${f(t.m, 2)} kg`, `k = ${t.k} N/m · m = ${f(t.m, 2)} kg`), t.eta < 1 ? T(`Verim %${f(t.eta * 100, 0)}`, `Efficiency ${f(t.eta * 100, 0)}%`, `Wirkungsgrad ${f(t.eta * 100, 0)} %`) : t.Wf ? T(`Tüpte sürtünme işi ${f(t.Wf, 1)} J`, `Friction work in tube ${f(t.Wf, 1)} J`, `Reibungsarbeit im Rohr ${f(t.Wf, 1)} J`) : T('Kayıp yok', 'No losses', 'Keine Verluste')],
  });

  /* 12) ÇİFT YARIK — girişim */
  const LASERS = [{ n: T('Kırmızı', 'Red', 'Rot'), nm: 650, c: '#FF3B3B' }, { n: T('Yeşil', 'Green', 'Grün'), nm: 532, c: '#2EE66B' }, { n: T('Mavi', 'Blue', 'Blau'), nm: 450, c: '#3B7BFF' }];
  X.slit = lab({
    dur: 1.6,
    howto: [T('Yarıklar arası uzaklığı (d) seç; perdede ardışık aydınlık saçaklar istenen aralıkta olmalı.', 'Choose the slit separation d so the bright fringes are the target distance apart.', 'Wähle den Spaltabstand d so, dass die hellen Streifen den Zielabstand haben.'), T('Saçak aralığı: Δx = λ·L / d. 1 nm = 10⁻⁹ m, 1 mm = 10⁻³ m.', 'Fringe spacing: Δx = λ·L / d. 1 nm = 10⁻⁹ m, 1 mm = 10⁻³ m.', 'Streifenabstand: Δx = λ·L / d. 1 nm = 10⁻⁹ m, 1 mm = 10⁻³ m.')],
    gen() { for (;;) { const las = U.pick(LASERS), Lm = U.pick([1, 1.5, 2, 3]), d = U.pick([0.2, 0.25, 0.4, 0.5, 0.8, 1]); const dx = las.nm * 1e-9 * Lm / (d * 1e-3) * 1000; if (dx >= 0.5 && dx <= 10) return { las, Lm, ans: d, dx }; } },
    controls(api) { return { d: api.param({ label: L(T('Yarıklar arası d', 'Slit separation d', 'Spaltabstand d')), min: 0.05, max: 2, step: 0.01, value: 0.3, unit: 'mm' }) }; },
    simulate(t, v) { const dx = t.las.nm * 1e-9 * t.Lm / (v.d * 1e-3) * 1000; const acc = U.accuracy(dx, t.dx, 0.25, 0.02);
      return { dx, acc, body: `<p>d = λ·L / Δx = ${t.las.nm}·10⁻⁹ · ${f(t.Lm, 1)} / (${f(t.dx, 2)}·10⁻³) = <b>${f(t.ans, 2)} mm</b>.</p><p>${L(T('Senin ayarında saçak aralığı', 'Your fringe spacing', 'Dein Streifenabstand'))}: ${f(dx, 2)} mm.</p>` }; },
    draw(g, t, v, ph, an, r) {
      D.sky(g, 960, 540, '#1E2440', '#2D3560'); const ly = 270;
      g.fillStyle = '#AAB'; D.rrect(g, 40, ly - 20, 90, 40, 6); g.fill(); g.fillStyle = t.las.c; g.globalAlpha = 0.6; g.fillRect(130, ly - 3, 170, 6); g.globalAlpha = 1;
      g.fillStyle = '#CCD'; g.fillRect(300, ly - 120, 10, 240); const sep = U.clamp(v.d * 25, 3, 50); g.fillStyle = '#1E2440'; g.fillRect(300, ly - sep - 3, 10, 6); g.fillRect(300, ly + sep - 3, 10, 6);
      g.fillStyle = '#EEE'; g.fillRect(820, 40, 16, 460);
      const dxShown = (ph === 'set' || !r) ? null : r.dx; const pxPerMm = 18;
      if (dxShown) { for (let y = 40; y < 500; y += 2) { const mm = (y - ly) / pxPerMm; const I = Math.pow(Math.cos(Math.PI * mm / dxShown), 2); g.fillStyle = t.las.c; g.globalAlpha = I * an; g.fillRect(820, y, 16, 2); } g.globalAlpha = 1; g.strokeStyle = t.las.c; g.globalAlpha = 0.25 * an; for (let k = 0; k < 14; k++) { g.beginPath(); g.moveTo(310, ly); g.lineTo(820, 40 + k * 35); g.stroke(); } g.globalAlpha = 1; }
      g.strokeStyle = C.orange; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { const y = ly + k * t.dx * pxPerMm; if (y > 40 && y < 500) { g.beginPath(); g.moveTo(842, y); g.lineTo(862, y); g.stroke(); } } D.text(g, L(T('hedef', 'target', 'Ziel')), 868, ly, { size: 12, color: C.orange, weight: 700 });
      D.text(g, `L = ${f(t.Lm, 1)} m`, 560, ly + 150, { size: 14, color: '#DDE', align: 'center' });
    },
    taskText: (t) => [T(`Saçak aralığı Δx = ${f(t.dx, 2)} mm`, `Fringe spacing Δx = ${f(t.dx, 2)} mm`, `Streifenabstand Δx = ${f(t.dx, 2)} mm`), T(`${t.las.n[0]} lazer: λ = ${t.las.nm} nm`, `${t.las.n[1]} laser: λ = ${t.las.nm} nm`, `${t.las.n[2]}er Laser: λ = ${t.las.nm} nm`), T(`Yarık–perde L = ${f(t.Lm, 1)} m`, `Slits–screen L = ${f(t.Lm, 1)} m`, `Spalt–Schirm L = ${f(t.Lm, 1)} m`)],
  });

  /* 13) FOTOELEKTRİK KAPI */
  const METALS = [{ n: T('Sezyum', 'Caesium', 'Cäsium'), W: 2.1 }, { n: T('Sodyum', 'Sodium', 'Natrium'), W: 2.3 }, { n: T('Kalsiyum', 'Calcium', 'Calcium'), W: 2.9 }, { n: T('Çinko', 'Zinc', 'Zink'), W: 4.3 }];
  const nmColor = (nm) => { if (nm < 380) return '#B57BFF'; if (nm < 450) return '#7A4DFF'; if (nm < 495) return '#3B7BFF'; if (nm < 570) return '#2EE66B'; if (nm < 590) return '#FFE14D'; if (nm < 620) return '#FF9A3B'; return '#FF3B3B'; };
  X.photo = lab({
    dur: 1.8,
    howto: [T('Lambanın dalga boyunu seç: kopan elektronların en büyük kinetik enerjisi kapıyı açacak değerde olmalı.', 'Choose the lamp wavelength so the electrons’ maximum kinetic energy opens the door.', 'Wähle die Wellenlänge, damit die maximale kinetische Energie der Elektronen die Tür öffnet.'), T('Foton enerjisi E = h·f = h·c/λ; pratikte E (eV) ≈ 1240 / λ (nm). E_k,max = E − bağlanma enerjisi. E < bağlanma enerjisi ise elektron kopmaz.', 'Photon energy E = h·f = h·c/λ; in practice E (eV) ≈ 1240 / λ (nm). KE_max = E − work function. If E < work function, no electrons.', 'Photonenenergie E = h·f = h·c/λ; praktisch E (eV) ≈ 1240 / λ (nm). E_kin,max = E − Austrittsarbeit. E < Austrittsarbeit: keine Elektronen.')],
    gen() { for (;;) { const mt = U.pick(METALS), KE = U.pick([0.5, 0.8, 1, 1.2, 1.5, 2]); const lam = 1240 / (KE + mt.W); if (lam >= 200 && lam <= 700) return { mt, KE, ans: lam }; } },
    controls(api) { return { nm: api.param({ label: L(T('Dalga boyu λ', 'Wavelength λ', 'Wellenlänge λ')), min: 150, max: 750, step: 1, value: 600, unit: 'nm' }) }; },
    simulate(t, v) { const E = 1240 / v.nm, KE = E - t.mt.W; const acc = KE <= 0 ? 0 : U.clamp(1 - (Math.abs(KE - t.KE) - 0.03) / 0.5, 0, 1);
      return { E, KE, acc, body: `<p>E = E<sub>k</sub> + ${L(T('bağlanma enerjisi', 'work function', 'Austrittsarbeit'))} = ${f(t.KE, 2)} + ${f(t.mt.W, 1)} = ${f(t.KE + t.mt.W, 2)} eV → λ = 1240 / E = <b>${f(t.ans, 0)} nm</b>.</p><p>${L(T('Senin ışığın', 'Your light', 'Dein Licht'))}: E = ${f(E, 2)} eV → ${KE <= 0 ? L(T('elektron kopmadı (eşiğin altında)!', 'no electrons (below threshold)!', 'keine Elektronen (unter der Schwelle)!')) : `E<sub>k,max</sub> = ${f(KE, 2)} eV`}</p>` }; },
    draw(g, t, v, ph, an, r, tm) {
      D.sky(g, 960, 540, '#EEF0FF', '#FFFFFF'); const col = nmColor(v.nm);
      g.fillStyle = '#5B6B76'; D.rrect(g, 60, 120, 90, 60, 10); g.fill(); g.fillStyle = col; g.beginPath(); g.arc(150, 150, 14, 0, 7); g.fill();
      g.fillStyle = col; g.globalAlpha = 0.35; g.beginPath(); g.moveTo(150, 140); g.lineTo(300, 230); g.lineTo(300, 330); g.lineTo(150, 160); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#B0BEC5'; g.fillRect(300, 210, 24, 160); D.text(g, L(t.mt.n), 312, 390, { size: 13, align: 'center', weight: 700 });
      const open = ph !== 'set' && r && r.KE > 0 ? U.clamp(r.KE / t.KE, 0, 1.3) : 0; const doorOpen = Math.min(1, open) * an;
      if (ph !== 'set' && r && r.KE > 0) { const sp = Math.sqrt(r.KE) * 160; for (let k = 0; k < 10; k++) { const s = ((tm * sp / 400) + k / 10) % 1; g.fillStyle = C.blue; g.beginPath(); g.arc(324 + s * 330, 230 + (k * 13) % 120, 5, 0, 7); g.fill(); } }
      g.fillStyle = '#8A5A2B'; g.fillRect(700, 160 - doorOpen * 120, 120, 260); g.fillStyle = '#6B4420'; g.fillRect(700, 160 - doorOpen * 120, 120, 10); g.strokeStyle = C.navy; g.lineWidth = 3; g.strokeRect(696, 156, 128, 268); D.text(g, '🚪', 760, 120, { size: 26, align: 'center' });
      // spektrum çubuğu
      for (let nm = 150; nm <= 750; nm += 5) { g.fillStyle = nmColor(nm); g.fillRect(60 + (nm - 150) * 0.8, 470, 4, 16); } g.fillStyle = C.ink; g.fillRect(60 + (v.nm - 150) * 0.8, 462, 3, 32); D.text(g, 'UV', 70, 500, { size: 11, color: C.dim }); D.text(g, `${v.nm} nm · ${f(1240 / v.nm, 2)} eV`, 60 + (v.nm - 150) * 0.8, 452, { size: 13, weight: 700, align: 'center' });
      if (ph !== 'set' && r) D.readout(g, 600, 300, 'E_k,max', r.KE > 0 ? `${f(r.KE, 2)} eV` : '—', r.KE > 0 ? C.blue : C.red, 150);
    },
    taskText: (t) => [T(`Kapı E_k = ${f(t.KE, 2)} eV ile açılır`, `Door opens at KE = ${f(t.KE, 2)} eV`, `Tür öffnet bei E_kin = ${f(t.KE, 2)} eV`), T(`Levha: ${t.mt.n[0]}, bağlanma enerjisi ${f(t.mt.W, 1)} eV`, `Plate: ${t.mt.n[1]}, work function ${f(t.mt.W, 1)} eV`, `Platte: ${t.mt.n[2]}, Austrittsarbeit ${f(t.mt.W, 1)} eV`), T('E (eV) ≈ 1240 / λ (nm)', 'E (eV) ≈ 1240 / λ (nm)', 'E (eV) ≈ 1240 / λ (nm)')],
  });


  /* doğrulama için çözücüler (testlerde kullanılır) */
  IV.SOLVE = {
    vector: (t) => { const x = t.tx - t.wx, y = t.ty - t.wy; return { m: Math.hypot(x, y), a: (Math.atan2(y, x) * 180 / Math.PI + 360) % 360 }; },
    ballast: (t) => ({ mb: t.need }), tea: (t) => ({ x: t.ans }), pump: (t) => ({ P: t.ans }), projectile: (t) => ({ v: t.ans }),
    wave: (t) => ({ x: t.period ? 1 / t.ans : t.ans }), magnet: (t) => ({ x: t.mode === 'I' ? t.I : t.N }), lens: (t) => ({ d0: t.ans }),
    seesaw: (t) => ({ d2: t.ans }), spring: (t) => ({ x: t.ans }), slit: (t) => ({ d: t.ans }), photo: (t) => ({ nm: Math.round(t.ans) }),
    circuit: (t) => { for (let c = 1; c <= 8; c++) for (let r1 = 1; r1 <= 20; r1++) for (let r2 = 1; r2 <= 20; r2++) for (let cn = 0; cn < 2; cn++) { if (t.cells && c !== t.cells) continue; if (t.R1 && r1 !== t.R1) continue; if (t.conn != null && cn !== t.conn) continue; const R = cn === 0 ? r1 + r2 : r1 * r2 / (r1 + r2); if (Math.abs(1.5 * c / R - t.I) < 1e-9) return { cells: c, R1: r1, R2: r2, conn: cn }; } return null; },
  };
  IV.ENGINES = IV.ENGINES || {};
  IV.ENGINES.lab = { canvas: true, create(api) { return IV.EXP[api.level.exp].create(api); }, get howto() { return null; } };
  IV.labHowto = (exp) => IV.EXP[exp].howto;
})();
