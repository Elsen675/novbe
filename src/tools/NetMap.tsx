import { useState } from 'react'
import { visibleState } from '../office/interact'
import type { Device, Sim } from '../sim/engine'
import { useGame, useSim } from '../store/game'
import { Jump, PinButton, ToolHead } from '../ui/bits'

const NAMES = { ofis: 'Ofis', server: 'Serverlər', dmz: 'DMZ (internetdən görünən)', backup: 'Ehtiyat nüsxə' }
/** Son 30 dəqiqənin əlaqələri: SIEM ilə eyni hadisələrdən */
export function links(sim: Sim, id: string) {
  const m = new Map<string, { to: string; what: string; n: number; last: number; blocked: boolean }>()
  const add = (to: string, what: string, t: number, blocked: boolean) => {
    const k = `${to}|${what}|${blocked}`, x = m.get(k)
    if (x) { x.n++; x.last = Math.max(x.last, t) } else m.set(k, { to, what, n: 1, last: t, blocked })
  }
  const d = sim.devices[id]
  for (const n of sim.nets) {
    if (n.t < sim.t - 1800) continue
    if (n.device === id) add(sim.hostOf(n.dst)?.id ?? n.domain ?? n.dst, `çıxan, port ${n.port}`, n.t, n.blocked)
    else if (d && n.dst === d.ip) add(n.device, `gələn, port ${n.port}`, n.t, n.blocked)
  }
  for (const s of sim.sessions) if (s.end === null && s.ip !== d?.ip && sim.logs.some((r) => r.ev === s.ev && r.ev && r.host === id && r.user === s.user)) add(s.ip, `açıq sessiya: ${s.user}`, s.start, false)
  return [...m.values()].sort((a, b) => b.last - a.last)
}
export function NetMap() {
  const sim = useSim()
  const { args, goTool } = useGame()
  const [f, setF] = useState(args.map ?? '')
  const [last, setLast] = useState(args.map)
  if (last !== args.map) { setLast(args.map); setF(args.map ?? '') }
  const q = f.trim().toLowerCase()
  const match = (d: Device) => !q || `${d.id} ${d.ip} ${d.label} ${d.owner ?? ''}`.toLowerCase().includes(q)
  const all = Object.values(sim.devices)
  const hits = q ? all.filter(match) : []
  const exact = all.find((d) => d.id.toLowerCase() === q || d.ip === q) ?? (hits.length === 1 ? hits[0] : undefined)
  const own = exact?.owner ? sim.staff.find((p) => p.id === exact.owner) : undefined
  return (
    <section className="tool">
      <ToolHead id="map"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Cihaz, IP və ya sahib" aria-label="Cihaz axtar" /></ToolHead>
      <div className="mapwrap">
        <div className="map scroll">
          <div className="seg net"><h3>İnternet</h3><p className="muted">Bütün xarici əlaqələr FW-01 üzərindən keçir.</p></div>
          {(['server', 'dmz', 'backup', 'ofis'] as const).map((s) => (
            <div key={s} className={`seg ${s} ${sim.cutSegs.has(s) ? 'cut' : ''}`}>
              <h3>{NAMES[s]}{sim.cutSegs.has(s) && ' · ‖ ayrılıb'}</h3>
              <div className="nodes">{all.filter((d) => d.seg === s).map((d) => {
                const st = visibleState(sim, d.id)
                return <button key={d.id} className={`node ${st ? 'odd' : ''} ${q && match(d) ? 'hit' : ''} ${q && !exact && !match(d) ? 'dim' : ''} ${exact?.id === d.id ? 'sel' : ''}`} style={st ? { background: st.color } : undefined} onClick={() => goTool('map', d.id)} title={d.label}>
                  <b>{d.id}</b>{st ? <span>{st.icon} {st.text}</span> : d.kind !== 'pc' && <span>{d.label}</span>}
                </button>
              })}</div>
            </div>
          ))}
        </div>
        {exact && (
          <aside className="side">
            <h2>{exact.id}</h2>
            <dl><dt>IP</dt><dd className="mono">{exact.ip}</dd><dt>{own ? 'Sahibi' : 'Rolu'}</dt><dd>{exact.label}{own && <><br />{own.title}, {own.dept}</>}</dd><dt>Seqment</dt><dd>{NAMES[exact.seg]}</dd><dt>Vəziyyət</dt><dd>{visibleState(sim, exact.id)?.text.toLowerCase() ?? 'işləyir'}</dd></dl>
            <PinButton sim={sim} kind="device" k={exact.id} t={sim.t} text={`Cihaz: ${exact.id}, ${exact.ip}, ${exact.label}`} />
            <p>{exact.kind !== 'net' && <><Jump tool="edr" arg={exact.id}>EDR-də aç</Jump><br /></>}<Jump tool="siem" arg={`host=${exact.id}`}>Logları</Jump>{own && <><br /><Jump tool="phone" arg={own.id}>Zəng et</Jump></>}</p>
            <h3>Son 30 dəqiqənin əlaqələri</h3>
            <ul className="plain">{links(sim, exact.id).slice(0, 14).map((l, i) => <li key={i}><span className="mono">{l.to}</span><br /><small>{l.what} · {l.n} dəfə{l.blocked ? ' · ✕ bloklanıb' : ''}</small></li>)}</ul>
          </aside>
        )}
      </div>
    </section>
  )
}
