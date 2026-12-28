import { useEffect, useState } from 'react'
import { useGame, useSim } from '../store/game'
import { Act, ToolHead } from '../ui/bits'

const PRIO: Record<string, string> = { P1: 'Kritik', P2: 'Yüksək', P3: 'Orta', P4: 'Aşağı' }
const STATUS = { new: 'Yeni', open: 'İşdə', closed: 'Bağlı' }

export function Tickets() {
  const sim = useSim()
  const { act, args, goTool } = useGame()
  const [sel, setSel] = useState<string | null>(args.tickets ?? null)
  const [note, setNote] = useState('')
  const [verdict, setVerdict] = useState<'real' | 'false' | null>(null)
  const [reason, setReason] = useState('')
  const [pins, setPins] = useState<number[]>([])
  useEffect(() => { setVerdict(null); setReason(''); setPins([]); setNote('') }, [sel])
  const list = [...sim.tickets].sort((a, b) => Number(!!a.closed) - Number(!!b.closed) || a.prio.localeCompare(b.prio) || a.t - b.t)
  const k = sim.tickets.find((x) => x.id === sel)
  return (
    <section className="tool">
      <ToolHead id="tickets"><span className="muted">{sim.tickets.filter((x) => !x.closed).length} açıq</span></ToolHead>
      <div className="split">
        <ul className="list" aria-label="Tiketlər">
          {list.map((x) => (
            <li key={x.id}><button className={`row ${sel === x.id ? 'sel' : ''} ${x.closed ? 'done' : ''}`} onClick={() => setSel(x.id)}>
              <span className={`tag ${x.prio}`}>{x.prio} {PRIO[x.prio]}</span>
              <b>{x.title}</b>
              <small>{x.id} · {sim.clock(x.t).slice(0, 5)} · {STATUS[x.status]}</small>
            </button></li>
          ))}
          {!list.length && <li className="empty">Hələ siqnal yoxdur. Gələndə burada görünəcək.</li>}
        </ul>
        {k ? (
          <article className="detail">
            <h2>{k.title}</h2>
            <p className="muted">{k.id} · {sim.clock(k.t, true)} · {PRIO[k.prio]} · {STATUS[k.status]}</p>
            <p className="body">{k.body}</p>
            {k.status === 'new' && <Act onClick={() => act({ type: 'takeTicket', ticket: k.id })}>Üzərimə götürürəm</Act>}
            {k.notes.length > 0 && <><h3>Qeydlər</h3><ul className="notes">{k.notes.map((n, i) => <li key={i}><time>{sim.clock(n.t).slice(0, 5)}</time> {n.text}</li>)}</ul></>}
            {!k.closed && (
              <form className="inline" onSubmit={(e) => { e.preventDefault(); if (note.trim() && act({ type: 'noteTicket', ticket: k.id, text: note.trim() })) setNote('') }}>
                <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Qeyd yaz" aria-label="Qeyd" maxLength={300} /><button className="btn">Əlavə et</button>
              </form>
            )}
            {k.closed ? (
              <div className="card">
                <h3>Bağlanıb: {k.closed.verdict === 'real' ? 'real hadisə' : 'yalançı həyəcan'}</h3>
                <p>{k.closed.reason || 'Səbəb yazılmayıb.'}</p>
                <p className="muted">{k.closed.pins.length} dəlil qoşulub</p>
                <Act onClick={() => act({ type: 'reopenTicket', ticket: k.id })}>Yenidən aç</Act>
              </div>
            ) : (
              <div className="card">
                <h3>Tiketi bağla</h3>
                <fieldset><legend>Təsnifat</legend>
                  <label><input type="radio" name="v" checked={verdict === 'real'} onChange={() => setVerdict('real')} /> Real hadisə</label>
                  <label><input type="radio" name="v" checked={verdict === 'false'} onChange={() => setVerdict('false')} /> Yalançı həyəcan</label>
                </fieldset>
                <fieldset><legend>Dəlillər (dəftərdən)</legend>
                  {sim.pins.length ? sim.pins.map((p) => (
                    <label key={p.id} className="pinpick"><input type="checkbox" checked={pins.includes(p.id)} onChange={(e) => setPins(e.target.checked ? [...pins, p.id] : pins.filter((x) => x !== p.id))} /> <span>{p.text}</span></label>
                  )) : <p className="muted">Dəftər boşdur. Alətlərdə tapdığın sətirləri bərkitsən, burada qoşa bilərsən. <button type="button" className="link" onClick={() => goTool('siem')}>SIEM-ə keç</button></p>}
                </fieldset>
                <label className="col">Səbəb, öz sözünlə<textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={600} placeholder="Nə gördün və niyə belə qərar verdin?" /></label>
                <Act disabled={!verdict || !reason.trim()} onClick={() => verdict && act({ type: 'closeTicket', ticket: k.id, verdict, pins, reason: reason.trim() })}>Tiketi bağla</Act>
              </div>
            )}
          </article>
        ) : <div className="detail empty">Soldan tiket seç.</div>}
      </div>
    </section>
  )
}
