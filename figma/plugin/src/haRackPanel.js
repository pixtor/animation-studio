let haShelfChoice=null;
function haPick(){
 if(haShelfChoice===null)haShelfChoice=HFR.hfBasePose('Окей',17,'Правая');
 return haShelfChoice
}
function haEditChoice(name,v,on){
 const t=haPick(),k=name.slice(8);
 if(k==='form')haShelfChoice=HFR.hfBasePose(v,t.v,t.side);
 if(k==='view'){t.v=+v;if(!HFR.haCanRest(t))delete t.flat}
 if(k==='flat')t.flat=!!on;
 view(false)
}
function haMotionJump(){
 return '<div class="stack sm">'+btn('Кисть на поясе','hfPickMotion:0','flat','arrow')+btn('Поворот кулака','hfPickMotion:1','flat','arrow')+btn('Ключи щепоти','hfPickMotion:2','flat','arrow')+'</div>'
}
function haMenu(){
 if(S.shelf==='actions')return '<div class="stack">'+heading('Кисти и глубина','Три движения')+'<p>Выберите движение, чтобы открыть кисть с пятью ключами. Для своего дубля нажмите «Копия».</p>'+haMotionJump()+btn('Жесты · Play','go:haTurn','primary','play')+'<div class="line"></div>'+btn('Кисти для поз','go:hands','flat','arrow')+'</div>';
 const t=haPick(),models=S.shelf==='models';
 let out=heading(models?'Жесты и ракурсы':'Кисти для поз',models?'360 форм':'720 вариантов');
 out+='<div class="two seg">'+['Правая','Левая'].map((a,i)=>btn(a+' рука','hfPickSide:'+i,t.side===a?'on':'' )).join('')+'</div>';
 out+='<div class="hf-show">'+hfHandPicture(t,false)+'</div><div class="stack sm">';
 out+=hfSelect('Жест','pick-form',HFR.HA_GESTURES.map(s=>[s,/^\d$/.test(s)?'Число '+s:s]),t.p);
 out+=hfSelect('Ракурс кисти','pick-view',HFR.HF_VIEWS.map((name,i)=>[i+1,name]),t.v)+'</div>';
 if(HFR.haCanRest(t))out+=tick('Опора на плоскость','hf-pick-flat',!!t.flat);
 out+=btn('Создать рабочую кисть','hfPickCopy','primary','copy')+btn(models?'Показать исходный скелет':'Показать компонент','hfPickShow','flat','center');
 out+='<p>В «Моих кистях» появится копия. Настройте пальцы и запишите ключи. '+(models?'Обе руки используют одну форму.':'Сторона указана относительно Эмиля.')+'</p>';
 out+='<div class="line"></div><div class="two">'+btn('Кисти и глубина','go:haControls','flat','arrow')+btn('Жесты · Play','go:haTurn','flat','play')+'</div>';
 return '<div class="stack">'+out+'</div>'
}