declare module 'gifenc' {
 type Palette=number[][]
 export function quantize(bytes:Uint8ClampedArray,max:number):Palette
 export function applyPalette(bytes:Uint8ClampedArray,palette:Palette):Uint8Array
 export function GIFEncoder():{
  writeFrame(bytes:Uint8Array,w:number,h:number,params:{palette:Palette;delay:number;repeat:number}):void
  finish():void
  bytes():Uint8Array
 }
}
