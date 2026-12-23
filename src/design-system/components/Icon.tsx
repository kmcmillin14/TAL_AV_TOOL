'use client'

// SVG icon library — matches the design file exactly

interface IconProps {
  name: keyof typeof paths
  size?: number
  className?: string
}

const paths = {
  save:     <><path d="M5 3h11l3 3v14H5z"/><path d="M8 3v5h8V3"/><rect x="8" y="13" width="8" height="7"/></>,
  export:   <><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M6 14v5h12v-5"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9 1.65 1.65 0 0 0 4.27 7.18l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6 1.65 1.65 0 0 0 10 3.09V3a2 2 0 0 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>,
  search:   <><circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/></>,
  plus:     <><path d="M12 5v14M5 12h14"/></>,
  expand:   <><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></>,
  collapse: <><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></>,
  copy:     <><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></>,
  grip:     <g fill="currentColor" stroke="none"><circle cx="9" cy="6" r="1.4"/><circle cx="15" cy="6" r="1.4"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/><circle cx="9" cy="18" r="1.4"/><circle cx="15" cy="18" r="1.4"/></g>,
  trash:    <><path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/></>,
  check:    <path d="M20 6L9 17l-5-5"/>,
  chevron:  <path d="M9 18l6-6-6-6"/>,
  chevronD: <path d="M6 9l6 6 6-6"/>,
  arrowR:   <><path d="M5 12h14M13 5l7 7-7 7"/></>,
  arrowL:   <><path d="M19 12H5M11 19l-7-7 7-7"/></>,
  swap:     <><path d="M7 20V4M3 8l4-4 4 4"/><path d="M17 4v16M13 16l4 4 4-4"/></>,
  info:     <><circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/></>,
  help:     <><path d="M7 8.2a5 5 0 1 1 7.4 4.4c-1.6.9-2.4 1.7-2.4 3.4"/><path d="M12 20h.01"/></>,
  warn:     <><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4M12 17h.01"/></>,
  download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></>,
  edit:     <><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></>,
  eye:      <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>,
  x:        <><path d="M18 6L6 18M6 6l12 12"/></>,
  cube:     <><path d="M12 2l9 5v10l-9 5-9-5V7z"/><path d="M3 7l9 5 9-5M12 12v10"/></>,
  clock:    <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  formula:  <path d="M16 5H8l5 7-5 7h8"/>,
  mail:     <><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></>,
  // 3D viewer
  fit:      <><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4"/><rect x="8" y="9" width="8" height="6" rx="1"/></>,
  play:     <path d="M7 4l13 8-13 8z"/>,
  box:      <><path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/></>,
  ruler:    <><path d="M3 16L16 3l5 5L8 21z"/><path d="M7 12l2 2M10 9l2 2M13 6l2 2"/></>,
  home:     <><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.8V20h13V9.8M10 20v-6h4v6"/></>,
  sheet:    <><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/></>,
  rotate:   <><path d="M21 12a9 9 0 1 1-2.6-6.4"/><path d="M21 3v6h-6"/></>,
  move:     <><path d="M12 3v18M3 12h18"/><path d="M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></>,
  pause:    <path d="M8 5v14M16 5v14"/>,
  carts:    <g strokeWidth="1.3"><path d="M3 8.6L12.8 3.9 22.6 8.4 13.4 14z"/><path d="M3 8.6v1.8L13.4 16l9.2-5.8V8.4M13.4 14v2"/><path d="M4.4 7.9V3.2c0-1.3.9-1.7 1.9-1.1l2.7 1.6c1.1.6 1.6 1.6 1.6 2.9v5.8"/><path d="M8.8 13.6L5.2 18.2M10.8 14.7L5.2 18.2"/><ellipse cx="4" cy="19.2" rx="1.7" ry="1.1"/><circle r="1.9" transform="matrix(.84 -.16 0 1 4.4 12.9)" fill="currentColor" stroke="none"/><circle r="1.9" transform="matrix(.84 -.16 0 1 13.4 17.8)" fill="currentColor" stroke="none"/><circle r="1.9" transform="matrix(.84 -.16 0 1 21.3 12.7)" fill="currentColor" stroke="none"/></g>,
  route:    <><circle cx="5" cy="19" r="2"/><path d="M7 19h6a5 5 0 0 0 5-5V5"/><path d="M14.5 8.5L18 5l3.5 3.5"/></>,
  aisle:    <><path d="M4 3v18M20 3v18"/><path d="M12 4v3M12 10.5v3M12 17v3"/></>,
  lift:     <><path d="M5 3v18M5 17h14"/><path d="M14 13V4M11 7l3-3 3 3"/></>,
  forks:    <g strokeWidth="1.3"><path d="M2.6 6.4V15.5L12.6 21.5 15 20.2 5 14.1V5z"/><path d="M9.4 2.9V12L19.4 18 21.8 16.7 11.8 10.6V1.5z"/><path d="M5 9.3L9.4 7M5 12.2L9.4 9.9"/></g>,
  accessories: <path d="M4 8.5h4.3a2.4 2.4 0 1 1 4.4 0H17v4.3a2.4 2.4 0 1 1 0 4.4V21.5H4z"/>,
  compare:  <><rect x="3" y="7" width="8" height="12" rx="1.5"/><rect x="13" y="4" width="8" height="15" rx="1.5"/></>,
} as const

export type IconName = keyof typeof paths

export default function Icon({ name, size = 14, className }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[name]}
    </svg>
  )
}
