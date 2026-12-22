export type CharacterId='emil'|'ilya'|'ivan'|'andrey'|'alpha-andrey'|'timur'|'vlad'
export type Limb='ra'|'la'|'rl'|'ll'
export type RigPoint = [number, number]
export type RigBone = {swing:number;fold:number;roll:number;pin:boolean;anchor:number;aim:RigPoint|null;reverse:boolean;layer:string;lenA?:number;lenB?:number;pole?:number;projLock?:boolean}
export type FootConfig = { model:string;rock:number;flex:number;tip:number;guide:boolean;phase?:number;view?:number;dir?:string }
export type HandConfig = {p:string;v:number;prop:number;side:string;a:number[];b:number[];j:number[][];s:number;guides:boolean;pin:boolean;flat?:boolean;gesture?:string;[key:string]:unknown}
export type RigBody = Record<Limb,RigBone>&{
 version:number;view:number;hip:number;waist:number;chest:number;neck:number;head:number;dx:number;dy:number
 contacts:boolean;markers:boolean;emblem:boolean
 pushup?:boolean
 gripOffsets?:Partial<Record<'ra'|'la',RigPoint>>
 fingers?:Partial<Record<'ra'|'la',HandConfig>>
 feet?:Partial<Record<'rl'|'ll',FootConfig>>
 pair?:{kind:'rail'|'bar';level:number;show:boolean;gap?:number;[k:string]:unknown}
}
export type RigFace = {turn:number;emo:number;look:number;brow:number;mouth:number;roll:number;guide:boolean;sweat:boolean;voice:boolean;teeth:boolean;tongue:boolean;gazeX:number;gazeY:number;blinkL:number;blinkR:number;browL:number;browR:number;tiltL:number;tiltR:number;arch:number;jaw:number;smile:number;smirk:number;wide:number;pitch:number;converge:number;pupil:number;cheeks:number;lookFix:boolean}
export type RigOptions={hands:Record<'ra'|'la',string>;shoes?:Record<string,unknown>;soles?:Record<string,number>;[key:string]:unknown}
export type RigPose = { view:number; u:RigBody; q:RigFace;opt:RigOptions;outfit?:'resort'|'classic';gait?:{kind:'walk'|'run';phase:number};label?:string;len?:number;details?:Record<string,unknown> }
export type RigPath={d:string;name?:string;fill?:string;stroke?:string;w?:number;opacity?:number;mask?:boolean;rule?:string;cap?:string;join?:string;grad?:{colors:string[];stops?:number[]}}
export type RigLayer={key:string;name?:string;handPart?:'ra'|'la';paths:RigPath[]}
export type RigJoint={s:RigPoint;e:RigPoint;w:RigPoint;support:RigPoint;drift:number;thetaEnd:number;swing:number;fold:number;roll:number}
export type RigSolution={body:Record<'hip'|'waist'|'chest'|'neck'|'head',RigPoint>;limbs:Record<Limb,RigJoint>;alerts:string[]}
export type RigFoot={model:string;key:string;contacts:RigPoint[];bones:Record<string,RigPoint>;low:number;edge:number;angle:number;anchor:number}
export type RigHand={q:HandConfig;wrist:RigPoint;socket:RigPoint;fingers:{points:RigPoint[];angles:number[]}[]}
export type RigRender={layers:RigLayer[];solution:RigSolution;pins:Record<string,RigPoint>;hands:Partial<Record<'ra'|'la',RigHand>>;feet:Partial<Record<'rl'|'ll',RigFoot>>;pair?:{kind:'rail'|'bar';bounds:[number,number,number,number];camera:[[number,number,number],[number,number,number]];targets:RigPoint[];errors:number[];center:RigPoint}|null}
export interface RigApi {
 action(id:string,pose:RigPose,kind:string,t?:number):RigPose
 projectBone(id:string,pose:RigPose,k:Limb,upper:number,lower:number,turn?:number,lenA?:number,lenB?:number):RigPose
 drinkAnchors(id:string,pose:RigPose,k:'ra'|'la'):{mouth:RigPoint|null;offset:RigPoint;upright:number}
 handViews:string[];props:string[];shoePhases:string[];poseGestures:string[]
 hand(id:string,pose:RigPose,k:'ra'|'la'):HandConfig
 setHand(id:string,pose:RigPose,k:'ra'|'la',patch:Partial<HandConfig>|string|null):RigPose
 grip(id:string,pose:RigPose,k:'ra'|'la',prop:number):RigPose
 gripPin(id:string,pose:RigPose,k:'ra'|'la',point?:RigPoint|false):RigPose
 pair(id:string,pose:RigPose,type:'rail'|'bar'|null,level:number,show:boolean,gap?:number):RigPose
 handAllowed(prop:number):number[]
 foot(id:string,pose:RigPose,k:'rl'|'ll'):FootConfig&{plant?:number;floor?:number;follow?:boolean}
 shoes(id:string,outfit?:string):{id:string;name:string;max:number;toe:number;roll:number}[]
 setFoot(id:string,pose:RigPose,k:'rl'|'ll'|'both',patch:Partial<FootConfig>&{plant?:number;follow?:boolean;reset?:boolean;neutral?:boolean;release?:boolean;angle?:number;floor?:number;keepFloor?:boolean}):RigPose
 characters: {id:CharacterId;name:string}[]
 directions:string[];turns:string[];moods:string[];mouths:string[]
 neutral(id:string,view?:number):RigPose
 presets(id:string):{id:string;name:string;pose:RigPose}[]
 cycle(id:string,kind:'walk'|'run',view:number):RigPose[]
 gestures(id:string):{id:string;name:string}[]
 resolve(id:string,pose:RigPose):RigRender
 kinematics(id:string,pose:RigPose):RigSolution
 moveJoint(id:string,pose:RigPose,handle:string,target:RigPoint):RigPose
 setGesture(id:string,pose:RigPose,hand:'ra'|'la',gesture:string):RigPose
 setFace(pose:RigPose,key:string,value:number|boolean):RigPose
 setPin(id:string,pose:RigPose,handle:Limb,enabled:boolean):RigPose
 changeView(id:string,pose:RigPose,view:number):RigPose
 mixPose(id:string,a:RigPose,b:RigPose,t:number):RigPose
 retarget(idFrom:string,idTo:string,pose:RigPose):RigPose
 story(id:string,pose:RigPose,kind:string,text?:string):RigPose[]
}
