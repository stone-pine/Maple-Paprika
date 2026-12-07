// Inline SVG artwork: UI icons and one emblem per topic (flags for the four countries).
// All markup here is static and trusted; nothing user-provided is ever parsed as SVG.

function svg(markup) {
  const t = document.createElement('template');
  t.innerHTML = markup.trim();
  const el = t.content.firstElementChild;
  el.setAttribute('aria-hidden', 'true');
  el.setAttribute('focusable', 'false');
  return el;
}

const ICONS = {
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  up: '<path d="M6 15l6-6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  cross: '<path d="M7 7l10 10M17 7L7 17"/>',
  minus: '<path d="M6 12h12"/>',
  plus: '<path d="M12 6v12M6 12h12"/>',
  person: '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.8-3.8 3.6-5.8 7-5.8s6.2 2 7 5.8"/>',
  people: '<circle cx="8.5" cy="8.5" r="3.1"/><path d="M2.8 19.5c.6-3.3 2.9-5 5.7-5s5.1 1.7 5.7 5"/><circle cx="16.4" cy="7.4" r="2.7"/><path d="M15.4 13.3c3.2-.4 5.4 1.3 5.9 4.7"/>',
  chart: '<path d="M5 19V11M12 19V5M19 19v-5"/>',
  repeat: '<path d="M4 11a7.5 7.5 0 0 1 13-4.6L19 8.5M19 4v4.5h-4.5M20 13a7.5 7.5 0 0 1-13 4.6L5 15.5M5 20v-4.5h4.5"/>',
  grip: '<g stroke="none" fill="currentColor"><circle cx="9" cy="6.5" r="1.6"/><circle cx="15" cy="6.5" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="17.5" r="1.6"/><circle cx="15" cy="17.5" r="1.6"/></g>',
  flame: '<path stroke="none" fill="currentColor" d="M12.6 2.2c.4 3-1 4.6-2.6 6.3C8.3 10.3 6.5 12.2 6.5 15a5.5 5.5 0 0 0 11 0c0-2-1-3.7-2-4.7-.2 1.3-.8 2.3-1.8 2.8.5-3.6-.6-7.9-1.1-10.9z"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
};

export function icon(name, size = 24) {
  return svg(`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`);
}

// Simplified 11-point maple leaf, same outline as the logo, centred on (0,0).
const LEAF = '0,-250 30,-170 66,-190 58,-100 140,-160 132,-112 190,-116 146,-62 166,-34 96,-30 112,22 36,-4 10,6 -10,6 -36,-4 -112,22 -96,-30 -166,-34 -146,-62 -190,-116 -132,-112 -140,-160 -58,-100 -66,-190 -30,-170';

function checks() {
  // Croatian šahovnica: 5×5 red/white checks in a small shield.
  let s = '';
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if ((r + c) % 2 === 0) s += `<rect x="${17 + c * 2.8}" y="${15 + r * 2.8}" width="2.8" height="2.8" fill="#D52B2B"/>`;
    }
  }
  return s;
}

const EMBLEMS = {
  canada: `<rect width="48" height="48" fill="#fff"/><rect width="12" height="48" fill="#D52B1E"/><rect x="36" width="12" height="48" fill="#D52B1E"/>
    <g transform="translate(24 27) scale(0.05)" fill="#D52B1E" stroke="#D52B1E"><polygon stroke-width="20" stroke-linejoin="round" points="${LEAF}"/><path d="M0 0V100" stroke-width="28"/></g>`,
  germany: '<rect width="48" height="16" fill="#26201F"/><rect y="16" width="48" height="16" fill="#DD2B25"/><rect y="32" width="48" height="16" fill="#F7C21B"/>',
  croatia: `<rect width="48" height="16" fill="#D52B2B"/><rect y="16" width="48" height="16" fill="#fff"/><rect y="32" width="48" height="16" fill="#1C3F94"/>
    <path d="M16 14h16v11c0 5-3.6 8.4-8 9.4-4.4-1-8-4.4-8-9.4z" fill="#fff" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
    <clipPath id="hr-shield"><path d="M17 15h14v10c0 4.4-3.1 7.4-7 8.3-3.9-.9-7-3.9-7-8.3z"/></clipPath><g clip-path="url(#hr-shield)">${checks()}</g>`,
  hungary: '<rect width="48" height="16" fill="#CE2939"/><rect y="16" width="48" height="16" fill="#fff"/><rect y="32" width="48" height="16" fill="#3E7B4C"/>',
  world: `<rect width="48" height="48" fill="#DCEDEF"/><g fill="none" stroke="#24606B" stroke-width="2.4" stroke-linecap="round">
    <circle cx="24" cy="24" r="13"/><ellipse cx="24" cy="24" rx="5.6" ry="13"/><path d="M11.5 19.5h25M11.5 28.5h25"/></g>`,
  science: `<rect width="48" height="48" fill="#DFF1E4"/><g fill="none" stroke="#1F5C39" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M20 11h8M21.5 11v9.5L13.5 34a2.6 2.6 0 0 0 2.3 3.9h16.4a2.6 2.6 0 0 0 2.3-3.9l-8-13.5V11"/><path d="M17 29h14"/></g>
    <circle cx="22" cy="33" r="1.6" fill="#1F5C39"/><circle cx="27" cy="31.5" r="1.2" fill="#1F5C39"/>`,
  history: `<rect width="48" height="48" fill="#F3E7D3"/><g fill="none" stroke="#7A4E24" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M12 18.5L24 11l12 7.5zM13 37h22M15 33.5h18M16.5 21.5v12M21.5 21.5v12M26.5 21.5v12M31.5 21.5v12"/></g>`,
  food: `<rect width="48" height="48" fill="#FDE7D4"/><g fill="none" stroke="#A8430F" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
    <path d="M11 24h26c0 7.2-5.8 13-13 13s-13-5.8-13-13zM18 37.5h12"/><path d="M19 19c-1.5-1.8 1.5-3.2 0-5M24 19c-1.5-1.8 1.5-3.2 0-5M29 19c-1.5-1.8 1.5-3.2 0-5"/></g>`,
  mixed: `<rect width="48" height="48" fill="#2A1D2B"/><rect x="11" y="11" width="11.5" height="11.5" rx="3.5" fill="#C62A2F"/><rect x="25.5" y="11" width="11.5" height="11.5" rx="3.5" fill="#EF6A21"/>
    <rect x="11" y="25.5" width="11.5" height="11.5" rx="3.5" fill="#2E7D4F"/><rect x="25.5" y="25.5" width="11.5" height="11.5" rx="3.5" fill="#FFF6E9"/>`,
};

export function emblem(topicId, size = 44) {
  // The span clips the square artwork to the rounded emblem shape (see .emblem in styles.css).
  return svg(`<span class="emblem" style="--size:${size}px"><svg width="${size}" height="${size}" viewBox="0 0 48 48">${EMBLEMS[topicId] || EMBLEMS.mixed}</svg></span>`);
}
