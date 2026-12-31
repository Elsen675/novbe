import { useState } from 'react'
import { COMPANY, GAME_NAME } from '../config'
import { SKILL_NAMES } from '../content/ui'
import { SCENARIOS, scenarioById } from '../scenarios'
import { SKILLS } from '../sim/schema'
import { useGame } from '../store/game'
import { Act } from './bits'
import { SettingsForm } from './Overlays'

export function Menu() {
  const { save, newGame, resume, start, open } = useGame()
  const [tab, setTab] = useState<'shifts' | 'skills' | 'settings' | 'credits'>('shifts')
  const cur = save?.current && scenarioById(save.current.id)
  const done = (id: string) => !!save?.results[id]?.win || (!!save?.results[id] && scenarioById(id)!.tutorial)
  const nextUp = SCENARIOS.find((s) => !done(s.id))
  return (
    <main className="menu">
      <div className="menu-left">
        <p className="muted">{COMPANY} · Təhlükəsizlik otağı</p>
        <h1>{GAME_NAME}</h1>
        <p className="lead">Şirkətdə 60 işçi, 9 server və bir analitik var: sən. Siqnallar gəlir. Hansının hücum olduğunu özün tapmalısan.</p>
        <div className="col">
          {cur && <button className="btn primary big" onClick={resume}>Davam et: {cur.title}</button>}
          {save && !cur && nextUp && <button className="btn primary big" onClick={() => start(nextUp.id)}>Növbəyə çıx: {nextUp.title}</button>}
          {save ? <Act confirm="Bütün gedişat silinəcək. Yeni oyun başlasın?" onClick={() => newGame()}>Yeni oyun</Act> : <button className="btn primary big" onClick={() => newGame()}>Yeni oyun</button>}
        </div>
        <p className="muted small">Hər şey simulyasiyadır. Şirkət, adamlar və ünvanlar uydurmadır, internetə heç nə göndərilmir.</p>
      </div>
      <div className="menu-right">
        <div className="tabs"><button aria-pressed={tab === 'shifts'} onClick={() => setTab('shifts')}>Növbələr</button><button aria-pressed={tab === 'skills'} onClick={() => setTab('skills')}>Bacarıq vərəqi</button><button aria-pressed={tab === 'settings'} onClick={() => setTab('settings')}>Ayarlar</button><button onClick={() => open({ kind: 'glossary' })}>Lüğət</button><button aria-pressed={tab === 'credits'} onClick={() => setTab('credits')}>Müəlliflər</button></div>
        {tab === 'shifts' && <ol className="shifts">{SCENARIOS.map((s, i) => {
          const r = save?.results[s.id]
          const openable = (i === 0 || SCENARIOS.slice(0, i).every((x) => done(x.id)))
          return <li key={s.id} className={openable ? '' : 'locked'}>
            <span className="day">Gün {s.day}</span>
            <div><b>{openable ? s.title : 'Hələ gəlməyib'}</b><small>{openable ? `Səviyyə: ${s.level}` : 'Əvvəlki növbəni bitir'}{r ? ` · ${r.win ? 'dayandırılıb' : 'alınmayıb'} · ${r.attempts} cəhd` : ''}</small></div>
            {save && openable && (r ? <button className="btn" onClick={() => start(s.id)}>Təkrar oyna</button> : s.id === nextUp?.id && <button className="btn" onClick={() => start(s.id)}>Başla</button>)}
          </li>
        })}</ol>}
        {tab === 'skills' && <div className="skills">{SKILLS.map((k) => {
          let a = 0, b = 0
          for (const r of Object.values(save?.results ?? {})) { const x = r.skills[k]; if (x) { a += x[0]; b += x[1] } }
          return <div key={k}><span>{SKILL_NAMES[k]}</span><div className="meter"><i style={{ width: `${b ? (a / b) * 100 : 0}%` }} /></div><small>{b ? `${a} / ${b}` : 'hələ yoxlanmayıb'}</small></div>
        })}<p className="muted">Hər növbədə tapdığın dəlillər və gördüyün işlər burada yığılır.</p></div>}
        {tab === 'settings' && <SettingsForm />}
        {tab === 'credits' && <dl className="kv">
          <dt>İnsan modelləri və hərəkətləri</dt><dd>Microsoft Rocketbox Avatar Library, © 2020 Microsoft, MIT lisenziyası (<a href={`${import.meta.env.BASE_URL}licenses/rocketbox.txt`} target="_blank" rel="noreferrer">mətni</a>)</dd>
          <dt>Şriftlər</dt><dd>IBM Plex, © IBM Corp., SIL Open Font License 1.1</dd>
          <dt>3D qrafika</dt><dd>three.js, React Three Fiber, MIT</dd>
          <dt>Mebel, bina, teksturalar və işıq</dt><dd>Bu oyun üçün Blender-də hazırlanıb</dd>
        </dl>}
      </div>
    </main>
  )
}
