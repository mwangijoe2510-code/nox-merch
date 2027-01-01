import { kes } from '../lib/money.js'

/** Price with the old price crossed out when the owner set one (sale). */
export default function Price({ p }) {
  const was = Number(p.wasPrice) || 0
  return <>{kes(p.price)}{was > p.price ? <s className="was-pr" aria-label={'was ' + kes(was)}>{kes(was)}</s> : null}</>
}
