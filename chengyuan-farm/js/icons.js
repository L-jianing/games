(function (global) {
  'use strict';

  const CY = (global.Chengyuan = global.Chengyuan || {});

  const INK = '#3b342b';

  // Unified hand-drawn pastel-and-ink SVG icon dictionary (viewBox 0 0 32 32)
  const SVG_PATHS = {
    // --- SEASONS ---
    spring: `
      <circle cx="16" cy="11" r="4.2" fill="#f3b6c2" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="21" cy="15.5" r="4.2" fill="#f3b6c2" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="19" cy="21" r="4.2" fill="#f3b6c2" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="13" cy="21" r="4.2" fill="#f3b6c2" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="11" cy="15.5" r="4.2" fill="#f3b6c2" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="16" cy="16.2" r="2.6" fill="#e9bd59"/>
    `,
    summer: `
      <ellipse cx="16" cy="21" rx="10" ry="4.5" fill="#689f6b" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 9 Q21 14 16 20 Q11 14 16 9 Z" fill="#f2a9b5" stroke="${INK}" stroke-width="1.3"/>
      <path d="M16 12 Q24 14 21 20 Q17 19 16 12 Z" fill="#f6c4cd" stroke="${INK}" stroke-width="1.2"/>
      <path d="M16 12 Q8 14 11 20 Q15 19 16 12 Z" fill="#f6c4cd" stroke="${INK}" stroke-width="1.2"/>
    `,
    autumn: `
      <path d="M16 5 L19 12 L26 11 L21 16.5 L24 22 L17.5 20 L16 26 L14.5 20 L8 22 L11 16.5 L6 11 L13 12 Z" fill="#d9843b" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M16 10 L16 27" stroke="${INK}" stroke-width="1.3" stroke-linecap="round"/>
    `,
    winter: `
      <g stroke="#5b849e" stroke-width="1.8" stroke-linecap="round">
        <line x1="16" y1="5" x2="16" y2="27"/>
        <line x1="6.5" y1="10.5" x2="25.5" y2="21.5"/>
        <line x1="25.5" y1="10.5" x2="6.5" y2="21.5"/>
      </g>
      <circle cx="16" cy="16" r="2.6" fill="#eaf3f8" stroke="#5b849e" stroke-width="1.4"/>
    `,

    // --- WEATHER ---
    w_sunny: `
      <circle cx="16" cy="16" r="6.2" fill="#ecc054" stroke="${INK}" stroke-width="1.5"/>
      <g stroke="#d19a2e" stroke-width="1.7" stroke-linecap="round">
        <line x1="16" y1="4.5" x2="16" y2="7.2"/><line x1="16" y1="24.8" x2="16" y2="27.5"/>
        <line x1="4.5" y1="16" x2="7.2" y2="16"/><line x1="24.8" y1="16" x2="27.5" y2="16"/>
        <line x1="8" y1="8" x2="10" y2="10"/><line x1="22" y1="22" x2="24" y2="24"/>
        <line x1="24" y1="8" x2="22" y2="10"/><line x1="10" y1="22" x2="8" y2="24"/>
      </g>
    `,
    w_breeze: `
      <path d="M9 21 H23 A4.5 4.5 0 0 0 23 12 A6 6 0 0 0 11.5 10.5 A4.5 4.5 0 0 0 9 21 Z" fill="#efe9da" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M7 25 Q13 23 18 25" fill="none" stroke="#7d9aa6" stroke-width="1.5" stroke-linecap="round"/>
    `,
    w_rain: `
      <path d="M9 18 H23 A4 4 0 0 0 23 10 A5.5 5.5 0 0 0 12 9 A4 4 0 0 0 9 18 Z" fill="#cfdce3" stroke="${INK}" stroke-width="1.5"/>
      <g stroke="#5b93b0" stroke-width="1.7" stroke-linecap="round">
        <line x1="11" y1="21" x2="9.5" y2="26"/>
        <line x1="16.5" y1="21" x2="15" y2="26"/>
        <line x1="22" y1="21" x2="20.5" y2="26"/>
      </g>
    `,
    w_heatwave: `
      <circle cx="16" cy="14" r="6" fill="#e5863c" stroke="${INK}" stroke-width="1.5"/>
      <path d="M6 24 Q11 21 16 24 Q21 27 26 24" fill="none" stroke="#c96030" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M8 27.5 Q12 25 16 27.5 Q20 30 24 27.5" fill="none" stroke="#d98245" stroke-width="1.5" stroke-linecap="round"/>
    `,
    w_coldsnap: `
      <path d="M5 13 H19 A3 3 0 1 0 16 10" fill="none" stroke="#5b8096" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M4 18.5 H24 A3.2 3.2 0 1 1 21 22" fill="none" stroke="#769cb3" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M8 24 H16" fill="none" stroke="#5b8096" stroke-width="1.6" stroke-linecap="round"/>
    `,
    w_snow: `
      <path d="M9 17 H23 A4 4 0 0 0 23 9 A5.5 5.5 0 0 0 12 8 A4 4 0 0 0 9 17 Z" fill="#e3ecf2" stroke="${INK}" stroke-width="1.5"/>
      <circle cx="11" cy="22" r="1.7" fill="#7aa6bf"/><circle cx="16.5" cy="25" r="1.7" fill="#7aa6bf"/><circle cx="21.5" cy="21.5" r="1.7" fill="#7aa6bf"/>
    `,

    // --- UI & TABS ---
    tab_farm: `
      <path d="M5 24 Q16 19 27 24 L27 27 L5 27 Z" fill="#a87c54" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 22 L16 11" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M16 14 Q9 13 9 7 Q15 7 16 14 Z" fill="#75a864" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 16 Q23 14 23 9 Q17 9 16 16 Z" fill="#5e9453" stroke="${INK}" stroke-width="1.4"/>
    `,
    tab_orchard: `
      <path d="M16 26 V16 M16 20 L12 17 M16 19 L20 16" stroke="#7d5838" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="12" cy="13.5" r="5" fill="#6ea360" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="20" cy="13.5" r="5" fill="#5e9452" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="16" cy="9.5" r="5.5" fill="#7ab068" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="12.5" cy="13" r="1.7" fill="#e5a038"/>
      <circle cx="19.5" cy="14" r="1.7" fill="#e5a038"/>
      <circle cx="16" cy="9.5" r="1.7" fill="#e5a038"/>
    `,
    tab_pond: `
      <path d="M4 22 Q10 19 16 22 Q22 25 28 22" fill="none" stroke="#4b8ea3" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M7 14 Q14 8 22 14 Q14 20 7 14 Z" fill="#7ab0be" stroke="${INK}" stroke-width="1.4"/>
      <path d="M22 14 L27 10 L26 18 Z" fill="#7ab0be" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="12" cy="13.5" r="1.2" fill="${INK}"/>
    `,
    tab_winery: `
      <ellipse cx="16" cy="18.5" rx="8.5" ry="9" fill="#b86b43" stroke="${INK}" stroke-width="1.5"/>
      <rect x="11.5" y="7" width="9" height="4" rx="1.5" fill="#9c4838" stroke="${INK}" stroke-width="1.4"/>
      <rect x="12" y="15" width="8" height="6.5" rx="1" fill="#f4e9cf" stroke="${INK}" stroke-width="1.1"/>
      <line x1="14" y1="18.2" x2="18" y2="18.2" stroke="#8a442d" stroke-width="1.4"/>
    `,
    tab_shop: `
      <path d="M5 13 L8 7 H24 L27 13 Z" fill="#c9684b" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="7" y="13" width="18" height="13" rx="1.5" fill="#f4ecd8" stroke="${INK}" stroke-width="1.5"/>
      <rect x="13" y="18" width="6" height="8" fill="#a87c54" stroke="${INK}" stroke-width="1.3"/>
    `,
    tab_warehouse: `
      <path d="M4 13 L16 6 L28 13" fill="#8f7254" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="6" y="13" width="20" height="13" fill="#e8dcc0" stroke="${INK}" stroke-width="1.5"/>
      <rect x="11" y="17" width="10" height="9" fill="#b88d62" stroke="${INK}" stroke-width="1.3"/>
      <line x1="11" y1="21.5" x2="21" y2="21.5" stroke="${INK}" stroke-width="1.2"/>
    `,
    tab_codex: `
      <rect x="7" y="5.5" width="18" height="21" rx="2" fill="#e9dec4" stroke="${INK}" stroke-width="1.5"/>
      <line x1="11" y1="5.5" x2="11" y2="26.5" stroke="${INK}" stroke-width="1.4"/>
      <line x1="14.5" y1="11" x2="21.5" y2="11" stroke="#7d6f5a" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="14.5" y1="15.5" x2="21.5" y2="15.5" stroke="#7d6f5a" stroke-width="1.5" stroke-linecap="round"/>
      <line x1="14.5" y1="20" x2="19.5" y2="20" stroke="#7d6f5a" stroke-width="1.5" stroke-linecap="round"/>
    `,
    ui_coin: `
      <circle cx="16" cy="16" r="10.5" fill="#e5b850" stroke="${INK}" stroke-width="1.5"/>
      <rect x="13" y="13" width="6" height="6" fill="#fffdf7" stroke="${INK}" stroke-width="1.3"/>
    `,
    ui_moon: `
      <path d="M20.5 7.5 A9.5 9.5 0 1 0 24.5 20.5 A7.5 7.5 0 1 1 20.5 7.5 Z" fill="#ebd17b" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    `,
    ui_paper: `
      <rect x="6" y="6" width="20" height="20" rx="2" fill="#f5eedc" stroke="${INK}" stroke-width="1.5"/>
      <line x1="9.5" y1="10.5" x2="22.5" y2="10.5" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
      <rect x="9.5" y="14" width="6" height="5" fill="#d8c8a8" stroke="${INK}" stroke-width="1"/>
      <line x1="17.5" y1="15" x2="22.5" y2="15" stroke="#6f6556" stroke-width="1.4"/>
      <line x1="17.5" y1="18.5" x2="22.5" y2="18.5" stroke="#6f6556" stroke-width="1.4"/>
      <line x1="9.5" y1="22.5" x2="22.5" y2="22.5" stroke="#6f6556" stroke-width="1.4"/>
    `,
    ui_gear: `
      <circle cx="16" cy="16" r="5" fill="none" stroke="${INK}" stroke-width="1.8"/>
      <path d="M16 6 V9 M16 23 V26 M6 16 H9 M23 16 H26 M9 9 L11.2 11.2 M20.8 20.8 L23 23 M23 9 L20.8 11.2 M11.2 20.8 L9 23" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>
    `,
    ui_water: `
      <path d="M16 5 C16 5 8.5 14 8.5 19.5 A7.5 7.5 0 0 0 23.5 19.5 C23.5 14 16 5 16 5 Z" fill="#77b7cc" stroke="${INK}" stroke-width="1.5"/>
      <path d="M13 19.5 A3 3 0 0 0 15.5 22.5" fill="none" stroke="#eef8fc" stroke-width="1.5" stroke-linecap="round"/>
    `,
    ui_sickle: `
      <path d="M9 24 L15 18" stroke="#8a6240" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M14.5 18.5 C21 15 24 9 16 7 C19 10 18 14 13.5 17 Z" fill="#c7d0d4" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    `,
    ui_cellar: `
      <path d="M6 25 V15 A10 10 0 0 1 26 15 V25 Z" fill="#8b7359" stroke="${INK}" stroke-width="1.5"/>
      <ellipse cx="13" cy="21" rx="3.2" ry="3.8" fill="#b5673e" stroke="${INK}" stroke-width="1.2"/>
      <ellipse cx="19.5" cy="21" rx="3.2" ry="3.8" fill="#b5673e" stroke="${INK}" stroke-width="1.2"/>
    `,
    ui_chart: `
      <polyline points="5,23 11,17 17,20 26,9" fill="none" stroke="#b8503a" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="5" y1="25" x2="27" y2="25" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
    `,
    ui_house: `
      <path d="M4 15 L16 6 L28 15" fill="#607378" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="7" y="15" width="18" height="11" fill="#f3ecdc" stroke="${INK}" stroke-width="1.5"/>
      <rect x="13" y="18.5" width="6" height="7.5" fill="#8f6342" stroke="${INK}" stroke-width="1.3"/>
    `,
    ui_lantern: `
      <ellipse cx="16" cy="16" rx="7.5" ry="8.5" fill="#cf5342" stroke="${INK}" stroke-width="1.5"/>
      <rect x="12.5" y="6" width="7" height="2.5" fill="#d9a543" stroke="${INK}" stroke-width="1.1"/>
      <rect x="12.5" y="23.5" width="7" height="2.5" fill="#d9a543" stroke="${INK}" stroke-width="1.1"/>
      <line x1="16" y1="26" x2="16" y2="29" stroke="#cf5342" stroke-width="1.8"/>
    `,
    ui_seal: `
      <rect x="7" y="7" width="18" height="18" rx="3" fill="#b84438" stroke="${INK}" stroke-width="1.4"/>
      <rect x="10.5" y="10.5" width="11" height="11" rx="1.5" fill="none" stroke="#f7eed9" stroke-width="1.4"/>
      <circle cx="16" cy="16" r="2.2" fill="#f7eed9"/>
    `,
    ui_lock: `
      <rect x="9" y="14" width="14" height="11" rx="2" fill="#d6ccb5" stroke="${INK}" stroke-width="1.5"/>
      <path d="M12 14 V11 A4 4 0 0 1 20 11 V14" fill="none" stroke="${INK}" stroke-width="1.6"/>
    `,
    ui_shovel: `
      <line x1="8" y1="8" x2="18" y2="18" stroke="#8a6240" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M6 10 L10 6" stroke="#8a6240" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M16 20 L21 15 L26 20 C26 24 24 26 20 26 Z" fill="#b8c3c7" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    `,
    ui_journal: `
      <rect x="6.5" y="5.5" width="19" height="21" rx="2" fill="#d9cbb0" stroke="${INK}" stroke-width="1.5"/>
      <rect x="6.5" y="5.5" width="4.5" height="21" fill="#5b7385" stroke="${INK}" stroke-width="1.3"/>
      <line x1="6.5" y1="10.5" x2="11" y2="10.5" stroke="#f5efe2" stroke-width="1.2"/>
      <line x1="6.5" y1="16" x2="11" y2="16" stroke="#f5efe2" stroke-width="1.2"/>
      <line x1="6.5" y1="21.5" x2="11" y2="21.5" stroke="#f5efe2" stroke-width="1.2"/>
      <rect x="14.5" y="9" width="7" height="13" rx="1" fill="#fcf7eb" stroke="${INK}" stroke-width="1.1"/>
      <line x1="18" y1="11" x2="18" y2="20" stroke="#8a4432" stroke-width="1.3" stroke-linecap="round"/>
    `,
    decor_cat: `
      <ellipse cx="16" cy="20" rx="8.5" ry="6" fill="#e5a356" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="12" cy="14" r="5" fill="#eba95c" stroke="${INK}" stroke-width="1.4"/>
      <path d="M8.5 10.5 L7.5 6.5 L11.5 9.2 M14.5 9.2 L16.5 6.5 L16 10.5" fill="#eba95c" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M10.2 14 Q11.2 15 12.2 14 M13.5 14 Q14.5 15 15.5 14" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round"/>
      <path d="M23.5 21 Q27.5 18 25.5 13" fill="none" stroke="#d48c3e" stroke-width="2.4" stroke-linecap="round"/>
    `,
    decor_tea: `
      <ellipse cx="16" cy="21" rx="8" ry="6" fill="#8cb3a4" stroke="${INK}" stroke-width="1.4"/>
      <path d="M23.5 19 Q27.5 19 26.5 23 Q24.5 25 22.5 23" fill="none" stroke="${INK}" stroke-width="1.4"/>
      <path d="M8.5 20 L5.5 17" stroke="#8cb3a4" stroke-width="2.6" stroke-linecap="round"/>
      <ellipse cx="16" cy="15" rx="4.5" ry="1.8" fill="#a8cbbd" stroke="${INK}" stroke-width="1.3"/>
      <path d="M14 11 Q13 8.5 14.5 6.5 M18 11 Q17 8.5 18.5 6.5" fill="none" stroke="#b5aa96" stroke-width="1.2" stroke-linecap="round"/>
    `,
    decor_bridge: `
      <path d="M4 23 Q16 10 28 23" fill="none" stroke="#d5cec0" stroke-width="5.5" stroke-linecap="round"/>
      <path d="M4 23 Q16 10 28 23" fill="none" stroke="${INK}" stroke-width="1.4"/>
      <path d="M6 19 Q16 8 26 19" fill="none" stroke="#9e9584" stroke-width="1.6"/>
      <path d="M6 26 Q16 23 26 26" fill="none" stroke="#5b9ab0" stroke-width="1.6" stroke-linecap="round"/>
    `,
    decor_lamp: `
      <rect x="13" y="22" width="6" height="4.5" rx="1" fill="#b8b2a4" stroke="${INK}" stroke-width="1.3"/>
      <rect x="11.5" y="13.5" width="9" height="8.5" rx="1" fill="#e8d6a0" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="16" cy="17.8" r="2.2" fill="#f5b841"/>
      <path d="M8 14 L16 8 L24 14 Z" fill="#9c9689" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    `,
    decor_flag: `
      <line x1="9" y1="6" x2="9" y2="27" stroke="#7d5838" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="9" y1="9" x2="23" y2="9" stroke="#7d5838" stroke-width="1.8" stroke-linecap="round"/>
      <path d="M12 9 H21 V22 L16.5 19.5 L12 22 Z" fill="#d9c69e" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="16.5" cy="14.5" r="2.2" fill="#b84436"/>
    `,
    decor_flower: `
      <circle cx="12" cy="15" r="4.2" fill="#d49ad9" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="20" cy="15" r="4.2" fill="#c384cc" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="16" cy="11.5" r="4.2" fill="#e3b2e8" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="16" cy="16.5" r="2.4" fill="#f0c859"/>
      <path d="M16 19 V27 M16 24 Q10 23 10 19 M16 24 Q22 23 22 19" fill="none" stroke="#5b8c52" stroke-width="1.7" stroke-linecap="round"/>
    `,
    decor_gate: `
      <rect x="5" y="9" width="22" height="17" rx="1.5" fill="#f3ede0" stroke="${INK}" stroke-width="1.5"/>
      <path d="M4 9 L16 5 L28 9 Z" fill="#57686d" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="16" cy="19" r="6" fill="#a8c9b0" stroke="${INK}" stroke-width="1.4"/>
      <rect x="10" y="24" width="12" height="2" fill="#f3ede0"/>
    `,

    // --- 14 REAL SEASONAL CROPS ---
    bokchoy: `
      <path d="M12 26 Q11 19 8 13 Q13 9 16 14 Q19 9 24 13 Q21 19 20 26 Z" fill="#6ea85c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M13 26 Q14 19 16 15 Q18 19 19 26 Z" fill="#eef2e3" stroke="${INK}" stroke-width="1.2"/>
    `,
    strawberry: `
      <path d="M16 27 C9 23 8 14 12 11 C15 9 17 9 20 11 C24 14 23 23 16 27 Z" fill="#dc5a62" stroke="${INK}" stroke-width="1.4"/>
      <path d="M11 11 L16 7 L21 11 L18 12.5 L16 10.5 L14 12.5 Z" fill="#5d9655" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="14" cy="16" r="0.9" fill="#f9e6b3"/><circle cx="18.5" cy="17.5" r="0.9" fill="#f9e6b3"/><circle cx="15.5" cy="21" r="0.9" fill="#f9e6b3"/>
    `,
    greenplum: `
      <circle cx="15" cy="18" r="7.5" fill="#92bd62" stroke="${INK}" stroke-width="1.4"/>
      <path d="M15 10.5 Q18 6 23 7.5 Q21 12 15 10.5 Z" fill="#639652" stroke="${INK}" stroke-width="1.3"/>
      <path d="M15 11.5 Q12 16 15 24" fill="none" stroke="#6f9645" stroke-width="1.2"/>
    `,
    spring_glutinous: `
      <path d="M14 26 Q14 15 22 8" fill="none" stroke="#b58f43" stroke-width="1.6" stroke-linecap="round"/>
      <ellipse cx="19" cy="10" rx="2.5" ry="1.5" transform="rotate(-35 19 10)" fill="#e6c873" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="16.5" cy="13.5" rx="2.5" ry="1.5" transform="rotate(-35 16.5 13.5)" fill="#e6c873" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="14.8" cy="17.5" rx="2.5" ry="1.5" transform="rotate(-35 14.8 17.5)" fill="#e6c873" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="19.5" cy="15" rx="2.4" ry="1.4" transform="rotate(25 19.5 15)" fill="#dfc067" stroke="${INK}" stroke-width="1"/>
      <path d="M13 26 Q9 20 8 15" fill="none" stroke="#759e58" stroke-width="1.5" stroke-linecap="round"/>
    `,
    tomato: `
      <circle cx="16" cy="18" r="8" fill="#d95342" stroke="${INK}" stroke-width="1.4"/>
      <path d="M11 11 L16 8 L21 11 L17.5 12.5 L16 10.5 L14.5 12.5 Z" fill="#588f4e" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M12 16 A4 4 0 0 1 15 13.5" fill="none" stroke="#f5a79a" stroke-width="1.4" stroke-linecap="round"/>
    `,
    watermelon: `
      <circle cx="16" cy="17" r="9" fill="#559457" stroke="${INK}" stroke-width="1.5"/>
      <path d="M12 8.8 Q10 17 12 25.2 M16 8 V26 M20 8.8 Q22 17 20 25.2" fill="none" stroke="#2f5e35" stroke-width="1.5"/>
      <path d="M16 8 Q18 5 20 6" fill="none" stroke="#6a8f4c" stroke-width="1.5" stroke-linecap="round"/>
    `,
    lotusroot: `
      <ellipse cx="16" cy="16" rx="9" ry="7.2" fill="#e6c4b0" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="16" cy="16" r="1.4" fill="#a87c65"/>
      <circle cx="12" cy="13.5" r="1.3" fill="#a87c65"/><circle cx="20" cy="13.5" r="1.3" fill="#a87c65"/>
      <circle cx="12" cy="18.5" r="1.3" fill="#a87c65"/><circle cx="20" cy="18.5" r="1.3" fill="#a87c65"/>
      <circle cx="16" cy="11.5" r="1.2" fill="#a87c65"/><circle cx="16" cy="20.5" r="1.2" fill="#a87c65"/>
    `,
    grape: `
      <path d="M16 6 V11 M16 8 Q21 7 22 10" fill="none" stroke="#5b874b" stroke-width="1.5" stroke-linecap="round"/>
      <circle cx="13" cy="13.5" r="3" fill="#825699" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="19" cy="13.5" r="3" fill="#825699" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="11" cy="18" r="3" fill="#73478a" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="16" cy="18" r="3" fill="#8e62a6" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="21" cy="18" r="3" fill="#73478a" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="13.5" cy="22.5" r="2.8" fill="#73478a" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="18.5" cy="22.5" r="2.8" fill="#73478a" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="16" cy="25.5" r="2.5" fill="#825699" stroke="${INK}" stroke-width="1.2"/>
    `,
    sorghum: `
      <path d="M16 27 V14" stroke="#7c8f52" stroke-width="1.8" stroke-linecap="round"/>
      <ellipse cx="16" cy="12" rx="4.5" ry="6.5" fill="#b5493a" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="14.5" cy="10" r="1.1" fill="#d9725f"/><circle cx="17.5" cy="12" r="1.1" fill="#d9725f"/><circle cx="15" cy="14.5" r="1.1" fill="#d9725f"/>
      <path d="M16 23 Q10 21 9 17" fill="none" stroke="#7c8f52" stroke-width="1.5" stroke-linecap="round"/>
    `,
    osmanthus: `
      <path d="M16 25 V14" stroke="#638750" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="11" cy="20" rx="4" ry="2" transform="rotate(-25 11 20)" fill="#659453" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="16" cy="10" r="3" fill="#ebb53b" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="11.5" cy="13.5" r="2.7" fill="#e5a62b" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="20.5" cy="13.5" r="2.7" fill="#f0c24d" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="16" cy="15.5" r="2.5" fill="#e5a62b" stroke="${INK}" stroke-width="1.2"/>
    `,
    apple: `
      <path d="M16 11 C11 9 7.5 13 8 18.5 C8.5 23.5 12.5 26 16 24.5 C19.5 26 23.5 23.5 24 18.5 C24.5 13 21 9 16 11 Z" fill="#cc4a42" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 11 Q16 7 18.5 6" fill="none" stroke="#6b482e" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M17.5 8 Q22 6.5 22 10 Q18.5 10.5 17.5 8 Z" fill="#639652" stroke="${INK}" stroke-width="1.1"/>
    `,
    wheat: `
      <path d="M16 27 V7" stroke="#b89342" stroke-width="1.5" stroke-linecap="round"/>
      <ellipse cx="13" cy="10" rx="2.4" ry="1.4" transform="rotate(35 13 10)" fill="#dfc06b" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="19" cy="10" rx="2.4" ry="1.4" transform="rotate(-35 19 10)" fill="#dfc06b" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="13" cy="14.5" rx="2.4" ry="1.4" transform="rotate(35 13 14.5)" fill="#dfc06b" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="19" cy="14.5" rx="2.4" ry="1.4" transform="rotate(-35 19 14.5)" fill="#dfc06b" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="13" cy="19" rx="2.4" ry="1.4" transform="rotate(35 13 19)" fill="#dfc06b" stroke="${INK}" stroke-width="1"/>
      <ellipse cx="19" cy="19" rx="2.4" ry="1.4" transform="rotate(-35 19 19)" fill="#dfc06b" stroke="${INK}" stroke-width="1"/>
    `,
    radish: `
      <path d="M11 12 Q11 24 16 27 Q21 24 21 12 Z" fill="#f3efe4" stroke="${INK}" stroke-width="1.4"/>
      <path d="M11 12 Q16 14 21 12" fill="#b7d4a6" stroke="${INK}" stroke-width="1.1"/>
      <path d="M16 11 Q11 6 12 5 M16 11 V5 M16 11 Q21 6 20 5" fill="none" stroke="#5b9150" stroke-width="1.8" stroke-linecap="round"/>
    `,
    tangerine: `
      <ellipse cx="16" cy="18" rx="8.5" ry="7.4" fill="#e58632" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 10.6 Q19 6.5 23 8 Q20.5 11.5 16 10.6 Z" fill="#5c9150" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="13" cy="16" r="0.8" fill="#f7c88d"/><circle cx="19" cy="18.5" r="0.8" fill="#f7c88d"/>
    `,
    bamboo_shoot: `
      <path d="M16 5 L23 26 H9 Z" fill="#c79e65" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M12.5 16 L20.5 13 M11 21 L22 18 M13 11 L19 9.5" stroke="#7a5832" stroke-width="1.3"/>
      <path d="M16 5 L18 10 L14 10 Z" fill="#89ad62"/>
    `,
    corn: `
      <ellipse cx="16" cy="15.5" rx="5.5" ry="9.5" fill="#ebc246" stroke="${INK}" stroke-width="1.4"/>
      <path d="M12 12 H20 M11.5 16 H20.5 M12.5 20 H19.5 M16 7 V24" stroke="#c99524" stroke-width="1"/>
      <path d="M10 18 Q8 25 16 27 Q12 22 10 18 Z" fill="#689e56" stroke="${INK}" stroke-width="1.2"/>
      <path d="M22 18 Q24 25 16 27 Q20 22 22 18 Z" fill="#588c48" stroke="${INK}" stroke-width="1.2"/>
    `,
    cucumber: `
      <path d="M10 24 Q13 13 22 7 Q25 9 23 13 Q18 22 13 26 Q10 26 10 24 Z" fill="#5c9954" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="15" cy="18" r="0.9" fill="#3b6e35"/><circle cx="19" cy="13" r="0.9" fill="#3b6e35"/><circle cx="14" cy="22" r="0.9" fill="#3b6e35"/>
      <circle cx="22.5" cy="7.5" r="1.8" fill="#ecc44d"/>
    `,
    sweet_potato: `
      <path d="M7 20 C7 13 14 9 22 11 C26 12 26 19 20 22 C14 25 7 24 7 20 Z" fill="#b85a56" stroke="${INK}" stroke-width="1.4"/>
      <path d="M13 15 Q17 14 21 15.5" fill="none" stroke="#d98982" stroke-width="1.3" stroke-linecap="round"/>
      <circle cx="11" cy="18.5" r="0.8" fill="#823836"/><circle cx="18" cy="19.5" r="0.8" fill="#823836"/>
    `,
    spinach: `
      <path d="M16 26 V15" stroke="#c45c54" stroke-width="2" stroke-linecap="round"/>
      <path d="M16 19 Q7 18 8 10 Q14 9 16 19 Z" fill="#4f8c52" stroke="${INK}" stroke-width="1.3"/>
      <path d="M16 19 Q25 18 24 10 Q18 9 16 19 Z" fill="#467d49" stroke="${INK}" stroke-width="1.3"/>
      <path d="M16 16 Q12 6 16 5 Q20 6 16 16 Z" fill="#5ca15c" stroke="${INK}" stroke-width="1.3"/>
    `,
    garlic: `
      <path d="M16 6 L17.5 11 C22 12 24.5 16.5 23.5 21.5 C22.5 25 19.5 26 16 25.5 C12.5 26 9.5 25 8.5 21.5 C7.5 16.5 10 12 14.5 11 Z" fill="#f2ece0" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M16 11 Q13 18 14 25 M16 11 Q19 18 18 25" fill="none" stroke="#c7b2bf" stroke-width="1.3"/>
    `,
    peach: `
      <path d="M16 26 C9 23 7 15 11 11 C13.5 8.5 15.5 9.5 16 11 C16.5 9.5 18.5 8.5 21 11 C25 15 23 23 16 26 Z" fill="#f2a4a8" stroke="${INK}" stroke-width="1.4"/>
      <path d="M16 11 Q13 17 16 25" fill="none" stroke="#d4727c" stroke-width="1.2"/>
      <path d="M16 10 Q21 5 24 8 Q20 11 16 10 Z" fill="#639652" stroke="${INK}" stroke-width="1.2"/>
    `,
    bayberry: `
      <circle cx="16" cy="17.5" r="8" fill="#8f293b" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="13" cy="15" r="1.4" fill="#b84256"/><circle cx="18.5" cy="14.5" r="1.4" fill="#b84256"/>
      <circle cx="16" cy="19" r="1.5" fill="#b84256"/><circle cx="12.5" cy="20.5" r="1.3" fill="#6e1b2a"/>
      <circle cx="19.5" cy="19.5" r="1.3" fill="#6e1b2a"/>
      <path d="M16 9.5 Q20 6 22 8" fill="none" stroke="#5c8a4c" stroke-width="1.6" stroke-linecap="round"/>
    `,
    mulberry: `
      <path d="M16 6 V10" stroke="#5b874b" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="16" cy="12" r="2.7" fill="#4e2e5c" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="13.5" cy="15.5" r="2.7" fill="#5e396e" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="18.5" cy="15.5" r="2.7" fill="#4e2e5c" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="13.5" cy="19.5" r="2.6" fill="#41244d" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="18.5" cy="19.5" r="2.6" fill="#5e396e" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="16" cy="23.5" r="2.6" fill="#4e2e5c" stroke="${INK}" stroke-width="1.1"/>
    `,
    pomegranate: `
      <path d="M13 8 L14.5 11 L16 8 L17.5 11 L19 8 L19.5 12 H12.5 Z" fill="#c7433c" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="16" cy="18.5" r="8" fill="#cf4a40" stroke="${INK}" stroke-width="1.4"/>
      <path d="M11.5 16 A5 5 0 0 1 15 13" fill="none" stroke="#f29b91" stroke-width="1.4" stroke-linecap="round"/>
    `,

    // --- 6 AQUACULTURE SPECIES ---
    crucian: `
      <path d="M6 16 Q13 9 22 16 Q13 23 6 16 Z" fill="#a8bbc2" stroke="${INK}" stroke-width="1.4"/>
      <path d="M22 16 L27 11.5 L26 20.5 Z" fill="#8ea4ad" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="10.5" cy="15.2" r="1.2" fill="${INK}"/>
      <path d="M14 13 Q16 16 14 19" fill="none" stroke="#6f848c" stroke-width="1.2"/>
    `,
    grasscarp: `
      <path d="M5 16 Q13 10.5 23 16 Q13 21.5 5 16 Z" fill="#779e88" stroke="${INK}" stroke-width="1.4"/>
      <path d="M23 16 L28 12 L27 20 Z" fill="#5f8570" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="9.5" cy="15.2" r="1.2" fill="${INK}"/>
      <path d="M13 13.5 L18 13.5" stroke="#4d6e5b" stroke-width="1.2"/>
    `,
    crayfish: `
      <ellipse cx="16" cy="17" rx="4.5" ry="6.5" fill="#c94f3a" stroke="${INK}" stroke-width="1.4"/>
      <path d="M12 13 Q7 10 8 6 M20 13 Q25 10 24 6" fill="none" stroke="#c94f3a" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M13 23 L11 27 H21 L19 23" fill="#b3402d" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>
      <circle cx="14.5" cy="12" r="1" fill="${INK}"/><circle cx="17.5" cy="12" r="1" fill="${INK}"/>
    `,
    mandarin: `
      <path d="M5 17 Q12 8.5 22 16 Q13 24 5 17 Z" fill="#c7ab62" stroke="${INK}" stroke-width="1.4"/>
      <path d="M22 16 L27 11.5 L26.5 20.5 Z" fill="#b0944c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="13" cy="15" r="1.5" fill="#7c632b"/><circle cx="17" cy="17" r="1.4" fill="#7c632b"/><circle cx="10" cy="16" r="1.1" fill="${INK}"/>
    `,
    crab: `
      <ellipse cx="16" cy="18" rx="7.5" ry="5.5" fill="#c76e38" stroke="${INK}" stroke-width="1.4"/>
      <path d="M10 14 Q7 10 10 8 M22 14 Q25 10 22 8" fill="none" stroke="#c76e38" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M9 19 L5 22 M9.5 21.5 L6 25 M23 19 L27 22 M22.5 21.5 L26 25" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>
      <circle cx="13.5" cy="15.5" r="1.1" fill="${INK}"/><circle cx="18.5" cy="15.5" r="1.1" fill="${INK}"/>
    `,
    koi: `
      <path d="M6 16 Q13 9 22 16 Q13 23 6 16 Z" fill="#f7f2e6" stroke="${INK}" stroke-width="1.4"/>
      <ellipse cx="13" cy="15" rx="3.4" ry="2.4" fill="#de5a3c"/>
      <ellipse cx="18.5" cy="16.5" rx="2.2" ry="1.8" fill="#de5a3c"/>
      <path d="M22 16 L27.5 11 L26.5 21 Z" fill="#de5a3c" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <circle cx="9.8" cy="15.4" r="1.1" fill="${INK}"/>
    `,
    blackcarp: `
      <path d="M4.5 16 Q13 10 23.5 16 Q13 22 4.5 16 Z" fill="#526269" stroke="${INK}" stroke-width="1.4"/>
      <path d="M23.5 16 L28.5 11.5 L27.5 20.5 Z" fill="#3e4b52" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="9" cy="15.2" r="1.2" fill="#e8e2d2"/>
      <path d="M13 14 Q15 16 13 18" fill="none" stroke="#85969e" stroke-width="1.2"/>
    `,
    silvercarp: `
      <path d="M5 16 Q11 8 22 15.5 Q12 24 5 16 Z" fill="#cfd6d9" stroke="${INK}" stroke-width="1.4"/>
      <path d="M22 15.5 L27.5 11.5 L26.5 20 Z" fill="#aeb8bd" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <circle cx="9.5" cy="16.5" r="1.3" fill="${INK}"/>
      <path d="M13 12.5 Q15.5 16 13 19.5" fill="none" stroke="#8c989e" stroke-width="1.2"/>
    `,
    bass: `
      <path d="M5 16.5 Q13 9 22.5 15.5 Q13 22.5 5 16.5 Z" fill="#89a189" stroke="${INK}" stroke-width="1.4"/>
      <path d="M22.5 15.5 L27.5 11.5 L27 20 Z" fill="#6d856d" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <path d="M11 15.5 H20" stroke="#485e48" stroke-width="1.5" stroke-dasharray="2.5,2"/>
      <circle cx="9.2" cy="15.5" r="1.2" fill="${INK}"/>
    `,
    river_shrimp: `
      <path d="M9 21 Q7 13 15 11 Q22 10 24 16 Q21 15 17 17 Q13 19 13 23 Z" fill="#9cc4b8" stroke="${INK}" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M23 13 Q27 9 28 7 M23 15 Q27 14 29 14" fill="none" stroke="#6c9488" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="21.5" cy="13.5" r="1.1" fill="${INK}"/>
    `,
    loach: `
      <path d="M5 18 Q11 12 17 16 Q22 19 27 14" fill="none" stroke="#8c7a56" stroke-width="5.2" stroke-linecap="round"/>
      <path d="M5 18 Q11 12 17 16 Q22 19 27 14" fill="none" stroke="${INK}" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/>
      <circle cx="7.5" cy="16.5" r="1" fill="${INK}"/>
      <path d="M4.5 18.5 L2.5 20 M5 19.5 L4 21.5" stroke="${INK}" stroke-width="1.1" stroke-linecap="round"/>
    `,
    softshell: `
      <ellipse cx="16" cy="17" rx="8.5" ry="6.8" fill="#6b7a5e" stroke="${INK}" stroke-width="1.4"/>
      <ellipse cx="16" cy="17" rx="5.5" ry="4.2" fill="#7c8c6c" stroke="#4e5c44" stroke-width="1"/>
      <path d="M16 10.2 L16 6.5" stroke="#6b7a5e" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="16" cy="6.2" r="2.2" fill="#6b7a5e" stroke="${INK}" stroke-width="1.1"/>
      <path d="M9 13 L6 11 M23 13 L26 11 M9 21 L6 23 M23 21 L26 23" stroke="#5d6b52" stroke-width="2.2" stroke-linecap="round"/>
    `,

    // --- 7 WINES ---
    rice_wine: `
      <path d="M8 14 H24 Q23 23 16 24 Q9 23 8 14 Z" fill="#f2ead6" stroke="${INK}" stroke-width="1.5"/>
      <ellipse cx="16" cy="14" rx="8" ry="2.3" fill="#fffdf6" stroke="${INK}" stroke-width="1.3"/>
      <rect x="13" y="24" width="6" height="2.2" fill="#d9ceb4" stroke="${INK}" stroke-width="1.2"/>
    `,
    yellow_wine: `
      <ellipse cx="16" cy="19" rx="8" ry="8.2" fill="#b5693c" stroke="${INK}" stroke-width="1.5"/>
      <rect x="12" y="8" width="8" height="3.8" rx="1.2" fill="#b84238" stroke="${INK}" stroke-width="1.3"/>
      <rect x="12.5" y="15.5" width="7" height="6.5" fill="#f5e7c2" stroke="${INK}" stroke-width="1.1"/>
      <path d="M14.5 17.5 H17.5 M16 17.5 V20.5" stroke="#8a3b2a" stroke-width="1.2"/>
    `,
    grape_wine: `
      <path d="M13.5 6 H18.5 V11 L21 15 V26 H11 V15 L13.5 11 Z" fill="#6b3242" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="12.5" y="16.5" width="7" height="5.5" fill="#f5ebd6" stroke="${INK}" stroke-width="1"/>
    `,
    baijiu: `
      <path d="M13 6 H19 V10 L22 14 V25.5 H10 V14 L13 10 Z" fill="#eef1f0" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="13" y="6" width="6" height="2.8" fill="#b54336" stroke="${INK}" stroke-width="1.2"/>
      <path d="M12 18 Q16 15.5 20 18 M12 21.5 Q16 19.5 20 21.5" fill="none" stroke="#4c6e91" stroke-width="1.4"/>
    `,
    plum_wine: `
      <rect x="9.5" y="10.5" width="13" height="15.5" rx="3" fill="#d4b054" stroke="${INK}" stroke-width="1.5"/>
      <rect x="11.5" y="7.5" width="9" height="3" rx="1" fill="#8f6b47" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="14.5" cy="21" r="2.6" fill="#7ea852" stroke="${INK}" stroke-width="1"/>
      <circle cx="18.5" cy="19.5" r="2.3" fill="#7ea852" stroke="${INK}" stroke-width="1"/>
    `,
    osmanthus_wine: `
      <path d="M13 7 H19 V11 L22 16 A6.5 6.5 0 0 1 16 26 A6.5 6.5 0 0 1 10 16 L13 11 Z" fill="#e6ba53" stroke="${INK}" stroke-width="1.5"/>
      <circle cx="15" cy="19" r="1.4" fill="#fff7d6"/><circle cx="18" cy="17.5" r="1.2" fill="#fff7d6"/>
    `,
    strawberry_wine: `
      <path d="M13 7 H19 V11 L22 16 A6.5 6.5 0 0 1 16 26 A6.5 6.5 0 0 1 10 16 L13 11 Z" fill="#e38690" stroke="${INK}" stroke-width="1.5"/>
      <rect x="13" y="7" width="6" height="2.6" fill="#9c6f4b" stroke="${INK}" stroke-width="1.2"/>
    `,
    bayberry_wine: `
      <rect x="9.5" y="10.5" width="13" height="15.5" rx="3" fill="#9c3547" stroke="${INK}" stroke-width="1.5"/>
      <rect x="11.5" y="7.5" width="9" height="3" rx="1" fill="#7c563a" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="14" cy="20.5" r="2.5" fill="#6b1d2c"/><circle cx="18.5" cy="19" r="2.3" fill="#6b1d2c"/>
    `,
    mulberry_wine: `
      <path d="M13.5 6 H18.5 V11 L21 15 V26 H11 V15 L13.5 11 Z" fill="#523163" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="12.5" y="16.5" width="7" height="5.5" fill="#eee5f2" stroke="${INK}" stroke-width="1"/>
    `,
    peach_wine: `
      <path d="M13 7 H19 V11 L22 16 A6.5 6.5 0 0 1 16 26 A6.5 6.5 0 0 1 10 16 L13 11 Z" fill="#f2b2b0" stroke="${INK}" stroke-width="1.5"/>
      <rect x="13" y="7" width="6" height="2.6" fill="#a87952" stroke="${INK}" stroke-width="1.2"/>
      <circle cx="16" cy="19" r="2.2" fill="#fae2dc"/>
    `,
    pomegranate_wine: `
      <path d="M13.5 6 H18.5 V11 L21 15 V26 H11 V15 L13.5 11 Z" fill="#b33838" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <rect x="12.5" y="16.5" width="7" height="5.5" fill="#f7e9d7" stroke="${INK}" stroke-width="1"/>
      <circle cx="16" cy="19.2" r="1.5" fill="#b33838"/>
    `,
    sweet_potato_liquor: `
      <ellipse cx="16" cy="19" rx="7.5" ry="7.8" fill="#c79e6b" stroke="${INK}" stroke-width="1.5"/>
      <rect x="12.5" y="8" width="7" height="4" rx="1.2" fill="#8f5b3a" stroke="${INK}" stroke-width="1.3"/>
      <rect x="12.5" y="16" width="7" height="5.5" fill="#f7efe0" stroke="${INK}" stroke-width="1"/>
    `,
    wuliang_baijiu: `
      <path d="M13 5.5 H19 V9.5 L22.5 14 V26 H9.5 V14 L13 9.5 Z" fill="#f6f2e8" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <rect x="13" y="5.5" width="6" height="3" fill="#c94436" stroke="${INK}" stroke-width="1.2"/>
      <rect x="12" y="14.5" width="8" height="8" rx="1" fill="#e6be5c" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="16" cy="18.5" r="2" fill="#b33b2e"/>
    `,
    daughter_red: `
      <ellipse cx="16" cy="19" rx="8.2" ry="8.2" fill="#9c4c2f" stroke="${INK}" stroke-width="1.5"/>
      <rect x="12" y="7.5" width="8" height="4" rx="1.2" fill="#c43b31" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="16" cy="19" r="3.8" fill="#e8c264" stroke="${INK}" stroke-width="1.1"/>
      <circle cx="16" cy="19" r="1.5" fill="#b8382c"/>
    `,

    // --- 6 SUPPLIES ---
    xiaoqu: `
      <circle cx="13" cy="18" r="5" fill="#e8dfc8" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="19.5" cy="16" r="4.5" fill="#f2ebd9" stroke="${INK}" stroke-width="1.4"/>
      <circle cx="16" cy="21" r="4.2" fill="#dfd4b8" stroke="${INK}" stroke-width="1.4"/>
    `,
    maiqu: `
      <rect x="7" y="11" width="18" height="12" rx="2" fill="#d9be82" stroke="${INK}" stroke-width="1.5"/>
      <line x1="7" y1="15" x2="25" y2="15" stroke="#b89b5e" stroke-width="1.2"/>
      <circle cx="12" cy="19" r="1" fill="#9c8044"/><circle cx="19" cy="18" r="1" fill="#9c8044"/>
    `,
    daqu: `
      <path d="M7 13 L12 9 H24 L25 13 V22 H7 Z" fill="#c7a265" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <line x1="7" y1="13" x2="25" y2="13" stroke="${INK}" stroke-width="1.2"/>
    `,
    rocksugar: `
      <polygon points="10,23 8,16 14,12 19,17 16,24" fill="#f0d58c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
      <polygon points="17,24 18,16 23,13 25,20 21,25" fill="#e6c36c" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>
    `,
    base_liquor: `
      <path d="M12.5 7 H19.5 V11 L22 15 V25 H10 V15 L12.5 11 Z" fill="#e4e8e6" stroke="${INK}" stroke-width="1.5"/>
      <rect x="12.5" y="16" width="7" height="5" fill="#d4ccb8" stroke="${INK}" stroke-width="1"/>
    `,
    fish_feed: `
      <path d="M9 11 H23 L25 25 H7 Z" fill="#d9c6a0" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="M11 11 L13 7 H19 L21 11" fill="#c4ad84" stroke="${INK}" stroke-width="1.3"/>
      <circle cx="14" cy="18" r="1.2" fill="#7a5e3c"/><circle cx="18" cy="19" r="1.2" fill="#7a5e3c"/><circle cx="16" cy="21.5" r="1.2" fill="#7a5e3c"/>
    `
  };

  function icon(id, size, cls) {
    const s = size || 20;
    const inner = SVG_PATHS[id] || SVG_PATHS.ui_seal;
    const extraClass = cls ? ' ' + cls : '';
    return `<svg class="cy-icon${extraClass}" viewBox="0 0 32 32" width="${s}" height="${s}" aria-hidden="true">${inner}</svg>`;
  }

  // Raw inner SVG content for embedding inside the main <svg> farm scene at (x, y)
  function embed(id, x, y, size) {
    const s = size || 28;
    const scale = (s / 32).toFixed(3);
    const ox = (x - s / 2).toFixed(1);
    const oy = (y - s / 2).toFixed(1);
    const inner = SVG_PATHS[id] || '';
    return `<g transform="translate(${ox},${oy}) scale(${scale})">${inner}</g>`;
  }

  CY.ICONS = {
    icon,
    embed,
    SVG_PATHS
  };
})(window);
