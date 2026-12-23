'use client'

import { useImperativeHandle, useState, type Ref } from 'react'
import Icon from '@/src/design-system/components/Icon'
import type { LegKind, RoutePose } from '@/src/calc/driveRoute'
import type { RouteInfo } from './vehicleScene'

const LEG: Record<LegKind, string> = {
  arrive: 'Drive up', turn: 'Turn', raise: 'Raise', in: 'Back in', pick: 'Pick', out: 'Drive out',
  lower: 'Lower', turnBack: 'Turn', leave: 'Drive away', corner: 'Radius turn', about: 'Turn 180°', stop: 'Stop', loop: 'U-turn',
}
export interface RouteClock { tick: (sec: number, leg: LegKind, pose: RoutePose, playing: boolean) => void }

/**
 * The *Drive route* timeline, above the 3D toolbar: play / pause, a scrubber over the route's legs, and the
 * speed and B56.5 clearance at that moment. The clock lives here, so playing doesn't re-render the viewer.
 */
export default function RouteBar({ ref, info, speedText, clearanceText, facts, lines, warning, names, children, onPlay, onSeek }: {
  ref: Ref<RouteClock>
  info: RouteInfo
  speedText: (fps: number) => string
  clearanceText: (ft: number) => string
  /** Fixed figures for the route (e.g. the right-angle aisle). */
  facts: React.ReactNode
  /** Key to the lines on the floor, when there is more than the vehicle's own. */
  lines?: React.ReactNode
  /** Other names for its legs (a topper's stop). */
  names?: Partial<Record<LegKind, string>>
  /** Why this route doesn't work, when it doesn't. */
  warning?: string | null
  /** Choices (the turn, its radius or pick height, playback speed). */
  children?: React.ReactNode
  onPlay: (on: boolean) => void
  onSeek: (sec: number) => void
}) {
  const [now, setNow] = useState<{ sec: number; leg: LegKind; fps: number; clearanceFt: number; playing: boolean }>(
    { sec: 0, leg: 'arrive', fps: info.first.speedFps, clearanceFt: info.first.clearanceFt, playing: false })
  useImperativeHandle(ref, () => ({
    tick: (sec, leg, pose, playing) => setNow({ sec, leg, fps: pose.speedFps, clearanceFt: pose.clearanceFt, playing }),
  }), [])
  const legName = (k: LegKind) => names?.[k] ?? LEG[k]
  return (
    <div className="v3d-panel v3d-route" role="group" aria-label="Drive route">
      {children && <div className="v3d-route-opts">{children}</div>}
      <div className="v3d-route-top">
        <button type="button" className="v3d-tool v3d-route-play" aria-label={now.playing ? 'Pause' : 'Play'} onClick={() => onPlay(!now.playing)}>
          <Icon name={now.playing ? 'pause' : 'play'} size={18} />
        </button>
        <dl>
          <div><dt>Speed</dt><dd>{speedText(now.fps)}</dd></div>
          <div><dt>Clearance</dt><dd>{clearanceText(now.clearanceFt)}</dd></div>
          {facts}
        </dl>
      </div>
      {lines && <div className="v3d-lines">{lines}</div>}
      {warning && <p className="v3d-note" role="status">{warning}</p>}
      <div className="v3d-route-line">
        <input type="range" min={0} max={info.sec} step={0.05} value={now.sec} aria-label="Route position"
          aria-valuetext={`${legName(now.leg)}, ${now.sec.toFixed(1)} of ${info.sec.toFixed(1)} seconds`} onChange={e => onSeek(+e.target.value)} />
        <div className="v3d-route-legs">
          {info.legs.map(l => (
            <button key={l.kind} type="button" className={l.kind === now.leg ? 'on' : ''} style={{ flexGrow: l.sec }}
              title={legName(l.kind)} onClick={() => onSeek(l.start + 0.001)}>{legName(l.kind)}</button>
          ))}
        </div>
      </div>
    </div>
  )
}
