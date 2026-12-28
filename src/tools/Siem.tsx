import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import type { LogRow, Sim } from '../sim/engine'
import { parseQuery, searchLogs } from '../sim/query'
import { LOG_SOURCES } from '../sim/schema'
import { useGame, useSim } from '../store/game'
import { Jump, PinButton, ToolHead } from '../ui/bits'

const SRC: Record<string, string> = { auth: 'Girişlər', proxy: 'Veb (proxy)', mail: 'Poçt', edr: 'Kompüterlər', firewall: 'Firewall', door: 'Qapı kartları', server: 'Serverlər', backup: 'Nüsxələr', web: 'Sayt' }
export const logText = (sim: Sim, r: LogRow) => `${sim.clock(r.t)} ${r.event} ${[r.user, r.host, r.ip, r.domain].filter(Boolean).join(' ')} ${r.msg}`

export function Siem() {
  const sim = useSim()
  const { args, goTool } = useGame()
  const q = args.siem ?? ''
  const setQ = (v: string) => goTool('siem', v)
  const dq = useDeferredValue(q)
  const [limit, setLimit] = useState(150)
  const [sel, setSel] = useState<number | null>(null)
  const [group, setGroup] = useState<'' | 'user' | 'host' | 'ip' | 'event' | 'domain'>('')
  useEffect(() => { setLimit(150); setSel(null) }, [dq])
  const rows = useMemo(() => searchLogs(sim, dq).reverse(), [sim, dq, sim.logs.length, sim.t])
  const err = parseQuery(q).error
  const cur = sim.logs.find((r) => r.id === sel)
  const add = (k: string, v: string) => setQ(`${q} ${k}=${v.includes(' ') ? `"${v}"` : v}`.trim())
  const src = /(?:^|\s)source=(\w+)/.exec(q)?.[1] ?? ''
  const groups = useMemo(() => {
    if (!group) return []
    const m = new Map<string, number>()
    for (const r of rows) { const v = r[group]; if (v) m.set(v, (m.get(v) ?? 0) + 1) }
    return [...m].sort((a, b) => b[1] - a[1]).slice(0, 60)
  }, [rows, group])
  return (
    <section className="tool">
      <ToolHead id="siem"><span className="muted">{rows.length} sətir</span></ToolHead>
      <div className="bar">
        <input className="search mono" value={q} onChange={(e) => setQ(e.target.value)} placeholder="user=aysel.q event=login_failed last=30m" aria-label="Log axtarışı" spellCheck={false} />
        <select aria-label="Mənbə" value={src} onChange={(e) => setQ(`${q.replace(/(?:^|\s)source=\w+/, '')}${e.target.value ? ` source=${e.target.value}` : ''}`.trim())}>
          <option value="">Bütün mənbələr</option>
          {LOG_SOURCES.map((s) => <option key={s} value={s}>{SRC[s]}</option>)}
        </select>
        <select aria-label="Vaxt" value={/last=(\S+)/.exec(q)?.[1] ?? ''} onChange={(e) => setQ(`${q.replace(/(?:^|\s)last=\S+/, '')}${e.target.value ? ` last=${e.target.value}` : ''}`.trim())}>
          <option value="">Bütün vaxt</option><option value="15m">Son 15 dəqiqə</option><option value="30m">Son 30 dəqiqə</option><option value="1h">Son 1 saat</option><option value="3h">Son 3 saat</option>
        </select>
        <select aria-label="Qruplaşdır" value={group} onChange={(e) => setGroup(e.target.value as typeof group)}>
          <option value="">Qruplaşdırma yoxdur</option><option value="user">İstifadəçiyə görə say</option><option value="host">Cihaza görə say</option><option value="ip">IP-yə görə say</option><option value="event">Hadisəyə görə say</option><option value="domain">Domenə görə say</option>
        </select>
        {q && <button className="btn" onClick={() => setQ('')}>Təmizlə</button>}
      </div>
      {err ? <p className="hintline warn">{err}</p> : <p className="hintline">Söz yaz, ya da açar=dəyər: <code>user</code> <code>host</code> <code>ip</code> <code>event</code> <code>domain</code> <code>source</code>. Çıxarmaq üçün qarşısına <code>-</code> qoy, naməlum hissə üçün <code>*</code>.</p>}
      <div className={`logs-wrap ${cur ? 'with-side' : ''}`}>
        <div className="scroll">
          {group ? (
            <table className="grid"><thead><tr><th>Dəyər</th><th>Say</th></tr></thead><tbody>
              {groups.map(([v, n]) => <tr key={v}><td><button className="link mono" onClick={() => { setGroup(''); add(group, v) }}>{v}</button></td><td className="num">{n}</td></tr>)}
            </tbody></table>
          ) : (
            <table className="grid logs mono"><thead><tr><th>Vaxt</th><th>Hadisə</th><th>İstifadəçi</th><th>Cihaz</th><th>IP</th><th>Təfərrüat</th></tr></thead><tbody>
              {rows.slice(0, limit).map((r) => (
                <tr key={r.id} className={`${sel === r.id ? 'sel' : ''} ${sim.pins.some((p) => p.kind === 'log' && p.key === String(r.id)) ? 'pinned' : ''}`} onClick={() => setSel(r.id)}>
                  <td><button className="cellbtn" onClick={() => setSel(r.id)} aria-label={`Sətri aç ${sim.clock(r.t)}`}>{sim.clock(r.t)}</button></td><td>{r.event}</td><td>{r.user}</td><td>{r.host}</td><td>{r.ip}</td><td className="msg">{r.domain && !r.msg.includes(r.domain) ? `${r.domain} ` : ''}{r.msg}</td>
                </tr>
              ))}
            </tbody></table>
          )}
          {!rows.length && <p className="empty">Bu sorğuya uyğun sətir yoxdur. Şərtlərdən birini sil və ya adı yoxla.</p>}
          {!group && rows.length > limit && <button className="btn more" onClick={() => setLimit(limit + 300)}>Daha köhnə sətirlər ({rows.length - limit})</button>}
        </div>
        {cur && (
          <aside className="side">
            <h2>Log sətri</h2>
            <dl>
              <dt>Vaxt</dt><dd className="mono">{sim.clock(cur.t, true)}</dd>
              <dt>Mənbə</dt><dd>{SRC[cur.source]}</dd>
              <dt>Hadisə</dt><dd><button className="link mono" onClick={() => add('event', cur.event)}>{cur.event}</button></dd>
              {cur.user && <><dt>İstifadəçi</dt><dd><button className="link mono" onClick={() => add('user', cur.user!)}>{cur.user}</button><br /><Jump tool="accounts" arg={cur.user}>Hesabını aç</Jump></dd></>}
              {cur.host && <><dt>Cihaz</dt><dd><button className="link mono" onClick={() => add('host', cur.host!)}>{cur.host}</button><br /><Jump tool="map" arg={cur.host}>Xəritədə göstər</Jump></dd></>}
              {cur.ip && <><dt>IP</dt><dd><button className="link mono" onClick={() => add('ip', cur.ip!)}>{cur.ip}</button><br />{cur.ip.startsWith('10.') ? <Jump tool="map" arg={cur.ip}>Kimindir?</Jump> : <Jump tool="rep" arg={cur.ip}>Reputasiyası</Jump>}</dd></>}
              {cur.domain && <><dt>Domen</dt><dd><button className="link mono" onClick={() => add('domain', cur.domain!)}>{cur.domain}</button><br /><Jump tool="rep" arg={cur.domain}>Reputasiyası</Jump></dd></>}
            </dl>
            <pre className="raw">{cur.msg}</pre>
            <PinButton sim={sim} kind="log" k={String(cur.id)} t={cur.t} text={logText(sim, cur)} ev={cur.ev} />
            <button className="btn" onClick={() => setSel(null)}>Bağla</button>
          </aside>
        )}
      </div>
    </section>
  )
}
