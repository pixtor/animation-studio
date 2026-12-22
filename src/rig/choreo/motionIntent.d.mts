export function motionIntent<T extends string>(brief: { prompt?: string; cast: T[]; mode?: string }): {
  request: string
  signs: boolean
  together: boolean
  performer?: T
  gentle: boolean
  onlyDigits: boolean
  facing: 'face' | 'gaze' | null
}
