// Split the subtitle at readable word boundaries without adding time to the performance.
export function cueText(text:string,step:number,count:number,portrait:boolean){
 const limit=portrait?54:84
 if(text.length<=limit||count<2)return text
 const parts:string[]=[]
 let rest=text
 while(rest.length>limit&&parts.length+1<count){
  const n=Math.max(Math.ceil(rest.length/(count-parts.length)),limit)
  if(rest.length<=n)break
  const head=rest.slice(0,n+1)
  const pause=Math.max(...Array.from(head.matchAll(/[.?!…,:;—]\s/gu),m=>m.index+1),0)
  const space=head.lastIndexOf(' ')
  let cut=pause>n*.54?pause:space>n*.36?space:n
  if(/[\ud800-\udbff]/.test(rest[cut-1]))cut--
  parts.push(rest.slice(0,cut).trimEnd())
  rest=rest.slice(cut).trimStart()
 }
 if(rest)parts.push(rest)
 return parts[Math.min(parts.length-1,Math.floor(step*parts.length/count))]??text
}
