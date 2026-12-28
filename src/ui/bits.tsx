import { useState, type ReactNode } from 'react'
import { TERM } from '../content/glossary'
import { TOOLS } from '../content/ui'
import type { PinKind, Sim } from '../sim/engine'
import { useGame, type ToolId } from '../store/game'

/** [[id]] və [[id|söz]] lüğət keçidinə çevrilir */
export function T({ children }: { children: string }) {
  const open = useGame((s) => s.open)
  return (
    <>
      {children.split(/(\[\[[^\]]+\]\])/).map((p, i) => {
        const m = /^\[\[([^|\]]+)(?:\|([^\]]+))?\]\]$/.exec(p)
        if (!m) return p
        const t = TERM[m[1]!]
        return <button key={i} className="term" onClick={() => open({ kind: 'glossary', term: m[1]! })}>{m[2] ?? t?.az ?? m[1]}</button>
      })}
    </>
  )
}

export function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
}

export function ToolHead({ id, children }: { id: ToolId; children?: ReactNode }) {
  const t = TOOLS.find((x) => x.id === id)!
  const [show, setShow] = useState(false)
  return (
    <header className="tool-head">
      <h1>{t.name}</h1>
      <button className="q" aria-label={`${t.name}: bu nədir?`} aria-expanded={show} onClick={() => setShow(!show)}>?</button>
      {show && <p className="tool-info">{t.info}</p>}
      <div className="grow" />
      {children}
    </header>
  )
}

export function PinButton({ sim, kind, k, t, text, ev, small }: { sim: Sim; kind: PinKind; k: string; t: number; text: string; ev?: string; small?: boolean }) {
  const { pin, act } = useGame()
  const has = sim.pins.find((p) => p.kind === kind && p.key === k)
  return has
    ? <button className={`pin on ${small ? 'small' : ''}`} onClick={() => act({ type: 'unpin', pin: has.id })}>✓ Dəftərdədir</button>
    : <button className={`pin ${small ? 'small' : ''}`} onClick={() => pin(kind, k, t, text, ev)}>Dəlil kimi bərkit</button>
}

export function Act({ children, onClick, danger, disabled, confirm }: { children: ReactNode; onClick: () => void; danger?: boolean; disabled?: boolean; confirm?: string }) {
  const [ask, setAsk] = useState(false)
  if (ask)
    return (
      <span className="confirm"><span>{confirm}</span>
        <button className="btn danger" autoFocus onClick={() => { setAsk(false); onClick() }}>Bəli, et</button>
        <button className="btn" onClick={() => setAsk(false)}>Yox</button>
      </span>
    )
  return <button className={`btn ${danger ? 'danger' : ''}`} disabled={disabled} onClick={() => (confirm ? setAsk(true) : onClick())}>{children}</button>
}

/** Bir IP, domen və ya hesabı başqa alətdə açmaq */
export function Jump({ tool, arg, children }: { tool: ToolId; arg: string; children: ReactNode }) {
  const goTool = useGame((s) => s.goTool)
  const inOverlay = useGame((s) => !!s.overlay)
  return <button className="link" onClick={() => { if (inOverlay) useGame.getState().open(null); goTool(tool, arg) }}>{children}</button>
}
