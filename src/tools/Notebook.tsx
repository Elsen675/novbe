import type { ToolId } from '../store/game'
import { useGame, useSim } from '../store/game'
import { ToolHead } from '../ui/bits'

const KIND: Record<string, { name: string; tool?: ToolId }> = {
  log: { name: 'Log' }, mail: { name: 'Məktub', tool: 'mail' }, proc: { name: 'Proses' }, file: { name: 'Fayl' }, net: { name: 'Əlaqə' }, account: { name: 'Hesab', tool: 'accounts' }, device: { name: 'Cihaz', tool: 'map' },
  rep: { name: 'Reputasiya', tool: 'rep' }, dialog: { name: 'Söhbət' }, look: { name: 'Masaya baxış' }, flow: { name: 'Trafik', tool: 'firewall' }, backup: { name: 'Nüsxə', tool: 'backup' },
}
export function Notebook() {
  const sim = useSim()
  const { act, goTool } = useGame()
  const pins = [...sim.pins].sort((a, b) => a.t - b.t)
  return (
    <section className="tool">
      <ToolHead id="notebook"><span className="muted">{pins.length} dəlil</span></ToolHead>
      <div className="scroll pad">
        {pins.length ? (
          <ol className="timeline">{pins.map((p) => {
            const k = KIND[p.kind]!
            return <li key={p.id}><time className="mono">{sim.clock(p.t)}</time><div><b>{k.name}</b><p className={p.kind === 'log' ? 'mono small' : ''}>{p.text}</p>
              {p.kind === 'log' ? <button className="link" onClick={() => goTool('siem', `id=${p.key}`)}>SIEM-də aç</button> : k.tool && <button className="link" onClick={() => goTool(k.tool!, p.key)}>Yerində aç</button>}
              <button className="link" onClick={() => act({ type: 'unpin', pin: p.id })}>Çıxar</button></div></li>
          })}</ol>
        ) : <p className="empty">Dəftər boşdur. Alətlərdə "Dəlil kimi bərkit" basanda sətirlər burada vaxt sırası ilə düzülür.</p>}
      </div>
    </section>
  )
}
