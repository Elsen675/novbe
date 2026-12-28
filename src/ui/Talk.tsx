import { useState } from 'react'
import { plainAnswer } from '../content/ui'
import { check } from '../sim/conditions'
import { hashSeed } from '../sim/rng'
import { useGame, useSim } from '../store/game'
import { PinButton } from './bits'

const NPC_OPEN: Record<string, string> = { rauf: 'Eşidirəm. Kömək lazımdırsa, de.', rehber: 'Buyurun. Qısa və aydın danışaq.', qebul: 'Salam, ay bala. Nə lazımdır?' }

export function TalkBody({ who, person }: { who: string; person: boolean }) {
  const sim = useSim()
  const act = useGame((s) => s.act)
  const [said, setSaid] = useState<string[]>([])
  const d = sim.spec.dialogs.find((x) => x.who === who)
  const nodes = d?.nodes.filter((n) => !n.when || check(sim, n.when)) ?? []
  const spoken = d?.nodes.filter((n) => said.includes(n.id) || sim.talked.has(`${who}/${n.id}`)) ?? []
  const [plain, setPlain] = useState(false)
  const hints = who === 'rauf' ? sim.hints : []
  return (
    <div className="talk">
      <p className="say">{d?.open ?? NPC_OPEN[who] ?? 'Bəli, eşidirəm.'}</p>
      {spoken.map((n) => {
        const inPerson = person || sim.talked.has(`${who}/${n.id}/person`)
        const a = inPerson && n.aPerson ? n.aPerson : n.a
        const ev = !n.evPerson || inPerson ? n.ev : undefined
        return <div key={n.id}><p className="ask">{n.q}</p><p className="say">{a}</p><PinButton small sim={sim} kind="dialog" k={`${who}/${n.id}${n.evPerson && !inPerson ? '/tel' : ''}`} t={sim.t} text={`${sim.nameOf(who)}: "${a}"`} ev={ev} /></div>
      })}
      {plain && <><p className="ask">Bu gün qeyri-adi nəsə görmüsən?</p><p className="say">{plainAnswer(hashSeed(who, sim.opts.seed))}</p></>}
      {hints.map((h, i) => <p key={i} className="say">{h.text}</p>)}
      <div className="asks">
        {nodes.filter((n) => !spoken.includes(n) || (person && n.aPerson && !sim.talked.has(`${who}/${n.id}/person`))).map((n) => (
          <button key={n.id} onClick={() => { if (act({ type: 'talk', who, node: n.id, person }, true)) setSaid([...said, n.id]) }}>{n.q}</button>
        ))}
        {who !== 'rauf' && who !== 'rehber' && !plain && <button onClick={() => setPlain(true)}>Bu gün qeyri-adi nəsə görmüsən?</button>}
        {who === 'rauf' && <button onClick={() => act({ type: 'hint' }, true) || useGame.getState().say('Rauf bəy: "Bundan artığını deyə bilmərəm, qalanı səndədir."')}>İlişmişəm, kömək edin</button>}
      </div>
    </div>
  )
}
