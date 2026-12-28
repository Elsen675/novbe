import { useState } from 'react'
import { BENIGN_SITES } from '../sim/instantiate'
import { lookupReputation } from '../sim/query'
import { useGame, useSim } from '../store/game'
import { Jump, PinButton, ToolHead } from '../ui/bits'

const V = { clean: '✓ Şikayət yoxdur', unknown: '? Məlum deyil', suspicious: '! Şübhəli', malicious: '✕ Zərərli kimi tanınır' }
export function Reputation() {
  const sim = useSim()
  const { args, goTool } = useGame()
  const [text, setText] = useState(args.rep ?? '')
  const [last, setLast] = useState(args.rep)
  if (last !== args.rep) { setLast(args.rep); setText(args.rep ?? '') }
  const r = lookupReputation(sim, args.rep ?? '', BENIGN_SITES)
  return (
    <section className="tool">
      <ToolHead id="rep" />
      <form className="bar" onSubmit={(e) => { e.preventDefault(); goTool('rep', text.trim()) }}>
        <input className="search mono" value={text} onChange={(e) => setText(e.target.value)} placeholder="Domen, IP və ya fayl heşi" aria-label="Nəyi yoxlayaq" spellCheck={false} /><button className="btn primary">Yoxla</button>
      </form>
      {r ? (
        <article className="detail rep">
          <h2 className="mono wrap">{r.key}</h2>
          <p className={`verdict ${r.verdict}`}>{V[r.verdict]}</p>
          <dl className="kv">
            <dt>Növü</dt><dd>{{ domain: 'Domen', ip: 'IP ünvan', hash: 'Fayl heşi' }[r.kind]}</dd>
            {r.age && <><dt>Yaşı</dt><dd>{r.age}</dd></>}
            <dt>Qeydlər</dt><dd>{r.note}</dd>
          </dl>
          <div className="actions">
            <PinButton sim={sim} kind="rep" k={r.key} t={sim.t} text={`Reputasiya: ${r.key} · ${V[r.verdict]}${r.age ? ` · yaşı ${r.age}` : ''}`} ev={r.ev} />
            {r.kind !== 'hash' && <Jump tool="siem" arg={`${r.kind === 'ip' ? 'ip' : 'domain'}=${r.key}`}>SIEM-də axtar</Jump>}
            {r.kind !== 'hash' && <Jump tool="firewall" arg={r.key}>Firewall-da aç</Jump>}
          </div>
        </article>
      ) : <p className="empty">Məktubdan, logdan və ya fayldan bir ünvan götür və bura yaz.</p>}
    </section>
  )
}
