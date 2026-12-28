import { useState } from 'react'
import { METER_NAMES, PHASE_NAMES } from '../content/ui'
import { SCENARIOS } from '../scenarios'
import { check } from '../sim/conditions'
import { PHASES } from '../sim/schema'
import type { LoggedAction, Sim } from '../sim/engine'
import { findEvidence } from '../sim/query'
import { useGame, useSim } from '../store/game'

function describe(sim: Sim, a: LoggedAction): string | null {
  const n = (u: string) => sim.nameOf(u)
  switch (a.type) {
    case 'lock': return `${n(a.user)} hesabını kilidlədin`
    case 'unlock': return `${n(a.user)} hesabının kilidini açdın`
    case 'resetPw': return `${n(a.user)} hesabının parolunu sıfırladın`
    case 'killSessions': return `${n(a.user)} hesabının sessiyalarını bağladın`
    case 'mfa': return `${n(a.user)} üçün MFA tələb etdin`
    case 'isolate': return `${a.device} cihazını təcrid etdin`
    case 'unisolate': return `${a.device} cihazını təcriddən çıxardın`
    case 'reimage': return `${a.device} üçün təmiz quraşdırma başlatdın`
    case 'preserve': return `${a.device} cihazından dəlil topladın`
    case 'cable': return `${a.device} kabelini çıxardın`
    case 'plug': return `${a.device} kabelini taxdın`
    case 'powerOff': return `${a.device} cihazını söndürdün`
    case 'powerOn': return `${a.device} cihazını yandırdın`
    case 'takeUsb': return 'Fləşkanı götürdün'
    case 'killProc': return `${sim.procs.find((p) => p.key === a.proc)?.name ?? 'Proses'} prosesini dayandırdın`
    case 'quarantine': return `${a.device} cihazında faylı karantinə aldın`
    case 'retract': return `"${sim.mails.find((m) => m.id === a.mail)?.subject}" məktubunu geri çəkdin`
    case 'blockSender': return `${a.from} göndərənini blokladın`
    case 'blockIp': return `${a.ip} ünvanını blokladın`
    case 'unblockIp': return `${a.ip} blokunu götürdün`
    case 'blockDomain': return `${a.domain} domenini blokladın`
    case 'unblockDomain': return `${a.domain} blokunu götürdün`
    case 'cutSeg': return `"${a.seg}" seqmentini ayırdın`
    case 'joinSeg': return `"${a.seg}" seqmentini geri qoşdun`
    case 'rateLimit': return a.on ? 'Sürət limiti qoydun' : 'Sürət limitini söndürdün'
    case 'scrub': return a.on ? 'Trafiki qoruma xidmətinə yönləndirdin' : 'Qoruma xidmətini söndürdün'
    case 'verifyBackup': return `${a.backup} nüsxəsini yoxladın`
    case 'restore': return `${a.backup} nüsxəsindən bərpa başlatdın`
    case 'closeTicket': return `${a.ticket} tiketini ${a.verdict === 'real' ? 'real hadisə' : 'yalançı həyəcan'} kimi bağladın`
    case 'talk': return `${n(a.who)} ilə danışdın`
    case 'pin': return `Bərkitdin: ${a.text.slice(0, 90)}`
    case 'hint': return 'Rauf bəydən kömək istədin'
    case 'handover': return 'Növbəni təhvil verdin'
    default: return null
  }
}

export function Report() {
  const sim = useSim()
  const { outcome: o, save, start, toMenu, reflect } = useGame()
  const [text, setText] = useState(save?.results[sim.spec.id]?.reflection ?? '')
  const [shown, setShown] = useState(false)
  const [show, setShow] = useState<string | null>(null)
  if (!o) return null
  const s = sim.spec
  const next = SCENARIOS.find((x) => x.order > s.order)
  const ev = s.evidence.filter((e) => (!e.when || check(sim, e.when)) && findEvidence(sim, e.ev).length > 0)
  const got = ev.filter((e) => sim.pins.some((p) => p.ev === e.ev))
  const lost = ev.filter((e) => !got.includes(e))
  const acts = sim.actions.map((a) => ({ t: a.at, text: describe(sim, a), mine: true, ok: true })).filter((a) => a.text)
  const line = [...sim.truth.map((t) => ({ t: t.t, text: t.text, mine: false, ok: t.ok })), ...acts].sort((a, b) => a.t - b.t || Number(a.mine) - Number(b.mine))
  const goals = o.goals.filter((g) => !g.skipped)
  return (
    <main className="report scroll">
      <div className="report-in">
        <p className="muted">Gün {s.day} · {s.title}</p>
        <h1>{s.tutorial ? 'İlk gün bitdi' : o.win ? (goals.every((g) => g.ok) ? 'Hadisə tam bağlandı' : 'Hadisə dayandırıldı, amma iz qaldı') : 'Hücumçu istədiyinə çatdı'}</h1>
        {o.loseText && <p className="lead">{o.loseText}</p>}
        {!o.win && !o.loseText && <p className="lead">Növbə bitdi, amma ən vacib iş yarımçıq qaldı. Aşağıda hansı olduğunu görəcəksən.</p>}
        {!s.tutorial && <div className="meters big">{(['business', 'data', 'trust'] as const).map((m) => <div key={m}><span>{METER_NAMES[m]}</span><div className="meter"><i style={{ width: `${o.meters[m]}%` }} /></div><b>{Math.round(o.meters[m])}</b></div>)}</div>}

        <section><h2>Əslində nə baş verdi</h2>
          {s.report.story.filter((x) => !x.when || check(sim, x.when)).map((x) => <p key={x.text}>{x.text}</p>)}
          <div className="lanes"><div className="lanehead"><b>Hücum və hadisələr</b><b>Sən</b></div>
            {line.map((l, i) => <div key={i} className={`lane ${l.mine ? 'mine' : 'theirs'}`}><time className="mono">{sim.clock(l.t).slice(0, 5)}</time><p>{l.text}{!l.ok && <em> · ✕ alınmadı, qarşısı kəsilmişdi</em>}</p></div>)}
          </div>
        </section>

        <section><h2>Nəyi tutdun, nəyi qaçırdın</h2>
          <ul className="goals">{goals.map((g) => <li key={g.id} className={g.ok ? 'ok' : 'no'}><b>{g.ok ? '✓' : '○'} {g.label}{!g.ok && ': alınmadı'}</b><p>{g.why}</p></li>)}</ul>
          <h3>Dəlillər: {got.length} / {ev.length}</h3>
          <ul className="goals">
            {got.map((e) => <li key={e.ev} className="ok"><b>✓ {e.label}</b></li>)}
            {lost.map((e) => <li key={e.ev} className="no"><b>○ {e.label}</b> <button className="link" aria-expanded={show === e.ev} onClick={() => setShow(show === e.ev ? null : e.ev)}>Bax, burada idi</button>
              {show === e.ev && <div className="was">{findEvidence(sim, e.ev).slice(0, 3).map((f, i) => <div key={i}><p className="muted">{f.tool}{f.t !== null ? ` · ${sim.clock(f.t)}` : ''}</p><pre className="raw">{context(sim, f)}</pre></div>)}</div>}</li>)}
          </ul>
          {sim.hints.length > 0 && <p className="muted">Rauf bəydən {sim.hints.length} dəfə kömək aldın. Bu, nəticəyə təsir etmir.</p>}
        </section>

        <section><h2>Niyə belə edilir</h2><p>{s.report.why}</p></section>
        <section><h2>Real həyatda</h2><p>{s.report.real}</p>{s.attack.length > 0 && <p className="muted">ATT&CK kataloqunda: {s.attack.join(', ')}</p>}</section>
        <section><h2>Hadisənin mərhələləri</h2>
          <ol className="phases">{PHASES.map((p) => { const g = goals.filter((x) => x.phase === p); return <li key={p}><b>{PHASE_NAMES[p]}</b>{g.length ? g.map((x) => <span key={x.id}>{x.ok ? '✓' : '○'} {x.label}</span>) : <span className="muted">Bu hadisədə ayrıca iş yox idi</span>}</li> })}</ol>
        </section>
        <section><h2>Öz sözünlə yaz: nə baş verdi və niyə?</h2>
          <p className="muted">Bunu heç kim qiymətləndirmir. Yazanda beyində yerinə oturur.</p>
          <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} onBlur={() => reflect(text)} aria-label="Öz izahın" maxLength={3000} />
          {shown ? <div className="card"><h3>Nümunə izah</h3><p>{s.report.sample}</p></div> : <button className="btn" disabled={text.trim().length < 20} onClick={() => { reflect(text); setShown(true) }}>Yadda saxla və nümunəni göstər</button>}
        </section>
        <div className="actions end">
          {next && (o.win || s.tutorial) && <button className="btn primary big" onClick={() => { reflect(text); start(next.id) }}>Növbəti növbə: gün {next.day}</button>}
          <button className={`btn big ${o.win || s.tutorial ? '' : 'primary'}`} onClick={() => { reflect(text); start(s.id) }}>Bu növbəni təkrar oyna</button>
          <button className="btn big" onClick={() => { reflect(text); toMenu() }}>Menyu</button>
        </div>
      </div>
    </main>
  )
}
/** Tapılmamış log sətri qonşu sətirlərlə birlikdə */
function context(sim: Sim, f: { text: string; logId?: number }): string {
  if (!f.logId) return f.text
  const i = sim.logs.findIndex((r) => r.id === f.logId)
  return sim.logs.slice(Math.max(0, i - 2), i + 3).map((r) => `${r.id === f.logId ? '►' : ' '} ${sim.clock(r.t)} ${r.source} ${r.event} ${[r.user, r.host, r.ip, r.domain].filter(Boolean).join(' ')}`).join('\n')
}
