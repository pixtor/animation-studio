import {z} from 'zod'
import source from './locations.json'
const ratio=z.number().finite().min(0).max(1)
const xy=z.tuple([ratio,ratio])
const ref=z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/)
export const spot=z.object({
 id:ref,label:z.string().min(1).max(90),type:z.enum(['stand','seat','grip','bar']),
 x:ratio,y:ratio,height:z.number().min(.04).max(2),view:z.int().min(0).max(7),
 floor:ratio.optional(),left:xy.optional(),right:xy.optional(),feet:xy.optional()
})
export type Spot=z.infer<typeof spot>
type Location={usable:boolean;points:Spot[];reason?:string}
export const places=source as unknown as Record<string,Location>
export function locationUsable(source:string){return places[source]?.usable!==false}
