import type {StoryPlan} from './storyboard'
export function localPlan(input:Pick<StoryPlan,'cast'>&{prompt:string;location?:StoryPlan['location']}):Pick<StoryPlan,'beats'|'location'|'title'>
