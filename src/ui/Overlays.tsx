import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GLOSSARY, TERM } from '../content/glossary'
import { PLAYBOOKS } from '../content/playbooks'
import { visibleState } from '../office/interact'
import { ROOMS } from '../office/layout'
import { SCENARIOS } from '../scenarios'
import { check } from '../sim/conditions'
import { useGame, useSim } from '../store/game'
import { Act, Jump, PinButton, T } from './bits'
import { TalkBody } from './Talk'

export function Modal({ title, children, wide, onClose }: { title: string; children: ReactNode; wide?: boolean; onClose?: () => void }) {
  const open = useGame((s) => s.open)
  const close = onClose ?? (() => open(null))
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus()
    return () => before?.focus?.()
  }, [])
  return (
    <div className="veil" onPointerDown={(e) => e.target === e.currentTarget && close()}>
      <div ref={ref} className={`modal ${wide ? 'wide' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key !== 'Tab') return
          const f = [...ref.current!.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,textarea')]
          const a = f[0], z = f.at(-1)
          if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { e.preventDefault(); z?.focus() }
          else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a?.focus() }
        }}>
        <header><h1>{title}</h1><button className="btn" onClick={close}>Bağla <kbd>Esc</kbd></button></header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  )
}

function PlaybookView() {
  const sim = useSim()
  const save = useGame((s) => s.save)
  const known = PLAYBOOKS.filter((p) => SCENARIOS.some((s) => s.playbook === p.id && s.order <= sim.spec.order && (s.id === sim.spec.id || save?.results[s.id])))
  const [id, setId] = useState(sim.spec.playbook)
  const p = known.find((x) => x.id === id)
  if (sim.spec.playbook === null)
    return <Modal title="Təlimat qovluğu"><p>Bu növbə üçün səhifə seçilməyib. Rauf bəy qovluğun üstünə yazıb: "Bu gün hansı səhifənin lazım olduğunu özün tap. Hamısını artıq oxumusan."</p><p>Terminləri unutmusansa, <button className="term" onClick={() => useGame.getState().open({ kind: 'glossary' })}>lüğətə</button> bax.</p></Modal>
  return (
    <Modal title="Təlimat qovluğu" wide>
      <div className="binder">
        <nav aria-label="Səhifələr">{known.map((x) => <button key={x.id} aria-pressed={x.id === id} onClick={() => setId(x.id)}>{x.title}</button>)}<button onClick={() => useGame.getState().open({ kind: 'glossary' })}>Lüğət</button></nav>
        {p && <article className="paper">
          <h2>{p.title}</h2>
          <h3>Bu nədir</h3><p><T>{p.what}</T></p>
          <h3>Hara baxmaq olar</h3><ul>{p.where.map((x) => <li key={x}><T>{x}</T></li>)}</ul>
          <h3>Nə şübhə doğurur</h3><p className="muted">Bunların hər biri zərərsiz də ola bilər.</p><ul>{p.signs.map((x) => <li key={x}><T>{x}</T></li>)}</ul>
          <h3>Fikirləş</h3><ul>{p.think.map((x) => <li key={x}>{x}</li>)}</ul>
          <h3>Diqqət</h3><p className="care"><T>{p.care}</T></p>
        </article>}
      </div>
    </Modal>
  )
}

function GlossaryView({ term }: { term?: string }) {
  const [f, setF] = useState('')
  const [sel, setSel] = useState(term)
  useEffect(() => setSel(term), [term])
  const q = f.toLowerCase()
  const t = sel ? TERM[sel] : undefined
  return (
    <Modal title="Lüğət" wide>
      <div className="binder">
        <nav aria-label="Terminlər"><input value={f} onChange={(e) => setF(e.target.value)} placeholder="Termin axtar" aria-label="Termin axtar" />
          {GLOSSARY.filter((x) => !q || `${x.az} ${x.en}`.toLowerCase().includes(q)).map((x) => <button key={x.id} aria-pressed={x.id === sel} onClick={() => setSel(x.id)}>{x.az}</button>)}</nav>
        <article className="paper">{t ? <><h2>{t.az}</h2><p className="muted">İngiliscə: {t.en}</p><p><T>{t.text}</T></p><h3>Misal</h3><p>{t.ex}</p></> : <p>Soldan termin seç.</p>}</article>
      </div>
    </Modal>
  )
}

export function SettingsForm() {
  const { settings: s, set } = useGame()
  return (
    <div className="settings">
      <label>Vaxt rejimi<select value={s.mode} onChange={(e) => set({ mode: e.target.value as 'calm' })}><option value="calm">Sakit: oxuyanda vaxt dayanır</option><option value="real">Real: vaxt dayanmır</option></select></label>
      <label>Görüntü keyfiyyəti<select value={s.quality} onChange={(e) => set({ quality: e.target.value as 'low' })}><option value="low">Aşağı</option><option value="medium">Orta</option><option value="high">Yüksək</option></select></label>
      <label>Siçan həssaslığı: {s.sensitivity.toFixed(1)}<input type="range" min={0.2} max={3} step={0.1} value={s.sensitivity} onChange={(e) => set({ sensitivity: Number(e.target.value) })} /></label>
      <label>Səs: {Math.round(s.volume * 100)}%<input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => set({ volume: Number(e.target.value) })} /></label>
      <label className="chk"><input type="checkbox" checked={s.bob} onChange={(e) => set({ bob: e.target.checked })} /> Yeriyəndə kamera yellənsin</label>
      <label className="chk"><input type="checkbox" checked={s.fps} onChange={(e) => set({ fps: e.target.checked })} /> Kadr sayını (FPS) göstər</label>
    </div>
  )
}

function PauseView() {
  const { goTo, toMenu, open, start, sim, saveFailed } = useGame()
  return (
    <Modal title="Fasilə" wide>
      <div className="two">
        <div>
          <button className="btn primary big" onClick={() => open(null)}>Növbəyə qayıt</button>
          <h3>Tez keçid</h3>
          <div className="actions">{ROOMS.filter((r) => r.id !== 'corridor' && r.id !== 'server').map((r) => <button key={r.id} className="btn" onClick={() => goTo(r.id)}>{r.name}</button>)}</div>
          <h3>İdarəetmə</h3>
          <dl className="kv"><dt><kbd>W A S D</kbd></dt><dd>yerimək (<kbd>Shift</kbd> tez)</dd><dt>Siçan</dt><dd>baxmaq. Ekrana klikləyəndə siçan kilidlənir</dd><dt><kbd>E</kbd></dt><dd>istifadə etmək, danışmaq</dd><dt><kbd>T</kbd></dt><dd>təlimat qovluğu</dd><dt><kbd>Esc</kbd></dt><dd>ekrandan çıxmaq, fasilə</dd></dl>
          <div className="actions">
            {sim && <Act confirm="Bu növbədəki işlərin silinəcək. Əvvəldən başlayaq?" onClick={() => start(sim.spec.id)}>Növbəni əvvəldən başla</Act>}
            <button className="btn" onClick={toMenu}>Yadda saxla və menyuya çıx</button>
          </div>
          {saveFailed && <p className="hintline warn">Brauzer yaddaşa yazmağa icazə vermir. Səhifəni bağlasan, gedişat itəcək.</p>}
        </div>
        <div><h3>Ayarlar</h3><SettingsForm /></div>
      </div>
    </Modal>
  )
}

function BriefView() {
  const sim = useSim()
  const open = useGame((s) => s.open)
  return (
    <Modal title={`Gün ${sim.spec.day}: ${sim.spec.title}`}>
      <p className="muted">{sim.clock(0, true).slice(0, 16)} · Səviyyə: {sim.spec.level}</p>
      <p className="say">{sim.spec.brief}</p>
      <p className="muted">Rauf bəy, baş analitik</p>
      {sim.spec.tutorial && <p>Ekrana klikləyəndə siçanla ətrafa baxırsan. <kbd>W A S D</kbd> yeriyir, <kbd>E</kbd> istifadə edir. Nə etməli olduğun sol yuxarıda yazılıb.</p>}
      <button className="btn primary big" onClick={() => open(null)}>Növbəyə başla</button>
    </Modal>
  )
}

function DeviceView({ id }: { id: string }) {
  const sim = useSim()
  const { act, open } = useGame()
  const d = sim.devices[id]!
  const p = d.owner ? sim.staff.find((x) => x.id === d.owner) : undefined
  const st = visibleState(sim, id)
  const looks = sim.spec.looks.filter((l) => l.device === id && (!l.when || check(sim, l.when)))
  const seen = sim.looked.has(id)
  return (
    <Modal title={p ? `${p.name} · ${id}` : `${id} · ${d.label}`}>
      <p className="muted">{p ? `${p.title}, ${p.dept} · ` : ''}<span className="mono">{d.ip}</span></p>
      <p className="devstate">{st ? `${st.icon} ${st.text}` : '✓ İşləyir'}{d.busyUntil !== null && `, bitməsinə ${Math.max(1, Math.ceil((d.busyUntil - sim.t) / 60))} dəq`}</p>
      {p && <button className="btn" onClick={() => open({ kind: 'talk', who: p.id, person: true })}>{p.first} ilə danış</button>}
      <h3>{p ? 'Ekrana və masaya bax' : 'Konsol'}</h3>
      {!seen ? <button className="btn" onClick={() => act({ type: 'look', device: id })}>{p ? 'Diqqətlə bax' : 'Konsolu aç'}</button> : (
        <>
          {d.off ? <p>Ekran qaradır.</p> : !p && <pre className="raw">{[`host: ${d.id}`, `network: ${sim.online(id) ? 'connected' : 'disconnected'}`, `service: ${d.encrypted ? 'failed (files unreadable)' : d.busyWith ? d.busyWith : 'running'}`, `agent: ${d.kind === 'net' ? 'n/a' : 'ok'}`, ...(id === 'WEB-01' ? [`requests/s: ${sim.web.load}`, `served: ${Math.round(sim.web.served * 100)}%`] : [])].join('\n')}</pre>}
          {d.usb && !d.usbTaken && <p>Kompüterə fləşka taxılıb. Üstündə "{d.usb}" yazılıb.</p>}
          {!d.off && looks.map((l) => <div key={l.text}><p>{l.text}</p><PinButton small sim={sim} kind="look" k={`${id}/${l.ev ?? l.text.slice(0, 12)}`} t={sim.t} text={`${id}: ${l.text}`} ev={l.ev} /></div>)}
          {!looks.length && !d.usb && !d.off && p && <p>Adi iş pəncərələri açıqdır. Qəribə heç nə görünmür.</p>}
        </>
      )}
      <h3>Fiziki hərəkətlər</h3>
      <div className="actions">
        {d.cableOut ? <Act onClick={() => act({ type: 'plug', device: id })}>Kabeli geri tax</Act> : <Act confirm={p ? 'İşçi şəbəkəsiz qalacaq. Çıxarılsın?' : 'Bu xidmət hamı üçün dayanacaq. Çıxarılsın?'} onClick={() => act({ type: 'cable', device: id })}>Şəbəkə kabelini çıxar</Act>}
        {d.off ? <Act onClick={() => act({ type: 'powerOn', device: id })}>Yandır</Act> : <Act danger confirm="Söndürülsün?" onClick={() => act({ type: 'powerOff', device: id })}>Söndür</Act>}
        {seen && d.usb && !d.usbTaken && <Act onClick={() => act({ type: 'takeUsb', device: id })}>Fləşkanı götür</Act>}
      </div>
      <p><Jump tool="map" arg={id}>Xəritədə aç</Jump></p>
    </Modal>
  )
}

export function Overlays() {
  const o = useGame((s) => s.overlay)
  const sim = useGame((s) => s.sim)
  if (!o) return null
  if (o.kind === 'glossary') return <GlossaryView term={o.term} />
  if (!sim) return null
  switch (o.kind) {
    case 'playbook': return <PlaybookView />
    case 'pause': return <PauseView />
    case 'brief': return <BriefView />
    case 'device': return <DeviceView key={o.device} id={o.device} />
    case 'talk': return <Modal title={sim.nameOf(o.who)}><TalkBody key={o.who} who={o.who} person={o.person} /></Modal>
    case 'help': return null
  }
}
