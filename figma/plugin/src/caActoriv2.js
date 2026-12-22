function ivEye(f,e,q) {
  const {near,x,y,w,side,browX,browY}=e;
  const key=side==='L'?'Левый':'Правый',fem=side==='L'?'Левая':'Правая';
  const blink=ivQ(q,'blink'+side),arch=ivQ(q,'arch'),tilt=ivQ(q,'tilt'+side);
  const close=Math.max(0,blink),wide=Math.max(0,-blink);
  const a=f.a;
  const eye=[],r=w,top=-9+close*14+wide*6,delta=13*close-6-wide*28;
  const btm=25+wide*6-close*13-4*Math.max(f.cheeks,0)*(1-close);
  const cpX=r*(.33+.67*wide),cpY=top+delta;
  const lowerY=(btm-top)*4/3+top;
  const lid='M '+(-r)+' '+top+' C '+(-cpX)+' '+cpY+' '+cpX+' '+cpY+' '+r+' '+top;
  const bottom=' C '+(r*(1-.62*close))+' '+lowerY+' '+(-r*(1-.62*close))+' '+lowerY+' '+(-r)+' '+top;
  const contour=lid+bottom+' Z';
  if(close<.995){
    if(wide<.32){
      const creases='M '+(-r-1.6)+' '+(top+2)+' C '+(-r-2)+' '+(top-11)+' '+(-r+5)+' -24 '+(-r+13)+' -27 C '+(-r+7)+' -22 '+(-r+2)+' '+(top-12)+' '+(-r+1.6)+' '+(top+1)+' Z';
      eye.push(ivFill('Складка века',creases+' '+ivMap(creases,p=>[-p[0],p[1]])));
    }
    eye.push(ivFill('Белок',contour,'#FFFEFE'));
    const pupil=4.15+1.8*ivQ(q,'pupil'),gaze=ivQ(q,'gazeX')*f.sign;
    const def=a===0?(near?-.02:.035):a===.5?-.32:a===1?-.7:a===1.5?-.83:-.94;
    const gx=mix1(def,Math.sign(gaze),Math.abs(gaze)),gy=ivQ(q,'gazeY');
    const px=gx*(r-pupil-1.35)*Math.sqrt(1-.48*gy*gy);
    const py=gy*(gy<0?8+16*wide:20+wide*6)*Math.sqrt(1-.53*gx*gx)+1;
    // Отсечение окружности зрачка по двум подвижным векам.
    const edgeY=(u,cp,yy)=>{
      let low=-1,high=1;
      for(let j=0;j<13;j++){
        const s=(low+high)*.5;
        if((3*(r+cp)*s+(r-3*cp)*s*s*s)*.25<u)low=s;else high=s;
      }
      const s=(low+high)*.5;
      return top+(yy-top)*.75*(1-s*s);
    };
    const lo=u=>edgeY(u,cpX,cpY),hi=u=>edgeY(u,r*(1-.62*close),lowerY);
    const X=Math.abs(px)+pupil;
    if(lo(X)<py-pupil&&hi(X)>py+pupil)eye.push(ivFill('Зрачок',ivOval(px,py,pupil),'#080605'));
    else{
      const points=[];
      for(let j=0;j<24;++j){
        const t=2*Math.PI*j/24,u=px+pupil*Math.cos(t),v=py+pupil*Math.sin(t);
        const y=clamp2(v,lo(u),hi(u));
        points.push([u,y]);
      }
      if(py+pupil>lo(px)&&py-pupil<hi(px))eye.push(ivFill('Зрачок','M '+points.map(ivPt).join(' L ')+' Z','#080605'));
    }
    eye.push(ivLine('Разрез глаза',contour,3.2));
    if(wide<.4&&r>20)eye.push(ivFill('Тень под веком','M -23 '+(btm+6)+' C -6 '+(btm+12)+' 8 '+(btm+10)+' 24 '+(btm+4)+' C 9 '+(btm+13)+' -6 '+(btm+15)+' -23 '+(btm+6)+' Z','#442B21'));
  }else{
    eye.push(ivLine('Закрытое веко','M '+(-r)+' 4 C '+(-r*.53)+' 16 '+(r*.51)+' 16 '+r+' 4',3.4));
  }
  const brow='M -31 2 C -31 -7 -12 -10 6 -8 C 20 -7 33 2 32 8 C 30 12 23 7 11 6 C -3 4 -14 5 -23 6 C -28 7 -31 6 -31 2 Z';
  const shape=ivMap(brow,([u,v])=>[u,v-(1-u*u/1024)*(arch*8+wide*4)]);
  const sx=near?1:-1;
  const bm=ivTm([browX,browY+Math.max(0,tilt)*3],sx*(-18*tilt-1),sx*Math.min(1.05,r/33),1);
  return [ivLayer('eye'+side,key+' глаз',ivXf(eye,ivTm([x,y],0,1,1))),
    ivLayer('brow'+side,fem+' бровь',ivXf([ivPath('Бровь',shape,ivHair,ivInk,2.9)],bm))];
}
function ivNose(f){
  const [x,y]=f.nose;
  if(f.a===2)return [ivLine('Кончик носа','M -140 '+(228+f.shift)+' L -133 '+(228+f.shift),2.8)];
  const shape='M 18 -48 C 16 -36 21 -24 25 -15 C 37 -14 39 5 28 6 C 18 7 20 3 12 7 C 3 12 -7 11 -15 7 C -21 3 -26 8 -31 4 C -36 0 -35 -6 -31 -10';
  const pr=f.a===1.5?1:0,s=f.a===0?1:-1;
  const d=pr?'M -9 -39 C -13 -25 -14 -19 -22 -15 C -39 -12 -38 5 -26 6 C -15 7 -18 3 -9 7 C -1 11 6 11 12 6 C 16 3 23 8 26 3 C 30 -1 29 -6 26 -9':shape;
  return ivXf([ivPath('Спинка носа',d,pr?ivSkin:'',ivInk,3.2)],ivTm([x,y],0,pr?.83:s*(f.a===1?.92:1),1));
}
function ivMouth(f,q) {
  const {mouth:id,jaw,a,lip}=f,s=ivQ(q,'smile'),wide=ivQ(q,'wide');
  const sm=ivQ(q,'smirk')*f.sign+(id===14?.92:id===16?.5:0);
  const width=[42,42,35,52,25,13,44,47,26,47,45,53,35,49,39,26,49,21][id];
  const smile=[7,1,0,2,0,0,-4,0,0,0,14,12,-10,-2,10,0,13,0][id]+12*s;
  const round=[2,4,5,7,8,9,15,17].includes(id),teeth=[3,6,8,9,13,16].includes(id);
  const h=Math.min((a>1?63:74)-Math.max(f.shift,0)*.48,jaw*(id===5?61:id===4?76:id===15?83:id===11?67:round?79:70))+(id===16?4:0);
  const xscale=(a===2?.51:a===1.5?.7:a===1?.91:1)*(1+wide*.28);
  const w=Math.min(a===2?23:a===1.5?38:66,width*xscale),y=smile,t=sm*10;
  const x0=a===2?-144+w+(h>1?5+9*jaw:0):lip[0],y0=lip[1]-(round?jaw*7:0);
  const out=[],dark='#2F1E19',tongue='#BC7064';
  const lipline='M '+(-w)+' '+(-y+t)+' C '+(-.54*w)+' '+(y*.33+t*.7)+' '+(.56*w)+' '+(y*.33-t*.7)+' '+w+' '+(-y-t);
  let under=15;
  if(h<1.6){
    out.push(ivLine(id===1?'Губы сомкнуты':'Линия губ',lipline,id===1?4:3.3));
    if(id===1)out.push(ivFill('Складка','M -19 5 C -12 -1 12 -1 19 5 C 7 3 -6 3 -19 5 Z'));
  }else if(id===6){
    const dh=h/2;
    out.push(ivPath('Губа под зубами','M '+(-w)+' '+dh+' C '+(-.68*w)+' '+(-1.6*dh)+' '+(.65*w)+' '+(-1.6*dh)+' '+w+' '+dh+
      ' C '+(.6*w)+' '+(dh-5)+' '+(.51*w)+' '+dh+' '+(.33*w)+' '+(dh+2)+
      ' C '+(.18*w)+' '+(dh-1)+' '+(-.16*w)+' '+(dh-1)+' '+(-.35*w)+' '+(dh+2)+
      ' C '+(-.52*w)+' '+dh+' '+(-.71*w)+' '+(dh-5)+' '+(-w)+' '+dh+' Z','#FFFEFD',ivInk,3.1));
    under=dh+15;
  }else if(round || id===13){
    const h0=h*.2,bot=h*.8;
    const p='M '+(-w)+' '+(h*.32)+' C '+(-w)+' '+(-h0*.55)+' '+(-.65*w)+' '+(-h0)+' 0 '+(-h0)+
      ' C '+(.64*w)+' '+(-h0)+' '+w+' '+(-h0*.55)+' '+w+' '+(.32*h)+
      ' C '+w+' '+(.72*h)+' '+(.59*w)+' '+bot+' 0 '+bot+
      ' C '+(-.62*w)+' '+bot+' '+(-w)+' '+(.7*h)+' '+(-w)+' '+(h*.32)+' Z';
    out.push(ivFill('Полость рта',p,teeth?'#FFFEFD':dark));
    if(teeth)out.push(ivLine('Зубы','M '+(-w)+' '+(.3*h)+' L '+w+' '+(.3*h),Math.min(3,h*.24)));
    if([2,7,15].includes(id)){
      const tt=id===7?.65:.9;
      out.push(ivPath('Язык','M '+(-w*tt)+' '+(.56*h)+' C '+(-.57*w)+' '+(.33*h)+' '+(.54*w)+' '+(.31*h)+' '+(w*tt)+' '+(.56*h)+
        ' C '+(.71*w)+' '+(.87*h)+' '+(-.66*w)+' '+(.87*h)+' '+(-w*tt)+' '+(.56*h)+' Z',tongue,ivInk,2));
    }
    if(id===7)out.push(ivPath('Верхние зубы','M '+(-w)+' '+(.22*h)+' C '+(-.95*w)+' '+(-.35*h)+' '+(.95*w)+' '+(-.35*h)+' '+w+' '+(.22*h)+
      ' C '+(.55*w)+' '+(.4*h)+' '+(-.55*w)+' '+(.4*h)+' '+(-w)+' '+(.22*h)+' Z','#FFFEFD',ivInk,2.4));
    out.push(ivLine('Губы',p,3.2));under=bot+15;
  }else{
    const bot=h*.94;
    const p=lipline+' C '+(.81*w)+' '+(bot*1.35+y*.33-t*.45)+' '+(-.75*w)+' '+(bot*1.35+y*.33+t*.45)+' '+(-w)+' '+(-y+t)+' Z';
    out.push(ivFill('Открытый рот',p,teeth?'#FFFEFD':dark));
    if(id===11){
      out.push(ivPath('Зубы',lipline+' C '+(.61*w)+' '+(h*.37)+' '+(-.63*w)+' '+(h*.37)+' '+(-w)+' '+(-y+t)+' Z','#FFFEFD',ivInk,2.3));
      out.push(ivPath('Язык','M '+(-.55*w)+' '+(.69*h)+' C '+(-.38*w)+' '+(.5*h)+' '+(.36*w)+' '+(.5*h)+' '+(.55*w)+' '+(.69*h)+' C '+(.3*w)+' '+h+' '+(-.35*w)+' '+h+' '+(-.55*w)+' '+(.69*h)+' Z',tongue,ivInk,2));
    }
    if(id===3)out.push(ivLine('Прикус','M '+(-w+1)+' '+(-y+t+2)+' L '+(-w*.54)+' '+(bot*.42)+' M '+(w-1)+' '+(-y-t+2)+' L '+(w*.55)+' '+(bot*.42),1.5));
    out.push(ivLine('Губы',p,3.1));under=bot+15;
  }
  if(Math.abs(sm)>.35||[10,11,16].includes(id)){
    const sw=sm<-.35?-1:1,yy=-y-t*sw;
    out.push(ivLine('Уголок улыбки','M '+(sw*(w-4))+' '+(yy-3)+' L '+(sw*(w+3))+' '+(yy+3),2.5));
  }
  if(id!==1&&!(a>1&&h>47)){
    under=Math.min(under,(a>1?313:322)-y0+5*jaw);const d=Math.min(w*.71,21);
    out.push(ivFill('Под нижней губой','M '+(-d)+' '+under+' C '+(-d*.5)+' '+(under+3)+' '+(d*.5)+' '+(under+3)+' '+d+' '+under+
      ' C '+(.67*d)+' '+(under+7)+' '+(-.67*d)+' '+(under+7)+' '+(-d)+' '+under+' Z'));
  }
  return ivXf(out,ivTm([x0,y0]));
}