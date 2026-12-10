// Единая визуальная система многослойных иконок Liquid Glass (Apple / iOS specular glass + depth)
let _gid = 0;
function lg(inner, { size = 20, vb = '0 0 24 24', accent = '#ffb35c', cls = 'lg-svg' } = {}) {
  const id = 'lgi' + (++_gid);
  return `<svg class="${cls}" viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true">
    <defs>
      <linearGradient id="${id}g" x1="0.1" y1="0" x2="0.9" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.96"/>
        <stop offset="52%" stop-color="#e4eef8" stop-opacity="0.72"/>
        <stop offset="100%" stop-color="${accent}" stop-opacity="0.58"/>
      </linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.55"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0.06"/>
      </linearGradient>
    </defs>
    <g fill="url(#${id}g)" stroke="url(#${id}s)" stroke-width="0.65" stroke-linejoin="round" stroke-linecap="round">${inner}</g>
  </svg>`;
}

export const LG_ICONS = {
  // Режимы и прицелы
  fire: (s = 24) => lg(`
    <circle cx="12" cy="12" r="9.5" fill-opacity="0.16" stroke-width="1.3"/>
    <circle cx="12" cy="12" r="5" fill-opacity="0.28" stroke-width="1.2"/>
    <path d="M12 2.2v4.3M12 17.5v4.3M2.2 12h4.3M17.5 12h4.3" fill="none" stroke-width="1.8"/>
    <circle cx="12" cy="12" r="2.2" fill-opacity="0.95"/>`, { size: s }),
  scope: (s = 20) => lg(`
    <circle cx="12" cy="12" r="8.5" fill-opacity="0.18" stroke-width="1.4"/>
    <path d="M6 12h4M14 12h4M12 6v4M12 14v4" fill="none" stroke-width="1.6"/>
    <path d="M5.8 7.5a7.5 7.5 0 0 1 6.2-3.3" fill="none" stroke="#fff" stroke-opacity="0.7" stroke-width="1.1"/>
    <circle cx="12" cy="12" r="1.8" fill-opacity="0.95"/>`, { size: s, accent: '#7ad0ff' }),
  weaponMode: (s = 20) => lg(`
    <path d="M4 9.5h12l4 2.5-4 2.5H4z" fill-opacity="0.72" stroke-width="1.2"/>
    <circle cx="18" cy="12" r="3" fill="none" stroke-width="1.5"/>
    <path d="M8 14.5l-1.5 5h3.5l1.2-5" fill-opacity="0.5"/>`, { size: s, accent: '#ffb35c' }),
  bomb: (s = 20) => lg(`
    <path d="M12 3.2c2.8 3.2 4 6.2 4 9a4 4 0 0 1-8 0c0-2.8 1.2-5.8 4-9Z" fill-opacity="0.78"/>
    <path d="M8.5 17.5L6.5 21h11l-2-3.5" fill-opacity="0.45"/>
    <path d="M10.4 7.5c.4 1.6.4 3.5 0 5.4" fill="none" stroke="#fff" stroke-opacity="0.65" stroke-width="1"/>`, { size: s }),
  lock: (s = 19) => lg(`
    <path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5A1.5 1.5 0 0 1 18.5 20H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15" fill="none" stroke-width="1.8"/>
    <path d="M12 7.2 16.8 12 12 16.8 7.2 12Z" fill-opacity="0.45"/>
    <circle cx="12" cy="12" r="1.7" fill-opacity="0.95"/>`, { size: s, accent: '#ff5a3c' }),
  cancel: (s = 19) => lg(`
    <circle cx="12" cy="12" r="9.2" fill-opacity="0.22" stroke-width="1.3"/>
    <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" fill="none" stroke-width="2.1"/>`, { size: s, accent: '#ff4d4d' }),
  spec: (s = 19) => lg(`
    <path d="M13.5 2.5 5.5 13.5h5.8l-1.3 8 8.5-11.5h-5.6Z" fill-opacity="0.88"/>`, { size: s, accent: '#5aa8ff' }),
  ult: (s = 19) => lg(`
    <path d="M12 2.4l2.7 5.6 6.2.9-4.5 4.4 1.1 6.2-5.5-2.9-5.5 2.9 1.1-6.2L3.1 8.9l6.2-.9Z" fill-opacity="0.86"/>`, { size: s }),
  takeoff: (s = 20) => lg(`
    <path d="M3 16.5Q12 4.5 21 6.5Q15.5 13.5 9.5 18.5Z" fill-opacity="0.82"/>
    <path d="M12 3v6M9.5 5.5 12 3l2.5 2.5" fill="none" stroke-width="1.7"/>`, { size: s, accent: '#5effa0' }),
  land: (s = 20) => lg(`
    <path d="M12 4v10M8.8 11 12 14.5 15.2 11" fill="none" stroke-width="1.9"/>
    <rect x="4" y="17.5" width="16" height="2.6" rx="1.3" fill-opacity="0.85"/>`, { size: s, accent: '#5effa0' }),
  boost: (s = 20) => lg(`
    <path d="M7.5 18.5L12 4l4.5 14.5-4.5-3.2Z" fill-opacity="0.88"/>
    <path d="M9.5 21l2.5-3.2 2.5 3.2" fill="none" stroke-width="1.7"/>`, { size: s }),
  look: (s = 18) => lg(`
    <path d="M2.5 12s3.8-6 9.5-6 9.5 6 9.5 6-3.8 6-9.5 6-9.5-6-9.5-6Z" fill-opacity="0.28" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="3.2" fill-opacity="0.9"/>`, { size: s, accent: '#7ad0ff' }),
  radar: (s = 18) => lg(`
    <circle cx="12" cy="12" r="8.8" fill-opacity="0.16" stroke-width="1.4"/>
    <circle cx="12" cy="12" r="4.8" fill="none" stroke-width="1.1" stroke-opacity="0.6"/>
    <path d="M12 12l5.8-5.8" fill="none" stroke-width="1.9"/>
    <circle cx="15.8" cy="8.2" r="1.6" fill-opacity="0.95"/>`, { size: s, accent: '#5effa0' }),
  flare: (s = 18) => lg(`
    <circle cx="12" cy="8.5" r="2.6" fill-opacity="0.9"/>
    <path d="M7 14l-3 5M12 13v7M17 14l3 5" fill="none" stroke-width="1.8"/>`, { size: s }),
  talon: (s = 18) => lg(`
    <path d="M5.5 6c3.5 1.5 6.5 5 8 11.5M10.5 4.5c3.5 2 6.5 6 7.5 12.5M15.5 6.5c2 2.5 3.5 5.5 4 9.5" fill="none" stroke-width="2.1"/>`, { size: s }),
  flir: (s = 18) => lg(`
    <rect x="3" y="6" width="18" height="12" rx="3.5" fill-opacity="0.24" stroke-width="1.5"/>
    <circle cx="12" cy="12" r="3.4" fill-opacity="0.86"/>`, { size: s, accent: '#5effa0' }),
  rocket: (s = 18) => lg(`
    <path d="M15.5 3.5c3 0 5 2 5 5l-8.5 8.5-4.5-4.5Z" fill-opacity="0.85"/>
    <path d="M7.5 12.5 4 12l3.5-3.5M12 16.5l.5 3.5 3.5-3.5M6 18l-2 2" fill="none" stroke-width="1.5"/>`, { size: s }),
  gun: (s = 18) => lg(`
    <rect x="3" y="9.5" width="14" height="3.2" rx="1.2" fill-opacity="0.85"/>
    <rect x="17" y="10.4" width="4" height="1.4" rx="0.7" fill-opacity="0.9"/>
    <path d="M6.5 12.7l-1.5 4.8h3.5l1.2-4.8" fill-opacity="0.6"/>`, { size: s }),
  zoomIn: (s = 18) => lg(`
    <circle cx="10.8" cy="10.8" r="6.5" fill-opacity="0.18" stroke-width="1.6"/>
    <path d="M10.8 8v5.6M8 10.8h5.6M15.6 15.6L20 20" fill="none" stroke-width="1.9"/>`, { size: s, accent: '#7ad0ff' }),
  zoomOut: (s = 18) => lg(`
    <circle cx="10.8" cy="10.8" r="6.5" fill-opacity="0.18" stroke-width="1.6"/>
    <path d="M8 10.8h5.6M15.6 15.6L20 20" fill="none" stroke-width="1.9"/>`, { size: s, accent: '#7ad0ff' }),
  map: (s = 16) => lg(`
    <path d="M3 6l6-2.5 6 2.5 6-2.5v14.5l-6 2.5-6-2.5-6 2.5Z" fill-opacity="0.28" stroke-width="1.5"/>
    <path d="M9 3.5v14.5M15 6v14.5" fill="none" stroke-width="1.3"/>`, { size: s, accent: '#7ad0ff' }),
  pause: (s = 15) => lg(`
    <rect x="6.2" y="5" width="4.2" height="14" rx="1.4" fill-opacity="0.9"/>
    <rect x="13.6" y="5" width="4.2" height="14" rx="1.4" fill-opacity="0.9"/>`, { size: s }),
  // Чёткая цельная шестерня с ползунками настройки — НЕ похожа на солнце!
  settings: (s = 17) => lg(`
    <path d="M10.3 2.4h3.4l.6 2.3a7.2 7.2 0 0 1 1.7.7l2-1.2 2.4 2.4-1.2 2a7.2 7.2 0 0 1 .7 1.7l2.3.6v3.4l-2.3.6a7.2 7.2 0 0 1-.7 1.7l1.2 2-2.4 2.4-2-1.2a7.2 7.2 0 0 1-1.7.7l-.6 2.3h-3.4l-.6-2.3a7.2 7.2 0 0 1-1.7-.7l-2 1.2-2.4-2.4 1.2-2a7.2 7.2 0 0 1-.7-1.7l-2.3-.6v-3.4l2.3-.6a7.2 7.2 0 0 1 .7-1.7l-1.2-2 2.4-2.4 2 1.2a7.2 7.2 0 0 1 1.7-.7z" fill-opacity="0.72" stroke-width="1.2"/>
    <circle cx="12" cy="12" r="3.4" fill="#0d131d" stroke-width="1.5"/>`, { size: s, accent: '#7ad0ff' }),
  sliders: (s = 17) => lg(`
    <path d="M4 7h16M4 12h16M4 17h16" fill="none" stroke-width="1.8"/>
    <circle cx="9" cy="7" r="2.3" fill-opacity="0.95"/>
    <circle cx="15" cy="12" r="2.3" fill-opacity="0.95"/>
    <circle cx="10" cy="17" r="2.3" fill-opacity="0.95"/>`, { size: s, accent: '#7ad0ff' }),
  dossier: (s = 18) => lg(`
    <circle cx="9.2" cy="8.2" r="3" fill-opacity="0.82"/>
    <path d="M4.2 18.5c.8-3 2.8-4.5 5-4.5s4.2 1.5 5 4.5" fill-opacity="0.55"/>
    <circle cx="16.4" cy="9.4" r="2.2" fill-opacity="0.55"/>
    <path d="M14.5 17.5h6" fill="none" stroke-width="1.7"/>`, { size: s }),
  tasks: (s = 18) => lg(`
    <rect x="4" y="4" width="16" height="16" rx="3.5" fill-opacity="0.22" stroke-width="1.5"/>
    <path d="M8 9.2h8M8 13.2h8M8 17.2h5" fill="none" stroke-width="1.7"/>`, { size: s, accent: '#5effa0' }),
  controls: (s = 18) => lg(`
    <rect x="3" y="6.5" width="18" height="11" rx="3" fill-opacity="0.25" stroke-width="1.5"/>
    <path d="M7.5 11.5h.01M10.5 11.5h.01M13.5 11.5h.01M16.5 11.5h.01M8 14.5h8" fill="none" stroke-width="1.9"/>`, { size: s, accent: '#7ad0ff' }),
  rotatePhone: (s = 56) => lg(`
    <rect x="5" y="3" width="10" height="16" rx="2.2" fill-opacity="0.22" stroke-width="1.4"/>
    <path d="M17.5 6.5a6.5 6.5 0 0 1 2 7.5M19.5 14l-2-1.8" fill="none" stroke-width="1.6"/>
    <rect x="9" y="12.5" width="12" height="8" rx="1.8" fill-opacity="0.65" stroke-width="1.2"/>`, { size: s, accent: '#ffffff' })
};
