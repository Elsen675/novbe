import { useState } from 'react'
import { useGame, useSim } from '../store/game'
import { Act, Jump, PinButton, T, ToolHead } from '../ui/bits'

const RES: Record<string, string> = { pass: '✓ pass', fail: '✕ fail', none: '– none' }
export function MailTool() {
  const sim = useSim()
  const { act, args, goTool } = useGame()
  const [f, setF] = useState('')
  const [head, setHead] = useState(true)
  const sel = args.mail ?? ''
  const q = f.toLowerCase()
  const list = [...sim.mails].reverse().filter((m) => !q || `${m.from} ${m.fromName} ${m.subject} ${m.to.join(' ')} ${m.replyTo}`.toLowerCase().includes(q))
  const m = sim.mails.find((x) => x.id === sel)
  const dom = m?.from.split('@')[1] ?? ''
  return (
    <section className="tool">
      <ToolHead id="mail"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Göndərən, mövzu və ya alan" aria-label="Məktub axtar" /></ToolHead>
      <div className="split">
        <ul className="list" aria-label="Məktublar">
          {list.slice(0, 120).map((x) => (
            <li key={x.id}><button className={`row ${sel === x.id ? 'sel' : ''} ${x.retracted ? 'done' : ''}`} onClick={() => goTool('mail', x.id)}>
              <b>{x.subject}</b><span>{x.fromName}</span><small>{sim.clock(x.t).slice(0, 5)} · {x.to.length > 1 ? `${x.to.length} alan` : x.to[0]}{x.retracted ? ' · geri çəkilib' : ''}</small>
            </button></li>
          ))}
          {!list.length && <li className="empty">Belə məktub tapılmadı.</li>}
        </ul>
        {m ? (
          <article className="detail">
            <h2>{m.subject}</h2>
            <p className="muted">{m.fromName} · {sim.clock(m.t, true)}</p>
            <div className="tabs"><button aria-pressed={head} onClick={() => setHead(true)}>Başlıqlar</button><button aria-pressed={!head} onClick={() => setHead(false)}>Məktubun mətni</button></div>
            {head ? (
              <dl className="kv">
                <dt>From</dt><dd className="mono">"{m.fromName}" &lt;{m.from}&gt;</dd>
                <dt><T>[[replyto|Reply-To]]</T></dt><dd className="mono">{m.replyTo}</dd>
                <dt>Göndərən server</dt><dd className="mono">{m.ip} <Jump tool="rep" arg={m.ip}>Yoxla</Jump></dd>
                <dt><T>[[spf|SPF]]</T></dt><dd className="mono">{RES[m.spf]}</dd>
                <dt><T>[[dkim|DKIM]]</T></dt><dd className="mono">{RES[m.dkim]}</dd>
                <dt><T>[[dmarc|DMARC]]</T></dt><dd className="mono">{RES[m.dmarc]}</dd>
              </dl>
            ) : <div className="mailbody">{m.body}{m.links.map((l) => <p key={l.url}><span className="fakelink">{l.text}</span></p>)}</div>}
            {m.links.length > 0 && <><h3>Keçidlərin əsl ünvanı</h3><ul className="plain">{m.links.map((l) => { const d = /^https?:\/\/([^/?]+)/.exec(l.url)?.[1] ?? ''; return <li key={l.url}>"{l.text}" → <span className="mono">{l.url}</span> <Jump tool="rep" arg={d}>Domeni yoxla</Jump> <Jump tool="siem" arg={`domain=${d}`}>Kim girib?</Jump></li> })}</ul></>}
            {m.attachments.length > 0 && <><h3>Əlavələr</h3><ul className="plain">{m.attachments.map((a) => <li key={a.hash}>{a.name} <span className="mono muted">{a.hash.slice(0, 16)}…</span> <Jump tool="rep" arg={a.hash}>Heşi yoxla</Jump></li>)}</ul></>}
            <h3>Alanlar ({m.to.length})</h3>
            <p className="mono small">{m.to.slice(0, 12).join(', ')}{m.to.length > 12 ? ` və daha ${m.to.length - 12} nəfər` : ''}</p>
            <div className="actions">
              <PinButton sim={sim} kind="mail" k={m.id} t={m.t} text={`${sim.clock(m.t)} Məktub: ${m.from} · "${m.subject}" · SPF ${m.spf}, DMARC ${m.dmarc}`} ev={m.ev} />
              <Act disabled={m.retracted} onClick={() => act({ type: 'retract', mail: m.id })}>{m.retracted ? 'Geri çəkilib' : 'Hamıdan geri çək'}</Act>
              <Act disabled={sim.blockedSenders.has(m.from)} onClick={() => act({ type: 'blockSender', from: m.from })}>Göndərəni blokla</Act>
              <Act disabled={sim.blockedSenders.has(dom)} confirm={`@${dom} ünvanlarının hamısı bloklansın?`} onClick={() => act({ type: 'blockSender', from: dom })}>Göndərən domeni blokla</Act>
            </div>
          </article>
        ) : <div className="detail empty">Soldan məktub seç.</div>}
      </div>
    </section>
  )
}
