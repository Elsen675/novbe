import { useState } from 'react'
import { visibleState } from '../office/interact'
import type { Proc } from '../sim/engine'
import { useGame, useSim } from '../store/game'
import { Act, Jump, PinButton, T, ToolHead } from '../ui/bits'

const FILE: Record<string, string> = { create: 'yarandı', modify: 'dəyişdi', delete: 'silindi', read: 'oxundu' }
export function Edr() {
  const sim = useSim()
  const { act, args, goTool } = useGame()
  const [f, setF] = useState('')
  const [tab, setTab] = useState<'tree' | 'files' | 'net'>('tree')
  const [open, setOpen] = useState<string | null>(null)
  const sel = args.edr ?? ''
  const q = f.toLowerCase()
  const list = Object.values(sim.devices).filter((d) => d.kind !== 'net' && (!q || `${d.id} ${d.ip} ${d.label} ${d.owner ?? ''}`.toLowerCase().includes(q)))
  const d = sim.devices[sel]
  const procs = d ? sim.procs.filter((p) => p.device === d.id) : []
  const files = d ? sim.files.filter((x) => x.device === d.id).reverse() : []
  const nets = d ? sim.nets.filter((x) => x.device === d.id).slice(-60).reverse() : []
  const st = d && visibleState(sim, d.id)
  const roots = procs.filter((p) => !p.parent || !procs.some((x) => x.key === p.parent))
  const node = (p: Proc, seen: Proc[] = []) => {
    const dead = p.end !== null || d!.off
    const kids = procs.filter((x) => x.parent === p.key && !seen.includes(x))
    return (
      <li key={p.pid}>
        <div className={`proc ${dead ? 'dead' : ''}`}>
          <button className="link mono" aria-expanded={open === p.key + p.pid} onClick={() => setOpen(open === p.key + p.pid ? null : p.key + p.pid)}>{p.name}</button>
          <small className="muted">pid {p.pid} · {p.user} · {sim.clock(p.start).slice(0, 5)}{p.signed ? '' : ' · ! imzasız'}{dead ? ' · dayanıb' : ''}</small>
        </div>
        {open === p.key + p.pid && (
          <div className="card">
            <dl className="kv"><dt>Yeri</dt><dd className="mono">{p.path}</dd><dt>Əmr</dt><dd className="mono">{p.cmd}</dd><dt><T>[[hash|Heş]]</T></dt><dd className="mono">{p.hash} <Jump tool="rep" arg={p.hash}>Yoxla</Jump></dd><dt>İmza</dt><dd>{p.signed ? '✓ Tanınan nəşriyyatçı' : '! İmza yoxdur'}</dd></dl>
            <div className="actions">
              <PinButton sim={sim} kind="proc" k={`${p.key}/${p.pid}`} t={p.start} text={`${sim.clock(p.start)} ${p.device}: ${p.name}, işə salan: ${procs.find((x) => x.key === p.parent)?.name ?? 'sistem'}${p.signed ? '' : ', imzasız'}`} ev={p.ev} />
              <Act disabled={dead} onClick={() => act({ type: 'killProc', proc: p.key })}>Prosesi dayandır</Act>
            </div>
          </div>
        )}
        {kids.length > 0 && <ul>{kids.map((k) => node(k, [...seen, p]))}</ul>}
      </li>
    )
  }
  return (
    <section className="tool">
      <ToolHead id="edr"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Cihaz, sahib və ya IP" aria-label="Cihaz axtar" /></ToolHead>
      <div className="split">
        <ul className="list" aria-label="Cihazlar">{list.map((x) => { const s = visibleState(sim, x.id); return (
          <li key={x.id}><button className={`row ${sel === x.id ? 'sel' : ''}`} onClick={() => goTool('edr', x.id)}><b className="mono">{x.id}</b><small>{x.label}{s && s.icon !== '?' ? ` · ${s.icon} ${s.text.toLowerCase()}` : ''}</small></button></li>) })}</ul>
        {d ? (
          <article className="detail">
            <h2>{d.id} · {d.label}</h2>
            <p className="muted"><span className="mono">{d.ip}</span> · {st && st.icon !== '?' ? `${st.icon} ${st.text.toLowerCase()}` : '✓ agent işləyir'}{d.busyUntil !== null ? `, bitməsinə ${Math.max(1, Math.ceil((d.busyUntil - sim.t) / 60))} dəq` : ''}{d.preserved ? ' · dəlil toplanıb' : ''}</p>
            <div className="actions">
              {d.isolated ? <Act onClick={() => act({ type: 'unisolate', device: d.id })}>Təcriddən çıxar</Act> : <Act confirm={d.kind === 'server' ? 'Bu serverdən asılı hər iş dayanacaq. Təcrid edilsin?' : 'İşçi şəbəkəsiz qalacaq. Təcrid edilsin?'} onClick={() => act({ type: 'isolate', device: d.id })}>Təcrid et</Act>}
              <Act disabled={d.preserved || d.off} onClick={() => act({ type: 'preserve', device: d.id })}>Yaddaşdan dəlil topla</Act>
              {d.kind === 'pc' && <Act danger confirm="Kompüterdəki hər şey silinəcək. Dəlil toplamısan?" disabled={!!d.busyWith} onClick={() => act({ type: 'reimage', device: d.id })}>Təmiz qur</Act>}
            </div>
            <div className="tabs"><button aria-pressed={tab === 'tree'} onClick={() => setTab('tree')}>Proses ağacı ({procs.filter((p) => p.end === null).length})</button><button aria-pressed={tab === 'files'} onClick={() => setTab('files')}>Fayllar ({files.length})</button><button aria-pressed={tab === 'net'} onClick={() => setTab('net')}>Şəbəkə ({nets.length})</button></div>
            {tab === 'tree' && <ul className="tree">{roots.map((p) => node(p))}</ul>}
            {tab === 'files' && (files.length ? <table className="grid"><thead><tr><th>Vaxt</th><th>Nə oldu</th><th>Fayl</th><th /></tr></thead><tbody>{files.map((x, i) => (
              <tr key={i}><td className="mono">{sim.clock(x.t)}</td><td>{FILE[x.action]}{x.quarantined ? ' · karantində' : ''}</td><td className="mono wrap">{x.path}{x.hash && <><br /><Jump tool="rep" arg={x.hash}>{x.hash.slice(0, 16)}…</Jump></>}</td>
                <td><PinButton small sim={sim} kind="file" k={`${d.id}/${x.t}/${x.path}`} t={x.t} text={`${sim.clock(x.t)} ${d.id}: ${x.path} ${FILE[x.action]}`} ev={x.ev} /> {x.hash && x.action === 'create' && <Act disabled={x.quarantined} onClick={() => act({ type: 'quarantine', device: d.id, hash: x.hash! })}>Karantinə al</Act>}</td></tr>))}</tbody></table> : <p className="empty">Son saatlarda diqqətçəkən fayl dəyişikliyi yoxdur.</p>)}
            {tab === 'net' && (nets.length ? <table className="grid"><thead><tr><th>Vaxt</th><th>Hara</th><th>Port</th><th>Həcm</th><th>Proqram</th><th /></tr></thead><tbody>{nets.map((x, i) => (
              <tr key={i}><td className="mono">{sim.clock(x.t)}</td><td className="mono wrap"><Jump tool={x.dst.startsWith('10.') ? 'map' : 'rep'} arg={x.domain ?? x.dst}>{x.domain ?? sim.hostOf(x.dst)?.id ?? x.dst}</Jump>{x.blocked && ' ✕'}</td><td>{x.port}</td><td>{x.mb} MB</td><td className="mono">{x.proc ?? '?'}</td>
                <td><PinButton small sim={sim} kind="net" k={`${d.id}/${x.t}/${x.dst}`} t={x.t} text={`${sim.clock(x.t)} ${d.id} → ${x.domain ?? x.dst}, port ${x.port}, ${x.proc ?? ''}`} ev={x.ev} /></td></tr>))}</tbody></table> : <p className="empty">Əlaqə yoxdur.</p>)}
          </article>
        ) : <div className="detail empty">Soldan cihaz seç.</div>}
      </div>
    </section>
  )
}
