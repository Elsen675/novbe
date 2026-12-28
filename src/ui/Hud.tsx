import { useEffect, useRef, useState } from 'react'
import { METER_NAMES } from '../content/ui'
import { player, stats } from '../office/state'
import { roomAt } from '../office/layout'
import { check } from '../sim/conditions'
import { useGame, useSim } from '../store/game'
import { play, setHum, setVolume } from './audio'
import { Act } from './bits'

export function TopBar() {
  const sim = useSim()
  const { paused, settings, handover, wait, screen, setScreen, open, goTool } = useGame()
  const calls = sim.calls.filter((c) => !c.read).length
  return (
    <div className="topbar">
      <div className="clock"><b className="mono">{sim.clock(sim.t).slice(0, 5)}</b><small>{paused ? 'Vaxt dayanıb' : settings.mode === 'calm' ? 'Sakit rejim' : 'Real rejim'}</small></div>
      <div className="meters">{(['business', 'data', 'trust'] as const).map((m) => <div key={m} title={METER_NAMES[m]} className={sim.meters[m] < 35 ? 'low' : ''}><span>{METER_NAMES[m]}</span><div className="meter"><i style={{ width: `${sim.meters[m]}%` }} /></div><b>{Math.round(sim.meters[m])}</b></div>)}</div>
      <div className="grow" />
      {calls > 0 && <button className="btn ring" onClick={() => goTool('phone')}>☎ {calls} zəng</button>}
      <button className="btn" onClick={() => wait(5)} title="Yeni siqnal gəlsə, dayanır">5 dəq gözlə</button>
      <button className="btn" onClick={() => open({ kind: 'playbook' })}>Təlimat <kbd>T</kbd></button>
      {screen === 'tools' && <button className="btn" onClick={() => setScreen('office')}>Masadan qalx <kbd>Esc</kbd></button>}
      <Act confirm="İşin bitdi? Açıq qalan iş varsa, hücum davam edəcək." onClick={handover}>Növbəni təhvil ver</Act>
    </div>
  )
}

export function Tasks() {
  const sim = useSim()
  const list = sim.spec.tasks
  if (!list.length) return null
  const i = list.findIndex((t) => !check(sim, t.done))
  return (
    <div className="tasks">
      {i < 0 ? <><b>Hamısı hazırdır</b><p>"Növbəni təhvil ver" düyməsini bas və hesabata bax.</p></> : <><small>{list.filter((t) => check(sim, t.done)).length + 1} / {list.length}</small><b>{list[i]!.text}</b><p>{list[i]!.how}</p></>}
    </div>
  )
}

export function OfficeHud() {
  const { prompt, overlay, settings } = useGame()
  const [locked, setLocked] = useState(false)
  const [fps, setFps] = useState('')
  useEffect(() => {
    const f = () => setLocked(!!document.pointerLockElement)
    document.addEventListener('pointerlockchange', f)
    return () => document.removeEventListener('pointerlockchange', f)
  }, [])
  useEffect(() => {
    if (!settings.fps) { setFps(''); return }
    const id = setInterval(() => setFps(`${stats.fps} FPS · ${stats.calls} çəkim · ${Math.round(stats.triangles / 1000)} min üçbucaq`), 500)
    return () => clearInterval(id)
  }, [settings.fps])
  return (
    <>
      {!overlay && <div className="cross" aria-hidden />}
      {!overlay && <div className="prompt" role="status">{prompt ? <><kbd>E</kbd> {prompt}</> : !locked && <span>Ətrafa baxmaq üçün ekrana kliklə</span>}</div>}
      {fps && <div className="fps mono">{fps}</div>}
    </>
  )
}

export function Toast() {
  const toast = useGame((s) => s.toast)
  const [show, setShow] = useState(false)
  useEffect(() => {
    if (!toast) return
    setShow(true)
    const id = setTimeout(() => setShow(false), 3500 + toast.text.length * 35)
    return () => clearTimeout(id)
  }, [toast])
  return <div className={`toast ${show ? 'show' : ''} ${toast?.bad ? 'bad' : ''}`} role="status" aria-live="polite">{show ? toast?.text : ''}</div>
}

/** Səslər dünyanın vəziyyətinə bağlıdır */
export function Sounds() {
  const rev = useGame((s) => s.rev)
  const { sim, settings, screen } = useGame()
  const seen = useRef({ sim: null as unknown, tickets: 0, calls: 0, down: 0 })
  useEffect(() => { setVolume(settings.volume) }, [settings.volume, screen])
  useEffect(() => {
    if (!sim) return
    const now = { sim: sim as unknown, tickets: sim.tickets.length, calls: sim.calls.length, down: Object.values(sim.devices).filter((d) => d.encrypted).length }
    const old = seen.current
    seen.current = now
    if (old.sim !== sim || sim.over) return
    if (now.down > old.down) play('bad')
    else if (now.calls > old.calls) play('ring')
    else if (now.tickets > old.tickets) play('ticket')
  }, [rev, sim])
  useEffect(() => {
    const id = setInterval(() => {
      const g = useGame.getState()
      if (!g.sim || g.screen === 'menu' || g.screen === 'report') return setHum(0)
      if (!navigator.userActivation?.hasBeenActive) return
      const r = roomAt(player.x, player.z)
      setHum(r === 'server' ? 0.5 : r === 'soc' ? 0.07 : 0.03)
    }, 600)
    return () => clearInterval(id)
  }, [])
  return null
}
