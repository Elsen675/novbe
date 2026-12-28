import { useState } from 'react'
import { useGame, useSim } from '../store/game'
import { Act, Jump, PinButton, T, ToolHead } from '../ui/bits'

export function Accounts() {
  const sim = useSim()
  const { act, args, goTool } = useGame()
  const [f, setF] = useState('')
  const sel = args.accounts ?? ''
  const q = f.toLowerCase()
  const list = Object.values(sim.users).filter((u) => !q || `${u.id} ${u.name} ${u.dept}`.toLowerCase().includes(q))
  const u = sim.users[sel]
  const live = u ? sim.sessions.filter((s) => s.user === u.id && s.end === null) : []
  const logins = u ? sim.logs.filter((r) => r.source === 'auth' && r.user === u.id).slice(-25).reverse() : []
  const p = sim.staff.find((x) => x.id === sel)
  return (
    <section className="tool">
      <ToolHead id="accounts"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Ad, hesab və ya şöbə" aria-label="Hesab axtar" /></ToolHead>
      <div className="split">
        <ul className="list" aria-label="Hesablar">
          {list.map((x) => (
            <li key={x.id}><button className={`row ${sel === x.id ? 'sel' : ''}`} onClick={() => goTool('accounts', x.id)}>
              <b>{x.name}</b><small><span className="mono">{x.id}</span> · {x.dept}{x.admin ? ' · admin' : ''}{x.locked ? ' · kilidli' : ''}{x.mfa ? ' · MFA' : ''}</small>
            </button></li>
          ))}
        </ul>
        {u ? (
          <article className="detail">
            <h2>{u.name}</h2>
            <p className="muted"><span className="mono">{u.id}</span> · {p ? `${p.title}, ${u.dept}` : u.dept}{p?.host ? ` · ${p.host} (${p.ip})` : ''}</p>
            <dl className="kv">
              <dt>Vəziyyət</dt><dd>{u.locked ? '✕ Kilidli' : '✓ Açıq'}</dd>
              <dt>Parol</dt><dd>{u.pwResetAt === null ? 'Dəyişdirilməyib' : `Sıfırlanıb: ${sim.clock(u.pwResetAt)}`}</dd>
              <dt><T>[[mfa|MFA]]</T></dt><dd>{u.mfa ? '✓ Tələb olunur' : '– Tələb olunmur'}</dd>
            </dl>
            <div className="actions">
              {u.locked ? <Act onClick={() => act({ type: 'unlock', user: u.id })}>Kilidi aç</Act> : <Act danger confirm="Sahibi də işləyə bilməyəcək. Kilidlənsin?" onClick={() => act({ type: 'lock', user: u.id })}>Hesabı kilidlə</Act>}
              <Act onClick={() => act({ type: 'resetPw', user: u.id })}>Parolu sıfırla</Act>
              <Act disabled={!live.length} onClick={() => act({ type: 'killSessions', user: u.id })}>Sessiyaları bağla</Act>
              <Act disabled={u.mfa} onClick={() => act({ type: 'mfa', user: u.id })}>MFA tələb et</Act>
            </div>
            <h3><T>[[session|Açıq sessiyalar]]</T> ({live.length})</h3>
            {live.length ? (
              <table className="grid"><thead><tr><th>Başlayıb</th><th>Xidmət</th><th>IP</th><th>Yer</th><th>Proqram</th></tr></thead><tbody>
                {live.map((s) => <tr key={s.id}><td className="mono">{sim.clock(s.start)}</td><td>{s.service}</td><td className="mono">{s.ip}</td><td>{s.geo}</td><td>{s.agent}</td></tr>)}
              </tbody></table>
            ) : <p className="muted">Açıq sessiya yoxdur.</p>}
            <h3>Son girişlər</h3>
            <table className="grid"><thead><tr><th>Vaxt</th><th>Nəticə</th><th>IP</th><th>Təfərrüat</th><th /></tr></thead><tbody>
              {logins.map((r) => (
                <tr key={r.id}><td className="mono">{sim.clock(r.t)}</td><td>{r.event === 'login_success' ? '✓ Uğurlu' : r.event === 'login_failed' ? '✕ Uğursuz' : r.event}</td>
                  <td className="mono">{r.ip}{r.ip && !r.ip.startsWith('10.') && <> <Jump tool="rep" arg={r.ip}>Yoxla</Jump></>}</td><td className="mono small">{r.msg}</td>
                  <td><PinButton small sim={sim} kind="log" k={String(r.id)} t={r.t} text={`${sim.clock(r.t)} ${r.event} ${r.user} ${r.ip ?? ''} ${r.msg}`} ev={r.ev} /></td></tr>
              ))}
            </tbody></table>
            {!logins.length && <p className="muted">Bu hesabla giriş olmayıb.</p>}
            <Jump tool="siem" arg={`user=${u.id}`}>SIEM-də bütün logları</Jump>
          </article>
        ) : <div className="detail empty">Soldan hesab seç.</div>}
      </div>
    </section>
  )
}
