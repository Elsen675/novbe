import { useState } from 'react'
import { WEB_CAPACITY } from '../sim/engine'
import { useGame, useSim } from '../store/game'
import { Act, PinButton, T, ToolHead } from '../ui/bits'

const SEGS = [['ofis', 'Ofis', 'İşçilər serverlərə və internetə çıxa bilməyəcək.'], ['server', 'Serverlər', 'Poçt, anbar, fayl və baza hamı üçün dayanacaq.'], ['dmz', 'DMZ', 'Sifariş saytı müştərilərə bağlanacaq.'], ['backup', 'Ehtiyat nüsxə', 'Yeni nüsxə çıxmayacaq, amma işə təsiri yoxdur.']] as const
export function Firewall() {
  const sim = useSim()
  const { act, args } = useGame()
  const [text, setText] = useState(args.firewall ?? '')
  const [last, setLast] = useState(args.firewall)
  const [tab, setTab] = useState<'traffic' | 'rules' | 'seg'>(args.firewall ? 'rules' : 'traffic')
  if (last !== args.firewall) { setLast(args.firewall); setText(args.firewall ?? ''); if (args.firewall) setTab('rules') }
  const v = text.trim().toLowerCase()
  const isIp = /^[\d.]+$/.test(v)
  const w = sim.web
  const flows = sim.flows.filter((f) => sim.t >= f.start && sim.t <= f.end)
  return (
    <section className="tool">
      <ToolHead id="firewall" />
      <div className="detail">
        <div className="tabs"><button aria-pressed={tab === 'traffic'} onClick={() => setTab('traffic')}>Sayta gələn trafik</button><button aria-pressed={tab === 'rules'} onClick={() => setTab('rules')}>Qaydalar ({sim.blockedIps.size + sim.blockedDomains.size})</button><button aria-pressed={tab === 'seg'} onClick={() => setTab('seg')}>Seqmentlər</button></div>
        {tab === 'traffic' && <>
          <dl className="kv"><dt><T>[[rps|Sorğu sayı]]</T></dt><dd>saniyədə {w.load} (saytın gücü: {WEB_CAPACITY})</dd><dt>Cavab verilən</dt><dd>{Math.round(w.served * 100)}%{w.served < 0.9 && ' · ! ziyarətçilərin bir hissəsi səhifəni görmür'}</dd></dl>
          <div className="actions">
            <Act onClick={() => act({ type: 'rateLimit', on: !w.rateLimit })}>{w.rateLimit ? 'Sürət limitini götür' : 'Sürət limiti qoy'}</Act>
            <Act onClick={() => act({ type: 'scrub', on: w.scrubAt === null })}>{w.scrubAt === null ? 'DDoS qoruma xidmətinə yönləndir' : 'Qoruma xidmətindən çıxar'}</Act>
          </div>
          <p className="muted"><T>{'[[ratelimit|Sürət limiti]] bir ünvandan gələn həddən artıq sorğunu kəsir. [[scrub|Qoruma xidməti]] ödənişlidir, rəhbərin razılığını istəyir.'}</T></p>
          <h3>Trafik qrupları</h3>
          <table className="grid"><thead><tr><th>Qrup</th><th>Ünvanlar</th><th>Nə istəyir</th><th>Proqram</th><th>Sorğu/san</th><th /></tr></thead><tbody>
            <tr><td>Adi ziyarətçilər</td><td>müxtəlif, 90-a yaxın</td><td className="mono wrap">/sifaris, /izleme, /elaqe</td><td>müxtəlif brauzerlər</td><td className="num">{sim.online('WEB-01') && !sim.cutSegs.has('dmz') ? 180 : 0}</td><td /></tr>
            {flows.map((f) => <tr key={f.key}><td>{f.label}</td><td><span className="mono">{f.sample.slice(0, 3).join(', ')}</span><br />{f.ips}</td><td className="mono wrap">{f.path}</td><td>{f.agent}</td><td className="num">{sim.flowRps(f)}</td><td><PinButton small sim={sim} kind="flow" k={f.key} t={f.start} text={`Trafik: ${f.label}, ${f.ips}, ${f.path}, ${f.rps} sorğu/san`} ev={f.ev} /></td></tr>)}
          </tbody></table>
        </>}
        {tab === 'rules' && <>
          <form className="inline" onSubmit={(e) => { e.preventDefault(); if (act(isIp ? { type: 'blockIp', ip: v } : { type: 'blockDomain', domain: v })) setText('') }}>
            <input className="mono" value={text} onChange={(e) => setText(e.target.value)} placeholder="IP və ya domen" aria-label="Bloklanacaq ünvan" spellCheck={false} /><button className="btn danger" disabled={!v}>Blokla</button>
          </form>
          <p className="muted">Blok yalnız bundan sonrakı əlaqələrə təsir edir. Şirkətin işlətdiyi ünvanı bağlasan, o iş dayanacaq.</p>
          <table className="grid"><thead><tr><th>Ünvan</th><th>Növ</th><th>Kəsilən cəhd</th><th /></tr></thead><tbody>
            {[...sim.blockedIps].map((ip) => <tr key={ip}><td className="mono">{ip}</td><td>IP</td><td className="num">{sim.logs.filter((r) => r.ip === ip && r.event === 'deny').length}</td><td><Act onClick={() => act({ type: 'unblockIp', ip })}>Qaydanı sil</Act></td></tr>)}
            {[...sim.blockedDomains].map((d) => <tr key={d}><td className="mono">{d}</td><td>Domen</td><td className="num">{sim.logs.filter((r) => r.domain === d && (r.event === 'deny' || r.event === 'web_blocked')).length}</td><td><Act onClick={() => act({ type: 'unblockDomain', domain: d })}>Qaydanı sil</Act></td></tr>)}
          </tbody></table>
          {!sim.blockedIps.size && !sim.blockedDomains.size && <p className="muted">Əlavə qayda yoxdur.</p>}
        </>}
        {tab === 'seg' && <>
          <p><T>{'[[segment|Seqmenti]] ayıranda içindəki cihazlar bir-birini görür, amma şəbəkənin qalanı ilə əlaqə kəsilir.'}</T></p>
          <table className="grid"><thead><tr><th>Seqment</th><th>Vəziyyət</th><th>Ayırsan</th><th /></tr></thead><tbody>
            {SEGS.map(([s, n, why]) => <tr key={s}><td><b>{n}</b></td><td>{sim.cutSegs.has(s) ? '‖ Ayrılıb' : '✓ Qoşuludur'}</td><td>{why}</td><td>{sim.cutSegs.has(s) ? <Act onClick={() => act({ type: 'joinSeg', seg: s })}>Geri qoş</Act> : <Act danger confirm={why} onClick={() => act({ type: 'cutSeg', seg: s })}>Ayır</Act>}</td></tr>)}
          </tbody></table>
        </>}
      </div>
    </section>
  )
}
