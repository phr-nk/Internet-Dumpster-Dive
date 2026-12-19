import React from 'react';

const paths = {
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z"/><circle cx="12" cy="10" r="2.5"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m16 8-2.4 5.6L8 16l2.4-5.6z"/></>,
  bookmark: <path d="M6 4h12v17l-6-4-6 4z"/>,
  arrow: <><path d="M4 12h15m-6-6 6 6-6 6"/></>,
  chevron: <path d="m7 10 5 5 5-5"/>,
  sparkle: <><path d="m12 2 2.3 6.7L21 11l-6.7 2.3L12 20l-2.3-6.7L3 11l6.7-2.3z"/><path d="M20 17v5m-2.5-2.5h5"/></>,
  trophy: <><path d="M8 4h8v7a4 4 0 0 1-8 0zM8 6H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4m-4 2v5m-4 1h8"/></>,
  sliders: <><path d="M4 7h10m4 0h2M4 17h2m4 0h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  external: <><path d="M13 5h6v6m0-6-9 9M10 5H5v14h14v-5"/></>,
  trash: <><path d="m4 8 2 12h12l2-12M3 6h18l-1 3H4zM8 6l2-3h4l2 3m-8 6 1 5m6-5-1 5"/></>,
  crosshair: <><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m4 12 5 5L20 6"/>,
  bolt: <path d="m13 2-9 12h7l-1 8 10-13h-7z"/>,
  dice: <><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1" fill="currentColor"/><circle cx="16" cy="8" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="8" cy="16" r="1" fill="currentColor"/><circle cx="16" cy="16" r="1" fill="currentColor"/></>,
  globe: <><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></>,
};

export function Icon({ name, size = 20, filled = false, ...props }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}>{paths[name]}</svg>;
}
