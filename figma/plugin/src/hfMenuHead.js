<!doctype html><html lang="ru"><head><meta charset="utf-8"><style>
* {box-sizing:border-box} :root{font:12px/1.44 Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;--bg:var(--figma-color-bg,#fff);--soft:var(--figma-color-bg-secondary,#f3f6fb);--line:var(--figma-color-border,#dce3ee);--text:var(--figma-color-text,#18253e);--dim:var(--figma-color-text-secondary,#57657a);--a:#007c81;--light:#daf3ef;--accent:#037375;--focus:#ff7f18;--red:#af372e;--error:#fff0ed}
.figma-dark{--light:#163d3e;--accent:#79ddd1;--red:#ffb5a7;--error:#512e2c;color-scheme:dark}
body{margin:0;color:var(--text);background:var(--bg);height:100vh;display:flex;flex-direction:column;overflow:hidden}
body,button,select,input{font-family:inherit;font-size:12px}button,input,select{margin:0;font:inherit;color:inherit;min-width:0}button,select,input[type=number]{background:var(--bg);border:1px solid var(--line);border-radius:7px;min-height:31px;padding:5px 9px}
button,select,input[type=checkbox],input[type=range]{cursor:pointer}button{font-weight:550;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:6px;transition:background .1s}
button:hover,select:hover{background:var(--soft)}button:active{color:var(--accent);border-color:var(--accent)}button:focus-visible,select:focus-visible,input:focus-visible,[tabindex]:focus-visible{outline:2px solid var(--accent);outline-offset:1px}
button:disabled,select:disabled,input:disabled{opacity:.42;cursor:default}
.primary,.primary:hover{color:white;background:var(--a);border-color:var(--a)}.primary:hover{background:#036868}.flat{background:var(--soft);border-color:transparent}.link{border:none;background:none;color:var(--accent)}.icon{padding:5px;width:31px}.icon svg{flex:none}.danger{color:var(--red)}
header{height:47px;flex-shrink:0;display:flex;align-items:center;padding:0 12px;gap:12px;border-bottom:1px solid var(--line)}
nav{height:100%;display:flex;gap:5px;flex:1}
nav button{padding:0 9px;font-weight:600;height:100%;border:0;border-bottom:3px solid transparent;border-radius:0;background:transparent;color:var(--dim);padding-top:3px}
nav button.on{border-bottom-color:var(--a);color:var(--accent)}
main{flex:1;overflow:auto;scrollbar-width:thin;padding:14px 14px 19px}
footer{padding:9px 14px;border-top:1px solid var(--line);color:var(--dim);display:flex;gap:8px;align-items:center;min-height:38px;flex:none;font-size:11.5px}
footer.error{color:var(--red);background:var(--error)}
#msg{display:block;flex:1;max-height:58px;overflow:auto;overflow-wrap:anywhere}
h1,h2,h3,p{margin:0}h1{font-size:17px;font-weight:650;line-height:1.26}h2{font-size:13px;font-weight:650;line-height:1.32}h3{font-size:11px;letter-spacing:.07em;color:var(--dim);text-transform:uppercase;font-weight:620}
p,.hint,small{font-size:11.5px;color:var(--dim);line-height:1.45}small{font-size:11px}.row{display:flex;align-items:center;gap:7px}.row>*{min-width:0}.between{justify-content:space-between}.fill{flex:1}.full{width:100%}.wrap{flex-wrap:wrap}
.two,.three,.five,.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px;align-items:center}.three{grid-template-columns:repeat(3,minmax(0,1fr))}.five{grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
.stack{display:flex;flex-direction:column;gap:10px}.stack.sm{gap:6px}.line{height:1px;background:var(--line);margin:3px 0}
.pale{padding:13px;background:var(--soft);border-radius:10px}.tag{color:var(--accent);background:var(--light);font-weight:600;padding:3px 8px;display:inline-block;border-radius:6px;font-size:11px}
.title{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:275px}.heading{margin-bottom:10px}
.seg{background:var(--soft);padding:3px;border-radius:8px}
.seg button{color:var(--dim);background:transparent;border:0;min-height:29px;font-size:11.5px;font-weight:600;padding:4px 2px}
.seg button.on,.selected{color:var(--accent);background:var(--bg);box-shadow:0 1px 3px #162b4620}.seg button:hover{color:var(--text)}
select{width:100%;padding-right:3px;text-overflow:ellipsis}input[type=number]{font-variant-numeric:tabular-nums;padding:3px 5px;text-align:right;width:100%}
input[type=range]{width:100%;margin:0;accent-color:var(--a);height:22px;display:block}
input[type=checkbox]{accent-color:var(--a);width:15px;height:15px;flex:none}
label{display:flex;gap:6px;align-items:center;min-width:0}
label.check{font-size:11.5px;cursor:pointer;min-height:26px}
.field{display:grid;grid-template-columns:101px minmax(0,1fr) 64px 14px;gap:6px;align-items:center;min-height:32px}
.field label,.lineitem label{color:var(--dim);font-size:11.5px}.lineitem{display:grid;grid-template-columns:107px minmax(0,1fr);align-items:center;gap:6px}
.field small{text-align:center}.inset{background:var(--soft);border-radius:8px;padding:8px 10px}
.control{display:grid;grid-template-columns:146px minmax(0,1fr);gap:12px;align-items:center}
.scheme{background:#f0f5f9;border-radius:9px;border:1px solid #dfe9ef;position:relative;overflow:hidden;width:100%;height:173px}
.scheme svg{width:100%;height:100%;display:block;user-select:none;touch-action:none}.scheme [data-pin]{cursor:grab}.scheme [data-pin]:active{cursor:grabbing}.scheme [data-pin]:hover,.scheme [data-seg]:hover{filter:brightness(.87)}.scheme [data-seg]{cursor:pointer}
.hero{display:flex;gap:14px;align-items:center;padding:14px;background:var(--soft);border-radius:10px}.hero svg{flex:none}
.keys{display:flex;flex-direction:column;gap:4px;max-height:195px;overflow-y:auto;scrollbar-width:thin}.key{display:flex;align-items:center;gap:4px;padding:4px;border-radius:8px;background:var(--soft)}
.key.on{background:var(--light)}.key button.recall{border:0;flex:1;display:grid;grid-template-columns:26px minmax(0,1fr);text-align:left;background:none;line-height:1.25;gap:6px;white-space:nowrap;align-items:center;padding:3px 1px}
.key .num{font-variant-numeric:tabular-nums;color:var(--accent);text-align:center}.key i{font-style:normal;text-overflow:ellipsis;overflow:hidden}.key .icon{min-height:26px;width:26px;padding:2px}
.mini{font-size:11px;padding:3px 7px;min-height:26px}.navset{display:flex;flex-wrap:wrap;gap:5px}.navset button{font-size:11.5px;min-height:29px;padding:5px 9px}.jump label{min-width:89px}.jump button{flex:none}
.how{counter-reset:guide;list-style:none;padding:0;margin:0;display:flex;flex-direction:column;gap:14px}
.how li{position:relative;counter-increment:guide;padding-left:34px}.how li:before{content:counter(guide);display:grid;place-items:center;position:absolute;left:0;top:0;width:23px;height:23px;background:var(--light);color:var(--accent);border-radius:50%;font-weight:650}
.how p{margin-top:3px}.callout{padding:9px 11px;border-radius:8px;color:var(--accent);background:var(--light);line-height:1.45}.flag{color:var(--red);background:var(--error);padding:8px;border-radius:7px;font-size:11.5px}
#progress{height:2px;position:fixed;top:46px;left:0;background:var(--focus);width:42%;display:none;pointer-events:none;animation:indet 1.15s ease-in-out infinite alternate}
body.busy #progress{display:block}body.busy main{pointer-events:none;opacity:.75}@keyframes indet{from{transform:translateX(-70%)}to{transform:translateX(215%)}}
[hidden]{display:none!important}
 .hf-box{display:grid;grid-template-columns:168px minmax(0,1fr);align-items:center;gap:12px}
.hf-look{height:178px;position:relative;background:#eef5f7;border:1px solid #dfe9ef;border-radius:10px;overflow:hidden;touch-action:none;user-select:none;isolation:isolate}
.hf-look svg{display:block;width:100%;height:100%;touch-action:none}
.hf-look [data-digit]{cursor:ns-resize;touch-action:none}
.hf-look button.hf-zoom{position:absolute;bottom:5px;left:5px;min-height:21px;padding:1px 5px;font-weight:600;font-size:10px;border-color:#dbe5ed;color:#14665e;background:#ffffffde}
.hf-box .hf-fields{gap:4px}.hf-fields select{min-height:28px;padding:4px 5px}
.hf-fields label{align-items:flex-start;color:var(--dim);flex-direction:column;gap:2px;font-size:11px}
.hf-fields .check{flex-direction:row;align-items:center;gap:6px;color:var(--text);font-size:11.5px}
.hf-fields .check input{margin:0}
.hf-label{display:flex;align-items:center;gap:6px}
.hf-control{display:flex;gap:7px;align-items:center}.hf-control>button{flex:1}
.hf-sel .mini{padding:3px 6px;min-height:26px}
.hf-row{border:1px solid var(--line);border-radius:8px;padding:9px 10px}
.hf-row h2{flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.hf-show{position:relative;background:#dbeef2;border-radius:10px;display:grid;place-items:center;min-height:137px;max-height:182px;overflow:hidden}
.hf-show svg{height:166px;width:100%}.hf-show img{object-fit:contain;display:block;max-height:162px;max-width:215px}
.hf-strip{color:var(--accent);font-weight:550;font-size:11px;white-space:nowrap}
.hf-main .field{min-height:29px}.hf-main .field input[type=number]{min-height:28px}
.hf-main .seg.five{grid-template-columns:1.04fr 1.24fr 1.01fr 1.19fr 1fr}
.hf-main .seg.five button{font-size:11px}.hf-main small{color:var(--dim)}
.hf-card{display:flex;align-items:center;gap:10px;padding:12px;border-radius:10px;background:var(--soft)}
.hf-card .hf-art{width:63px;height:63px;flex:none}
.hf-card .hf-art svg{width:100%;height:100%}
.fo-screen{background:#edf4f8;border:1px solid #d5e4ed;border-radius:12px;overflow:hidden;padding:0 6px}
.fo-scene{display:block;width:100%;height:151px;touch-action:none;user-select:none}
.fo-grab{cursor:ns-resize}.fo-grab[data-foot="angle"]{cursor:ew-resize}.fo-grab:hover circle:first-of-type{stroke:#ea7418;stroke-width:3}
.fo-presets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
.fo-presets button{background:var(--soft);border:1px solid var(--line);font-size:11.5px}
.fo-presets button.sel{background:var(--light);color:#00696c;border-color:#049295}
.fo-panel .seg.two{grid-template-columns:repeat(2,minmax(0,1fr));margin:0}.fo-panel .field{min-height:28px}.fo-panel .stack.sm{gap:4px}
.fo-panel .fo-meta{font-size:11px;color:var(--dim)}.fo-panel .row:empty{display:none}
.fo-panel>.row>select{min-width:0;flex:1}
.fo-panel .field input[type=number]{min-height:26px}
.fo-models{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}
.fo-model{display:flex;align-items:center;justify-content:center;gap:7px;background:var(--bg);border:1px solid var(--line);font-size:12px}
.fo-model.on{background:var(--light);color:#00696c;border-color:#049295}
.fo-dot{width:13px;height:13px;border:1px solid #20365370;box-sizing:border-box;border-radius:50%}
.fo-run{background:linear-gradient(145deg,#357aca 57%,#233758 58%)}
.fo-court{background:linear-gradient(145deg,#fff3dd 56%,#087e82 57%)}

nav button{padding-left:7px;padding-right:7px}
.ca-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}
.ca-tile,.ca-face{border:1px solid var(--line);border-radius:11px;overflow:hidden}
.ca-tile{display:flex;flex-direction:column;justify-content:center;align-items:center;background:var(--soft);gap:4px;padding:8px 3px 6px;min-height:84px;white-space:normal;line-height:1.32}
.ca-tile.on{border-color:var(--accent);box-shadow:inset 0 0 0 1px var(--accent);background:var(--light);color:var(--accent)}
.ca-tile svg{width:62px;height:60px;pointer-events:none}
.ca-tile:hover{border-color:var(--accent)}
.ca-grid .ca-tile:nth-child(n+4){margin-bottom:1px}
.ca-face{display:flex;justify-content:center;align-items:center;background:#edf3f7;position:relative;min-width:0}
.ca-face svg{width:100%;height:100%;max-height:234px;display:block;touch-action:none;user-select:none;overflow:visible}
.ca-face [data-hdpin]{cursor:grab}
.ca-face [data-hdpin]:active{cursor:grabbing}
.ca-face [data-hdpin]:hover circle:first-of-type{stroke:#fff;stroke-width:1.7}
.ca-pane{display:grid;grid-template-columns:minmax(0,1.14fr) minmax(0,1fr);gap:11px;align-items:stretch}
.ca-pane .stack{justify-content:center}
.ca-pane select,.ca-cast select{width:100%;max-width:100%}
.ca-pane .sm p.small,.ca-hint{font-size:11px;line-height:1.35;color:var(--dim)}
.ca-nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:3px}
.ca-look{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;width:132px}
.ca-look button{min-height:26px;height:26px;padding:0;line-height:1.2;font-size:15px}
.ca-look .on{background:var(--light);border-color:var(--accent);color:var(--accent)}
.ca-note{padding:9px 10px;background:var(--soft);border-radius:9px;min-width:0}
.ca-line{font-size:12px;padding:8px 10px;border:1px solid var(--line);border-radius:7px;background:var(--bg);color:var(--text);width:100%}
.ca-line:focus{outline:2px solid var(--accent)}
.ca-keys{display:flex;flex-direction:column;gap:4px;max-height:260px;overflow:auto;padding-right:2px;min-height:46px}
.ca-key{display:flex;align-items:center;gap:4px;border-radius:8px;background:var(--soft);padding:4px}
.ca-key.on{background:var(--light)}
.ca-key button{border:0;background:transparent;padding:4px 5px}
.ca-key button:first-child{text-align:left;justify-content:flex-start;flex:1;overflow:hidden;white-space:nowrap;min-width:0;text-overflow:ellipsis}
.ca-key input{width:50px;min-height:25px;padding:3px 5px}
.ca-key .icon{min-height:26px;width:24px;padding:2px}
.ca-key span{font-size:11px;color:var(--dim)}
.ca-pick{background:var(--light);border:0;color:var(--accent)}
.ca-cast .three button{padding-left:3px;padding-right:3px;font-size:11.5px}
.ca-cast .tag{max-width:45%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.ca-tone{color:var(--accent)}
.ca-moves button{min-height:28px;line-height:1.3}
.ca-moves button.active{border-color:var(--accent);background:var(--light);color:var(--accent)}
.ca-hold{padding:8px 0;max-height:240px;display:flex;flex-direction:column;gap:6px;overflow-y:auto}
.ca-title{font-size:12px;font-weight:600;line-height:1.3}
.ca-sides .row{flex-wrap:wrap}
.ca-ghost{font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.06em;color:var(--accent)}
.ca-hero label{display:block;color:var(--dim);font-weight:550;font-size:11.5px;margin-bottom:3px}
</style></head>
<body>
<header><nav id="tabs"><button data-tab="pose" class="on">Поза</button><button data-tab="face">Лицо</button><button data-tab="keys">Ключи</button><button data-tab="boards">Листы</button></nav>
<button id="center" class="icon" aria-label="Показать фигуру" title="Показать выбранную фигуру целиком"></button><button id="refresh" class="icon" aria-label="Обновить выбор" title="Прочитать настройки заново"></button>
<button id="how" class="icon" aria-label="Как начать" title="Как начать"></button></header>
<main id="box"><p>Читаю выбранную позу…</p></main>
<footer><span id="msg" role="status">Слонята · Figma Desktop</span><button hidden id="stop" class="mini danger">Остановить</button></footer>
<div id="progress"></div>
<script>