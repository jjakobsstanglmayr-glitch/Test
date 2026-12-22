import type { Ereignis } from '../../logik/typen'
import { aemter } from './aemter'
import { blitzfang } from './blitzfang'
import { dating } from './dating'
import { feste } from './feste'
import { klippe } from './klippe'
import { leute } from './leute'
import { odile } from './odile'
import { stadt } from './stadt'
import { gnade, studienjahr } from './studienjahr'
import { studium } from './studium'

export const EREIGNISSE: Ereignis[] = [...studienjahr, gnade, ...studium, ...klippe, ...leute, ...stadt, ...feste, ...blitzfang, ...aemter, ...dating, ...odile]
const nachId = new Map(EREIGNISSE.map((e) => [e.id, e]))
export const ereignis = (id: string) => nachId.get(id)
