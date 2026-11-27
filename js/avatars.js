/* ============================================================
   AVATARES ANIMADOS E ÍCONES (SVG originais, sem dependência externa)
   ============================================================ */
(function () {
  'use strict';
  const HEX = /^#[0-9a-fA-F]{6}$/;

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const INK = '#2b2220';
  function eyes(x1, x2, y, r) {
    r = r || 4.2;
    return '<g class="eyes"><circle cx="' + x1 + '" cy="' + y + '" r="' + r + '" fill="' + INK + '"/><circle cx="' + x2 + '" cy="' + y + '" r="' + r + '" fill="' + INK + '"/>'
      + '<circle cx="' + (x1 + r * 0.35) + '" cy="' + (y - r * 0.35) + '" r="' + (r * 0.32) + '" fill="#fff"/><circle cx="' + (x2 + r * 0.35) + '" cy="' + (y - r * 0.35) + '" r="' + (r * 0.32) + '" fill="#fff"/></g>';
  }
  const smile = (x, y, w) => '<path d="M' + (x - w) + ',' + y + ' Q' + x + ',' + (y + w * 0.9) + ' ' + (x + w) + ',' + y + '" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
  const cheeks = (y) => '<circle cx="27" cy="' + y + '" r="4.5" fill="#ff8fa3" opacity=".45"/><circle cx="73" cy="' + y + '" r="4.5" fill="#ff8fa3" opacity=".45"/>';

  const DEF = {
    fox: '#e8833a', cat: '#a9b3bf', dog: '#b9824f', bear: '#8b5e3c', bunny: '#f1ebe4', panda: '#2b2b33',
    lion: '#d99a3a', owl: '#8a6a4b', frog: '#5fb760', penguin: '#2f3b52', robot: '#7b8fa6',
    girl: '#5a3a24', boy: '#2a1d16', curly: '#3a2418', cap: '#2f7de1',
  };
  const NAMES = {
    fox: 'Raposa', cat: 'Gato', dog: 'Cachorro', bear: 'Urso', bunny: 'Coelho', panda: 'Panda', lion: 'Leão', owl: 'Coruja',
    frog: 'Sapo', penguin: 'Pinguim', robot: 'Robô', girl: 'Garota', boy: 'Garoto', curly: 'Cacheado', cap: 'Boné',
  };
  const TYPES = Object.keys(DEF);
  const PEOPLE = ['girl', 'boy', 'curly', 'cap'];
  const SKIN_DEF = '#e5b48a';

  const DRAW = {
    fox(m) { const d = shade(m, -0.3);
      return '<polygon points="18,12 42,34 16,46" fill="' + m + '"/><polygon points="24,23 38,34 22,42" fill="' + d + '"/>'
        + '<polygon points="82,12 58,34 84,46" fill="' + m + '"/><polygon points="76,23 62,34 78,42" fill="' + d + '"/>'
        + '<ellipse cx="50" cy="57" rx="33" ry="29" fill="' + m + '"/>'
        + '<path d="M17,60 Q28,84 50,86 Q72,84 83,60 Q68,70 50,70 Q32,70 17,60Z" fill="#fff"/>'
        + eyes(37, 63, 54) + '<ellipse cx="50" cy="68" rx="4.5" ry="3.2" fill="' + INK + '"/>' + smile(50, 74, 6); },
    cat(m) { const d = shade(m, -0.25);
      return '<polygon points="20,14 42,32 18,46" fill="' + m + '"/><polygon points="25,24 38,33 23,41" fill="#f4a9b8"/>'
        + '<polygon points="80,14 58,32 82,46" fill="' + m + '"/><polygon points="75,24 62,33 77,41" fill="#f4a9b8"/>'
        + '<ellipse cx="50" cy="58" rx="34" ry="29" fill="' + m + '"/>'
        + '<path d="M40,36 L42,44 M50,34 L50,43 M60,36 L58,44" stroke="' + d + '" stroke-width="2.4" stroke-linecap="round"/>'
        + eyes(37, 63, 55) + '<polygon points="46,63 54,63 50,68" fill="#f4a9b8"/>'
        + '<path d="M50,68 Q46,73 42,71 M50,68 Q54,73 58,71" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>'
        + '<path d="M10,60 L28,63 M10,70 L28,68 M90,60 L72,63 M90,70 L72,68" stroke="' + d + '" stroke-width="1.6" stroke-linecap="round"/>'; },
    dog(m) { const d = shade(m, -0.3), l = shade(m, 0.45);
      return '<ellipse cx="17" cy="48" rx="11" ry="22" fill="' + d + '" transform="rotate(12 17 48)"/><ellipse cx="83" cy="48" rx="11" ry="22" fill="' + d + '" transform="rotate(-12 83 48)"/>'
        + '<ellipse cx="50" cy="55" rx="31" ry="30" fill="' + m + '"/><ellipse cx="50" cy="69" rx="18" ry="14" fill="' + l + '"/>'
        + eyes(38, 62, 49) + '<ellipse cx="50" cy="62" rx="6.5" ry="4.6" fill="' + INK + '"/>'
        + '<path d="M50,66 V71 M50,71 Q44,77 40,73 M50,71 Q56,77 60,73" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="78" rx="3.6" ry="4.2" fill="#ff8fa3"/>'; },
    bear(m) { const d = shade(m, -0.3), l = shade(m, 0.4);
      return '<circle cx="24" cy="27" r="12" fill="' + m + '"/><circle cx="24" cy="27" r="6" fill="' + l + '"/><circle cx="76" cy="27" r="12" fill="' + m + '"/><circle cx="76" cy="27" r="6" fill="' + l + '"/>'
        + '<circle cx="50" cy="56" r="32" fill="' + m + '"/><ellipse cx="50" cy="67" rx="15" ry="12" fill="' + l + '"/>'
        + eyes(37, 63, 48) + '<ellipse cx="50" cy="62" rx="5.5" ry="4" fill="' + INK + '"/>' + smile(50, 69, 6); },
    bunny(m) { const d = shade(m, -0.12);
      return '<ellipse cx="36" cy="24" rx="9" ry="22" fill="' + m + '" stroke="' + d + '" stroke-width="1"/><ellipse cx="36" cy="25" rx="4" ry="16" fill="#f4a9b8"/>'
        + '<ellipse cx="64" cy="24" rx="9" ry="22" fill="' + m + '" stroke="' + d + '" stroke-width="1"/><ellipse cx="64" cy="25" rx="4" ry="16" fill="#f4a9b8"/>'
        + '<ellipse cx="50" cy="62" rx="31" ry="27" fill="' + m + '" stroke="' + d + '" stroke-width="1"/>'
        + cheeks(68) + eyes(38, 62, 58) + '<ellipse cx="50" cy="66" rx="3.6" ry="2.6" fill="#f4849b"/>'
        + '<path d="M50,68 Q45,74 41,71 M50,68 Q55,74 59,71" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>'
        + '<rect x="46.5" y="72" width="7" height="7" rx="1.5" fill="#fff" stroke="' + INK + '" stroke-width="1.2"/>'; },
    panda(m) {
      return '<circle cx="24" cy="28" r="12" fill="' + m + '"/><circle cx="76" cy="28" r="12" fill="' + m + '"/><circle cx="50" cy="57" r="32" fill="#fff" stroke="#e3e3e3" stroke-width="1.2"/>'
        + '<ellipse cx="36" cy="52" rx="8.5" ry="10.5" fill="' + m + '" transform="rotate(-22 36 52)"/><ellipse cx="64" cy="52" rx="8.5" ry="10.5" fill="' + m + '" transform="rotate(22 64 52)"/>'
        + '<g class="eyes"><circle cx="37" cy="52" r="3.6" fill="#fff"/><circle cx="63" cy="52" r="3.6" fill="#fff"/><circle cx="37.6" cy="52.4" r="1.9" fill="' + INK + '"/><circle cx="62.4" cy="52.4" r="1.9" fill="' + INK + '"/></g>'
        + '<ellipse cx="50" cy="65" rx="5.5" ry="3.8" fill="' + m + '"/>' + smile(50, 71, 6); },
    lion(m) { const d = shade(m, -0.35), l = shade(m, 0.4); let tufts = '';
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; tufts += '<circle cx="' + (50 + 35 * Math.cos(a)).toFixed(1) + '" cy="' + (55 + 35 * Math.sin(a)).toFixed(1) + '" r="10" fill="' + d + '"/>'; }
      return tufts + '<circle cx="50" cy="55" r="35" fill="' + d + '"/><circle cx="29" cy="31" r="8" fill="' + m + '"/><circle cx="71" cy="31" r="8" fill="' + m + '"/>'
        + '<circle cx="50" cy="57" r="27" fill="' + m + '"/><ellipse cx="50" cy="67" rx="13" ry="10" fill="' + l + '"/>' + eyes(39, 61, 50)
        + '<path d="M45,60 H55 L50,66Z" fill="' + INK + '" stroke="' + INK + '" stroke-width="2" stroke-linejoin="round"/>' + smile(50, 70, 5.5); },
    owl(m) { const d = shade(m, -0.3), l = shade(m, 0.45);
      return '<polygon points="20,12 42,26 24,36" fill="' + d + '"/><polygon points="80,12 58,26 76,36" fill="' + d + '"/>'
        + '<ellipse cx="50" cy="57" rx="33" ry="35" fill="' + m + '"/><ellipse cx="50" cy="73" rx="19" ry="20" fill="' + l + '"/>'
        + '<path d="M40,70 q3,3 6,0 M54,70 q3,3 6,0 M47,80 q3,3 6,0" stroke="' + m + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>'
        + '<circle cx="35" cy="48" r="13" fill="#fff" stroke="' + d + '" stroke-width="2"/><circle cx="65" cy="48" r="13" fill="#fff" stroke="' + d + '" stroke-width="2"/>'
        + '<g class="eyes"><circle cx="36" cy="49" r="6" fill="' + INK + '"/><circle cx="64" cy="49" r="6" fill="' + INK + '"/><circle cx="38" cy="46.5" r="2" fill="#fff"/><circle cx="66" cy="46.5" r="2" fill="#fff"/></g>'
        + '<polygon points="44,57 56,57 50,68" fill="#f0a830"/>'; },
    frog(m) { const d = shade(m, -0.3);
      return '<ellipse cx="50" cy="64" rx="37" ry="28" fill="' + m + '"/><circle cx="32" cy="34" r="14" fill="' + m + '"/><circle cx="68" cy="34" r="14" fill="' + m + '"/>'
        + '<circle cx="32" cy="34" r="9" fill="#fff"/><circle cx="68" cy="34" r="9" fill="#fff"/>'
        + '<g class="eyes"><circle cx="33" cy="35" r="4.6" fill="' + INK + '"/><circle cx="67" cy="35" r="4.6" fill="' + INK + '"/><circle cx="34.5" cy="33.2" r="1.5" fill="#fff"/><circle cx="68.5" cy="33.2" r="1.5" fill="#fff"/></g>'
        + '<circle cx="45" cy="56" r="1.6" fill="' + d + '"/><circle cx="55" cy="56" r="1.6" fill="' + d + '"/>'
        + '<path d="M22,64 Q50,88 78,64" stroke="' + INK + '" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
        + '<circle cx="25" cy="66" r="5" fill="#ff8fa3" opacity=".45"/><circle cx="75" cy="66" r="5" fill="#ff8fa3" opacity=".45"/>'; },
    penguin(m) { const d = shade(m, -0.25);
      return '<ellipse cx="38" cy="94" rx="10" ry="4.5" fill="#f2a533"/><ellipse cx="62" cy="94" rx="10" ry="4.5" fill="#f2a533"/>'
        + '<ellipse cx="50" cy="57" rx="33" ry="37" fill="' + m + '"/><ellipse cx="50" cy="68" rx="21" ry="25" fill="#fff"/>'
        + '<circle cx="40" cy="48" r="12" fill="#fff"/><circle cx="60" cy="48" r="12" fill="#fff"/>'
        + eyes(40, 60, 48, 4) + '<polygon points="43,56 57,56 50,67" fill="#f2a533"/>' + cheeks(58); },
    robot(m) { const d = shade(m, -0.3), l = shade(m, 0.35);
      return '<line x1="50" y1="9" x2="50" y2="22" stroke="' + d + '" stroke-width="3"/><circle cx="50" cy="8" r="5" fill="#ff6b6b"/>'
        + '<rect x="9" y="42" width="9" height="20" rx="3" fill="' + d + '"/><rect x="82" y="42" width="9" height="20" rx="3" fill="' + d + '"/>'
        + '<rect x="17" y="22" width="66" height="58" rx="15" fill="' + m + '"/><rect x="25" y="31" width="50" height="34" rx="10" fill="#1d2733"/>'
        + '<g class="eyes"><circle cx="39" cy="46" r="5.5" fill="#5ef0ff"/><circle cx="61" cy="46" r="5.5" fill="#5ef0ff"/></g>'
        + '<rect x="40" y="56" width="20" height="3" rx="1.5" fill="#5ef0ff"/>'
        + '<rect x="32" y="70" width="6" height="3" rx="1.5" fill="' + l + '"/><rect x="44" y="70" width="6" height="3" rx="1.5" fill="' + l + '"/><rect x="56" y="70" width="6" height="3" rx="1.5" fill="' + l + '"/>'; },
  };

  function person(style, hair, skin, shirt) {
    const sd = shade(skin, -0.12);
    let back = '', front = '';
    if (style === 'girl') {
      back = '<path d="M26,48 Q22,18 50,17 Q78,18 74,48 L79,86 Q64,92 62,70 L38,70 Q36,92 21,86Z" fill="' + hair + '"/>';
      front = '<path d="M27,46 Q33,21 50,23 Q67,21 73,46 Q60,33 50,35 Q40,33 27,46Z" fill="' + hair + '"/>';
    } else if (style === 'boy') {
      front = '<path d="M27,47 Q23,20 50,19 Q77,20 73,47 Q69,32 50,32 Q31,32 27,47Z" fill="' + hair + '"/>';
    } else if (style === 'curly') {
      back = [[30, 38, 10], [42, 28, 11], [58, 28, 11], [70, 38, 10], [26, 50, 8], [74, 50, 8]].map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + hair + '"/>').join('');
      front = [[38, 31, 8], [50, 28, 8.5], [62, 31, 8]].map((c) => '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="' + hair + '"/>').join('');
    } else {
      front = '<path d="M26,45 Q26,19 50,19 Q74,19 74,45Z" fill="' + hair + '"/><path d="M58,40 Q86,39 90,49 Q76,46 56,46Z" fill="' + shade(hair, -0.3) + '"/><circle cx="50" cy="18" r="3.4" fill="' + shade(hair, -0.3) + '"/>';
    }
    return '<path d="M14,100 Q14,79 50,77 Q86,79 86,100Z" fill="' + shirt + '"/><rect x="43" y="68" width="14" height="14" rx="5" fill="' + sd + '"/>'
      + back + '<circle cx="27.5" cy="54" r="4.5" fill="' + skin + '"/><circle cx="72.5" cy="54" r="4.5" fill="' + skin + '"/>'
      + '<ellipse cx="50" cy="52" rx="22" ry="25" fill="' + skin + '"/>' + front
      + eyes(40, 60, 54, 3.6) + cheeks(62) + smile(50, 62, 6.5);
  }

  function clean(spec) {
    spec = spec || {};
    const t = TYPES.indexOf(spec.t) >= 0 ? spec.t : 'fox';
    return { t, c: HEX.test(spec.c) ? spec.c : DEF[t], s: HEX.test(spec.s) ? spec.s : SKIN_DEF };
  }
  function hash(str) { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) >>> 0; return h; }

  function avatar(spec, size, color) {
    const a = clean(spec);
    color = HEX.test(color) ? color : '#2e9e6b';
    const inner = PEOPLE.indexOf(a.t) >= 0 ? person(a.t, a.c, a.s, color) : DRAW[a.t](a.c);
    const delay = ((hash(a.t + a.c + color) % 30) / 10).toFixed(1);
    return '<span class="av" style="--s:' + size + 'px;--c:' + color + ';--d:-' + delay + 's"><svg viewBox="0 0 100 100" aria-hidden="true">' + inner + '</svg></span>';
  }

  // ---------- ícones (24x24) ----------
  const S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICONS = {
    flame: '<path d="M12 2s5.5 4.6 5.5 10.2A5.5 5.5 0 0 1 6.5 12.200c0-2 1-3.400 2.200-4.600.1 2 1.100 3.100 2.200 3.100C10.800 7.500 10.600 5 12 2z" fill="#f2792c"/><path d="M12 22a3.400 3.400 0 0 1-3.400-3.400c0-1.900 1.800-3 3.400-5.100 1.600 2.100 3.400 3.200 3.400 5.100A3.400 3.400 0 0 1 12 22z" fill="#ffc83d"/>',
    star: '<path d="M12 2.500l2.900 6 6.600.9-4.800 4.600 1.200 6.500L12 17.300 6.100 20.500l1.200-6.500L2.500 9.400l6.600-.9z" fill="#f5b82e" stroke="#d99a10" stroke-width="1" stroke-linejoin="round"/>',
    note: '<g ' + S + '><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.500 6.500l4 4"/></g>',
    timer: '<g ' + S + '><circle cx="12" cy="13.500" r="7.500"/><path d="M12 9.500v4l2.500 1.500M9.500 2.500h5"/></g>',
    check: '<path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
    flag: '<g ' + S + '><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></g>',
    plus: '<path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/>',
    left: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
    right: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>',
    target: '<g ' + S + '><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.200" fill="currentColor"/></g>',
    calendar: '<g ' + S + '><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></g>',
    chart: '<g ' + S + '><rect x="4" y="11" width="4" height="9" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="16" y="8" width="4" height="12" rx="1"/></g>',
    trophy: '<g ' + S + '><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v4M9 20h6M10 17h4v3h-4z"/></g>',
    sliders: '<g ' + S + '><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></g>',
    pencil: '<g ' + S + '><path d="M4 20h4L19 9l-4-4L4 16z"/></g>',
    sun: '<g ' + S + '><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400"/></g>',
    moon: '<g ' + S + '><path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/></g>',
    auto: '<g ' + S + '><circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18z" fill="currentColor"/></g>',
    pen: '<g ' + S + '><path d="M12 20h9M16.500 3.500a2.100 2.100 0 0 1 3 3L7 19l-4 1 1-4z"/></g>',
  };
  function icon(name, size, color) {
    return '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" aria-hidden="true"' + (color ? ' style="color:' + color + '"' : '') + '>' + (ICONS[name] || '') + '</svg>';
  }
  function medal(n) {
    const c = { 1: ['#f5c542', '#c9951a'], 2: ['#c9d1d9', '#8e99a6'], 3: ['#d9915a', '#a5612f'] }[n] || ['#ddd', '#999'];
    return '<svg class="medal" viewBox="0 0 40 48" width="34" height="41" role="img" aria-label="' + n + 'º lugar"><path d="M10 2h8l4 14h-8zM30 2h-8l-4 14h8z" fill="' + (n === 1 ? '#e5484d' : n === 2 ? '#3b82f6' : '#2e9e6b') + '"/><circle cx="20" cy="30" r="14" fill="' + c[0] + '" stroke="' + c[1] + '" stroke-width="2.500"/><circle cx="20" cy="30" r="9.500" fill="none" stroke="' + c[1] + '" stroke-width="1" opacity=".6"/><text x="20" y="35.500" text-anchor="middle" font-size="15" font-weight="800" fill="' + c[1] + '" font-family="system-ui,sans-serif">' + n + '</text></svg>';
  }

  window.UI = {
    TYPES, PEOPLE, NAMES, DEF, SKIN_DEF, avatar, icon, medal, shade,
    HEXRE: HEX,
    SWATCH: ['#e8833a', '#a9b3bf', '#b9824f', '#8b5e3c', '#f1ebe4', '#2b2b33', '#d99a3a', '#5fb760', '#2f7de1', '#d6409f', '#7c5cd6', '#e5484d'],
    SKINS: ['#f5d0b0', '#e5b48a', '#c68e63', '#9a6a45', '#6b4530'],
    COLORS: ['#2f7de1', '#d6409f', '#d9a400', '#2e9e6b', '#7c5cd6', '#e0552b', '#0fa5a5', '#8d6e63'],
  };
})();
