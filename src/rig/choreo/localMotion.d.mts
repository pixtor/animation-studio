import type {CharacterId} from '../types'
import type {StoryPlan} from '../storyboard'
type Example=Pick<StoryPlan,'beats'|'location'|'title'>
export function greeting(actor?:CharacterId,location?:StoryPlan['location']):Example
export function pairedSigns(cast:CharacterId[],location?:StoryPlan['location']):Example
export function pairedGreeting(cast:CharacterId[],motion?:'highFive'|'fistBump'|'handshake',location?:StoryPlan['location']):Example
