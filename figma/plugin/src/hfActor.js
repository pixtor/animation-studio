const HF_ACTIONS={
  token:{title:'Показывает жетон',pose:[-35,123,-12],k:'la',type:7,v:4,face:'Получилось'},
  welcome:{title:'Приветствие',pose:[47,112,23],k:'ra',p:'5',v:5,face:'Получилось'},
  cup:{title:'Кружка',pose:[-14,110,-8],k:'la',type:3,v:2,face:'Сдержал смех'},
  bottle:{title:'Бутылка',pose:[16,-115,11],k:'ra',type:4,v:1,face:'Выдох'},
  weight:{title:'Гантель',pose:[23,129,30],k:'ra',type:2,v:5,face:'Усилие'},
  phone:{title:'Телефон',pose:[42,72,-22],k:'ra',type:5,v:5,face:'Вот это да'},
  mouth:{title:'Трубка кальяна',pose:[-26,139,-25],k:'la',type:6,v:1,face:'Выдох'},
  rail:{title:'Турник',face:'На старте'},bar:{title:'Штанга',face:'Ещё один?'}
};
function hfActorPreset(g,action,app,level=0){
 const def=HF_ACTIONS[action];check(def&&g.meta.view===0,'Для примера выберите анфас');
 const u=skNeutral(0);u.fingers={};
 for(const k of skHands)u.fingers[k]=hfBasePose('Свободная кисть',2,k==='ra'?'Правая':'Левая');
 if(HF_PAIRS[action])hfDualState(g,u,action,level);
 else{
  const k=def.k,t=def.type?hfHeldChoice(def.type,def.v,k==='ra'?'Правая':'Левая'):hfBasePose(def.p,def.v,k==='ra'?'Правая':'Левая');
  const [swing,fold,roll]=def.pose;u.fingers[k]=t;u.demoArm=k;
  Object.assign(u[k],{swing,fold,roll,layer:'over'})
 }
 const details=skPoseDetails(g);
 if(details.watch)details.watch=action==='cup'?'Три четверти':action==='mouth'||HF_PAIRS[action]?'Прямо':details.watch;
 if(def.face&&details.face&&app.info.emotions.includes(def.face)){details.face['Эмоция']=def.face;skPutFace(g,details)}
 const sol=skRunState(g,u,app);
 return {sol,u}
}