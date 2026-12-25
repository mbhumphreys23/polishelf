// ----- settings: app colors -----
const THEMES = [
  ['lilac', 'Lilac', 'The original', null],
  ['blush', 'Blush', 'Soft pink and berry', { bg: '#fff1f5', ink: '#3a1228', acc: '#d6246e', card: '#ffffff' }],
  ['mint', 'Mint', 'Fresh green and coral', { bg: '#eefaf5', ink: '#123a33', acc: '#e5533d', card: '#ffffff' }],
  ['butter', 'Butter', 'Warm yellow and plum', { bg: '#fff8e1', ink: '#3b2141', acc: '#a03bb5', card: '#fffdf6' }],
  ['sky', 'Sky', 'Cool blue and tangerine', { bg: '#eef4ff', ink: '#14244a', acc: '#ef6b1f', card: '#ffffff' }],
  ['midnight', 'Midnight', 'Deep navy and hot pink', { bg: '#141433', ink: '#eeeaff', acc: '#ff5ca8', card: '#20214a' }],
  ['noir', 'Cherry noir', 'Black and cherry red', { bg: '#120d10', ink: '#f6eef2', acc: '#ff3b5c', card: '#1f181c' }],
];
const FUN = [
  {
    k: 'girly90s',
    n: '90s Girly Pop',
    d: 'Bubblegum, glitter gel pens, hearts and butterfly clips',
    c: { bg: '#ffd3ec', ink: '#4b0f6b', acc: '#ff2fa0', card: '#ffffff' },
    fh: 'Bubblegum Sans',
    fb: 'Varela Round',
    w: 'Varela+Round',
    lil: '#b7f0ff',
    pop: '#c6ff4a',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'110'%20height%3D'110'%20viewBox%3D'0%200%20110%20110'%3E%3Cpath%20transform%3D'translate(22%2020)%20rotate(-12)%20scale(1.1)'%20d%3D'M0%203C-2-1-8%200-8%205c0%204%205%207%208%2010%203-3%208-6%208-10%200-5-6-6-8-2z'%20fill%3D'%23ff9fd3'%2F%3E%3Cpath%20transform%3D'translate(80%2030)%20rotate(10)%20scale(0.9)'%20d%3D'M0-10%202.9-4%209.5-3.1%204.7%201.5%205.9%208.1%200%205%20-5.9%208.1-4.7%201.5-9.5-3.1-2.9-4z'%20fill%3D'%23b98bff'%2F%3E%3Cpath%20transform%3D'translate(70%2082)%20rotate(14)%20scale(0.8)'%20d%3D'M0%203C-2-1-8%200-8%205c0%204%205%207%208%2010%203-3%208-6%208-10%200-5-6-6-8-2z'%20fill%3D'%23b7f0ff'%2F%3E%3Cpath%20transform%3D'translate(20%2082)%20rotate(0)%20scale(0.6)'%20d%3D'M0-10%202.9-4%209.5-3.1%204.7%201.5%205.9%208.1%200%205%20-5.9%208.1-4.7%201.5-9.5-3.1-2.9-4z'%20fill%3D'%23ffffff'%2F%3E%3Cpath%20transform%3D'translate(52%2055)%20scale(0.5)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23c6ff4a'%2F%3E%3C%2Fsvg%3E\")",
    x: '.chal{border:2.5px solid #ff2fa0;box-shadow:6px 6px 0 #b7f0ff}',
  },
  {
    k: 'y2k',
    n: 'Y2K',
    d: 'Chrome, iridescent shimmer, baby blue and cyber sparkle',
    c: { bg: '#e6ebff', ink: '#1b1f5e', acc: '#ff3fb4', card: '#f8f9ff' },
    fh: 'Audiowide',
    fb: 'Exo 2',
    w: 'Exo+2:wght@400;500;600;700;800',
    lil: '#8fd3ff',
    pop: '#d4ff3f',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'140'%20height%3D'140'%20viewBox%3D'0%200%20140%20140'%3E%3Cpath%20transform%3D'translate(30%2030)%20scale(1)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23ffffff'%2F%3E%3Cpath%20transform%3D'translate(100%2090)%20scale(0.6)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23c9b8ff'%2F%3E%3Cpath%20transform%3D'translate(110%2025)%20scale(0.4)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23ffffff'%2F%3E%3Cpath%20transform%3D'translate(40%20110)%20scale(0.5)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%239fe6ff'%2F%3E%3C%2Fsvg%3E\"),linear-gradient(160deg,#d9e6ff 0%,#f3dcff 35%,#d6fff4 65%,#e2e4ff 100%)",
    v: 0.2,
    x: '.chal{background:linear-gradient(160deg,rgba(255,255,255,.85),rgba(235,240,255,.55))!important;border:1.5px solid #fff;box-shadow:inset 0 1px 0 #fff,0 10px 30px rgba(80,90,200,.18)}',
  },
  {
    k: 'flower60s',
    n: 'Flower Child',
    d: '60s flower power: mustard, tangerine and groovy daisies',
    c: { bg: '#fbeac4', ink: '#4a2a12', acc: '#e35d1a', card: '#fff8e6' },
    fh: 'Shrikhand',
    fb: 'Josefin Sans',
    w: 'Josefin+Sans:wght@400;600;700',
    lil: '#f29bb5',
    pop: '#f2b705',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'150'%20height%3D'150'%20viewBox%3D'0%200%20150%20150'%3E%3Cg%20transform%3D'translate(30%2032)%20scale(1.15)'%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(0)'%20fill%3D'%23f6c25a'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(60)'%20fill%3D'%23f6c25a'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(120)'%20fill%3D'%23f6c25a'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(180)'%20fill%3D'%23f6c25a'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(240)'%20fill%3D'%23f6c25a'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(300)'%20fill%3D'%23f6c25a'%2F%3E%3Ccircle%20r%3D'5'%20fill%3D'%23e35d1a'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(110%2058)%20scale(0.85)'%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(0)'%20fill%3D'%23f6a3bb'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(60)'%20fill%3D'%23f6a3bb'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(120)'%20fill%3D'%23f6a3bb'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(180)'%20fill%3D'%23f6a3bb'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(240)'%20fill%3D'%23f6a3bb'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(300)'%20fill%3D'%23f6a3bb'%2F%3E%3Ccircle%20r%3D'5'%20fill%3D'%23fbeac4'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(64%20118)%20scale(1)'%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(0)'%20fill%3D'%23f3d18f'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(60)'%20fill%3D'%23f3d18f'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(120)'%20fill%3D'%23f3d18f'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(180)'%20fill%3D'%23f3d18f'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(240)'%20fill%3D'%23f3d18f'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(300)'%20fill%3D'%23f3d18f'%2F%3E%3Ccircle%20r%3D'5'%20fill%3D'%238a9a3c'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(138%20136)%20scale(0.6)'%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(0)'%20fill%3D'%23ef8a52'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(60)'%20fill%3D'%23ef8a52'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(120)'%20fill%3D'%23ef8a52'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(180)'%20fill%3D'%23ef8a52'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(240)'%20fill%3D'%23ef8a52'%2F%3E%3Cellipse%20rx%3D'5'%20ry%3D'9'%20cy%3D'-9'%20transform%3D'rotate(300)'%20fill%3D'%23ef8a52'%2F%3E%3Ccircle%20r%3D'5'%20fill%3D'%23fff2cc'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\")",
  },
  {
    k: 'mermaid',
    n: 'Mermaid Lagoon',
    d: 'Seafoam scales, pearl and a splash of violet',
    c: { bg: '#dcf5f0', ink: '#0d3b4c', acc: '#7a4dd8', card: '#f6fffd' },
    fh: 'Cherry Bomb One',
    fb: 'Nunito',
    w: 'Nunito:wght@400;600;700;800',
    lil: '#7fe0d2',
    pop: '#ffc8e6',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'40'%20height%3D'24'%20viewBox%3D'0%200%2040%2024'%3E%3Cpath%20d%3D'M0%2024a20%2020%200%200%201%2040%200M-20%2012a20%2020%200%200%201%2040%200M20%2012a20%2020%200%200%201%2040%200'%20fill%3D'none'%20stroke%3D'%23bfe9e2'%20stroke-width%3D'2'%2F%3E%3C%2Fsvg%3E\")",
  },
  {
    k: 'cottage',
    n: 'Cottagecore',
    d: 'Sage gingham, cream linen and dusty rose',
    c: { bg: '#f4f0e3', ink: '#3d4031', acc: '#c0607a', card: '#fffdf6' },
    fh: 'Fraunces',
    fb: 'Lora',
    w: 'Fraunces:opsz,wght@9..144,600;9..144,800&family=Lora:wght@400;500;600;700',
    lil: '#b9cfa9',
    pop: '#f2d38a',
    bgi: 'linear-gradient(90deg,rgba(150,180,135,.22) 50%,transparent 50%),linear-gradient(rgba(150,180,135,.22) 50%,transparent 50%)',
    bgs: '28px 28px,28px 28px',
  },
  {
    k: 'candy',
    n: 'Candy Shop',
    d: 'Peppermint stripes, bubblegum pink and mint',
    c: { bg: '#fff2f7', ink: '#5b1a3a', acc: '#ff3d7f', card: '#ffffff' },
    fh: 'Chewy',
    fb: 'Quicksand',
    w: 'Quicksand:wght@500;600;700',
    lil: '#9ff0d0',
    pop: '#ffe066',
    bgi: 'repeating-linear-gradient(-45deg,#ffd6e6 0 14px,#fff2f7 14px 28px,#c9f5e4 28px 34px,#fff2f7 34px 48px)',
  },
  {
    k: 'galaxy',
    n: 'Starry Night',
    d: 'Deep indigo sky, violet nebula and gold stars',
    c: { bg: '#120d33', ink: '#f0eaff', acc: '#c78bff', card: '#1f1850' },
    fh: 'Syne',
    fb: 'Space Grotesk',
    w: 'Syne:wght@700;800&family=Space+Grotesk:wght@400;500;600;700',
    lil: '#6f5bd6',
    pop: '#ffd45c',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'160'%20height%3D'160'%20viewBox%3D'0%200%20160%20160'%3E%3Ccircle%20cx%3D'20'%20cy%3D'30'%20r%3D'1.2'%20fill%3D'%23fff'%2F%3E%3Ccircle%20cx%3D'90'%20cy%3D'14'%20r%3D'.8'%20fill%3D'%23fff'%2F%3E%3Ccircle%20cx%3D'140'%20cy%3D'70'%20r%3D'1'%20fill%3D'%23ffe9a8'%2F%3E%3Ccircle%20cx%3D'60'%20cy%3D'100'%20r%3D'.7'%20fill%3D'%23fff'%2F%3E%3Ccircle%20cx%3D'120'%20cy%3D'140'%20r%3D'1.3'%20fill%3D'%23fff'%2F%3E%3Ccircle%20cx%3D'30'%20cy%3D'140'%20r%3D'.8'%20fill%3D'%23cdbfff'%2F%3E%3Cpath%20transform%3D'translate(70%2050)%20scale(0.55)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23ffd45c'%2F%3E%3Cpath%20transform%3D'translate(130%20110)%20scale(0.35)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23ffffff'%2F%3E%3C%2Fsvg%3E\"),radial-gradient(70vw 50vh at 90% 10%,rgba(160,90,255,.35),transparent 70%),radial-gradient(60vw 40vh at 0% 70%,rgba(40,170,220,.22),transparent 70%)",
    v: 0,
  },
  {
    k: 'deco',
    n: 'Art Deco',
    d: 'Black lacquer, champagne gold and emerald',
    c: { bg: '#0f1714', ink: '#f3e6c4', acc: '#d4af37', card: '#17231e' },
    fh: 'Limelight',
    fb: 'Jost',
    w: 'Jost:wght@400;500;600;700',
    lil: '#2f7d62',
    pop: '#d4af37',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'60'%20height%3D'30'%20viewBox%3D'0%200%2060%2030'%3E%3Cg%20fill%3D'none'%20stroke%3D'rgba(212%2C175%2C55%2C.18)'%20stroke-width%3D'1'%3E%3Ccircle%20cx%3D'30'%20cy%3D'30'%20r%3D'28'%2F%3E%3Ccircle%20cx%3D'30'%20cy%3D'30'%20r%3D'20'%2F%3E%3Ccircle%20cx%3D'30'%20cy%3D'30'%20r%3D'12'%2F%3E%3Ccircle%20cx%3D'0'%20cy%3D'0'%20r%3D'28'%2F%3E%3Ccircle%20cx%3D'0'%20cy%3D'0'%20r%3D'20'%2F%3E%3Ccircle%20cx%3D'0'%20cy%3D'0'%20r%3D'12'%2F%3E%3Ccircle%20cx%3D'60'%20cy%3D'0'%20r%3D'28'%2F%3E%3Ccircle%20cx%3D'60'%20cy%3D'0'%20r%3D'20'%2F%3E%3Ccircle%20cx%3D'60'%20cy%3D'0'%20r%3D'12'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\")",
    v: 0,
    x: '.chal{outline:1px solid rgba(212,175,55,.5);outline-offset:-6px}',
  },
  {
    k: 'diner',
    n: 'Sock Hop',
    d: '50s diner: cherry red, mint shakes and checkered floors',
    c: { bg: '#effaf5', ink: '#1c1c1c', acc: '#e5232f', card: '#ffffff' },
    fh: 'Pacifico',
    fb: 'Rubik',
    w: 'Rubik:wght@400;500;600;700',
    lil: '#9fe3cf',
    pop: '#ffd23f',
    bgi: 'conic-gradient(rgba(28,28,28,.07) 25%,transparent 0 50%,rgba(28,28,28,.07) 0 75%,transparent 0)',
    bgs: '36px 36px',
  },
  {
    k: 'disco',
    n: 'Disco Sunset',
    d: '70s glow: tangerine to magenta to violet',
    c: { bg: '#ffd9b8', ink: '#3a0d3f', acc: '#e8336b', card: '#fff5ee' },
    fh: 'Righteous',
    fb: 'DM Sans',
    w: 'DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700',
    lil: '#b48cff',
    pop: '#ffd166',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'120'%20height%3D'120'%20viewBox%3D'0%200%20120%20120'%3E%3Cpath%20transform%3D'translate(20%2024)%20scale(0.6)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23fff'%2F%3E%3Cpath%20transform%3D'translate(90%2080)%20scale(0.9)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23fff6d6'%2F%3E%3Cpath%20transform%3D'translate(70%2020)%20scale(0.35)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'%23fff'%2F%3E%3C%2Fsvg%3E\"),linear-gradient(180deg,#ffd38a 0%,#ffa59a 45%,#c99cff 100%)",
    v: 0.25,
  },
  {
    k: 'witch',
    n: 'Moon Witch',
    d: 'Plum midnight, crescent moons and potion green',
    c: { bg: '#1d1326', ink: '#efe3f7', acc: '#9be36b', card: '#2a1d37' },
    fh: 'Grenze Gotisch',
    fb: 'Spectral',
    w: 'Grenze+Gotisch:wght@600;800&family=Spectral:wght@400;500;600;700',
    lil: '#8a5cc2',
    pop: '#e9c46a',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'130'%20height%3D'130'%20viewBox%3D'0%200%20130%20130'%3E%3Cpath%20transform%3D'translate(30%2034)%20scale(1)'%20d%3D'M4-9a10%2010%200%201%200%205%2016A8%208%200%201%201%204-9z'%20fill%3D'rgba(233%2C196%2C106%2C.28)'%2F%3E%3Cpath%20transform%3D'translate(100%20100)%20scale(0.6)'%20d%3D'M4-9a10%2010%200%201%200%205%2016A8%208%200%201%201%204-9z'%20fill%3D'rgba(233%2C196%2C106%2C.2)'%2F%3E%3Cpath%20transform%3D'translate(95%2030)%20scale(0.45)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'rgba(255%2C255%2C255%2C.35)'%2F%3E%3Cpath%20transform%3D'translate(35%20105)%20scale(0.35)'%20d%3D'M0-10C1-3%203-1%2010%200%203%201%201%203%200%2010-1%203-3%201-10%200-3-1-1-3%200-10z'%20fill%3D'rgba(255%2C255%2C255%2C.3)'%2F%3E%3C%2Fsvg%3E\")",
    v: 0,
  },
  {
    k: 'kawaii',
    n: 'Strawberry Milk',
    d: 'Kawaii pink, polka dots and soft strawberry',
    c: { bg: '#ffe5ec', ink: '#6b2c3a', acc: '#ff5d85', card: '#fffafb' },
    fh: 'Mochiy Pop One',
    fb: 'M PLUS Rounded 1c',
    w: 'M+PLUS+Rounded+1c:wght@400;500;700;800',
    lil: '#ffd6e0',
    pop: '#ffe07a',
    bgi: 'radial-gradient(#ffffff 22%,transparent 24%),radial-gradient(#ffffff 22%,transparent 24%)',
    bgs: '40px 40px,40px 40px',
    bgp: '0 0,20px 20px',
  },
  {
    k: 'arcade',
    n: 'Neon Arcade',
    d: '80s synthwave: black glass, hot magenta and cyan glow',
    c: { bg: '#0b0716', ink: '#e8fbff', acc: '#ff2bd6', card: '#160d29' },
    fh: 'Bungee',
    fb: 'Chakra Petch',
    w: 'Chakra+Petch:wght@400;500;600;700',
    lil: '#00e5ff',
    pop: '#fff200',
    bgi: 'linear-gradient(rgba(255,43,214,.13) 1px,transparent 1px),linear-gradient(90deg,rgba(0,229,255,.1) 1px,transparent 1px)',
    bgs: '32px 32px,32px 32px',
    v: 0,
    x: '.chal{box-shadow:0 0 0 1px rgba(0,229,255,.5),0 0 22px rgba(255,43,214,.25)!important}',
  },
  {
    k: 'greenhouse',
    n: 'Greenhouse',
    d: 'Leafy greens, glass-house light and terracotta pots',
    c: { bg: '#ecf2e3', ink: '#1f3a2b', acc: '#d0663a', card: '#fbfdf7' },
    fh: 'DM Serif Display',
    fb: 'Work Sans',
    w: 'Work+Sans:wght@400;500;600;700',
    lil: '#a8c98f',
    pop: '#f2c14e',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'120'%20height%3D'120'%20viewBox%3D'0%200%20120%20120'%3E%3Cpath%20transform%3D'translate(24%2028)%20rotate(-30)%20scale(1.2)'%20d%3D'M0%2014C-9%206-9-6%200-14%209-6%209%206%200%2014zM0-12V14'%20fill%3D'%23d3e4c2'%20stroke%3D'rgba(255%2C255%2C255%2C.5)'%20stroke-width%3D'1'%2F%3E%3Cpath%20transform%3D'translate(92%2040)%20rotate(35)%20scale(0.9)'%20d%3D'M0%2014C-9%206-9-6%200-14%209-6%209%206%200%2014zM0-12V14'%20fill%3D'%23c6dbb3'%20stroke%3D'rgba(255%2C255%2C255%2C.5)'%20stroke-width%3D'1'%2F%3E%3Cpath%20transform%3D'translate(58%2096)%20rotate(-70)%20scale(1.1)'%20d%3D'M0%2014C-9%206-9-6%200-14%209-6%209%206%200%2014zM0-12V14'%20fill%3D'%23d9e8ca'%20stroke%3D'rgba(255%2C255%2C255%2C.5)'%20stroke-width%3D'1'%2F%3E%3Cpath%20transform%3D'translate(110%20110)%20rotate(10)%20scale(0.7)'%20d%3D'M0%2014C-9%206-9-6%200-14%209-6%209%206%200%2014zM0-12V14'%20fill%3D'%23cfe0bd'%20stroke%3D'rgba(255%2C255%2C255%2C.5)'%20stroke-width%3D'1'%2F%3E%3C%2Fsvg%3E\")",
  },
  {
    k: 'latte',
    n: 'Café Latte',
    d: 'Espresso, steamed milk and caramel drizzle',
    c: { bg: '#f2e7d9', ink: '#3b2417', acc: '#b5652b', card: '#fbf6ef' },
    fh: 'Young Serif',
    fb: 'Karla',
    w: 'Karla:wght@400;500;600;700;800',
    lil: '#d9b99b',
    pop: '#e8b04b',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'90'%20height%3D'90'%20viewBox%3D'0%200%2090%2090'%3E%3Cg%20fill%3D'%23e6d5c1'%3E%3Cellipse%20cx%3D'20'%20cy%3D'22'%20rx%3D'7'%20ry%3D'10'%20transform%3D'rotate(-25%2020%2022)'%2F%3E%3Cellipse%20cx%3D'68'%20cy%3D'64'%20rx%3D'6'%20ry%3D'9'%20transform%3D'rotate(30%2068%2064)'%2F%3E%3C%2Fg%3E%3Cg%20stroke%3D'%23f2e7d9'%20stroke-width%3D'1.5'%20fill%3D'none'%3E%3Cpath%20d%3D'M17%2014q6%208%200%2016'%20transform%3D'rotate(-25%2020%2022)'%2F%3E%3Cpath%20d%3D'M66%2057q5%207%200%2014'%20transform%3D'rotate(30%2068%2064)'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\")",
  },
  {
    k: 'desert',
    n: 'Desert Bloom',
    d: 'Terracotta, warm sand and cactus-flower pink',
    c: { bg: '#f8e4d0', ink: '#4a2316', acc: '#c8553d', card: '#fff7ef' },
    fh: 'Bricolage Grotesque',
    fb: 'Bricolage Grotesque',
    w: 'Bricolage+Grotesque:opsz,wght@12..96,400;12..96,600;12..96,800',
    lil: '#f2a7b6',
    pop: '#7aa37a',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'120'%20height%3D'70'%20viewBox%3D'0%200%20120%2070'%3E%3Cpath%20d%3D'M10%2070V40a20%2020%200%200%201%2040%200v30'%20fill%3D'none'%20stroke%3D'%23efcdb0'%20stroke-width%3D'3'%2F%3E%3Cpath%20d%3D'M70%2070V40a20%2020%200%200%201%2040%200v30'%20fill%3D'none'%20stroke%3D'%23f3c9c9'%20stroke-width%3D'3'%2F%3E%3Ccircle%20cx%3D'60'%20cy%3D'16'%20r%3D'6'%20fill%3D'%23f1d2a8'%2F%3E%3C%2Fsvg%3E\")",
  },
  {
    k: 'leopard',
    n: 'Leopard Glam',
    d: 'Wild leopard print, black lacquer and hot pink',
    c: { bg: '#f1d6ad', ink: '#1a0f0a', acc: '#ff1f8e', card: '#fff8ee' },
    fh: 'Abril Fatface',
    fb: 'Archivo',
    w: 'Archivo:wght@400;500;600;700;800',
    lil: '#e0b07a',
    pop: '#ff1f8e',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'140'%20height%3D'140'%20viewBox%3D'0%200%20140%20140'%3E%3Cg%20transform%3D'translate(22%2024)%20scale(1)'%3E%3Cellipse%20rx%3D'11'%20ry%3D'9'%20fill%3D'%23c98a44'%2F%3E%3Cpath%20d%3D'M-12-2q2-9%2010-9M4-11q9%201%209%208M13%204q-2%207-9%208M-4%2011q-8-1-9-7'%20fill%3D'none'%20stroke%3D'%232a160b'%20stroke-width%3D'4.5'%20stroke-linecap%3D'round'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(84%2016)%20scale(0.8)'%3E%3Cellipse%20rx%3D'11'%20ry%3D'9'%20fill%3D'%23c98a44'%2F%3E%3Cpath%20d%3D'M-12-2q2-9%2010-9M4-11q9%201%209%208M13%204q-2%207-9%208M-4%2011q-8-1-9-7'%20fill%3D'none'%20stroke%3D'%232a160b'%20stroke-width%3D'4.5'%20stroke-linecap%3D'round'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(54%2062)%20scale(1.1)'%3E%3Cellipse%20rx%3D'11'%20ry%3D'9'%20fill%3D'%23c98a44'%2F%3E%3Cpath%20d%3D'M-12-2q2-9%2010-9M4-11q9%201%209%208M13%204q-2%207-9%208M-4%2011q-8-1-9-7'%20fill%3D'none'%20stroke%3D'%232a160b'%20stroke-width%3D'4.5'%20stroke-linecap%3D'round'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(118%2070)%20scale(0.9)'%3E%3Cellipse%20rx%3D'11'%20ry%3D'9'%20fill%3D'%23c98a44'%2F%3E%3Cpath%20d%3D'M-12-2q2-9%2010-9M4-11q9%201%209%208M13%204q-2%207-9%208M-4%2011q-8-1-9-7'%20fill%3D'none'%20stroke%3D'%232a160b'%20stroke-width%3D'4.5'%20stroke-linecap%3D'round'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(20%20104)%20scale(0.9)'%3E%3Cellipse%20rx%3D'11'%20ry%3D'9'%20fill%3D'%23c98a44'%2F%3E%3Cpath%20d%3D'M-12-2q2-9%2010-9M4-11q9%201%209%208M13%204q-2%207-9%208M-4%2011q-8-1-9-7'%20fill%3D'none'%20stroke%3D'%232a160b'%20stroke-width%3D'4.5'%20stroke-linecap%3D'round'%2F%3E%3C%2Fg%3E%3Cg%20transform%3D'translate(88%20118)%20scale(1)'%3E%3Cellipse%20rx%3D'11'%20ry%3D'9'%20fill%3D'%23c98a44'%2F%3E%3Cpath%20d%3D'M-12-2q2-9%2010-9M4-11q9%201%209%208M13%204q-2%207-9%208M-4%2011q-8-1-9-7'%20fill%3D'none'%20stroke%3D'%232a160b'%20stroke-width%3D'4.5'%20stroke-linecap%3D'round'%2F%3E%3C%2Fg%3E%3Cg%20fill%3D'%232a160b'%3E%3Ccircle%20cx%3D'50'%20cy%3D'22'%20r%3D'3'%2F%3E%3Ccircle%20cx%3D'120'%20cy%3D'40'%20r%3D'2.5'%2F%3E%3Ccircle%20cx%3D'60'%20cy%3D'100'%20r%3D'2.6'%2F%3E%3Ccircle%20cx%3D'130'%20cy%3D'120'%20r%3D'3'%2F%3E%3Ccircle%20cx%3D'8'%20cy%3D'66'%20r%3D'2.4'%2F%3E%3C%2Fg%3E%3C%2Fsvg%3E\")",
    v: 0.62,
    x: '.chal{border:2px solid #1a0f0a;box-shadow:5px 5px 0 #ff1f8e}',
  },
  {
    k: 'sakura',
    n: 'Cherry Blossom',
    d: 'Spring petals, pale pink and soft sky blue',
    c: { bg: '#fff3f5', ink: '#4a2b3b', acc: '#e0457b', card: '#ffffff' },
    fh: 'Yeseva One',
    fb: 'Mulish',
    w: 'Mulish:wght@400;600;700;800',
    lil: '#c9e4ff',
    pop: '#ffd1dc',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns%3D'http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg'%20width%3D'130'%20height%3D'130'%20viewBox%3D'0%200%20130%20130'%3E%3Cpath%20transform%3D'translate(24%2026)%20rotate(20)%20scale(1.3)'%20d%3D'M0%208C-6%204-6-4-2-8L0-5%202-8C6-4%206%204%200%208z'%20fill%3D'%23ffc8d6'%2F%3E%3Cpath%20transform%3D'translate(96%2044)%20rotate(-40)%20scale(1)'%20d%3D'M0%208C-6%204-6-4-2-8L0-5%202-8C6-4%206%204%200%208z'%20fill%3D'%23ffd9e3'%2F%3E%3Cpath%20transform%3D'translate(56%20104)%20rotate(80)%20scale(1.2)'%20d%3D'M0%208C-6%204-6-4-2-8L0-5%202-8C6-4%206%204%200%208z'%20fill%3D'%23ffbfd0'%2F%3E%3Cpath%20transform%3D'translate(118%20118)%20rotate(10)%20scale(0.8)'%20d%3D'M0%208C-6%204-6-4-2-8L0-5%202-8C6-4%206%204%200%208z'%20fill%3D'%23ffe2ea'%2F%3E%3Cpath%20transform%3D'translate(70%2020)%20rotate(-10)%20scale(0.7)'%20d%3D'M0%208C-6%204-6-4-2-8L0-5%202-8C6-4%206%204%200%208z'%20fill%3D'%23d6e8ff'%2F%3E%3C%2Fsvg%3E\")",
  },
  {
    k: 'seasons',
    sec: 'seasons', // found, not given: listed only once that achievement is earned (js/achieve.js)
    n: 'Four Seasons',
    d: 'Blossom, sunshine, falling leaves and snow',
    c: { bg: '#f5f1e4', ink: '#26382f', acc: '#b84f1c', card: '#fffdf7' },
    fh: 'Gloock',
    fb: 'Figtree',
    w: 'Figtree:wght@400;500;600;700;800',
    lil: '#a9cfe6',
    pop: '#f3c14b',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='170'%20height='170'%20viewBox='0%200%20170%20170'%3E%3Cg%20transform='translate(38%2040)'%3E%3Cellipse%20rx='4.5'%20ry='8'%20cy='-8'%20transform='rotate(0)'%20fill='%23f3b3c3'/%3E%3Cellipse%20rx='4.5'%20ry='8'%20cy='-8'%20transform='rotate(72)'%20fill='%23f3b3c3'/%3E%3Cellipse%20rx='4.5'%20ry='8'%20cy='-8'%20transform='rotate(144)'%20fill='%23f3b3c3'/%3E%3Cellipse%20rx='4.5'%20ry='8'%20cy='-8'%20transform='rotate(216)'%20fill='%23f3b3c3'/%3E%3Cellipse%20rx='4.5'%20ry='8'%20cy='-8'%20transform='rotate(288)'%20fill='%23f3b3c3'/%3E%3Ccircle%20r='3.6'%20fill='%23f3c14b'/%3E%3C/g%3E%3Cg%20transform='translate(124%2044)'%3E%3Ccircle%20r='8'%20fill='%23f3c14b'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(0)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(45)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(90)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(135)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(180)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(225)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(270)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M0-12V-17'%20transform='rotate(315)'%20stroke='%23f3c14b'%20stroke-width='3'%20stroke-linecap='round'/%3E%3C/g%3E%3Cg%20transform='translate(42%20126)%20rotate(28)'%3E%3Cpath%20d='M0%2015C-11%207-10-7%200-15%2010-7%2011%207%200%2015z'%20fill='%23d9793a'/%3E%3Cpath%20d='M0-10V20'%20stroke='%23b4531f'%20stroke-width='1.6'/%3E%3C/g%3E%3Cg%20transform='translate(126%20128)'%3E%3Cg%20stroke='%238fbcd8'%20stroke-width='2.2'%20stroke-linecap='round'%3E%3Cpath%20d='M0%200V-14M0-9l-4-4M0-9l4-4'%20fill='none'%20transform='rotate(0)'/%3E%3Cpath%20d='M0%200V-14M0-9l-4-4M0-9l4-4'%20fill='none'%20transform='rotate(60)'/%3E%3Cpath%20d='M0%200V-14M0-9l-4-4M0-9l4-4'%20fill='none'%20transform='rotate(120)'/%3E%3Cpath%20d='M0%200V-14M0-9l-4-4M0-9l4-4'%20fill='none'%20transform='rotate(180)'/%3E%3Cpath%20d='M0%200V-14M0-9l-4-4M0-9l4-4'%20fill='none'%20transform='rotate(240)'/%3E%3Cpath%20d='M0%200V-14M0-9l-4-4M0-9l4-4'%20fill='none'%20transform='rotate(300)'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
    v: 0.4,
  },
  {
    k: 'graveyard',
    sec: 'dead', // found, not given: listed only once that achievement is earned (js/achieve.js)
    n: 'Graveyard Garden',
    d: 'Moonlit stones with flowers growing back',
    c: { bg: '#171c22', ink: '#e6ece4', acc: '#8fd6b0', card: '#222a32' },
    fh: 'Creepster',
    fb: 'Alegreya Sans',
    w: 'Alegreya+Sans:wght@400;500;700;800',
    lil: '#5d7186',
    pop: '#e58fb0',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='150'%20height='150'%20viewBox='0%200%20150%20150'%3E%3Cg%20transform='translate(40%2044)'%3E%3Cpath%20d='M-15%2020V-6a15%2015%200%200%201%2030%200V20z'%20fill='%2334414c'/%3E%3Cpath%20d='M0-10V6M-6-4H6'%20stroke='%23566572'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M-22%2020H22'%20stroke='%234a7a63'%20stroke-width='3'%20stroke-linecap='round'/%3E%3C/g%3E%3Cg%20transform='translate(112%2040)%20scale(.9)'%3E%3Cpath%20d='M0%2016V0'%20stroke='%234a7a63'%20stroke-width='2.4'/%3E%3Cpath%20d='M0%2010q7-1%208-7-7%200-8%207'%20fill='%234a7a63'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(0)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(72)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(144)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(216)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(288)'%20fill='%23a8637c'/%3E%3Ccircle%20r='2.4'%20fill='%23d9b25f'/%3E%3C/g%3E%3Cg%20transform='translate(36%20116)%20scale(.9)'%3E%3Cpath%20d='M0%2016V0'%20stroke='%234a7a63'%20stroke-width='2.4'/%3E%3Cpath%20d='M0%2010q7-1%208-7-7%200-8%207'%20fill='%234a7a63'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(0)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(72)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(144)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(216)'%20fill='%23a8637c'/%3E%3Cellipse%20rx='3.2'%20ry='5'%20cy='-6'%20transform='rotate(288)'%20fill='%23a8637c'/%3E%3Ccircle%20r='2.4'%20fill='%23d9b25f'/%3E%3C/g%3E%3Cg%20transform='translate(110%20112)%20scale(.85)'%3E%3Cpath%20d='M-15%2020V-6a15%2015%200%200%201%2030%200V20z'%20fill='%2334414c'/%3E%3Cpath%20d='M0-10V6M-6-4H6'%20stroke='%23566572'%20stroke-width='3'%20stroke-linecap='round'/%3E%3Cpath%20d='M-22%2020H22'%20stroke='%234a7a63'%20stroke-width='3'%20stroke-linecap='round'/%3E%3C/g%3E%3C/svg%3E\")",
    v: 0.35,
  },
  {
    k: 'laboratory',
    sec: 'scientist', // found, not given: listed only once that achievement is earned (js/achieve.js)
    n: 'Secret Laboratory',
    d: 'Bubbling flasks, slime green and violet',
    c: { bg: '#e9f9e6', ink: '#14332b', acc: '#7a35c9', card: '#ffffff' },
    fh: 'Londrina Solid',
    fb: 'IBM Plex Sans',
    w: 'IBM+Plex+Sans:wght@400;500;600;700',
    lil: '#9be0a0',
    pop: '#e9f55a',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='150'%20height='150'%20viewBox='0%200%20150%20150'%3E%3Cg%20transform='translate(38%2042)%20rotate(-10)'%3E%3Cpath%20d='M-5-18V-5L-15%2013a4%204%200%200%200%204%206H11a4%204%200%200%200%204-6L5-5V-18z'%20fill='%23fff'%20stroke='%235e8f7d'%20stroke-width='2.4'%20stroke-linejoin='round'/%3E%3Cpath%20d='M-10%206H10l4.500%208a3%203%200%200%201-3%204.500H-11.500a3%203%200%200%201-3-4.500z'%20fill='%23a06be0'/%3E%3Cpath%20d='M-8-18H8'%20stroke='%235e8f7d'%20stroke-width='3'%20stroke-linecap='round'/%3E%3C/g%3E%3Cg%20transform='translate(112%20108)%20rotate(12)'%3E%3Cpath%20d='M-5-18V-5L-15%2013a4%204%200%200%200%204%206H11a4%204%200%200%200%204-6L5-5V-18z'%20fill='%23fff'%20stroke='%235e8f7d'%20stroke-width='2.4'%20stroke-linejoin='round'/%3E%3Cpath%20d='M-10%206H10l4.500%208a3%203%200%200%201-3%204.500H-11.500a3%203%200%200%201-3-4.500z'%20fill='%236cd06f'/%3E%3Cpath%20d='M-8-18H8'%20stroke='%235e8f7d'%20stroke-width='3'%20stroke-linecap='round'/%3E%3C/g%3E%3Cg%20fill='none'%20stroke='%238bcf9a'%20stroke-width='2.2'%3E%3Ccircle%20cx='108'%20cy='34'%20r='8'/%3E%3Ccircle%20cx='124'%20cy='50'%20r='4.500'/%3E%3Ccircle%20cx='34'%20cy='112'%20r='9'/%3E%3Ccircle%20cx='52'%20cy='98'%20r='4.500'/%3E%3C/g%3E%3C/svg%3E\")",
    v: 0.35,
  },
  {
    k: 'lacquer',
    sec: 'mono', // found, not given: listed only once that achievement is earned (js/achieve.js)
    n: 'Black Lacquer',
    d: 'Black, white and houndstooth, so your polish is the only color',
    c: { bg: '#f3f3f1', ink: '#141414', acc: '#141414', card: '#ffffff' },
    fh: 'Playfair Display',
    fb: 'Inter',
    w: 'Playfair+Display:wght@700;800&family=Inter:wght@400;500;600;700',
    lil: '#cfcfcd',
    pop: '#e4e4e2',
    bgi: "url(\"data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'%20width='32'%20height='32'%20viewBox='0%200%2032%2032'%3E%3Cpath%20d='M0%200h16v16H0zM16%200l8%208V0zM16%2016h8l8%208v8l-8-8h-8zM0%2016l8%208H0zM8%2024l8%208H8z'%20fill='%23d9d9d6'/%3E%3C/svg%3E\")",
    v: 0.45,
  },
];
FUN.forEach(f => THEMES.push([f.k, f.n, f.d, f.c, f]));
const funURL = f =>
  'https://fonts.googleapis.com/css2?family=' + (f.w.includes('&family=') ? f.w : f.fh.replace(/ /g, '+') + '&family=' + f.w) + '&display=swap';
const fontsURL = l =>
  'https://fonts.googleapis.com/css2?' +
  [...new Set(l.flatMap(f => funURL(f).split('?')[1].replace('&display=swap', '').split('&')))].join('&') +
  '&display=swap';
const fontLink = (id, href) => {
  let l = document.getElementById(id);
  if (!l) {
    l = document.createElement('link');
    l.rel = 'stylesheet';
    l.id = id;
    document.head.append(l);
  }
  if (l.getAttribute('href') !== href) l.href = href;
};
const funBg = f => {
  const v = f.v ?? 0.45;
  return `background-color:${f.c.bg};background-image:${v ? `linear-gradient(color-mix(in srgb,${f.c.bg} ${Math.round(v * 100)}%,transparent) 0 0),` : ''}${f.bgi}!important;${f.bgs ? `background-size:${v ? 'auto,' : ''}${f.bgs}!important;` : ''}${f.bgp ? `background-position:${v ? '0 0,' : ''}${f.bgp}!important;` : ''}background-repeat:repeat!important`;
};
const TK = 'swatchbook-theme';
let TH = { id: 'lilac', mode: 'auto', c: null };

const curFx = () => {
  const id = TH.id === 'custom' ? TH.base : TH.id;
  return (THEMES.find(t => t[0] === id) || [])[4] || null;
};
const curCols = () => TH.c || (THEMES.find(t => t[0] === TH.id) || THEMES[0])[3];
function applyTheme() {
  const r = document.documentElement,
    c = curCols(),
    st = r.style;
  ['--bg', '--ink', '--soft', '--card', '--well', '--stage', '--line', '--acc', '--accInk'].forEach(v => st.removeProperty(v));
  r.classList.toggle('themed', !!c);
  if (c) {
    const dark = lum(c.bg) < 0.2;
    r.dataset.theme = dark ? 'dark' : 'light';
    st.setProperty('--bg', c.bg);
    st.setProperty('--ink', c.ink);
    st.setProperty('--card', c.card);
    st.setProperty('--acc', c.acc);
    st.setProperty('--soft', mix(c.ink, c.bg, 0.38));
    st.setProperty('--well', mix(c.bg, c.ink, 0.06));
    st.setProperty('--stage', mix(c.bg, '#ffffff', dark ? 0.04 : 0.5));
    st.setProperty('--line', mix(c.bg, c.ink, 0.13));
    st.setProperty('--accInk', lum(c.acc) > 0.45 ? mix(c.ink, '#000000', 0.2) : '#ffffff');
  } else {
    if (TH.mode === 'auto') delete r.dataset.theme;
    else r.dataset.theme = TH.mode;
  }
  const fx = curFx();
  r.classList.toggle('fx', !!fx);
  ['--fh', '--fb', '--lil', '--pop'].forEach(v => st.removeProperty(v));
  let xs = document.getElementById('thx');
  if (!xs) {
    xs = document.createElement('style');
    xs.id = 'thx';
    document.head.append(xs);
  }
  // the pattern sits on its own still layer behind the page, so scrolling never has to repaint it
  if (fx) {
    st.setProperty('--fh', `"${fx.fh}"`);
    st.setProperty('--fb', `"${fx.fb}"`);
    st.setProperty('--lil', fx.lil);
    st.setProperty('--pop', fx.pop);
    fontLink('thf', funURL(fx));
    const b = funBg({ ...fx, c: { bg: 'var(--bg)' } });
    xs.textContent = `html.fx{background:var(--bg)}html.fx body{background:none!important}html.fx body::before{content:"";position:fixed;inset:0;z-index:-1;${b}}html.fx .pks:not(#pkShade){${b}}${fx.x || ''}`;
  } else xs.textContent = '';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(r).getPropertyValue('--bg').trim() || '#f6f2fb');
  // index.html puts this on before the first paint, so the app never flashes the default colors while it opens
  try {
    localStorage.setItem(
      'varnish-vault-boot',
      JSON.stringify({ css: st.cssText, cls: r.className, mode: r.dataset.theme || '', sheet: xs.textContent, font: fx ? funURL(fx) : '' }),
    );
  } catch {}
}
const saveTheme = () => {
  try {
    localStorage.setItem(TK, JSON.stringify(TH));
  } catch {}
  applyTheme();
};
function themeLoad() {
  TH = { id: 'lilac', mode: 'auto', c: null };
  try {
    Object.assign(TH, JSON.parse(localStorage.getItem(TK) || '{}'));
  } catch {}
  applyTheme();
  if (SCR === 'themes') drawThemes();
  if (SCR === 'settings') drawSettings();
}
function drawThemes() {
  const fun = FUN.filter(f => !f.sec || awHas(f.sec));
  fontLink('thfAll', fontsURL(fun));
  if (!document.getElementById('thxAll')) {
    const st = document.createElement('style');
    st.id = 'thxAll';
    st.textContent = FUN.map(f => `.thm[data-t="${f.k}"]{${funBg(f)}}`).join('');
    document.head.append(st);
  }
  const c = curCols() || { bg: '#f6f2fb', ink: '#241640', acc: '#dc1f5b', card: '#ffffff' };
  const contrast = (a, b) => {
    const x = lum(a) + 0.05,
      y = lum(b) + 0.05;
    return Math.max(x, y) / Math.min(x, y);
  };
  const low = contrast(c.ink, c.bg) < 4.5 || contrast(c.ink, c.card) < 4.5;
  scrHTML(`<div class="set"><div class="sec"><h3>Fun themes</h3><p>Each one changes the colors, the fonts and a little pattern behind everything. Your polish colors never change.</p><div class="themes fun">${fun.map(f => `<button class="thm" data-t="${f.k}" aria-pressed="${TH.id === f.k && !TH.c}" style="color:${f.c.ink}"><span class="mini" style="background:${f.c.card}"><i style="width:40%;background:${f.c.ink}"></i><i style="width:22%;background:${f.c.acc}"></i></span><b style="font-family:'${f.fh}',var(--fh)">${esc(f.n)}</b><small style="font-family:'${f.fb}',var(--fb)">${esc(f.d)}</small></button>`).join('')}</div></div>
  <div class="sec"><h3>Simple colors</h3><p>Just the colors, with the original fonts.</p><div class="themes">${THEMES.filter(t => !t[4])
    .map(([k, l, d, t]) => {
      const x = t || { bg: '#f6f2fb', ink: '#241640', acc: '#dc1f5b', card: '#ffffff' };
      return `<button class="thm" data-t="${k}" aria-pressed="${TH.id === k && !TH.c}" style="background:${x.bg};color:${x.ink}"><span class="mini" style="background:${x.card}"><i style="width:40%;background:${x.ink}"></i><i style="width:22%;background:${x.acc}"></i></span><b>${l}</b><small>${d}</small></button>`;
    })
    .join('')}</div></div>
  ${iconsHTML()}<div class="sec"><h3>Your own colors</h3><p>Change any of these to make a custom theme.</p><div class="cols">${[
    ['bg', 'Background', 'Behind everything'],
    ['ink', 'Text', 'Words and icons'],
    ['acc', 'Accent', 'Buttons and highlights'],
    ['card', 'Cards', 'Panels and the menu'],
  ]
    .map(
      ([k, l, d]) =>
        `<label class="col"><input type="color" data-c="${k}" value="${c[k]}"><span><b>${l}</b><small>${d}</small></span><code>${c[k]}</code></label>`,
    )
    .join('')}</div>${low ? '<p class="warn">The text color is hard to read on this background. Try a darker or lighter text color.</p>' : ''}</div>
  ${
    TH.c || TH.id !== 'lilac'
      ? ''
      : `<div class="sec"><h3>Light or dark</h3><p>For the Lilac theme.</p><div class="modes" role="group" aria-label="Light or dark">${[
          ['auto', 'Match my phone'],
          ['light', 'Light'],
          ['dark', 'Dark'],
        ]
          .map(([k, l]) => `<button data-mode="${k}" aria-pressed="${TH.mode === k}">${l}</button>`)
          .join('')}</div></div>`
  }
  <div class="sec"><button data-reset="1"${TH.id === 'lilac' && !TH.c && TH.mode === 'auto' ? ' disabled' : ''}>Reset to the original colors</button></div></div>`);
}
const lastBackup = () => {
  const d = localStorage.getItem(BKK);
  return d && /^\d{4}-\d\d-\d\d$/.test(d) ? `Last backup: ${ago(d)}.` : 'You haven’t saved one from this version yet.';
};
function drawSettings() {
  scrHTML(`<div class="set"><div class="sec"><div class="srows"><button data-sub="themes"><span><b>Themes</b><small>${esc(TH.id === 'custom' ? 'Your own colors' : (THEMES.find(t => t[0] === TH.id) || THEMES[0])[1])}</small></span>${CHEV}</button><button data-sub="about"><span><b>About</b><small>What everything does and how to use it</small></span>${CHEV}</button><button data-tourstart><span><b>Take the tour</b><small>A quick look around the app</small></span>${CHEV}</button><button data-sub="help"><span><b>Help</b><small>Report a problem or ask for something new</small></span>${CHEV}</button></div></div>
  <div class="sec"><h3>Hand photos</h3><p>When a shop shows the polish on more than one hand, use hands with this skin tone. Mooncat has both for most shades.</p><div class="modes" role="group" aria-label="Hand photos">${[
    ['', 'As they come'],
    ['l', 'Light skin'],
    ['d', 'Dark skin'],
  ]
    .map(([k, l]) => `<button data-skin="${k}" aria-pressed="${skin() === k}">${l}</button>`)
    .join('')}</div></div>
  <div class="sec"><h3>Your data</h3><p>Your polishes are saved on this phone. Keep a backup file somewhere safe, like Google Drive. ${lastBackup()}</p><div class="modes"><button data-bk="backup">Save a backup file</button><button data-bk="restore">Restore from a backup</button><button data-bk="import">Import a collection</button></div></div>
  <p class="appv">Varnish Vault · Version ${APPV}</p></div>`);
}
const HDK = 'varnish-vault-help';
const helpGet = () => {
  try {
    return JSON.parse(localStorage.getItem(HDK) || '{}');
  } catch {
    return {};
  }
};
const helpSet = d => {
  try {
    localStorage.setItem(HDK, JSON.stringify(d));
  } catch {}
};
function drawHelp() {
  const d = { kind: 'bug', title: '', text: '', ...helpGet() };
  scrHTML(
    `<div class="set help"><div class="sec"><h3>Send a note to Matt</h3><p>Tell me what went wrong or what you'd love the app to do. Your note goes straight to Matt.</p>
  <div class="modes" role="group" aria-label="What kind of note">${[
    ['bug', 'Something’s wrong'],
    ['idea', 'Idea or request'],
  ]
    .map(([k, l]) => `<button data-hk="${k}" aria-pressed="${d.kind === k}">${l}</button>`)
    .join('')}</div>
  <label class="hf"><span>Short summary</span><input id="hTitleIn" maxlength="120" value="${esc(d.title)}" placeholder="${d.kind === 'bug' ? 'The color map won’t open' : 'Add a stamping plate list'}"></label>
  <label class="hf"><span>Details</span><textarea id="hText" rows="6" placeholder="${d.kind === 'bug' ? 'What were you doing, and what happened?' : 'What would you like, and how would you use it?'}">${esc(d.text)}</textarea></label>
  <button class="buy" id="hSend"${d.title.trim() || d.text.trim() ? '' : ' disabled'}>Submit</button>
  <p class="hnote">Sent privately, right from the app. The app version and phone type are added for you.</p></div></div>`,
    true,
  );
}
// notes go to Matt's Google Form (Type, Summary, Details, App info)
const HELPF = 'https://docs.google.com/forms/d/e/1FAIpQLSfW1HD0MLuvOD8v53WjG5CnbDlPWc9_MTPfoc5woC77Eo_10g/formResponse';
const HELPE = { kind: 'entry.274572337', title: 'entry.302760315', text: 'entry.662814891', info: 'entry.446276258' };
const noteSend = (kind, title, text) =>
  fetch(HELPF, {
    method: 'POST',
    mode: 'no-cors',
    body: new URLSearchParams({
      [HELPE.kind]: kind === 'bug' ? 'Something’s wrong' : 'Idea or request',
      [HELPE.title]: title,
      [HELPE.text]: text,
      [HELPE.info]: `Version ${APPV} · theme ${TH.id} · ${navigator.userAgent}`,
    }),
  });
let helpBusy = false;
async function helpSend() {
  if (helpBusy) return;
  const d = { kind: 'bug', title: '', text: '', ...helpGet() };
  if (!d.title.trim() && !d.text.trim()) return;
  const btn = $('hSend');
  helpBusy = true;
  if (btn) {
    btn.disabled = true;
    btn.textContent = 'Sending…';
  }
  try {
    await noteSend(d.kind, d.title.trim(), d.text.trim());
    helpSet({ kind: d.kind });
    toast('Thanks! Your note was sent.');
    drawHelp();
  } catch (er) {
    toast('Couldn’t send. Check your connection and try again.');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Submit';
    }
  } finally {
    helpBusy = false;
  }
}
$('scr').addEventListener('input', e => {
  if (SCR !== 'help') return;
  const t = e.target;
  if (t.id !== 'hTitleIn' && t.id !== 'hText') return;
  const d = helpGet();
  d[t.id === 'hText' ? 'text' : 'title'] = t.value;
  helpSet(d);
  const b = $('hSend');
  if (b) b.disabled = !((d.title || '').trim() || (d.text || '').trim());
});
$('scr').addEventListener('input', e => {
  const i = e.target.closest('input[data-c]');
  if (!i) return;
  TH.c = { ...(curCols() || { bg: '#f6f2fb', ink: '#241640', acc: '#dc1f5b', card: '#ffffff' }), [i.dataset.c]: i.value };
  if (TH.id !== 'custom') TH.base = TH.id;
  TH.id = 'custom';
  saveTheme();
  i.parentElement.querySelector('code').textContent = i.value;
});
// the rest of the screen catches up once the color picker closes; redrawing sooner would close it
$('scr').addEventListener('change', e => {
  if (e.target.matches('input[data-c]')) {
    const k = e.target.dataset.c;
    drawThemes();
    $('scr').querySelector(`input[data-c="${k}"]`)?.focus({ preventScroll: true });
  }
});
$('scr').addEventListener('click', e => {
  const b = e.target.closest('[data-skin]');
  if (!b) return;
  try {
    b.dataset.skin ? localStorage.setItem(SKK, b.dataset.skin) : localStorage.removeItem(SKK);
  } catch (er) {}
  b.parentElement.querySelectorAll('[data-skin]').forEach(q => q.setAttribute('aria-pressed', q === b));
});
$('scr').onclick = e => {
  const sub = e.target.closest('[data-sub]');
  if (sub) {
    showScr(sub.dataset.sub);
    return;
  }
  const hk = e.target.closest('[data-hk]');
  if (hk) {
    helpSet({ ...helpGet(), kind: hk.dataset.hk });
    drawHelp();
    return;
  }
  if (e.target.closest('#hSend')) {
    helpSend();
    return;
  }
  const bk = e.target.closest('[data-bk]');
  if (bk) {
    if (bk.dataset.bk === 'backup') backup();
    else if (bk.dataset.bk === 'import') impType();
    else {
      $('restoreFile').value = '';
      $('restoreFile').click();
    }
    return;
  }
  const t = e.target.closest('[data-t]');
  if (t) {
    TH.id = t.dataset.t;
    TH.c = null;
    saveTheme();
    drawThemes();
    $('scr').querySelector(`[data-t="${TH.id}"]`)?.focus();
    return;
  }
  const m = e.target.closest('[data-mode]');
  if (m) {
    TH.mode = m.dataset.mode;
    saveTheme();
    drawThemes();
    return;
  }
  if (e.target.closest('[data-reset]')) {
    TH = { id: 'lilac', mode: 'auto', c: null };
    saveTheme();
    drawThemes();
    toast('Back to the original colors.');
    return;
  }
  const b = e.target.closest('.bnd');
  if (b) {
    savePos();
    COLLFROM = { scr: SCR, up: SCRUP, coll: COLL, s: { view: S.view, group: S.group, q: S.q }, c: POS.c };
    S.view = 'brands';
    S.group = b.dataset.b;
    S.q = '';
    keep();
    SCR = null;
    SCRUP = null;
    document.body.classList.remove('scr');
    COLL = true;
    document.body.classList.add('coll');
    $('homeBack').hidden = false;
    hPush();
    render();
    scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  const hu = e.target.closest('[data-h]');
  if (hu) {
    MAPA = HUES[+hu.dataset.h][1];
    mapSlice();
    fillPicks(MAPA);
    return;
  }
  const k = e.target.closest('[data-k]');
  if (k) {
    openShade(k.dataset.k, k.dataset.i, SCRT[SCR]);
    return;
  }
  const p = e.target.closest('[data-id]');
  if (p) openDetail(p.dataset.id);
};
themeLoad();
