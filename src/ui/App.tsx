import { lazy, Suspense, useEffect } from 'react'
import { TOOLS } from '../content/ui'
import { TOOL_VIEWS } from '../tools'
import { noteInput, useGame, useSim } from '../store/game'
import { play } from './audio'
import { Icon } from './bits'
import { OfficeHud, Sounds, Tasks, Toast, TopBar } from './Hud'
import { Menu } from './Menu'
import { Overlays } from './Overlays'
import { Report } from './Report'

const Office = lazy(() => import('../office/Office').then((m) => ({ default: m.Office })))

function Desktop() {
  const sim = useSim()
  const { tool, goTool, open } = useGame()
  const View = TOOL_VIEWS[tool]
  const badge: Partial<Record<string, number>> = { tickets: sim.tickets.filter((t) => t.status === 'new').length, phone: sim.calls.filter((c) => !c.read).length, notebook: sim.pins.length }
  return (
    <div className="desktop">
      <nav className="dock" aria-label="Alətlər">
        {TOOLS.filter((t) => TOOL_VIEWS[t.id]).map((t) => <button key={t.id} aria-current={tool === t.id} onClick={() => goTool(t.id)}><Icon d={t.icon} /><span>{t.name}</span>{!!badge[t.id] && <i>{badge[t.id]}</i>}</button>)}
        <button onClick={() => open({ kind: 'glossary' })}><Icon d="M4 5c3-1.500 6-1 8 1 2-2 5-2.500 8-1v14c-3-1.500-6-1-8 1-2-2-5-2.500-8-1zM12 6v14" /><span>Lüğət</span></button>
      </nav>
      <div className="stage"><Tasks />{View && <View />}</div>
    </div>
  )
}

export function App() {
  const screen = useGame((s) => s.screen)
  const has = useGame((s) => !!s.sim)
  useEffect(() => {
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      useGame.getState().step(now - last)
      last = now
    }, 120)
    const typing = (e: KeyboardEvent) => {
      noteInput()
      const g = useGame.getState()
      const field = e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)
      if (field && e.key.length === 1) play('key')
      if (e.key === 'Escape') {
        if (g.overlay) { if (g.overlay.kind !== 'brief') { e.preventDefault(); g.open(null) } }
        else if (g.screen === 'tools') g.setScreen('office')
        else if (g.screen === 'office') g.open({ kind: 'pause' })
      } else if (e.code === 'KeyT' && !field && !e.ctrlKey && !e.metaKey && !e.altKey && (g.screen === 'office' || g.screen === 'tools')) {
        if (!g.overlay) g.open({ kind: 'playbook' })
        else if (g.overlay.kind === 'playbook') g.open(null)
      }
    }
    // Siçan kilidi Esc ilə açılanda brauzer klaviatura hadisəsi vermir: fasiləni buradan açırıq
    const lock = () => {
      const g = useGame.getState()
      if (!document.pointerLockElement && g.screen === 'office' && !g.overlay) g.open({ kind: 'pause' })
    }
    const leave = () => useGame.getState().flush()
    window.addEventListener('keydown', typing)
    window.addEventListener('pointermove', noteInput)
    window.addEventListener('pointerdown', noteInput)
    window.addEventListener('wheel', noteInput, { passive: true })
    window.addEventListener('pagehide', leave)
    document.addEventListener('pointerlockchange', lock)
    return () => {
      clearInterval(id)
      window.removeEventListener('keydown', typing)
      window.removeEventListener('pointermove', noteInput)
      window.removeEventListener('pointerdown', noteInput)
      window.removeEventListener('wheel', noteInput)
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('pointerlockchange', lock)
    }
  }, [])
  return (
    <>
      {screen === 'menu' && <Menu />}
      {has && (screen === 'office' || screen === 'tools') && (
        <div className="game">
          <TopBar />
          <div className="view">
            <Suspense fallback={<p className="empty">Ofis hazırlanır…</p>}><Office /></Suspense>
            {screen === 'office' ? <><Tasks /><OfficeHud /></> : <Desktop />}
          </div>
        </div>
      )}
      {has && screen === 'report' && <Report />}
      <Overlays />
      <Toast />
      <Sounds />
    </>
  )
}
