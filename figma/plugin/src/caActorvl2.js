function vlEye(f,e,q) {
  const {w,x,y,browX,browY,near,side}=e;
  const r=side==='R',mirror=near?1:-1,eye=[],brow=[];
  const warp=vlQ(q,'blink'+side),shut=Math.max(0,warp),open=Math.max(0,-warp);
  const tilt=vlQ(q,'tilt'+side),arch=vlQ(q,'arch');
  const top=-3+shut*9+open*2,u=top-4+shut*6-open*24;
  const bot=9.4+open*14-shut*1.8-Math.max(0,f.cheeks)*1.6*(1-shut);
  const edge=w*(.71-.71*open-.3*shut),k=w*(.43+.57*open);
  const lid='M '+(-w)+' '+top+' C '+(-k)+' '+u+' '+k+' '+u+' '+w+' '+top;
  const lower=open>.53?' C '+w+' '+(top+(bot-top)*1.32)+' '+(-w)+' '+(top+(bot-top)*1.32)+' '+(-w)+' '+top:' C '+(w+1)+' '+mix1(top,bot,.57)+' '+(w*.94)+' '+bot+' '+edge+' '+bot+
    ' C '+(.5*edge)+' '+(bot+.7)+' '+(-.5*edge)+' '+(bot+.7)+' '+(-edge)+' '+bot+
    ' C '+(-w*.94)+' '+bot+' '+(-w-1)+' '+mix1(top,bot,.57)+' '+(-w)+' '+top;
  if(shut<.96){
    const d=lid+lower+' Z';
    const halo='M '+(-w-1)+' '+top+' C '+(-w-1)+' -9 '+(-w+4)+' -14 '+(-w+10)+' -15 C '+(-w+4)+' -12 '+(-w+1)+' -7 '+(-w+.7)+' '+top+' Z';
    if(open<.4)eye.push(vlFill('Верхнее веко',halo+' '+vlMap(halo,([x,y])=>[-x,y]),'#6F392A'));
    eye.push(vlFill('Белок',d,'#FFFEFE'));
    const def=f.a===0?(near?-.035:.045):f.a===.5?-.18:f.a===1?-.22:f.a===1.5?-.6:-.80;
    const gx=vlQ(q,'gazeX')*f.sign,gy=vlQ(q,'gazeY'),rad=3.12+1.24*vlQ(q,'pupil');
    const px=mix1(def,Math.sign(gx),Math.abs(gx))*(w-rad-1)*Math.sqrt(1-.24*gy*gy);
    const py=gy*(gy<0?3.7+14*open:6.4+11*open)*Math.sqrt(1-.39*gx*gx);
    const level=z=>{
      let lo=-1,hi=1;
      for(let j=0;j<12;j++){
        const s=(lo+hi)*.5;
        if((3*(w+k)*s+(w-3*k)*s*s*s)*.25<z)lo=s;else hi=s;
      }
      const s=(lo+hi)*.5;
      return top+(u-top)*.75*(1-s*s);
    };
    if(level(px)<py+rad){
      const ps=[];
      for(let i=0;i<24;i++){
        const t=i*Math.PI/12,u=px+rad*Math.cos(t),v=py+rad*Math.sin(t);
        const maxY=bot-Math.pow(Math.abs(u)/w,4)*(bot-top)*.45;
        ps.push([u,clamp2(v,level(u),maxY)]);
      }
      eye.push(vlFill('Зрачок','M '+ps.map(vlPt).join(' L ')+' Z','#100D0D'));
    }
    eye.push(vlLine('Контур глаза',d,1.9));
    if(open<.4)eye.push(vlFill('Складки под глазами',vlMap('M -16 0 C -15 4 -11 6 -9 7 C -14 6 -18 3 -18 -2 Z M 15 0 C 15 2 14 4 10 5 C 13 3 14 0 14 -1 Z',p=>[p[0]*w/21,p[1]+bot]),'#9F6046'));
    if(shut>.2)eye.push(vlFill('Недосып',vlMap('M -17 13 C -10 19 -3 19 8 18 C -4 21 -11 20 -17 13 Z',p=>[p[0]*mirror*w/21,p[1]]),'#85452F'));
  }else{
    const b=(f.mouth===10||f.mouth===16||vlQ(q,'smile')>.3)?-7:6;
    eye.push(vlLine('Закрытое веко','M '+(-w)+' 2 C '+(-w*.55)+' '+b+' '+(w*.55)+' '+b+' '+w+' 2',2.2));
    eye.push(vlFill('Складка под глазом','M -13 7 C -7 9 3 11 12 9 C 2 13 -7 11 -13 7 Z','#80402B'));
  }
  const ridge='M -19 -1 C -19 -5 -15 -5 -9 -5 C 7 -6 18 -3 21 7 C 20 9 17 6 13 5 C 4 2 -8 3 -14 4 C -18 4 -19 2 -19 -1 Z';
  const curve=vlMap(ridge,([x,y])=>[x,y-(arch*5+open*4)*(1-x*x/440)]);
  const bm=vlTm([browX,browY],mirror*(-22*tilt-1.6),mirror*Math.min(1.05,w/20),1);
  brow.push(...vlXf([vlPath('Бровь',curve,'#786B60',vlInk,1.65)],bm));
  if(tilt>.55&&f.a<1.5){
    const stress=vlTm([browX-23*mirror,browY+3],0,mirror,1);
    brow.push(...vlXf([vlFill('Межбровная складка','M -2 -12 C -5 -5 -4 4 1 8 C -2 1 -2 -4 -2 -12 Z','#B47158')],stress));
  }
  return [vlLayer('eye'+side,r?'Правый глаз':'Левый глаз',vlXf(eye,vlTm([x,y]))),vlLayer('brow'+side,r?'Правая бровь':'Левая бровь',brow)];
}
function vlNose(f){
  if(f.a===2)return [vlLine('Кончик','M -87 '+(158+f.shift)+' L -81 '+(158+f.shift),1.85)];
  const d=f.a===1.5?'M 6 -36 C 5 -31 -3 -24 -12 -12 C -23 -1 -17 4 -10 4 C -8 4 -3 9 4 4 C 10 2 14 4 13 -3':
    'M -6 -37 L -12 -10 C -18 -5 -17 2 -11 2 C -8 2 -8 6 -2 6 C 5 6 5 2 8 2 C 15 3 18 -3 13 -7';
  const ridge='M -6 -37 L -8 -44 C -5 -41 -4 -37 -6 -34 Z';
  const bridge=f.a===1?vlMap(d,([x,y])=>[x+clamp2((-y-12)/23)*5,y]):d;
  return vlXf([vlLine('Нос',bridge,1.9),f.a<1&&vlFill('Переносица',ridge,'#8C4B35')],vlTm(f.nose,0,1,1));
}
function vlMouth(f,q) {
  const {a,mouth:id,jaw,lip}=f,s=vlQ(q,'smile'),wide=vlQ(q,'wide');
  const sm=vlQ(q,'smirk')*f.sign+(id===14?.9:id===16?.15:0);
  const base=[24,30,27,32,14,7,26,25,15,28,30,33,25,31,24,36,31,16][id];
  const smile=[-1,-1,0,2,0,0,-3,0,0,0,7,5,-4,-4,4,-3,5,0][id]+6*s;
  const sx=(a===2?.62:a===1.5?.71:a===1?.93:1)*(1+wide*.2);
  const w=Math.min(a===2?19:a===1.5?22:40,base*sx);
  const x0=a===2?-79.5+w+2*jaw:lip[0],y0=lip[1]+([2,4,5,7,9,15,17].includes(id)?jaw*7:0);
  const h=Math.min(a>1?30:43,jaw*(id===15?63:id===11?39:46)+(id===16?4:0));
  const y=smile,t=sm*6,out=[],red='#782821',teeth='#FFFEFD',tongue='#DB8A82';
  const line='M '+(-w)+' '+(-y+t)+' C '+(-w*.58)+' '+(y*.33+t*.55)+' '+(w*.6)+' '+(y*.33-t*.55)+' '+w+' '+(-y-t);
  let under=12;
  if(h<1.2) {
    out.push(vlLine('Линия губ',line,id===1?2.45:1.9));
  }else if(id===13||id===6) {
    const d='M '+(-w)+' 4 C '+(-w*.9)+' '+(-h-3)+' '+(w*.86)+' '+(-h-3)+' '+w+' 4 C '+(.45*w)+' -1 '+(-.38*w)+' -1 '+(-w)+' 4 Z';
    out.push(vlPath('Стиснутые зубы',d,teeth,vlInk,1.9));
    if(id===13)out.push(vlLine('Резцы','M '+(-w*.5)+' '+(-h*.33)+' L '+(-w*.49)+' 1 M 0 '+(-h*.6)+' L 0 0 M '+(w*.48)+' '+(-h*.33)+' L '+(w*.49)+' 1',1.25,'#4D3B33'));
  }else if([3,10,11,16].includes(id)){
    const d=line+' C '+(.61*w)+' '+(h*1.38+y*.33-t*.33)+' '+(-.62*w)+' '+(h*1.38+y*.33+t*.33)+' '+(-w)+' '+(-y+t)+' Z';
    out.push(vlFill('Открытая улыбка',d,id===11?red:teeth));
    if(id===11){
      out.push(vlPath('Верхние зубы',line+' C '+(.6*w)+' '+(h*.32)+' '+(-.54*w)+' '+(h*.32)+' '+(-w)+' '+(-y+t)+' Z',teeth,vlInk,1.2));
      out.push(vlPath('Язык','M '+(-.49*w)+' '+(.72*h)+' C '+(-.25*w)+' '+(.52*h)+' '+(.25*w)+' '+(.46*h)+' '+(.56*w)+' '+(.67*h)+' C '+(.35*w)+' '+(h*.98)+' '+(-.25*w)+' '+(h*1.08)+' '+(-.49*w)+' '+(.72*h)+' Z',tongue,vlInk,1.4));
    }
    out.push(vlLine('Губы',d,1.85));under=h+9;
  }else{
    const d='M '+(-w)+' '+(.36*h)+' C '+(-w)+' '+(-h*.21)+' '+(-w*.58)+' '+(-h*.31)+' 0 '+(-h*.31)+
      ' C '+(.64*w)+' '+(-h*.31)+' '+w+' '+(-h*.11)+' '+w+' '+(.36*h)+
      ' C '+w+' '+(.68*h)+' '+(.66*w)+' '+(.69*h)+' 0 '+(.69*h)+
      ' C '+(-.59*w)+' '+(.69*h)+' '+(-w)+' '+(.69*h)+' '+(-w)+' '+(.36*h)+' Z';
    const white=id===8||id===9;
    out.push(vlFill('Полость рта',d,white?teeth:red));
    if(white)out.push(vlLine('Зубы','M '+(-w)+' '+(.18*h)+' L '+w+' '+(.18*h),Math.min(1.7,h*.24)));
    if([2,4,7,15,17].includes(id)){
      const p='M '+(-w*.7)+' '+(.6*h)+' C '+(-w*.62)+' '+(h*.23)+' '+(-w*.23)+' '+(h*.23)+' 0 '+(h*.37)+
        ' C '+(w*.25)+' '+(h*.24)+' '+(w*.58)+' '+(h*.25)+' '+(w*.7)+' '+(h*.61)+
        ' C '+(w*.39)+' '+(h*.69)+' '+(-w*.56)+' '+(h*.7)+' '+(-w*.7)+' '+(.6*h)+' Z';
      out.push(vlPath('Язык',p,tongue,vlInk,1.25));
    }
    if(id===7){
      const p='M '+(-w*.9)+' '+(.01*h)+' C '+(-w*.73)+' '+(-.43*h)+' '+(.67*w)+' '+(-.39*h)+' '+(w*.9)+' '+(.03*h)+' C '+(w*.65)+' '+(.26*h)+' '+(-w*.6)+' '+(.24*h)+' '+(-w*.9)+' '+(.01*h)+' Z';
      out.push(vlPath('Верхние зубы',p,teeth,vlInk,1.45));
    }
    if(id===15){
      const tooth='M -4 -2 L -4 1 C -4 5 4 5 4 1 L 4 -2 Z',set=[];
      for(let i=-2;i<=2;i++){
        const width=w*.247;
        const x=i*width,dy=i*i*.014*h;
        set.push(vlMap(tooth,v=>proj(vlTm([x,-.25*h+dy],0,width/8,h*.028),v)));
        set.push(vlMap(tooth,v=>proj(vlTm([x,.62*h-dy],0,width/8,-h*.028),v)));
      }
      out.push(vlPath('Мелкие зубы',set.join(' '),teeth,vlInk,1.1));
    }
    out.push(vlLine('Контур губ',d,1.9));under=.69*h+10;
  }
  if([3,10,11,14,15,16,17].includes(id)&&a<2){
    const d=Math.min(w*.5,12),underY=Math.min(under,207-y0);
    out.push(vlFill('Под нижней губой','M '+(-d)+' '+underY+' C '+(-.5*d)+' '+(underY+2)+' '+(.5*d)+' '+(underY+2)+' '+d+' '+underY+
      ' C '+(.69*d)+' '+(underY+4.4)+' '+(-.66*d)+' '+(underY+4.4)+' '+(-d)+' '+underY+' Z','#7D3D28'));
  }
  const high=id===15?1.35:[16,11,10].includes(id)?1:.7;
  const wrinkle='M -4 -9 C 4 -7 8 0 5 9 C 6 1 3 -6 -4 -9 Z';
  for(const z of [-1,1]){
    if(a>=1.5&&z===-1)continue;
    const crease=vlTm([z*(w+5),-y-z*t+1],0,z*high,high);
    out.push(vlFill('Мимическая складка',vlMap(wrinkle,p=>proj(crease,p)),'#89462F'));
  }
  return vlXf(out,vlTm([x0,y0]));
}