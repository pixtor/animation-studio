// Ритм лица задаётся кадрами той же шкалы, что поза тела.
// Номера форм рта соответствуют speech-10.png, реакции — строкам acting.png.
'use strict';
const FaceTrack=(()=>{
 const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
 const ramp=(f,a,b)=>ease((f-a)/(b-a));
 const hold=(f,a,b,c,d)=>ramp(f,a,b)*(1-ramp(f,c,d));
 const cache=new Map();
 function preset(id,type){
   const code=id+'/'+type;
   if(!cache.has(code))cache.set(code,motionPage(id,type));
   return cache.get(code);
 }
 // Для реплики с листа берём и ритм, и последовательность форм из плеера.
 // В новых фразах каждая пара означает номер рисунка и длительность.
 function say(id,frame,cues){
   const speech=preset(id,'speech');
   for(const [start,words,score] of cues){
     let f=frame-start;
     if(f<0)continue;
     let form;
     if(!score){
       if(f>=speech.total)continue;
       form=speech.poseAt(f);
     }else{
       for(const [n,span] of score){
         if(f<span){form=n;break}
         f-=span;
       }
       if(form==null)continue;
     }
     return {form,words:words||performanceNotes[id].test,label:speech.beats[form][0]};
   }
   return {form:0,words:'',label:speech.beats[0][0]};
 }
 return {ramp,hold,preset,say};
})();

const EmilFace=(()=>{
 const {ramp,hold,preset,say}=FaceTrack;
 const words={
   squat:[[169]],
   bend:[
     [185,'Ещё круг?',[[3,2],[8,3],[4,6],[0,2],[7,4],[5,7],[7,3],[0,4]]],
     [405,'Ого!',[[4,6],[7,3],[4,8],[0,4]]]
   ],
   seated:[
     [166,'Ну-ка.',[[7,3],[5,5],[0,2],[7,2],[2,5],[0,4]]],
     [394,'Маловато.',[[1,4],[2,4],[7,3],[4,4],[6,3],[2,7],[7,3],[4,5],[0,4]]]
   ]
 };
 function sample(f,t,variant,seatHands){
   const pulse=(a,b,c,d)=>hold(f,a,b,c,d);
   const along=(a,b,c,d)=>hold(t,a,b,c,d);
   const bend=variant==='bend',seated=variant==='seated';
   const speech=say('emil',f,words[variant]);
   const watch=bend?(seatHands==='brace'?pulse(153,164,174,188):pulse(155,164,203,218)):0;
   // Вопрос адресован человеку за кадром. Сначала Эмиль отводит
   // взгляд от часов и только через несколько кадров опускает руку.
   const toFriend=seatHands==='talk'?(bend?pulse(176,189,213,228):
     seated?pulse(140,148,155,167):pulse(142,153,180,193)):0;
   const reading=watch*(1-.95*toFriend);
   const down=Math.max(along(79,89,113,128)*.55,reading,
     seated?pulse(161,170,260,279):along(255,266,340,355));
   const blink=Math.max(along(49,51,52,55),pulse(152,154,155,158),
     along(244,246,247,250),seated?pulse(292,294,295,299):along(346,348,349,352));
   const puff=Math.max(pulse(140,151,157,166),pulse(24,33,38,53)*.62);
   const surprise=bend?pulse(390,400,416,429):seated?pulse(211,223,230,242):0;
   const smile=Math.max(bend?pulse(177,185,216,231):seated?pulse(281,292,319,333):pulse(172,183,198,219),
     ramp(f,bend?420:seated?420:351,bend?434:seated?433:363));
   const peak=seated?252:bend?397:344;
   const effort=pulse(peak-20,peak-8,peak+1,peak+12)*(bend?.48:1);
   const shut=pulse(peak-6,peak-2,peak+2,peak+6)*(bend?0:1);
   const {beats}=preset('emil','acting');
   const expression=shut>.4?2:effort>.39?1:surprise>.4?4:smile>.32?3:puff>.3?0:null;
   const mood=expression!==null?beats[expression][0]:reading>.5?'На часы':toFriend>.48?'К другу':down>.4?(t<130?'Скамейка':'На сумку'):t<28?'Бег':'Спокойно';
   const look=(t<53?-3*(1-ramp(t,25,53)):0)+1.2*reading-3.85*toFriend-
     (seated?pulse(371,383,423,434)*5:0)-1.4*down;
   return {...speech,mood,expression,down,blink,look,puff,smile,effort,shut,surprise,watch,reading};
 }
 // Повтор рисунка с поворота ¾ в его же координатах. Голова, брови,
 // веки и рот разделены, поэтому смена эмоции не меняет форму стрижки.
 const ink='#170f12',skin='#a46340',beard='#835039',hair='#70432e';
 const path=(g,d,c=null,stroke=ink,w=2.4)=>Hands.path(g,d,c,stroke,w);
 const dot=(g,x,y,r,c)=>{
   g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
 };
 function head(g,jaw){
   const chin=230+3.8*jaw;
   const base=new Path2D('M528 133 Q525 125 529 114 Q524 90 538 65 '+
     'C556 34 588 24 621 30 C662 37 683 66 675 107 L672 127 '+
     'C685 130 678 177 651 170 Q645 195 627 208 '+
     'C603 '+(chin-5)+' 587 '+chin+' 566 '+chin+' Q550 '+chin+' 545 217 '+
     'C533 190 515 166 528 133 Z');
   g.save();g.clip(base);g.fillStyle=skin;g.fillRect(512,22,182,222);
   path(g,'M522 54 Q556 60 599 56 C653 51 633 83 638 95 Q649 108 649 129 Q666 111 681 136 L685 22 L519 19Z',hair,null);
   path(g,'M532 195 Q539 172 552 171 C573 166 596 168 605 190 Q605 185 625 175 Q646 164 650 143 L652 170 L646 235 L533 240Z',beard,null);
   path(g,'M541 193 Q542 174 563 175 Q591 172 598 186 Q604 202 592 212 Q586 216 578 211 Q566 206 552 213 Q542 211 541 193Z',skin,null);
   g.restore();
   path(g,base,null,ink,2.65);
   path(g,'M655 135 Q658 128 672 127',null,ink,2.25);
   path(g,'M557 133 Q555 144 552 150 C543 150 544 165 551 163 Q555 162 558 165 Q563 168 568 165 C573 160 578 166 581 160 Q585 153 578 151',null,ink,2.7);
 }
 function eyes(g,q){
   const {effort:e,surprise:s,smile,shut,down}=q;
   const blink=Math.max(q.blink,shut),wide=s*(1-blink);
   for(const near of [false,true]){
     const w=near?22.5:18.3;
     const center=near?601:541.5;
     const tilt=(near?-1:1)*e*(1-blink);
     const mid=128+1.2*down;
     const top=119.6+10.5*blink-7.5*wide+.8*smile;
     const bottom=138.7-7.7*blink+wide*1.6-.7*smile;
     g.save();g.translate(center,0);g.scale(w/20,1);
     if(blink<.76){
       const left=top+.8-tilt*3,right=top+.8+tilt*3;
       const side=bottom-(bottom-top)*.34;
       const eye=new Path2D();
       eye.moveTo(-19,left);eye.quadraticCurveTo(0,top-2.2-wide*14+4*blink,19,right);
       eye.bezierCurveTo(22.8,side,13,bottom,0,bottom);
       eye.bezierCurveTo(-14,bottom,-23,side,-19,left);
       eye.closePath();path(g,eye,'white',ink,2.45);
       g.save();g.clip(eye);
       g.scale(20/w,1);
       dot(g,(near?-2.65:-3.2)+q.look,mid-1+down*5.8,2.75,ink);
       g.restore();
       if(near){
         path(g,'M-19 '+left+' q0 -2 2 -4 M19 '+right+' q0 -3 -3 -6',null,ink,1.9);
         path(g,'M-16 '+(bottom-5)+' q1 3.2 4 5.2',null,'#512919',1.45);
       }else{
         path(g,'M16 '+right+' q0 -3 -2 -5 M16 '+(bottom-5)+' q-1 4 -5 7',null,ink,1.65);
       }
     }else{
       path(g,shut>.5?(near?'M-19 131 Q-4 126 21 129 M-18 131 Q-8 131 5 135':
         'M19 131 Q-6 125 -18 129 M17 131 Q5 130 -7 135'):'M-19 130 Q0 134 19 130',null,ink,2.6);
     }
     g.restore();
     // Небольшая асимметрия улыбки. При усилии внутренние края сходятся.
     g.save();g.translate(center,105-9*s-smile*(near?6:1)-4*q.watch*(near?1:0));
     g.rotate((near?-1:1)*(.17+.16*e-.085*s));
     g.scale(near?1:-.76,1);
     path(g,'M-25 -1 Q-26 -5 -21 -6 L7 -6 Q22 -6 26 3 Q27 9 19 7 C5 3 -9 6 -21 5 Q-26 5 -25 -1 Z','#43281d',ink,2.35);
     if(e>.7)path(g,'M-25 -1 q-3 3 -2 8',null,ink,1.7);
     g.restore();
   }
   if(e>.7)path(g,'M562 116 Q566 117 570 115',null,'#573023',1.5);
 }
 // Номера принадлежат листу речи. У эмоций свои ключи.
 // Полуширина, высота просвета и наклон уголков.
 const shapes={
   0:[23,0,0],1:[22,0,0],2:[22,27,0],3:[24,12,4],4:[12,12,0],
   5:[8,6,0],6:[21,7,-1],7:[22,18,0],8:[13,9,0],9:[22,6,0],
   effort:[23,13,-2],smile:[25,14,5]
 };
 function mouth(g,q,form){
   const [w,h,bow]=shapes[form],smirk=q.smile;
   g.save();g.translate(569.5,186.5+q.puff*1.6);
   if(form===0){
     g.rotate(-.083*smirk);
     path(g,'M-23 0 Q-18 -9 -11 -8 Q-6 -5.8 -3 -7.5 Q4 -10 23 0 Q2 5 -23 0Z','#74402d',ink,2.1);
     path(g,'M-23 0 Q-3 2 23 0 Q13 12 -5 11 Q-20 11 -19 1Z','#bd795a',ink,2.25);
     if(smirk>.5)path(g,'M17 -6 Q24 -5 26 -1',null,'#472416',1.8);
   }else if(form===1){
     path(g,'M-22 0 Q-7 -.8 22 0',null,ink,3.1);
     path(g,'M-9 7 Q0 8 9 7',null,'#623425',2.2);
   }else if(form===4||form===5){
     const u=form===4?1:.65;
     g.scale(u,u);
     path(g,'M-12 0 C-11 -15 12 -16 12 0 Q11 13 0 13 Q-11 13 -12 0Z','#bd7352',ink,2.2);
     path(g,'M-11 0 Q0 -11 11 0 Q1 9 -11 0Z','#4a1b1b',ink,2.4);
   }else if(form===8||form===9){
     // При повороте в три четверти дальний угол чуть ближе к центру.
     const round=form===8;
     g.translate(round?-2.4:0,round?2:0);
     path(g,round?'M-14 0 C-14 -12 15 -13 15 0 C15 13 -14 12 -14 0Z':
       'M-23 0 C-22 -8 19 -9 24 0 C18 10 -21 8 -23 0Z','#894b33',ink,1.9);
     path(g,round?'M-13 0 C-12 -6 13 -6 14 0 C13 6 -12 6 -13 0Z':
       'M-22 0 C-19 -4 19 -4 22 0 C18 5 -19 4 -22 0Z','#fff',ink,1.6);
     path(g,'M-'+w+' 0 Q-4 .7 '+w+' 0',null,ink,1.5);
   }else{
     const teeth=form==='effort';
     g.translate(.8*smirk,2.6);
     const lip=new Path2D(),a=-h*.45,b=h*.55;
     if(form===2||form===7){
       lip.moveTo(-w,1);lip.bezierCurveTo(-w,-h*.72,w,-h*.72,w,1);
       lip.bezierCurveTo(w,h*.78,-w,h*.78,-w,1);
     }else if(teeth||form===6){
       lip.moveTo(-w,b-1);lip.bezierCurveTo(-w,a-5,-10,a,0,a);
       lip.bezierCurveTo(10,a,w,a-4,w,b-1);lip.quadraticCurveTo(0,b-2,-w,b-1);
     }else{
       lip.moveTo(-w,a);lip.quadraticCurveTo(0,a+bow,w,a-.8*smirk);
       lip.bezierCurveTo(.8*w,b+6,-.86*w,b+4,-w,a);
     }
     lip.closePath();path(g,lip,teeth?'#fff':'#3e171b',null);
     g.save();g.clip(lip);
     if(teeth)path(g,'M-26 -1 Q0 -2 26 0',null,'#907272',1.3);
     else{
       if([3,6,7,'smile'].includes(form)){
         const teethY=form===6?b-2:form==='smile'?2:a+6.6;
         path(g,'M-24 -20 H24 V'+teethY+' Q0 '+(teethY+3)+' -24 '+teethY+'Z','#fff',null);
       }
       if(form===2||form===7){
         const high=form===7?-5:2;
         path(g,'M-18 17 Q-13 '+high+' -1 '+(high+2)+' Q14 '+high+' 19 17Z','#d1776d','#30171c',1.6);
       }
     }
     g.restore();
     path(g,lip,null,ink,2.35);
     if(teeth)path(g,'M-20 -9 Q-13 -13 -4 -10 M-10 11 Q0 13 9 10',null,'#5e3221',1.75);
     if(form==='smile')path(g,'M19 -12 Q25 -11 27 -6',null,'#532c20',1.85);
   }
   g.restore();
 }
 function draw(g,q){
   const form=q.form||(q.shut>.28?'effort':q.puff>.44?4:q.smile>.62?'smile':0);
   g.save();g.lineCap='round';g.lineJoin='round';
   head(g,shapes[form][1]/27);eyes(g,q);mouth(g,q,form);
   g.restore();
 }
 return {sample,draw,words};
})();
