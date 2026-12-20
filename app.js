(function(){'use strict';
var D=null,view=document.getElementById('view');
var PN={facebook:'Facebook',instagram:'Instagram',tiktok:'TikTok',youtube:'YouTube',x:'X'},PA={facebook:'FB',instagram:'IG',tiktok:'TT',youtube:'YT',x:'X'},PL=['facebook','instagram','tiktok','youtube','x'];
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function S(k,d){try{var v=localStorage.getItem('sm.'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}
function W(k,v){try{localStorage.setItem('sm.'+k,JSON.stringify(v))}catch(e){}}
function toast(m){var t=$('toast');t.textContent=m;t.className='show';clearTimeout(toast.h);toast.h=setTimeout(function(){t.className=''},2400)}
function n(x){if(x==null||x==='')return '–';x=+x;return x>=1e6?(x/1e6).toFixed(1).replace('.0','')+'M':x>=1e4?Math.round(x/1e3)+'K':x>=1e3?(x/1e3).toFixed(1).replace('.0','')+'K':String(x)}
function brand(id){return (D.brands||[]).filter(function(b){return b.id===id})[0]||{name:id,colour:'#555'}}
function bpill(id){var b=brand(id);return '<span class="pill" style="background:'+b.colour+'">'+esc(b.name)+'</span>'}
function plats(list){return '<span class="plats">'+PL.map(function(p){return '<span class="pf '+p+((list||[]).indexOf(p)<0?' off':'')+'" title="'+PN[p]+'">'+PA[p]+'</span>'}).join('')+'</span>'}
function today(){var d=new Date();return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function addDays(iso,k){var d=new Date(iso+'T12:00:00');d.setDate(d.getDate()+k);return d.toISOString().slice(0,10)}
function dlabel(iso,long){var d=new Date(iso+'T12:00:00');return d.toLocaleDateString('en-AU',long?{weekday:'long',day:'numeric',month:'short'}:{weekday:'short',day:'numeric',month:'short'})}
function t12(t){if(!t)return '';var h=+t.slice(0,2),m=t.slice(3);return (h%12||12)+(m!=='00'?':'+m:'')+(h<12?' am':' pm')}
var filt=S('brand','all');
function mine(x){return filt==='all'||x.brand===filt}
function dec(){return S('decisions',{})}
function setDec(id,v){var d=dec();if(v)d[id]=v;else delete d[id];W('decisions',d)}
function doneTasks(){return S('done',{})}
function waiting(){var d=dec();return (D.approve_queue||[]).filter(function(a){return !d[a.id]&&a.status!=='posted'})}
function openTasks(){var d=doneTasks();return (D.do_this_now||[]).filter(function(t){return !d[t.id]&&t.status!=='done'})}

/* ---------- TODAY ---------- */
function vToday(){
  var tasks=openTasks().filter(mine),wq=waiting().filter(mine),td=today();
  var up=(D.schedule||[]).filter(function(s){return mine(s)&&s.date>=td}).sort(function(a,b){return (a.date+a.time).localeCompare(b.date+b.time)});
  var wk=(D.posted||[]).filter(function(p){return mine(p)&&p.date>addDays(td,-7)});
  var h=syncTxt()+
  (wq.length?'<br><button class="chipline brass" data-go="approve" style="border-style:solid">'+wq.length+' ready for your OK ↓</button>':'')+
  '<div class="eye">Your desk · '+esc(dlabel(td,true))+'</div><h1>'+(tasks.length+wq.length?(tasks.length+wq.length)+' things<br><em>need your hand.</em>':'All clear.<br><em>Nothing needs you.</em>')+'</h1>'+
  kpi(tasks.length,wq.length)+pillars(up);
  h+='<div class="sec">Do this now<small>'+tasks.length+' left</small></div>';
  h+=tasks.length?tasks.map(function(t){return '<div class="card task"><div class="strip">'+esc(brand(t.brand).name)+' · about '+(t.minutes||5)+' min</div><div class="body"><h2>'+esc(t.title)+'</h2><div class="muted small">'+esc(t.why)+'</div>'+(t.phone_action?'<div class="ph">'+(t.cover?'<img src="'+esc(t.cover)+'" alt="">':'')+'<div class="grow">'+(t.caption?'<div class="small cap3">'+esc(t.caption)+'</div>':'')+'<div class="pha">'+(t.caption?'<button class="btn ghost" data-copy="'+esc(t.caption)+'">Copy caption</button>':'')+(t.save_url?'<a class="btn ghost" href="'+esc(t.save_url)+'">Save video</a>':'')+'</div></div></div>':'')+'<div class="acts">'+(t.open?'<a class="btn brass" href="'+esc(t.open)+'">Open '+esc(t.open_label||'link')+'</a>':'')+'<button class="btn ghost" data-done="'+esc(t.id)+'">Done</button></div></div></div>'}).join(''):'<div class="card"><div class="empty">Nothing on your list. Antigravity adds jobs here when something needs your hand.</div></div>';
  h+='<div class="sec">Next up<small>'+(up.length?'':'nothing booked')+'</small></div><div class="card"><div class="body">'+(up.slice(0,4).map(item).join('')||'<div class="empty">'+esc(D.schedule_note||'Nothing booked yet.')+'</div>')+'</div></div>';
  if(up.length>4)h+='<button class="more" data-go="calendar">See the whole week</button>';
  view.innerHTML=h;
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){copyTxt(b.getAttribute('data-copy'),'Caption copied')}});
  view.querySelectorAll('[data-done]').forEach(function(b){b.onclick=function(){var d=doneTasks();d[b.getAttribute('data-done')]=new Date().toISOString();W('done',d);if(D.write_url)sendDecisions();else toast('Ticked off');render()}});
}
function item(s){var st=s.status==='posted'?'<span class="tick">Posted ✓</span>':s.status==='held'?'<span style="color:#9a6b12;font-weight:700">Waiting for your send</span>':s.status==='approved'?'<span class="tick">Approved</span>':'<span class="muted">Planned</span>';
  return '<div class="li"><div class="tm">'+(s.date===today()?esc(t12(s.time)):esc(dlabel(s.date).split(/[ ,]/)[0])+'<br>'+esc(t12(s.time)))+'</div>'+(s.cover?'<img class="th" src="'+esc(s.cover)+'" alt="">':'')+'<div class="grow">'+bpill(s.brand)+' <span class="small">'+st+'</span><h3 style="margin:6px 0 6px">'+esc(s.title)+'</h3>'+plats(s.platforms)+'</div></div>'}
function brandsIn(){return (D.brands||[]).filter(function(b){return filt==='all'||b.id===filt})}
var MINW={facebook:3,instagram:3,tiktok:4,youtube:3};
function weekPosts(){var td=today(),c={};(D.posted||[]).filter(function(p){return mine(p)&&p.date>addDays(td,-7)}).forEach(function(p){(p.platforms||[]).forEach(function(x){c[x]=(c[x]||0)+1})});return c}
function behind(){var c=weekPosts(),nb=brandsIn().length||1;return Object.keys(MINW).filter(function(k){return (c[k]||0)<MINW[k]*nb})}
function kpi(tl,wq){var c=weekPosts(),nb=brandsIn().length||1,tgt=Object.keys(MINW).reduce(function(a,k){return a+MINW[k]},0)*nb,hit=Object.keys(MINW).reduce(function(a,k){return a+Math.min(c[k]||0,MINW[k]*nb)},0),td=today();
  var v7=(D.posted||[]).filter(function(p){return mine(p)&&p.date>addDays(td,-7)}).reduce(function(a,p){return a+(+p.views||0)},0),fo=D.followers||{},fs=0,has=false;
  brandsIn().forEach(function(b){var f=fo[b.id];if(f){has=true;Object.keys(f).forEach(function(k){fs+=+f[k]||0})}});
  var bh=behind();
  return '<div class="kpi"><div><b>'+tl+'</b><span>jobs left today</span></div><div><b>'+wq+'</b><span>waiting for your OK</span></div><div class="'+(hit<tgt?'amber':'')+'"><b>'+hit+'/'+tgt+'</b><span>posts this week</span></div><div><b>'+n(v7||null)+'</b><span>views 7 days'+(has?' · '+n(fs)+' fans':'')+'</span></div></div>'+
  (bh.length?'<span class="behind">Behind this week: '+bh.map(function(k){return PN[k]}).join(', ')+'</span>':'')}
function pillars(up){var st=D.stories_today||{},xs=D.x_today||{},so=0,xo=0,nb=0;brandsIn().forEach(function(b){nb++;var s=st[b.id]||{};so+=(+s.facebook||0)+(+s.instagram||0);xo+=+xs[b.id]||0});
  var sg=D.stories_goal||14,xg=2*(nb||1),reels=up.filter(function(s){return (s.platforms||[]).some(function(p){return p!=='x'})}).length,ai=(D.ai_videos||[]).filter(mine).length,songs=((D.music||{}).songs||[]).length;
  function bar(a,g){return '<span class="mb"><i style="width:'+Math.min(100,Math.round(a/g*100))+'%"></i></span>'}
  return '<div class="pil"><button data-go="calendar"><span class="k">Reels &amp; Shorts</span><b>'+reels+' lined up</b><span class="s">'+((D.ready_not_posted||[]).filter(mine).length)+' cut and ready</span></button>'+
  '<button data-go="calendar"><span class="k">Daily Stories</span><b>'+so+' / '+sg+'</b>'+bar(so,sg)+'<span class="s">today\'s stories</span></button>'+
  '<button data-go="calendar"><span class="k">X posts</span><b>'+xo+' / '+xg+'</b>'+bar(xo,xg)+'<span class="s">posted today</span></button>'+
  '<button data-go="library"><span class="k">Music &amp; AI</span><b>'+ai+' clips</b><span class="s">'+songs+' songs in the pipeline</span></button></div>'}
function ago(t){var m=Math.round((Date.now()-t)/6e4);return m<1?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
function syncTxt(){var t=S('synced',0);return OFF?'<span class="chipline warn"><i></i>Offline · showing saved copy'+(t?' from '+ago(t):'')+'</span>':'<span class="chipline"><i></i>Synced '+(t?ago(t):'just now')+'</span>'}
function topViews(){return (D.posted||[]).filter(mine).reduce(function(a,p){return Math.max(a,+p.views||0)},0)||null}

/* ---------- APPROVE ---------- */
function vApprove(){
  var d=dec(),all=(D.approve_queue||[]).filter(mine),w=all.filter(function(a){return !d[a.id]}),dn=all.filter(function(a){return d[a.id]});
  var h='<div class="eye">Approve queue</div><h1>'+(w.length?w.length+' ready<br><em>for your OK.</em>':'Queue clear.<br><em>All checked.</em>')+'</h1>';
  h+=w.map(function(a){return '<div class="card aq" id="c-'+esc(a.id)+'"><div class="media">'+(a.video_url?'<video src="'+esc(a.video_url)+'" poster="'+esc(a.cover)+'" playsinline preload="none"></video><button class="play" aria-label="Play" data-play="'+esc(a.id)+'"></button>':'<img src="'+esc(a.cover)+'" alt="">')+'<div class="top">'+bpill(a.brand)+(a.ai?'<span class="pill ai">AI label on</span>':'<span class="pill noai">Real footage</span>')+'<span class="len">'+(a.seconds||'')+' s</span></div></div>'+
  '<div class="body"><h2>'+esc(a.title)+'</h2>'+checks(a)+'<div class="row" style="margin-top:8px">'+plats(a.platforms)+(a.slot?'<span class="small muted" style="margin-left:auto">'+esc(a.slot)+'</span>':'')+'</div><div class="cap" data-cap>'+esc(a.caption)+'</div>'+
  '<div class="acts"><button class="btn ghost" data-bin="'+esc(a.id)+'">Bin</button><button class="btn" data-ok="'+esc(a.id)+'">Approve and send</button></div><input class="note" id="n-'+esc(a.id)+'" placeholder="One line: why bin it? (then tap Bin again)"></div></div>'}).join('')||'<div class="card"><div class="empty">Nothing waiting. Finished Reels and Stories land here for you to watch and OK.</div></div>';
  if(dn.length){h+='<div class="sec">You decided<small>'+dn.length+'</small></div><div class="card"><div class="body">'+dn.map(function(a){var x=d[a.id];return '<div class="li"><img class="th" src="'+esc(a.cover)+'" alt=""><div class="grow"><h3>'+esc(a.title)+'</h3><div class="stamp '+(x.ok?'ok':'bin')+'" style="margin-top:6px;padding:8px 10px;font-size:13.5px">'+(x.ok?'Approved to send':'Binned'+(x.note?': '+esc(x.note):''))+'</div></div><button class="btn ghost" style="min-height:40px;padding:0 12px" data-undo="'+esc(a.id)+'">Undo</button></div>'}).join('')+'</div></div>'+
    '<button class="more" id="sendDec">Send my decisions to Antigravity</button>'}
  view.innerHTML=h;
  view.querySelectorAll('[data-cap]').forEach(function(c){c.onclick=function(){c.classList.toggle('open')}});
  view.querySelectorAll('[data-play]').forEach(function(b){b.onclick=function(){var v=b.parentNode.querySelector('video');v.controls=true;v.play();b.remove()}});
  view.querySelectorAll('[data-ok]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-ok');setDec(id,{ok:true,at:new Date().toISOString()});if(D.write_url)sendDecisions();else toast('Approved. Tap "Send my decisions" when you\'re done.');render()}});
  view.querySelectorAll('[data-bin]').forEach(function(b){b.onclick=function(){var id=b.getAttribute('data-bin'),nt=$('n-'+id);if(!nt.classList.contains('show')){nt.classList.add('show');nt.focus();return}setDec(id,{ok:false,note:nt.value.trim(),at:new Date().toISOString()});if(D.write_url)sendDecisions();else toast('Binned');render()}});
  view.querySelectorAll('[data-undo]').forEach(function(b){b.onclick=function(){setDec(b.getAttribute('data-undo'),null);render()}});
  var sd=$('sendDec');if(sd)sd.onclick=sendDecisions;
}
function checks(a){var c=a.checks||{},d=dup(a),h='<div class="chk">';
  function b(lbl,val,bad){return '<span class="qc'+(bad?' warn':val?'':' none')+'">'+(bad?'✕ ':val?'✓ ':'')+'<em>'+lbl+'</em> '+esc(val||'not checked yet')+'</span>'}
  if(c.qa==='fail')h+='<span class="qc warn big">✕ Failed Antigravity\'s check: '+esc(c.qa_note||'')+'</span>';
  h+=b('Quality',c.resolution)+b('Steady',c.stability)+b('Sound',c.audio)+(d?b('Double-up','already posted '+d,true):b('Double-up',c.double_up?'none, '+c.double_up.toLowerCase():''));
  return h+'</div>'}
function dup(a){if(!a.clip_id)return '';var hit=(D.posted||[]).filter(function(p){return p.clip_id===a.clip_id&&p.brand===a.brand});return hit.length?hit.map(function(p){return dlabel(p.date)+' '+p.platforms.map(function(x){return PA[x]}).join('/')}).join(', '):''}
function copyTxt(t,msg){(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast(msg)},function(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');toast(msg)}catch(e){toast('Couldn\'t copy')}a.remove()})}
function sendDecisions(){var d=dec(),q=D.approve_queue||[],lines=q.filter(function(a){return d[a.id]}).map(function(a){var x=d[a.id];return (x.ok?'SEND: ':'BIN: ')+a.title+' ['+a.id+']'+(x.note?' - '+x.note:'')});
  var tk=doneTasks(),payload={from:'ryan-phone',sent_at:new Date().toISOString(),decisions:Object.keys(d).map(function(k){return {id:k,approved:d[k].ok,note:d[k].note||'',at:d[k].at}}),tasks_done:Object.keys(tk).map(function(k){return {id:k,at:tk[k]}})};
  if(D.write_url){fetch(D.write_url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}).then(function(r){if(!r.ok)throw 0;W('sent_at',payload.sent_at);toast('Sent to Antigravity')}).catch(function(){toast('No signal. Try again in a moment.')});return}
  var txt='Ryan\'s decisions '+new Date().toLocaleString('en-AU')+'\n'+lines.join('\n')+'\n\n'+JSON.stringify(payload);
  if(navigator.share)navigator.share({title:'Decisions',text:txt}).catch(function(){});else{try{navigator.clipboard.writeText(txt);toast('Copied')}catch(e){}}}

/* ---------- CALENDAR ---------- */
var selDay=null;
function vCal(){
  var td=today();selDay=selDay||td;var days=[];for(var i=-1;i<6;i++)days.push(addDays(td,i));
  var ev=function(day){return (D.schedule||[]).filter(function(s){return mine(s)&&s.date===day}).concat((D.posted||[]).filter(function(p){return mine(p)&&p.date===day}).map(function(p){return {date:p.date,time:p.time||'',brand:p.brand,platforms:p.platforms,title:p.title,status:'posted',cover:p.cover}}))};
  var h='<div class="eye">Calendar &amp; posted log</div><h1>This week,<br><em>both brands.</em></h1><div class="days">'+days.map(function(d){return '<button class="'+(d===selDay?'on':'')+'" data-day="'+d+'">'+dlabel(d).split(/[ ,]/)[0]+'<b>'+(+d.slice(8))+'</b><i class="'+(ev(d).length?'has':'')+'"></i></button>'}).join('')+'</div>';
  var e=ev(selDay).sort(function(a,b){return (a.time||'').localeCompare(b.time||'')});
  h+='<div class="card"><div class="strip">'+esc(dlabel(selDay,true))+'</div><div class="body">'+(e.map(item).join('')||'<div class="empty">Nothing on this day yet.'+(selDay>td?' '+esc(D.schedule_note||''):'')+'</div>')+'</div></div>';
  // cadence: posts in last 7 days per platform vs weekly target
  var wk=(D.posted||[]).filter(function(p){return mine(p)&&p.date>addDays(td,-7)}),nb=filt==='all'?(D.brands||[]).length:1;
  var tgt={facebook:[3,5],instagram:[3,5],tiktok:[4,7],youtube:[3,5],x:[14,28]};
  h+='<div class="sec">Last 7 days vs target<small>'+(filt==='all'?'per brand x '+nb:esc(brand(filt).name))+'</small></div><div class="card"><div class="body">'+PL.map(function(p){var c=wk.filter(function(x){return x.platforms.indexOf(p)>=0}).length,lo=tgt[p][0]*nb,hi=tgt[p][1]*nb;return '<div class="bar"><span>'+PN[p]+'</span><span class="tr"><i style="width:'+Math.min(100,c/hi*100)+'%"></i><em style="left:'+(lo/hi*100)+'%"></em></span><b>'+c+' / '+lo+'-'+hi+'</b></div>'}).join('')+'<div class="small muted" style="margin-top:8px">Line on each bar = the low end of the 2026 target. Stories are counted separately.</div></div></div>';
  var rn=(D.ready_not_posted||[]).filter(mine);
  if(rn.length)h+='<div class="sec">Made, never posted<small>safe to use</small></div><div class="card"><div class="body">'+rn.map(function(r){return '<div class="li"><div class="grow">'+bpill(r.brand)+'<h3 style="margin-top:6px">'+esc(r.title)+'</h3></div></div>'}).join('')+'</div></div>';
  view.innerHTML=h;
  view.querySelectorAll('[data-day]').forEach(function(b){b.onclick=function(){selDay=b.getAttribute('data-day');vCal()}});
}

/* ---------- LIBRARY ---------- */
function vLib(){
  var m=D.music||{},av=D.ai_videos||[];
  var h='<div class="eye">Library</div><h1>Videos made,<br><em>music ready.</em></h1>';
  if(filt!=='gs'){
    h+='<div class="sec">AI videos<small>'+av.length+' made</small></div><div class="hs">'+av.map(function(v){return '<div class="vc">'+(v.cover?'<img src="'+esc(v.cover)+'" alt="">':'<div class="ph">'+esc(v.model)+'<br>'+esc(v.seconds)+' s</div>')+'<div class="in"><b>'+esc(v.title)+'</b><div class="muted">'+esc(v.model)+' · '+esc(v.status)+'</div></div></div>'}).join('')+'</div>';
    h+='<div class="sec">Albums</div>'+(m.albums||[]).map(function(a){return '<div class="card"><div class="body"><div class="row"><div class="grow"><h2>'+esc(a.name)+'</h2><div class="muted small">'+a.songs+' songs · '+esc(a.status)+'</div></div></div><div class="small" style="margin-top:8px"><b>Next:</b> '+esc(a.next)+'</div></div></div>'}).join('');
    h+='<div class="sec">Songs<small>'+(m.songs||[]).length+'</small></div><div class="card"><div class="body">'+(m.songs||[]).map(function(s){return '<div class="li"><div class="grow"><h3>'+esc(s.title)+'</h3><div class="small muted">'+esc(s.status)+(s.used_in?' · in '+s.used_in+' post'+(s.used_in>1?'s':''):'')+'</div></div>'+(s.link?'<a class="btn ghost" style="min-height:40px;padding:0 12px" href="'+esc(s.link)+'">Open</a>':'')+'</div>'}).join('')+'</div></div>';
  }
  if(filt!=='rr'){var gs=(D.posted||[]).filter(function(p){return p.brand==='gs'&&p.cover});var rn=(D.ready_not_posted||[]).filter(function(r){return r.brand==='gs'});
    h+='<div class="sec">Storm clips<small>'+rn.length+' ready, never posted</small></div><div class="card"><div class="body">'+rn.map(function(r){return '<div class="li"><div class="grow"><h3>'+esc(r.title)+'</h3><div class="small muted">Real footage · real thunder</div></div></div>'}).join('')+'</div></div>'}
  view.innerHTML=h;
}

/* ---------- STATS ---------- */
function vStats(){
  var st=D.stats||{},rows=(st.by_account||[]).filter(mine),cm=(D.comments_inbox||[]).filter(mine);
  var top=(D.posted||[]).filter(function(p){return mine(p)&&p.views}).sort(function(a,b){return b.views-a.views});
  var h='<div class="eye">Comments &amp; stats</div><h1>How it\'s<br><em>going.</em></h1>';
  h+='<div class="sec">Views by account'+(st.as_of?'<small>as of '+esc(st.as_of)+'</small>':'')+'</div><div class="card"><div class="body">'+((D.brands||[]).filter(function(b){return filt==='all'||b.id===filt}).map(function(b){return '<div style="margin-bottom:12px">'+bpill(b.id)+'<div class="tiles" style="grid-template-columns:repeat(5,1fr);margin-top:8px">'+PL.map(function(p){var r=rows.filter(function(x){return x.brand===b.id&&x.platform===p})[0];return '<div class="tile" style="background:#f1ecdf;border-color:var(--line);padding:8px 6px;text-align:center"><span class="pf '+p+'">'+PA[p]+'</span><b style="color:var(--ink);font-size:17px;margin-top:4px">'+n(r&&r.views_7d)+'</b></div>'}).join('')+'</div></div>'}).join(''))+'<div class="small muted">'+(rows.length?'Views in the last 7 days.':esc(st.note||'Numbers arrive with the first daily pull.'))+'</div></div></div>';
  if(top.length)h+='<div class="sec">Top posts</div><div class="card"><div class="body">'+top.slice(0,5).map(function(p){return '<div class="li"><div class="grow">'+bpill(p.brand)+'<h3 style="margin-top:6px">'+esc(p.title)+'</h3><div class="small muted">'+esc(dlabel(p.date))+'</div></div><b style="font:700 20px var(--disp)">'+n(p.views)+'</b></div>'}).join('')+'</div></div>';
  h+='<div class="sec">Comments waiting for you<small>'+cm.length+'</small></div><div class="card"><div class="body">'+(cm.map(function(c){return '<div class="li"><div class="grow">'+bpill(c.brand)+' <span class="pf '+c.platform+'">'+PA[c.platform]+'</span><h3 style="margin-top:6px">'+esc(c.who)+'</h3><div>'+esc(c.text)+'</div>'+(c.suggested_reply?'<div class="small muted" style="margin-top:4px">Suggested reply: '+esc(c.suggested_reply)+'</div><button class="btn ghost" style="min-height:40px;margin-top:6px;padding:0 12px" data-copy="'+esc(c.suggested_reply)+'">Copy reply</button>':'')+'</div>'+(c.link?'<a class="btn ghost" style="min-height:40px;padding:0 12px" href="'+esc(c.link)+'">Reply</a>':'')+'</div>'}).join('')||'<div class="empty">No comments waiting. New ones that need you show up here each day.</div>')+'</div></div>';
  view.innerHTML=h;
  view.querySelectorAll('[data-copy]').forEach(function(b){b.onclick=function(){var t=b.getAttribute('data-copy');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){toast('Reply copied')},function(){toast('Couldn\'t copy')})}});
}

/* ---------- ACCOUNTS ---------- */
function accounts(){var b=D.brands||[],max=D.max_brands||6,h='<div class="grab"></div><h2>Your accounts</h2><div class="muted small" style="margin:2px 0 10px">'+b.length+' of '+max+' brands set up, 5 platforms each.</div>';
  h+=b.map(function(x){return '<div class="acc"><div><span class="pill" style="background:'+x.colour+'">'+esc(x.name)+'</span><div class="small muted" style="margin-top:4px">'+esc(x.kind||'')+'</div></div>'+PL.map(function(p){var hd=(x.accounts||{})[p];return '<span class="pf '+p+(hd?'':' off')+'" title="'+esc(hd||'not set up')+'">'+PA[p]+'</span>'}).join('')+'</div>'+
    '<div class="small muted" style="padding:0 0 8px">'+PL.map(function(p){return (x.accounts||{})[p]?PA[p]+' '+esc(x.accounts[p]):''}).filter(Boolean).join(' · ')+'</div>'}).join('');
  var spare=D.spare_slots||[];for(var i=b.length;i<max;i++)h+='<div class="acc"><div class="muted">'+esc(spare[i-b.length]||'Spare slot '+(i+1))+'<div class="small">ready to set up</div></div>'+PL.map(function(p){return '<span class="pf off">'+PA[p]+'</span>'}).join('')+'</div>';
  h+='<div class="small muted" style="margin:10px 0 4px">New accounts are added by Antigravity and show up here by themselves.</div>'+themePicker()+'<button class="btn full" id="closeS">Close</button>';
  $('sheet').innerHTML=h;$('ovl').hidden=false;$('closeS').onclick=function(){$('ovl').hidden=true};
  $('sheet').querySelectorAll('[data-theme]').forEach(function(b){b.onclick=function(){W('theme',b.getAttribute('data-theme'));applyTheme(b.getAttribute('data-theme'));accounts()}})}
$('ovl').onclick=function(e){if(e.target===$('ovl'))$('ovl').hidden=true};
$('accBtn').onclick=accounts;

/* ---------- THEMES ---------- */
var THEMES={granite:{n:'Granite Teal + Sand',v:{pine:'#14363d',pine2:'#1a434b',green:'#16525c',brass:'#d8b47c',brass2:'#ead0a2',bg:'linear-gradient(180deg,#1d6470 0%,#227380 50%,#27808c 100%)',tile:'rgba(8,35,40,.42)'}},
 slate:{n:'Storm Slate + Copper',v:{pine:'#1c2b31',pine2:'#22363e',green:'#2a6f7c',brass:'#c8743a',brass2:'#e6a066',bg:'linear-gradient(180deg,#2f4c57 0%,#36596a 50%,#3d6577 100%)',tile:'rgba(15,30,36,.45)'}},
 redgum:{n:'Redgum Earth',v:{pine:'#2e1711',pine2:'#3c1f16',green:'#5e2a1c',brass:'#d9b26a',brass2:'#ecca86',bg:'linear-gradient(180deg,#7a3524 0%,#8a412b 50%,#97502f 100%)',tile:'rgba(40,15,8,.4)'}}};
function applyTheme(k){var t=THEMES[k]||THEMES.granite,r=document.documentElement.style;Object.keys(t.v).forEach(function(x){r.setProperty('--'+x,t.v[x])});var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t.v.pine2}
applyTheme(S('theme','granite'));
function themePicker(){var c=S('theme','granite');return '<h3 style="margin-top:18px">App colours</h3><div class="themes">'+Object.keys(THEMES).map(function(k){var v=THEMES[k].v;return '<button class="'+(k===c?'on':'')+'" data-theme="'+k+'"><i><b style="background:'+v.pine2+'"></b><b style="background:'+v.bg.match(/#[0-9a-f]{6}/i)[0]+'"></b><b style="background:'+v.brass+'"></b></i>'+THEMES[k].n+'</button>'}).join('')+'</div>'}

/* ---------- SHELL ---------- */
var ICON={today:'<path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z"/>',approve:'<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M10 9.5v5l4-2.5z"/>',calendar:'<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',library:'<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',stats:'<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>'};
var TABS=[['today','Today',vToday],['approve','Approve',vApprove],['calendar','Calendar',vCal],['library','Library',vLib],['stats','Stats',vStats]];
function cur(){var h=location.hash.slice(1);return TABS.some(function(t){return t[0]===h})?h:'today'}
function render(){if(!D)return;var c=cur(),wq=waiting().length,tk=openTasks().length;
  $('tabbar').innerHTML=TABS.map(function(t){var bd=t[0]==='approve'&&wq?wq:t[0]==='today'&&tk?tk:0;return '<button class="'+(t[0]===c?'on':'')+'" data-t="'+t[0]+'"><svg viewBox="0 0 24 24">'+ICON[t[0]]+'</svg>'+t[1]+(bd?'<span class="bd">'+bd+'</span>':'')+'</button>'}).join('');
  $('tabbar').querySelectorAll('[data-t]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-t')}});
  $('seg').innerHTML=[['all','All']].concat((D.brands||[]).map(function(b){return [b.id,b.name]})).map(function(x){return '<button class="'+(x[0]===filt?'on':'')+'" data-b="'+x[0]+'">'+esc(x[1])+'</button>'}).join('')+((D.brands||[]).length<(D.max_brands||6)?'<button class="add" id="addB">+ '+((D.max_brands||6)-(D.brands||[]).length)+' ready</button>':'');
  $('seg').querySelectorAll('[data-b]').forEach(function(b){b.onclick=function(){filt=b.getAttribute('data-b');W('brand',filt);render()}});
  var ab=$('addB');if(ab)ab.onclick=accounts;
    TABS.filter(function(t){return t[0]===c})[0][2]();
  view.querySelectorAll('[data-go]').forEach(function(b){b.onclick=function(){location.hash=b.getAttribute('data-go')}});
}
function fresh(){if(!D||!D.updated_at)return '';var m=Math.round((Date.now()-new Date(D.updated_at))/6e4);return m<2?'just now':m<60?m+' min ago':m<1440?Math.round(m/60)+' h ago':Math.round(m/1440)+' d ago'}
$('nextBtn').onclick=function(){location.hash=waiting().length?'approve':'calendar'};
window.addEventListener('hashchange',function(){$('ovl').hidden=true;render();scrollTo(0,0)});
function norm(j){
  if(j.brands&&!Array.isArray(j.brands)){var cols={granite_storms:'#2C5A6E',redgum_revival:'#8A3B22'},ids={granite_storms:'gs',redgum_revival:'rr'};
    j.brands=Object.keys(j.brands).map(function(k){var b=j.brands[k],acc={};(b.platforms||[]).forEach(function(p){acc[pk(p)]=b.handle});return {id:ids[k]||k,name:b.name||k.replace(/_/g,' ').replace(/\b./g,function(c){return c.toUpperCase()}),colour:b.colour||cols[k]||'#555',accounts:b.accounts||acc,rules:b.rules||[]}})}
  var bmap={'Granite Storms':'gs','Redgum Revival':'rr'};
  ['do_this_now','approve_queue','schedule','posted','comments_inbox','ready_not_posted'].forEach(function(k){(j[k]||[]).forEach(function(x){if(bmap[x.brand])x.brand=bmap[x.brand];if(x.preview_url&&!x.video_url)x.video_url=x.preview_url;if(x.thumb_url&&!x.cover)x.cover=x.thumb_url;if(x.platforms)x.platforms=x.platforms.map(pk)})});
  return j}
function pk(p){p=String(p).toLowerCase();return p.indexOf('face')>=0?'facebook':p.indexOf('insta')>=0?'instagram':p.indexOf('tik')>=0?'tiktok':p.indexOf('you')>=0?'youtube':p==='x'||p.indexOf('twitter')>=0?'x':p}
var OFF=false;
function load(cb){fetch('social_state.json?t='+Date.now(),{cache:'no-store'}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){OFF=false;W('synced',Date.now());D=norm(j);W('cache',j);render();if(cb)cb(true)}).catch(function(){OFF=true;if(!D){var c=S('cache',null);if(c)D=norm(c)}if(cb)cb(false);if(D)render();else view.innerHTML='<div class="card"><div class="empty">Couldn\'t load your data yet.</div></div>'})}
load();setInterval(function(){load()},5*60*1000);
(function(){var y0=null,pt=$('ptr'),go=false;
  document.addEventListener('touchstart',function(e){y0=(scrollY<=0&&$('ovl').hidden)?e.touches[0].clientY:null;go=false},{passive:true});
  document.addEventListener('touchmove',function(e){if(y0==null)return;var dy=e.touches[0].clientY-y0;go=dy>80;pt.textContent=go?'Let go to refresh':'Pull to refresh';pt.className=dy>20?'show':''},{passive:true});
  document.addEventListener('touchend',function(){if(y0==null)return;y0=null;if(go){pt.textContent='Refreshing…';load(function(ok){pt.className='';toast(ok?'Up to date':'No signal · showing saved copy')})}else pt.className=''},{passive:true});
})();
document.addEventListener('visibilitychange',function(){if(!document.hidden)load()});
})();
