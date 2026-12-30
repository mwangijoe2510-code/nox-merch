import { info } from '../merch.js'

export function SizeTable() {
  return (
    <div className="szt">
      <div className="szt-w"><table>
        <thead><tr><th>Size</th><th>Chest (flat)</th><th>Length</th><th>Sleeve</th></tr></thead>
        <tbody>{info.sizes.map((r) => <tr key={r.size}><th scope="row">{r.size}</th><td>{r.chest}</td><td>{r.length}</td><td>{r.sleeve}</td></tr>)}</tbody>
      </table></div>
      <p className="szt-n">{info.sizeNote}</p>
      <p className="szt-n">{info.headNote}</p>
    </div>
  )
}
