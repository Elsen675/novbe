import { useState } from 'react'
import { NPC } from '../sim/staff'
import { useGame, useSim } from '../store/game'
import { TalkBody } from '../ui/Talk'
import { ToolHead } from '../ui/bits'

export function Phone() {
  const sim = useSim()
  const { act, args, goTool } = useGame()
  const [f, setF] = useState('')
  const who = args.phone ?? ''
  const q = f.toLowerCase()
  const people = [...Object.values(NPC).map((n) => ({ id: n.id as string, name: n.name as string, sub: n.role as string })), ...sim.staff.map((p) => ({ id: p.id, name: p.name, sub: `${p.title}, ${p.dept}` }))]
    .filter((p) => !q || `${p.name} ${p.sub} ${p.id}`.toLowerCase().includes(q))
  return (
    <section className="tool">
      <ToolHead id="phone"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Ad, hesab və ya şöbə" aria-label="İşçi axtar" /></ToolHead>
      <div className="split">
        <div className="list">
          {sim.calls.length > 0 && <><h3>Gələn zənglər</h3><ul>{[...sim.calls].reverse().map((c) => (
            <li key={c.id}><button className={`row call ${c.read ? 'done' : 'new'}`} onClick={() => { if (!c.read) act({ type: 'readCall', call: c.id }, true); goTool('phone', c.who) }}>
              <b>{c.read ? '' : '● '}{sim.nameOf(c.who)}</b><span>{c.text}</span><small>{sim.clock(c.t).slice(0, 5)}</small>
            </button></li>
          ))}</ul></>}
          <h3>Telefon kitabçası</h3>
          <ul aria-label="İşçilər">{people.map((p) => <li key={p.id}><button className={`row ${who === p.id ? 'sel' : ''}`} onClick={() => goTool('phone', p.id)}><b>{p.name}</b><small>{p.sub}</small></button></li>)}</ul>
        </div>
        {who ? <article className="detail"><h2>{sim.nameOf(who)}</h2><p className="muted">Telefonla. Üz-üzə danışmaq bəzən başqa cavab verir.</p><TalkBody key={who} who={who} person={false} /></article> : <div className="detail empty">Kimə zəng edirsən? Soldan seç.</div>}
      </div>
    </section>
  )
}
