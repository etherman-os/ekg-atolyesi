const paths = {
  pulse: '<path d="M2 12h5l2-4 3 9 4-13 2 8h4"/>',
  play: '<path d="m8 5 12 7-12 7z" fill="currentColor" stroke="none"/>',
  pause: '<path d="M9 5v14m6-14v14" stroke-width="2.7"/>',
  reset: '<path d="M4 11a8 8 0 1 1 2 6m-2-1v-5h5"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  external: '<path d="M7 17 17 7M8 7h9v9"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 5 8-5M12 12.5V21"/>',
  volume: '<path d="M3 10h4l5-4v12l-5-4H3zm13-1a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M3 10h4l5-4v12l-5-4H3zm13 0 5 5m0-5-5 5"/>',
  ruler: '<path d="m3 15 12-12 6 6L9 21zm7-7 2.5 2.5m.5-5.5 2 2m-8 4 2 2"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>',
  step: '<path d="m5 5 10 7-10 7zm14 0v14"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17m-8.5-8.5a13 13 0 0 1 0 17m0-17a13 13 0 0 0 0 17"/>',
};
export const icon = (id, size = 18) => `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[id]}</svg>`;
