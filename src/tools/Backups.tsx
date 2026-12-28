import { useGame, useSim } from '../store/game'
import { Act, PinButton, T, ToolHead } from '../ui/bits'

export function Backups() {
  const sim = useSim()
  const { act } = useGame()
  const day = (n: number) => sim.clock(-n * 86400 + (2 - sim.spec.startHour) * 3600, true).slice(0, 16)
  const servers = [...new Set(sim.backups.map((b) => b.server))]
  const linked = !sim.backupSafe()
  return (
    <section className="tool">
      <ToolHead id="backup" />
      <div className="detail">
        <div className="card">
          <h3>Nüsxə qurğusu BKP-01: {linked ? '✓ şəbəkəyə qoşuludur' : '‖ şəbəkədən ayrılıb'}</h3>
          <p>{linked ? 'Şəbəkədən hər admin hesabı nüsxələrə çata bilir: həm sənin, həm də oğurlanmışı.' : 'Uzaqdan heç kim nüsxələri silə bilmir. Bərpa yerli kabel ilə işləyir.'}</p>
          <div className="actions">{sim.cutSegs.has('backup') ? <Act onClick={() => act({ type: 'joinSeg', seg: 'backup' })}>Geri qoş</Act> : <Act onClick={() => act({ type: 'cutSeg', seg: 'backup' })}>Şəbəkədən ayır və qoru</Act>}</div>
        </div>
        {servers.map((s) => {
          const d = sim.devices[s]!
          return <div key={s}>
            <h3>{s} · {d.label}: {d.busyWith === 'restore' ? `↻ bərpa olunur, ${Math.max(1, Math.ceil((d.busyUntil! - sim.t) / 60))} dəq` : d.encrypted ? '✕ fayllar açılmır' : '✓ işləyir'}</h3>
            <table className="grid"><thead><tr><th>Nüsxə</th><th>Tarix</th><th><T>[[integrity|Bütövlük]]</T></th><th>İtəcək iş</th><th /></tr></thead><tbody>
              {sim.backups.filter((b) => b.server === s).map((b) => {
                const done = b.check && b.check.done <= sim.t
                const res = b.wiped ? '✕ silinib' : !b.check ? 'yoxlanmayıb' : !done ? 'yoxlanır…' : b.tainted ? '! içində naməlum proqram var' : '✓ təmizdir'
                return <tr key={b.id}><td className="mono">{b.id}</td><td className="mono">{day(b.daysAgo)}</td><td>{res}</td><td>{b.daysAgo <= 1 ? 'son saatlar' : `son ${b.daysAgo} gün`}</td>
                  <td><span className="actions"><Act disabled={b.wiped || !!b.check} onClick={() => act({ type: 'verifyBackup', backup: b.id })}>Yoxla</Act>
                    <Act disabled={b.wiped || !d.encrypted || !!d.busyWith} confirm={`${s} bu nüsxəyə qaytarılsın?`} onClick={() => act({ type: 'restore', backup: b.id })}>Bərpa et</Act>
                    {done && !b.wiped && <PinButton small sim={sim} kind="backup" k={b.id} t={sim.t} text={`Nüsxə ${b.id} (${day(b.daysAgo)}): ${res}`} />}</span></td></tr>
              })}
            </tbody></table>
          </div>
        })}
        {!servers.length && <p className="muted">Bütün gecə nüsxələri qaydasında çıxıb. Bu gün bərpa lazım deyil.</p>}
      </div>
    </section>
  )
}
