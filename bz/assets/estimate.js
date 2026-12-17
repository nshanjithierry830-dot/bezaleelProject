/* Bezaleel smart estimate: building details -> layout of lights, sockets, cables... + budget.
   Loaded BEFORE app.js; app.js calls BZX(ctx) to register the pages. */
(function(){
'use strict';
var X=null,LAST=null,PLAN='',BG=null,ACTR=null,ST=[],MODE='',OCRSRC='',BWD=0;
/* ---- default price list (admin can edit on admin/pricing.html) ---- */
var PR={led:['LED bulb with holder','pc',6],cls:['Classic / decorative ceiling light','pc',25],wl:['Wall light','pc',9],ol:['Outdoor light (weatherproof)','pc',12],em:['Emergency exit light','pc',18],sw:['Light switch','pc',3],sock:['Double socket outlet','pc',5],c15:['Cable 1.5 mm² (lighting)','m',.7],c25:['Cable 2.5 mm² (sockets)','m',1.1],c4:['Cable 4 mm² (AC / water heater)','m',1.8],c6:['Cable 6 mm² (cooker / mains)','m',2.6],cond:['Conduit, trunking & clips','m',.5],jb:['Junction box','pc',1.5],db:['Distribution board + main switch','pc',45],way:['Circuit breaker (MCB)','pc',6],rcd:['RCD 63A 30mA','pc',35],earth:['Earthing rod & kit','set',25],ac9:['Split AC 9000 BTU','pc',330],ac12:['Split AC 12000 BTU','pc',420],ac18:['Split AC 18000 BTU','pc',600],ac24:['Split AC 24000 BTU','pc',780],ack:['AC install kit (pipe, bracket, drain)','set',60],cam:['IP camera','pc',45],n4:['NVR 4 channel','pc',90],n8:['NVR 8 channel','pc',140],n16:['NVR 16 channel','pc',230],hdd:['Hard drive 2 TB','pc',70],cat6:['Cat6 network cable','m',.6],pan:['Solar panel 400 W','pc',110],inv:['Hybrid inverter','kVA',160],bat:['Battery storage','kWh',220],mnt:['Panel mounting rails & fixings','pc',25],dcc:['DC cable & connectors','pc',12],sp:['Solar protection (isolators, SPD)','set',90],lab:['Labour rate','hour',12]};
/* prices above were drafted in USD: convert to XAF (about 600 per $) and round */
Object.keys(PR).forEach(function(k){var v=PR[k][2]*600;PR[k][2]=v<5000?Math.round(v/50)*50:Math.round(v/500)*500});
/* room rules: lm = m2 per light point, sk = wall metres per socket (or fix = fixed sockets), ac = gets AC, cam = cameras */
var RT={living:{lm:5,sk:4,ac:1,cam:1},bed:{lm:5,sk:5,ac:1},kit:{lm:4,sk:2.5},bath:{lm:4,fix:1},off:{lm:4,sk:3,ac:1,cam:1},hall:{lm:5,fix:1,cam:1},out:{lm:8,fix:1,cam:1},gar:{lm:6,fix:2,cam:1},store:{lm:6,fix:1,cam:1},balc:{lm:8,fix:1},rec:{lm:5,sk:3,ac:1,cam:1},rest:{lm:4,sk:2.5,ac:1,cam:1}};
var CLS={living:1,bed:1,off:1,rec:1,rest:1};
/* household appliances (each gets its own outlet): TV television, FN fan, FR fridge, FZ freezer, MW microwave, KT kettle, PC computer, PR printer, OV oven, SP sound system */
var APP={living:['TV','FN'],bed:['FN'],kit:['FR','MW','KT'],off:['PC','PR'],store:['FZ'],rec:['TV','PC'],rest:['FR','FZ','MW','TV']};
var APB={guest:{bed:['TV','FN','FR','KT']},hotel:{bed:['TV','FN','FR','KT']},snack:{kit:['FR','FZ','MW','OV','KT'],rest:['FR','FZ','TV','SP'],store:['FZ','FZ']},shop:{rec:['PC','PR','TV'],off:['PC','PR']}};
function appl(t,b){return (APB[b]&&APB[b][t])||APP[t]||[]}
function expandQ(rooms){var o=[];rooms.forEach(function(r){var q=r.gx!=null?1:Math.max(1,Math.min(60,Math.round(r.q||1)));for(var i=0;i<q;i++){var c=Object.assign({},r);if(q>1)c.n=r.n+' '+(i+1);o.push(c)}});return o}
var BTU=[[12,9000],[20,12000],[30,18000],[1e9,24000]],KW={9000:.8,12000:1.1,18000:1.6,24000:2.1};
var SVK={1:'lights',2:'cctv',3:'solar',4:'wiring',5:'ac'};
var PRE={house:[{n:'Living room',type:'living',w:5,l:4},{n:'Kitchen',type:'kit',w:3.5,l:3},{n:'Bedroom 1',type:'bed',w:4,l:3.5},{n:'Bedroom 2',type:'bed',w:3.5,l:3.5},{n:'Toilet / bath',type:'bath',w:2.5,l:2},{n:'Corridor',type:'hall',w:4,l:1.5},{n:'Veranda',type:'out',w:4,l:3}],
guest:[{n:'Reception',type:'rec',w:5,l:4},{n:'Dining',type:'rest',w:6,l:5},{n:'Kitchen',type:'kit',w:4,l:3.5},{n:'Guest room',type:'bed',w:4,l:3.5,q:6},{n:'Bathroom',type:'bath',w:2.5,l:2,q:6},{n:'Corridor',type:'hall',w:12,l:1.5},{n:'Veranda',type:'out',w:8,l:3}],
hotel:[{n:'Reception',type:'rec',w:8,l:6},{n:'Restaurant',type:'rest',w:10,l:7},{n:'Kitchen',type:'kit',w:6,l:5},{n:'Guest room',type:'bed',w:4.5,l:4,q:12},{n:'Bathroom',type:'bath',w:3,l:2.2,q:12},{n:'Corridor',type:'hall',w:20,l:1.8},{n:'Store',type:'store',w:4,l:3},{n:'Balcony',type:'balc',w:6,l:2}],
snack:[{n:'Dining / bar',type:'rest',w:8,l:6},{n:'Kitchen',type:'kit',w:4,l:3.5},{n:'Store',type:'store',w:3,l:3},{n:'Toilet',type:'bath',w:2,l:1.5,q:2},{n:'Terrace',type:'out',w:6,l:3}],
shop:[{n:'Shop floor',type:'rec',w:8,l:6},{n:'Office',type:'off',w:4,l:3},{n:'Store',type:'store',w:4,l:3},{n:'Toilet',type:'bath',w:2,l:1.5}]};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function P(k){var o=window.SP.get('prices',{});return o[k]!=null?+o[k]:PR[k][2]}
function CT(){return window.SP.get('contact',{email:'nshanjithierry830@gmail.com',tel:'+237 674 306 334'})}
function money(v){return X.CUR+Math.round(+v).toLocaleString(undefined,{maximumFractionDigits:0})}
function cl(v,a,b){return Math.max(a,Math.min(b,v))}
function rd(v){return Math.round(v*100)/100}
function per(d,w,l){var x,y;if(d<w){x=d;y=0}else if(d<w+l){x=w;y=d-w}else if(d<2*w+l){x=w-(d-w-l);y=l}else{x=0;y=l-(d-2*w-l)}return [cl(x,.2,w-.2),cl(y,.2,l-.2)]}
/* ---- the rules engine ---- */
/* manual rooms -> one compact building plan: two bands of rooms with a corridor between, verandas/balconies in front */
function pack(rs){if(rs.length<2)return rs;
 var A=function(r){return r.w*r.l},hall=null,main=[],edge=[];
 rs.forEach(function(r){if(r.type==='hall'&&!hall)hall=r;else if(r.type==='out'||r.type==='balc'||r.type==='gar')edge.push(r);else main.push(r)});
 if(!main.length)return rs;
 var tot=main.reduce(function(a,r){return a+A(r)},0),Wt=Math.max(6,Math.sqrt(tot*1.15)),out=[],y=0,half=tot/2,acc=0,g1=[],g2=[];
 main.forEach(function(r){if(acc<half||!g1.length){g1.push(r);acc+=A(r)}else g2.push(r)});
 if(!g2.length&&g1.length>1)g2.push(g1.pop());
 if(hall&&!g2.length){g2.push(hall);hall=null}
 var band=function(g,yy){var a=g.reduce(function(m,r){return m+A(r)},0),h=a/Wt,x=0;g.forEach(function(r){var w=A(r)/h;out.push(Object.assign({},r,{w0:r.w,l0:r.l,w:rd(w),l:rd(h),gx:rd(x),gy:rd(yy)}));x+=w});return h};
 y+=band(g1,y);
 if(hall){var hh=cl(A(hall)/Wt,1.2,2);out.push(Object.assign({},hall,{w0:hall.w,l0:hall.l,w:rd(Wt),l:rd(hh),gx:0,gy:rd(y)}));y+=hh}
 if(g2.length)y+=band(g2,y);
 if(edge.length)band(edge,y);
 return out}
/* plan mode: cables follow the real doors; switches, sockets, appliances and cameras are placed on the real walls */
function routesFor(rooms){if(!rooms.some(function(r){return r.geo}))return null;
 var N=rooms.length,best=null,bs=-1,root=0,db,i;
 rooms.forEach(function(r,j){if(!r.geo)return;(r.geo.doors||[]).forEach(function(d){if(d.to===-1){var sc=d.usr?99:(({hall:3,rec:3,living:2})[r.type]||1);if(sc>bs){bs=sc;best={i:j,d:d}}}})});
 if(best){root=best.i;var r0=rooms[root],g0=r0.geo,dx=g0.ctr[0]-best.d.x,dy=g0.ctr[1]-best.d.y,L=Math.hypot(dx,dy)||1;db=[r0.gx+best.d.x+dx/L*.6,r0.gy+best.d.y+dy/L*.6]}
 else{var ba=0;rooms.forEach(function(r,j){if(r.geo&&r.w*r.l>ba){ba=r.w*r.l;root=j}});db=[rooms[root].gx+rooms[root].geo.ctr[0],rooms[root].gy+rooms[root].geo.ctr[1]]}
 var par=[],seen=[],q=[root];seen[root]=1;
 while(q.length){var u=q.shift();((rooms[u].geo||{}).doors||[]).forEach(function(d){var v=d.to;if(v>=0&&rooms[v]&&rooms[v].geo&&!seen[v]){seen[v]=1;par[v]={u:u,d:[rooms[u].gx+d.x,rooms[u].gy+d.y]};q.push(v)}})}
 var elb=function(rm,P,Q){if(Math.abs(P[0]-Q[0])<.15||Math.abs(P[1]-Q[1])<.15)return [P,Q];var g=rm.geo,E1=[Q[0],P[1]],E2=[P[0],Q[1]],dd=function(E){var m=1e9;(g.ip||[]).forEach(function(p){var d=Math.abs(rm.gx+p[0]-E[0])+Math.abs(rm.gy+p[1]-E[1]);if(d<m)m=d});return m};return dd(E1)<=dd(E2)?[P,E1,Q]:[P,E2,Q]};
 var list=rooms.map(function(r,j){if(!r.geo)return null;var chain=[],c=j;while(par[c]){chain.unshift(par[c]);c=par[c].u}
  var route=[db],cur=db;chain.forEach(function(st){var seg=elb(rooms[st.u],cur,st.d);seg.shift();route=route.concat(seg);cur=st.d});var en;if(j===root)en=[db[0]-r.gx,db[1]-r.gy];else if(par[j])en=[par[j].d[0]-r.gx,par[j].d[1]-r.gy];else{en=r.geo.ctr;route.push([r.gx+en[0],r.gy+en[1]])}
  var len=0;for(i=1;i<route.length;i++)len+=Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]);return {route:route,en:en,len:len}});
 return {db:db,list:list,root:root}}
function geoFix(r,o,ro,n,kw,s,ap){var G=r.geo,dr=G.doors||[],en=ro.en,ct=G.ctr,W0=G.wp||[],D=function(p,q){return Math.sqrt((p[0]-q[0])*(p[0]-q[0])+(p[1]-q[1])*(p[1]-q[1]))};
 if(!W0.length)return;
 var nd=function(p){var m=D(p,en);dr.forEach(function(d){m=Math.min(m,D(p,[d.x,d.y]))});return m},
 wp=W0.filter(function(p){return nd(p)>=.9});if(wp.length<4)wp=W0;
 var inw=function(p,m){var dx=ct[0]-p[0],dy=ct[1]-p[1],L=Math.sqrt(dx*dx+dy*dy)||1;return [rd(p[0]+dx/L*m),rd(p[1]+dy/L*m)]},used=[],i,
 pick=function(mode){var b=null,bv=mode==='far'?-1:1e9;wp.forEach(function(p){if(used.some(function(u){return D(u,p)<1.1}))return;var v=nd(p);if(mode==='far'?v>bv:(v<bv&&v>=.9)){bv=v;b=p}});if(!b)b=wp[used.length%wp.length];used.push(b);return b};
 o.en=en;o.geo=1;o.ctr=ct;
 if(G.ip&&G.ip.length&&n>0){var P=[ct];while(P.length<n){var bp=null,bd=-1;G.ip.forEach(function(p){var d=1e9;P.forEach(function(q){d=Math.min(d,D(p,q))});if(d>bd){bd=d;bp=p}});P.push(bp)}
  var fx=function(){var bp2=null,bd2=-1;G.ip.forEach(function(p){var d=1e9;P.forEach(function(q){d=Math.min(d,D(p,q))});if(d>bd2){bd2=d;bp2=p}});return [bp2,bd2]};for(var g3=0;g3<4;g3++){var f3=fx();if(f3[1]>2.5)P.push(f3[0]);else break}
  var ch=[],cur=en,rem=P.slice();while(rem.length){var bi=0,bm=1e9;rem.forEach(function(p,j){var d=D(p,cur);if(d<bm){bm=d;bi=j}});cur=rem.splice(bi,1)[0];ch.push(cur)}o.L=ch}
 var wn=o.W.length,near=function(pt){return W0.filter(function(p){return D(p,pt)>=.45}).sort(function(a,b){return D(a,pt)-D(b,pt)})[0]};
 var s1=near(en);if(s1){o.W=[inw(s1,.1)];if(wn>1){var fb=W0[0],fv=-1;W0.forEach(function(p){var v=D(p,en);if(v>fv){fv=v;fb=p}});o.W.push(inw(fb,.1))}}
 o.WL=[];for(i=0;i<kw;i++)o.WL.push(inw(wp[Math.floor((i+.5)*wp.length/kw)],.12));
 o.D=o.D.map(function(d){return {t:d.t,p:inw(pick('far'),.3)}});
 if(o.A.length)o.A=[inw(pick('far'),.15)];
 var S=[],AP=[];ap.forEach(function(cd){var p=pick(cd==='fr'||cd==='fz'||cd==='wm'?'near':'far');S.push(inw(p,.12));AP.push({c:cd,s:S[S.length-1],p:inw(p,.65)})});
 var rest=s-S.length;for(i=0;i<rest;i++){var bq2=null,bd3=-1;wp.forEach(function(p){var d=1e9;S.forEach(function(q){d=Math.min(d,D(p,q))});if(d>bd3){bd3=d;bq2=p}});S.push(inw(bq2||wp[0],.12))}
 o.S=S.slice().sort(function(a,b){return Math.atan2(a[1]-ct[1],a[0]-ct[0])-Math.atan2(b[1]-ct[1],b[0]-ct[0])});o.AP=AP;
 o.C=o.C.map(function(){var q=inw(pick('far'),.2);return [q[0],q[1],Math.atan2(en[1]-q[1],en[0]-q[0])*180/Math.PI]});
 if(o.EM.length)o.EM=[inw(wp[0],.3)]}
function calc(rooms,sv,op){
 var has=function(k){return sv.indexOf(k)>-1},lt=has('lights'),wi=has('wiring'),ac=has('ac'),cc=has('cctv'),so=has('solar'),
 x=0,y=0,rh=0,W=0,H=0,R=[],nl=0,ns=0,nw=0,cam=0,units=[],mL=0,mS=0,mAC=0,mH=0,m6=0,mC=0,kit=0,bath=0,nb=0,ncl=0,nwl=0,emN=0,apOn=has('wiring')&&op.ap!==false;
 rooms=expandQ(rooms);if(!rooms.some(function(r){return r.gx!=null}))rooms=pack(rooms);
 var RTE=routesFor(rooms);
 rooms.forEach(function(r){if(r.gx!=null)y=Math.max(y,r.gy+r.l+1)});
 rooms.forEach(function(r,ri){
  var ro=RTE&&r.geo?RTE.list[ri]:null,ex=r.gx!=null;if(!ex&&x>0&&x+r.w>16){x=0;y+=rh;rh=0}
  var T=RT[r.type]||RT.living,A=r.w*r.l,Pm=2*(r.w+r.l),i,o={n:r.n,type:r.type,w:r.w,l:r.l,w0:r.w0,l0:r.l0,x:ex?r.gx:x,y:ex?r.gy:y,L:[],S:[],W:[],A:[],C:[],D:[]};
  var n=op.lm==='auto'?Math.max(1,Math.ceil(A/T.lm)):Math.max(r.type==='bath'?1:0,r.lc==null?1:Math.round(r.lc)),cols=cl(Math.round(Math.sqrt(n*r.w/r.l)),1,n),rws=Math.ceil(n/cols);
  for(i=0;i<n;i++)o.L.push([(i%cols+.5)*r.w/cols,(Math.floor(i/cols)+.5)*r.l/rws]);
  var rr=[];o.L.forEach(function(q,k){var j=Math.floor(k/cols);(rr[j]=rr[j]||[]).push(q)});o.L=[].concat.apply([],rr.map(function(a,k){return k%2?a.reverse():a}));
  var kw=Math.max(0,Math.round(r.wl||0));o.WL=[];for(i=0;i<kw;i++)o.WL.push(per((i+.25)*Pm/kw,r.w,r.l));
  o.cls=!!(op.cs==='classic'&&CLS[r.type]);
  var ap=apOn?appl(r.type,op.bt):[],s=Math.min(8,(T.fix||Math.min(7,Math.max(2,Math.ceil(A/(T.sk<=2.5?3.5:T.sk<=3?4:T.sk<=4?5:6)))))+ap.length);
  o.Sd=[];for(i=0;i<s;i++){o.Sd.push((i+.5)*Pm/s);o.S.push(per(o.Sd[i],r.w,r.l))}
  o.AP=[];ap.forEach(function(cd,j){var k=Math.min(o.S.length-1,Math.floor((j+.5)*o.S.length/ap.length)),sp=o.S[k],dx=r.w/2-sp[0],dy=r.l/2-sp[1],L2=Math.hypot(dx,dy)||1;o.AP.push({c:cd,s:sp,p:[sp[0]+dx/L2*.7,sp[1]+dy/L2*.7]})});
  o.EM=[];if(op.bt&&op.bt!=='house'&&(r.type==='hall'||r.type==='rec'||r.type==='rest')){o.EM.push([r.w/2,.35]);emN++}
  o.W.push([.4,r.l-.4]);if(A>20||r.type==='bed')o.W.push([r.w-.4,.4]);
  o.d=ro?ro.len:Math.abs(o.x+r.w/2+.9)+Math.abs(o.y+r.l/2-.5);   /* cable distance to the board (DB sits left of the first room) */
  if(ac&&T.ac){o.btu=BTU.filter(function(b){return A<=b[0]})[0][1];o.A.push([r.w/2,.35]);units.push(o.btu);mAC+=(o.d+3)*1.1}
  if(cc&&r.type!=='bath'&&(T.cam||(ro&&ri===RTE.root))){o.C.push([r.w-.3,.3]);if(A>35)o.C.push([.3,r.l-.3]);mC+=o.C.length*(o.d+5)*1.15}
  nl+=n+kw;if(o.cls)ncl+=n;else nb+=n;nwl+=kw;ns+=s;nw+=o.W.length;cam+=o.C.length;
  o.mL=(o.d+2.5+(n+kw)*1.8)*1.1;o.mS=(o.d+Pm*.6+s*1.2)*1.1;mL+=o.mL;mS+=o.mS;
  if(r.type==='kit'){kit++;m6+=(o.d+3)*1.1;o.D.push({t:'cook',p:[r.w-.5,r.l/2]})}
  if(r.type==='bath'){bath++;mH+=(o.d+3)*1.1;o.D.push({t:'heat',p:[r.w-.5,.5]})}
  if(ro){geoFix(r,o,ro,n,kw,s,ap);o.route=ro.route;var xl=o.L.length-n;if(xl>0){nl+=xl;if(o.cls)ncl+=xl;else nb+=xl;o.mL+=xl*1.98;mL+=xl*1.98}}
  R.push(o);if(!ex){x+=r.w;rh=Math.max(rh,r.l)}W=Math.max(W,o.x+r.w);H=Math.max(H,o.y+r.l)});
 if(op.bg){W=Math.max(W,op.bg.w);H=Math.max(H,op.bg.h)}
 var OL=[];if((lt||wi)&&!RTE&&R.length){var o0=R[0];OL.push({x:rd(o0.x+.55),y:rd(o0.y+o0.l+.7),dx:rd(o0.x+.55),dy:rd(o0.y+o0.l),sx:rd(o0.x+.4),sy:rd(o0.y+o0.l-.4)});mL+=4}
 if((lt||wi)&&RTE)rooms.forEach(function(r){((r.geo||{}).doors||[]).forEach(function(d){if(d.to===-1){var vx=d.x-r.geo.ctr[0],vy=d.y-r.geo.ctr[1],L=Math.sqrt(vx*vx+vy*vy)||1,gx2=r.gx+d.x,gy2=r.gy+d.y,ox2=gx2+vx/L*.8,oy2=gy2+vy/L*.8;var w3=(r.geo.wp||[]).filter(function(p){return Math.sqrt((p[0]-d.x)*(p[0]-d.x)+(p[1]-d.y)*(p[1]-d.y))>=.5}).sort(function(a,b){return Math.abs(a[0]-d.x)+Math.abs(a[1]-d.y)-Math.abs(b[0]-d.x)-Math.abs(b[1]-d.y)})[0]||[d.x,d.y],ix=r.geo.ctr[0]-w3[0],iy=r.geo.ctr[1]-w3[1],il=Math.sqrt(ix*ix+iy*iy)||1;OL.push({x:rd(ox2),y:rd(oy2),dx:rd(gx2),dy:rd(gy2),sx:rd(r.gx+w3[0]+ix/il*.1),sy:rd(r.gy+w3[1]+iy/il*.1)});mL+=(Math.abs(ox2-RTE.db[0])+Math.abs(oy2-RTE.db[1])+3)*1.1}})});nl+=OL.length;nw+=OL.length;
 /* CCTV: outdoor cameras around the building (corners, plus the middle of long walls), each looking along/away from its wall */
 var ext=[];if(cc){var bb=op.bg&&op.bg.bb;if(!bb){var bx0=1e9,by0=1e9,bx1=0,by1=0;R.forEach(function(o){bx0=Math.min(bx0,o.x);by0=Math.min(by0,o.y);bx1=Math.max(bx1,o.x+o.w);by1=Math.max(by1,o.y+o.l)});bb={x:bx0,y:by0,w:bx1-bx0,h:by1-by0}}
  var mg=.2,x2=bb.x+bb.w,y2=bb.y+bb.h;ext=[[bb.x-mg,bb.y-mg,340],[x2+mg,bb.y-mg,70],[x2+mg,y2+mg,160],[bb.x-mg,y2+mg,250]];
  if(bb.w>14)ext.push([bb.x+bb.w/2,bb.y-mg,270],[bb.x+bb.w/2,y2+mg,90]);if(bb.h>14)ext.push([bb.x-mg,bb.y+bb.h/2,180],[x2+mg,bb.y+bb.h/2,0]);
  ext=ext.map(function(e){mC+=(Math.abs(e[0]+.9)+Math.abs(e[1]-.5)+8)*1.15;return {x:rd(e[0]),y:rd(e[1]),a:e[2]}});cam+=ext.length;
  if(!RTE){ext.push({x:rd(bb.x+.9),y:rd(bb.y+bb.h+.45),a:90});mC+=(Math.abs(bb.x+1.8)+Math.abs(bb.y+bb.h)+8)*1.15;cam++}

  if(RTE)rooms.forEach(function(r){((r.geo||{}).doors||[]).forEach(function(d){if(d.to===-1){var vx=d.x-r.geo.ctr[0],vy=d.y-r.geo.ctr[1],L=Math.sqrt(vx*vx+vy*vy)||1,ex1=r.gx+d.x+vx/L*.7,ey1=r.gy+d.y+vy/L*.7;ext.push({x:rd(ex1),y:rd(ey1),a:Math.round(Math.atan2(vy,vx)*180/Math.PI)});mC+=(Math.abs(ex1-RTE.db[0])+Math.abs(ey1-RTE.db[1])+8)*1.15;cam++}})})}
 /* circuits: which cable/breaker feeds what */
 var CK=[],cL=null,cS=null,nm=function(t){return t+(CK.filter(function(c){return c.id[0]===t}).length+1)};
 R.forEach(function(o){
  if(lt||wi){if(!cL||cL.pts+o.L.length+o.WL.length>8){cL={id:nm('L'),k:'L',cab:'1.5 mm²',brk:'6 A',rooms:[],pts:0,len:0};CK.push(cL)}cL.rooms.push(o.n);cL.pts+=o.L.length+o.WL.length;cL.len+=o.mL;o.cl=cL.id}
  if(wi){if(!cS||cS.pts+o.S.length>6){cS={id:nm('S'),k:'S',cab:'2.5 mm²',brk:'20 A',rooms:[],pts:0,len:0};CK.push(cS)}cS.rooms.push(o.n);cS.pts+=o.S.length;cS.len+=o.mS;o.cs=cS.id;
   o.D.forEach(function(d){CK.push({id:nm('D'),k:'D',x:d.t,cab:d.t==='cook'?'6 mm²':'4 mm²',brk:d.t==='cook'?'32 A':'20 A',rooms:[o.n],pts:1,len:(o.d+3)*1.1})})}
  if(ac&&o.A.length)CK.push({id:nm('D'),k:'D',x:'ac',cab:'4 mm²',brk:'20 A',rooms:[o.n],pts:1,len:(o.d+3)*1.1})});
 var B=[],hr=0,pw=0,circ=0,ways=0,sol=null,add=function(k,q){q=Math.ceil(q-1e-9);if(q>0)B.push({k:k,q:q,p:P(k)})};
 if(lt||wi){add('c15',mL);pw+=mL;add('sw',nw);add('jb',nl/3+(wi?ns/6:0));hr+=nw*.4}
 if(lt){add('led',nb);add('cls',ncl);add('wl',nwl);add('ol',OL.length);add('em',emN);hr+=(nb+ncl+nwl+emN)*.5}
 if(wi){add('sock',ns);add('c25',mS);add('c6',m6+15);pw+=mS+m6+15+mH;hr+=ns*.6;
  circ=CK.length;ways=Math.max(4,Math.ceil((circ+2)/2)*2);
  add('db',1);add('way',ways);add('rcd',1);add('earth',1);hr+=4+circ*.5}
 if(ac&&units.length){var u={};units.forEach(function(b){u[b]=(u[b]||0)+1});for(var b in u)add('ac'+b/1000,u[b]);add('ack',units.length);pw+=mAC;hr+=units.length*4;if(!wi)add('way',units.length)}
 add('c4',(ac?mAC:0)+(wi?mH:0));
 if(cc&&cam){add('cam',cam);add('n'+(cam<=4?4:cam<=8?8:16),1);add('hdd',cam>8?2:1);add('cat6',mC);hr+=cam*1.2+mC/25}
 if(so){var akw=ac?units.reduce(function(s,b){return s+KW[b]},0):0,
  kwh=op.kwh>0?op.kwh:Math.max(3,nl*.05+ns*.3+akw*5),pk=Math.max(2,nl*.01+ns*.05+akw),np=Math.ceil(kwh/1.35),
  kva=Math.max(3,Math.ceil(pk*1.25*2)/2),bt=op.bk>0?Math.ceil(kwh*op.bk/.8):0;
  sol={kwh:rd(kwh),pk:rd(pk),np:np,kva:kva,bat:bt,roof:np*2};
  add('pan',np);add('inv',kva);add('bat',bt);add('mnt',np);add('dcc',np);add('sp',1);hr+=6+np*.8+bt*.5}
 add('cond',pw*.8);hr+=pw/25+(cc?0:0);
 var mat=0;B.forEach(function(i){i.a=Math.round(i.q*i.p);mat+=i.a});
 var lab=hr*P('lab'),con=(mat+lab)*.1,tot=mat+lab+con;
 return {R:R,W:W,H:H,B:B,hr:rd(hr),mat:Math.round(mat),lab:Math.round(lab),con:Math.round(con),tot:Math.round(tot),lo:Math.round(tot*.9),hi:Math.round(tot*1.1),circuits:CK,circ:circ,ways:ways,sol:sol,sv:sv,bg:op.bg||null,ol:OL,ext:ext,ap:apOn,db:RTE?RTE.db:null,bt:op.bt||'house',cs:op.cs||'bulb',nl:nl,ns:ns,nw:nw,cam:cam,units:units}}
window.BZcalc=calc;window.BZres=function(c){return resHTML(c)};
/* ---- drawing ---- */
function sym(k,x,y,a,tx){var st=function(col,w){return 'stroke="'+col+'" stroke-width="'+(w||1.6)+'"'},m={
 L:'<circle r="6.5" fill="#fffbeb" '+st('#b45309')+'/><path d="M-4.2 -4.2L4.2 4.2M4.2 -4.2L-4.2 4.2" fill="none" '+st('#b45309')+'/>',
 Q:'<circle r="9" fill="none" '+st('#b45309',1.2)+'/><circle r="5.5" fill="#fffbeb" '+st('#b45309')+'/><path d="M-3.5 -3.5L3.5 3.5M3.5 -3.5L-3.5 3.5" fill="none" '+st('#b45309')+'/>',
 B:'<circle r="5.5" fill="#fffbeb" '+st('#b45309')+'/><path d="M-5.5 0A5.5 5.5 0 0 0 5.5 0Z" fill="#b45309"/>',
 W:'<circle r="4" fill="#f0fdf4" '+st('#166534')+'/><path d="M3 -3L9 -9" fill="none" '+st('#166534',2.2)+'/>',
 S:'<path d="M-6 3A6 6 0 0 1 6 3Z" fill="#eff6ff" '+st('#1d4ed8')+'/><path d="M-8 3H8" fill="none" '+st('#1d4ed8',2.2)+'/>',
 A:'<rect x="-13" y="-6" width="26" height="12" rx="2" fill="#ecfeff" '+st('#0e7490')+'/><text y="3" font-size="8" text-anchor="middle" fill="#0e7490" font-weight="700">AC</text>',
 K:'<rect x="-9" y="-9" width="18" height="18" rx="2" fill="#fef2f2" '+st('#b91c1c')+'/><g fill="none" '+st('#b91c1c',1.2)+'><circle cx="-3.5" cy="-3.5" r="2"/><circle cx="3.5" cy="-3.5" r="2"/><circle cx="-3.5" cy="3.5" r="2"/><circle cx="3.5" cy="3.5" r="2"/></g>',
 H:'<circle r="8" fill="#fff7ed" '+st('#c2410c')+'/><text y="3" font-size="8" text-anchor="middle" fill="#c2410c" font-weight="700">WH</text>',
 E:'<rect x="-12" y="-6" width="24" height="12" rx="2" fill="#dcfce7" '+st('#15803d')+'/><text y="2.5" font-size="6.5" text-anchor="middle" fill="#166534" font-weight="700">EXIT</text>',
 P:'<rect x="-12" y="-7" width="24" height="14" rx="3" fill="#f1f5f9" '+st('#475569',1.4)+'/><text y="3" font-size="8" text-anchor="middle" fill="#334155" font-weight="700">'+esc(tx||'')+'</text>',
 C:'<g transform="rotate('+Math.round(a||0)+')"><rect x="-8" y="-4.5" width="10" height="9" rx="1.5" fill="#fdf2f8" '+st('#be185d')+'/><path d="M2 -2.5L9 -6V6L2 2.5Z" fill="#fdf2f8" '+st('#be185d')+'/></g>',
 D:'<rect x="-12" y="-12" width="24" height="24" rx="3" fill="#7c3aed"/><text y="4" font-size="10" text-anchor="middle" fill="#fff" font-weight="700">DB</text>'};
 m.L='<circle r="6.5" fill="#fff" '+st('#dc2626')+'/><path d="M-4.2 -4.2L4.2 4.2M4.2 -4.2L-4.2 4.2" fill="none" '+st('#dc2626')+'/>';
 m.W='<circle r="3.6" fill="#dc2626"/><path d="M2.5 -2.5L9 -9" fill="none" stroke="#dc2626" stroke-width="2"/>';
 m.S='<path d="M-6 1A6 6 0 0 1 6 1Z" fill="#fff" '+st('#dc2626')+'/><path d="M0 1V7M-5 7H5" fill="none" '+st('#dc2626')+'/>';
 m.O='<circle r="9" fill="#fff" stroke="#dc2626" stroke-width="1.6"/><circle r="5.8" fill="#fff" stroke="#dc2626" stroke-width="1.6"/><path d="M-4 -4L4 4M4 -4L-4 4" fill="none" stroke="#dc2626" stroke-width="1.6"/>';
 m.J='<rect x="-5" y="-5" width="10" height="10" fill="#fff" stroke="#334155" stroke-width="1.6"/><path d="M-5 -5L5 5M5 -5L-5 5" fill="none" stroke="#334155" stroke-width="1.2"/>';
 m.N='<rect x="-13" y="-8" width="26" height="16" rx="2" fill="#1e293b"/><text y="3" font-size="7.5" font-weight="700" text-anchor="middle" fill="#fff">NVR</text>';
 m.D='<rect x="-14" y="-9" width="22" height="18" fill="#9ca3af" stroke="#4b5563" stroke-width="1.4"/><text x="-3" y="3" font-size="7" font-weight="700" text-anchor="middle" fill="#fff">MCB</text><rect x="11" y="-6" width="10" height="12" fill="#fff" stroke="#dc2626" stroke-width="1.2"/>';
 m.I='<rect x="-14" y="-9" width="28" height="18" rx="2" fill="#dcfce7" stroke="#15803d" stroke-width="1.4"/><text y="3" font-size="7.5" font-weight="700" text-anchor="middle" fill="#166534">INV</text>';m.T='<rect x="-14" y="-9" width="28" height="18" rx="2" fill="#1e293b" stroke="#0f172a" stroke-width="1.4"/><text y="3" font-size="7.5" font-weight="700" text-anchor="middle" fill="#fff">BAT</text>';
 return '<g transform="translate('+Math.round(x)+' '+Math.round(y)+')">'+(k==='W2'?m.W+'<path d="M3 3L9 9" fill="none" stroke="#dc2626" stroke-width="2.2"/>':m[k])+'</g>'}
/* one clean sheet per service, each with its own legend */
function legendItems(c,sh){var t=X.t,any=function(f){return c.R.some(function(r){return (r[f]||[]).length})},o=[];
 if(sh==='l'){o.push({k:c.cs==='classic'?'Q':'L',l:t(c.cs==='classic'?'lgq':'lgl')},{k:'W',l:t('lgw')},{k:'W2',l:t('lgw2')});if(any('WL'))o.push({k:'B',l:t('lgwl')});if(any('EM'))o.push({k:'E',l:t('lgem')});if(c.ol&&c.ol.length)o.push({k:'O',l:t('lgol')});o.push({k:'D',l:t('lgd')},{line:'#dc2626',dash:'4 3',l:t('lgleg')})}
 if(sh==='s'){o.push({k:'S',l:t('lgs')});if(any('AP'))o.push({k:'P',l:t('vA')});if(any('D'))o.push({k:'K',l:t('dCook')},{k:'H',l:t('dHeat')});o.push({k:'D',l:t('lgd')},{line:'#dc2626',dash:'4 3',l:t('lgsup')},{line:'#ea580c',l:t('lgcd')})}
 if(sh==='w'){o.push({k:'L',l:t('lgl')},{k:'W',l:t('lgw')},{k:'W2',l:t('lgw2')},{k:'S',l:t('lgs')},{k:'J',l:t('lgj')});if(any('D'))o.push({k:'K',l:t('dCook')},{k:'H',l:t('dHeat')});if(c.ol&&c.ol.length)o.push({k:'O',l:t('lgol')});o.push({k:'D',l:t('lgd')},{line:'#7f1d1d',l:t('lgsup')},{line:'#dc2626',dash:'5 3',l:t('lgcl')},{line:'#2563eb',l:t('lgcs')},{line:'#ea580c',l:t('lgcd')})}
 if(sh==='ac')o.push({k:'A',l:t('ac')},{k:'D',l:t('lgd')},{line:'#dc2626',dash:'4 3',l:t('lgsup')},{line:'#ea580c',l:t('lgcd')});
 if(sh==='c')o.push({k:'C',l:t('cCam')},{k:'N',l:t('lgnvr')},{k:'D',l:t('lgd')},{line:'#14b8a6',dash:'4 3',l:t('lgcn')});
 return o.filter(function(q){return q.k!=='W2'||c.R.some(function(r){return (r.W||[]).length>1})})}
function legendSvg(c,sh,w,x0,y0){var it=legendItems(c,sh),cw=Math.max(150,Math.floor((w-x0-16)/3)),o='';
 it.forEach(function(q,i){var cx=x0+(i%3)*cw,cy=y0+Math.floor(i/3)*28+12;
  o+=q.line?'<line x1="'+cx+'" y1="'+cy+'" x2="'+(cx+28)+'" y2="'+cy+'" stroke="'+q.line+'" stroke-width="2"'+(q.dash?' stroke-dasharray="'+q.dash+'"':'')+'/>':sym(q.k,cx+14,cy,0,q.k==='P'?'TV':'');
  o+='<text x="'+(cx+36)+'" y="'+(cy+4)+'" font-size="11" fill="#0f172a">'+esc(q.l)+'</text>'});
 if(sh==='s'&&c.R.some(function(r){return (r.AP||[]).length}))o+='<text x="'+x0+'" y="'+(y0+Math.ceil(it.length/3)*28+14)+'" font-size="10.5" fill="#334155">'+esc(X.t('lgcodes'))+'</text>';
 return o}
function svg(c,sh){var S=c.bg?Math.max(26,Math.min(44,720/c.W)):44,ox=64,oy=40,w=Math.max(560,Math.round(c.W*S+ox+48)),h=Math.round(c.H*S+oy+84+(sh?Math.ceil(legendItems(c,sh).length/3)*28+14+(sh==='s'?22:0):0)),dx=c.db?ox+c.db[0]*S:ox-.9*S,dy=c.db?oy+c.db[1]*S:oy+.5*S,
 has=function(k){return c.sv.indexOf(k)>-1},wi=has('wiring'),hl=has('lights')||wi,
 a=function(r,p){return [ox+(r.x+p[0])*S,oy+(r.y+p[1])*S]},
 pl=function(pts,col,w2,dash){return '<polyline points="'+pts.map(function(p){return Math.round(p[0])+','+Math.round(p[1])}).join(' ')+'" fill="none" stroke="'+col+'" stroke-width="'+w2+'" stroke-linejoin="round" stroke-linecap="round" opacity=".9"'+(dash?' stroke-dasharray="'+dash+'"':'')+'/>'},
 cone=function(p,ang,R,fov){var a1=(ang-fov/2)*Math.PI/180,a2=(ang+fov/2)*Math.PI/180;return '<path d="M'+Math.round(p[0])+' '+Math.round(p[1])+'L'+Math.round(p[0]+R*Math.cos(a1))+' '+Math.round(p[1]+R*Math.sin(a1))+'A'+Math.round(R)+' '+Math.round(R)+' 0 0 1 '+Math.round(p[0]+R*Math.cos(a2))+' '+Math.round(p[1]+R*Math.sin(a2))+'Z" fill="rgba(190,24,93,.14)" stroke="#be185d" stroke-width="1" stroke-dasharray="4 3"/>'},
 en=function(r){return a(r,r.en||[.4,r.l-.4])},
 tr=function(r,off,col,dash){if(r.route)return pl(r.route.map(function(q){return [ox+q[0]*S+off*.5,oy+q[1]*S+off*.5]}),col,1.8,dash);var e=en(r),yy=dy-8+off;return pl([[dx,yy],[e[0]+off,yy],[e[0]+off,e[1]]],col,1.8,dash)},
 dp=function(r,p,col,off,dash){var e=en(r),q=a(r,p);if(r.geo)return pl([e,[q[0],e[1]],q],col,1.2,dash);return pl([[e[0]+off,e[1]],[e[0]+off,q[1]],q],col,1.6,dash)},
 wp=function(r){var pts=[[.2,r.l-.2],[.2,.2]],cs=[r.w,r.w+r.l,2*r.w+r.l],pv=0;(r.Sd||[]).forEach(function(d){cs.forEach(function(k){if(k>pv&&k<d)pts.push(per(k,r.w,r.l))});pts.push(per(d,r.w,r.l));pv=d});return pts},
 cv=function(A,B){var dx=B[0]-A[0],dy=B[1]-A[1],L=Math.sqrt(dx*dx+dy*dy)||1,off=Math.min(26,L*.28);return '<path d="M'+Math.round(A[0])+' '+Math.round(A[1])+'Q'+Math.round((A[0]+B[0])/2-dy/L*off)+' '+Math.round((A[1]+B[1])/2+dx/L*off)+' '+Math.round(B[0])+' '+Math.round(B[1])+'" fill="none" stroke="#dc2626" stroke-width="1.2" stroke-dasharray="4 3"/>'},
 legs=function(r){var o='',pts=(r.L||[]).concat(r.WL||[]);if(!pts.length||!r.W||!r.W.length)return '';var D2=function(p,q){return (p[0]-q[0])*(p[0]-q[0])+(p[1]-q[1])*(p[1]-q[1])},used={};pts.forEach(function(q){var bi=0,bd=1e9;r.W.forEach(function(sw,i){var d=D2(sw,q);if(d<bd){bd=d;bi=i}});used[bi]=1;o+=cv(a(r,r.W[bi]),a(r,q))});r.W.forEach(function(sw,i){if(used[i])return;var bj=0,bd=1e9;pts.forEach(function(q,j){var d=D2(sw,q);if(d<bd){bd=d;bj=j}});o+=cv(a(r,sw),a(r,pts[bj]))});return o},
 ow=function(r){var pts=(r.L||[]).concat(r.WL||[]);if(!pts.length)return '';var cur=a(r,(r.W&&r.W[0])||r.en||[.4,r.l-.4]),path=[cur];pts.forEach(function(p){var q=a(r,p);path.push([q[0],cur[1]],q);cur=q});var sw2=r.W&&r.W[1];return pl(path,'#dc2626',1.3)+(sw2?pl((function(){var s2=a(r,sw2),q0=a(r,pts[0]);return [s2,[q0[0],s2[1]],q0]})(),'#dc2626',1.3,'3 2'):'')},
 dv=(!sh&&wi&&c.ap)?'b':'all',vz=function(){return dv==='b'?' style="display:none"':''},
 s='<svg class="plan" data-ox="'+ox+'" data-oy="'+oy+'" data-s="'+S+'" data-v="'+dv+'" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+esc(X.t('qLay'))+'" font-family="sans-serif"><rect width="'+w+'" height="'+h+'" fill="#fff"/>';
 if(c.bg)s+='<image href="'+c.bg.src+'" x="'+ox+'" y="'+oy+'" width="'+c.bg.w*S+'" height="'+c.bg.h*S+'" opacity="1"/>';
 c.R.forEach(function(r){var x0=ox+r.x*S,y0=oy+r.y*S,yb=y0+r.l*S,d1=x0+.5*S,d2=x0+1.4*S,lp=r.ctr?a(r,[r.ctr[0],r.ctr[1]+.95]):[x0+6,y0+14];
  if(!c.bg)s+='<rect x="'+x0+'" y="'+y0+'" width="'+r.w*S+'" height="'+r.l*S+'" fill="'+(c.bg?'none':'#fff')+'" stroke="'+(c.bg?'#7c3aed':'#1e293b')+'" stroke-width="'+(c.bg?1:(r.w0?2.5:4))+'"'+(c.bg?' stroke-dasharray="3 4" stroke-opacity=".5"':'')+' stroke-linejoin="round"/>';
  if(!c.bg&&r.w>=1.6)s+='<path d="M'+d1+' '+yb+'H'+d2+'" stroke="#fff" stroke-width="6"/><path d="M'+d2+' '+yb+'V'+(yb-.9*S)+'A'+.9*S+' '+.9*S+' 0 0 0 '+d1+' '+yb+'" fill="none" stroke="#64748b" stroke-width="1.2"/>';
  s+='<text x="'+lp[0]+'" y="'+lp[1]+'" text-anchor="'+(r.ctr?'middle':'start')+'" font-size="9.5" font-weight="700" fill="#334155" stroke="#fff" stroke-width="3" paint-order="stroke">'+esc(r.n)+(c.bg?'':' · '+Math.round(r.w*r.l)+' m²')+'</text>'});
 if(!c.bg&&c.R.length&&c.R[0].w0){var u0=1e9,v0=1e9,u1=0,v1=0;c.R.forEach(function(r){u0=Math.min(u0,r.x);v0=Math.min(v0,r.y);u1=Math.max(u1,r.x+r.w);v1=Math.max(v1,r.y+r.l)});s+='<rect x="'+(ox+u0*S)+'" y="'+(oy+v0*S)+'" width="'+(u1-u0)*S+'" height="'+(v1-v0)*S+'" fill="none" stroke="#1e293b" stroke-width="6" stroke-linejoin="round"/>'}
 var ell=function(p,q){return Math.abs(q[0]-p[0])>=Math.abs(q[1]-p[1])?[p,[q[0],p[1]],q]:[p,[p[0],q[1]],q]};
 if(sh&&sh!=='l'){var sg={},col=sh==='c'?'#14b8a6':sh==='w'?'#7f1d1d':'#dc2626';c.R.forEach(function(r){if(r.route)for(var j=1;j<r.route.length;j++){var A1=r.route[j-1],B1=r.route[j],k1=[A1,B1].map(function(q){return Math.round(q[0]*20)+','+Math.round(q[1]*20)}).sort().join('|');if(!sg[k1]){sg[k1]=1;s+=pl(ell([ox+A1[0]*S,oy+A1[1]*S],[ox+B1[0]*S,oy+B1[1]*S]),col,sh==='w'?2.6:1.1,sh==='w'?'':'4 3')}}})}
 if(hl&&(!sh||sh==='l'||sh==='w')){s+='<g class="g-l">';var seg={};if(sh==='w')c.R.forEach(function(r){if(r.route){for(var j=1;j<r.route.length;j++){var A=r.route[j-1],B=r.route[j],k=[A,B].map(function(q){return Math.round(q[0]*20)+','+Math.round(q[1]*20)}).sort().join('|');if(!seg[k]){seg[k]=1;s+=pl(ell([ox+A[0]*S,oy+A[1]*S],[ox+B[0]*S,oy+B[1]*S]),'#dc2626',1.1,'5 3')}}}else s+=tr(r,0,'#b91c1c','4 3')});
 c.R.forEach(function(r){var wl=r.WL||[];s+=(sh==='l'?legs(r):ow(r));
  r.L.forEach(function(p){p=a(r,p);s+=sym(r.cls?'Q':'L',p[0],p[1])});wl.forEach(function(p){p=a(r,p);s+=sym('B',p[0],p[1])});
  (r.EM||[]).forEach(function(p){p=a(r,p);s+=sym('E',p[0],p[1])});r.W.forEach(function(p,i){p=a(r,p);s+=sym(i?'W2':'W',p[0],p[1])})});s+='</g>'}
 if(wi&&(!sh||sh==='s'||sh==='w')){s+='<g class="g-s">';c.R.forEach(function(r){var e=en(r),sp=r.S.slice();if(0){var ni=0,nb=1e9;sp.forEach(function(q,i2){var d=Math.abs(q[0]-r.en[0])+Math.abs(q[1]-r.en[1]);if(d<nb){nb=d;ni=i2}});sp=sp.slice(ni).concat(sp.slice(0,ni));s+=pl([e].concat(sp.map(function(q){return a(r,q)})),'#b91c1c',1,'3 3')}
  r.S.forEach(function(p){p=a(r,p);s+=sym('S',p[0],p[1])})});s+='</g>'}
 if(wi&&sh==='w'){s+='<g class="g-s">';c.R.forEach(function(r){var e=en(r);var P0=[[e[0]+4,e[1]+4]].concat((r.S||[]).map(function(q){return a(r,q)})),pt0=[P0[0]];for(var j0=1;j0<P0.length;j0++){var sg0=ell(P0[j0-1],P0[j0]);for(var k0=1;k0<sg0.length;k0++)pt0.push(sg0[k0])}s+=pl(pt0,'#2563eb',1.4)});s+='</g>'}
 if(wi&&c.ap&&(!sh||sh==='s')){s+='<g class="g-a"'+vz()+'>';c.R.forEach(function(r){(r.AP||[]).forEach(function(x){var p=a(r,x.p),q=a(r,x.s);s+=pl([q,p],'#64748b',1.2)+sym('P',p[0],p[1],0,x.c)})});s+='</g>'}
 if(wi||has('ac')){s+='<g class="g-d">';c.R.forEach(function(r){var d=(wi&&(!sh||sh==='s'||sh==='w')?(r.D||[]):[]),ar=(has('ac')&&(!sh||sh==='ac')?r.A:[]),n=d.length+ar.length;if(!n)return;
  d.forEach(function(x){var p=a(r,x.p);s+=dp(r,x.p,'#ea580c',10)+sym(x.t==='cook'?'K':'H',p[0],p[1])});
  ar.forEach(function(x){var p=a(r,x);s+=dp(r,x,'#ea580c',10)+sym('A',p[0],p[1])+(r.btu?'<text x="'+p[0]+'" y="'+(p[1]+17)+'" font-size="8.5" font-weight="700" text-anchor="middle" fill="#0e7490" stroke="#fff" stroke-width="2.5" paint-order="stroke">'+Math.round(r.btu/1000)+'K BTU</text>':'')})});s+='</g>'}
 if(c.ol&&c.ol.length&&hl&&(!sh||sh==='l'||sh==='w')){s+='<g class="g-l">';c.ol.forEach(function(o){var p=[ox+o.x*S,oy+o.y*S],q=[ox+o.dx*S,oy+o.dy*S];var sw3=o.sx!=null?[ox+o.sx*S,oy+o.sy*S]:null;s+=(sh==='l'&&sw3?cv(sw3,p):pl(sw3?[sw3,q,p]:[q,p],'#dc2626',1.4))+sym('O',p[0],p[1])+(sw3?sym('W',sw3[0],sw3[1]):'')});s+='</g>'}
 if(sh==='w'){c.R.forEach(function(r){var e=en(r);s+=sym('J',e[0],e[1])+'<text x="'+(e[0]+8)+'" y="'+(e[1]+14)+'" font-size="9" font-weight="700" fill="#334155" stroke="#fff" stroke-width="2.5" paint-order="stroke">'+esc([r.cl,r.cs].filter(Boolean).join(' '))+'</text>'})}
 var cn0=0,ctag=function(p){cn0++;return '<text x="'+(p[0]+9)+'" y="'+(p[1]-8)+'" font-size="9" font-weight="700" fill="#be185d" stroke="#fff" stroke-width="2.5" paint-order="stroke">C'+cn0+'</text>'};
 if(has('cctv')&&(!sh||sh==='c')){s+='<g class="g-c">';
  (c.ext||[]).forEach(function(e){var p=[ox+e.x*S,oy+e.y*S];s+=sym('C',p[0],p[1],e.a)+ctag(p)});
  c.R.forEach(function(r){if(!r.C.length)return;r.C.forEach(function(x){var p=a(r,x),ang=x[2]!=null?x[2]:Math.atan2(r.l/2-x[1],r.w/2-x[0])*180/Math.PI;s+=sym('C',p[0],p[1],ang)+ctag(p)})});s+='</g>'}
 var sy=h-34,ti=sh?X.t(({l:'shL',w:'shW',s:'shS',ac:'shA',c:'shC'})[sh]).toUpperCase():c.sv.map(function(k){return X.t(k)}).join(' · ');
 s+='<text x="'+ox+'" y="22" font-size="13" font-weight="700" fill="#0f172a">'+(sh?'':esc(X.t('qLay'))+' — ')+esc(ti)+'</text><text x="'+(w-14)+'" y="22" font-size="11" font-weight="800" text-anchor="end" fill="#475569">BEZALEEL ELECTRICAL SOLUTION</text>';
 s+='<path d="M'+ox+' '+sy+'H'+(ox+2*S)+'M'+ox+' '+(sy-4)+'V'+(sy+4)+'M'+(ox+S)+' '+(sy-3)+'V'+(sy+3)+'M'+(ox+2*S)+' '+(sy-4)+'V'+(sy+4)+'" stroke="#0f172a" stroke-width="1.5" fill="none"/><text x="'+(ox+2*S+8)+'" y="'+(sy+4)+'" font-size="10" fill="#0f172a">2 m</text>';
 s+='<text x="'+ox+'" y="'+(h-10)+'" font-size="10" fill="#475569">'+esc(X.t('qDraw'))+'</text>';
 if(has('solar'))s+=sym('I',dx+34,dy+24)+(c.sol&&c.sol.bat?sym('T',dx+68,dy+24):'');
 return s+sym('D',dx,dy)+(sh==='c'?sym('N',dx+36,dy):'')+(sh?legendSvg(c,sh,w,ox,oy+c.H*S+14):'')+'</svg>'}
function ln(col,l){return '<span class="lg"><b style="background:'+col+'"></b>'+l+'</span>'}
function lgi(k,l,tx){return '<span class="lg"><svg width="30" height="22" viewBox="-15 -11 30 22" aria-hidden="true">'+sym(k,0,0,0,tx)+'</svg>'+l+'</span>'}
function layCard(c,t){var h=function(k){return c.sv.indexOf(k)>-1},wi=h('wiring'),hl=h('lights')||wi,any=function(f){return c.R.some(function(r){return (r[f]||[]).length})},SH=[];
 if(wi)SH.push(['w',t('shW'),c.nl+' '+t('gdL')+', '+c.nw+' '+t('gdW')+', '+c.ns+' '+t('gdS')+(c.circ?', '+c.circ+' '+t('qCirc'):''),t('whyW')]);
 if(h('lights'))SH.push(['l',t('shL'),c.nl+' '+t('gdL')+', '+c.nw+' '+t('gdW'),t('whyL')]);
 if(wi)SH.push(['s',t('shS'),c.ns+' '+t('gdS')+(c.ap&&any('AP')?' · '+t('vA'):''),t('whyS')]);
 if(h('ac')&&c.units.length)SH.push(['ac',t('shA'),c.units.length+' '+t('gdA'),t('whyA')]);
 if(h('cctv'))SH.push(['c',t('shC'),c.cam+' '+t('gdC'),t('whyC')]);
 if(!SH.length)return '';
 return '<div class="card"><h2>'+t('qLay')+'</h2><p class="mute">'+t('qHow')+'</p>'+(SH.length>1?'<div class="chips noprint" style="justify-content:flex-start;margin-bottom:.8rem">'+SH.map(function(q,i){return '<button type="button" class="chip'+(i?'':' on')+'" data-a="qview" data-id="'+q[0]+'">'+q[1]+'</button>'}).join('')+'</div>':'')+
  SH.map(function(q,i){return '<div class="sheet" data-s="'+q[0]+'"'+(i?' style="display:none"':'')+'><div class="tw">'+svg(c,q[0])+'</div><p><strong>'+q[2]+'</strong></p><p class="mute">'+q[3]+'</p></div>'}).join('')+'</div>'}
function basis(c,t){var m=0;c.B.forEach(function(i){if(['c15','c25','c4','c6'].indexOf(i.k)>-1)m+=i.q});
 var li=[c.R.length+' '+t('bRooms'),m?'≈ '+m+' m '+t('bCab'):'',c.hr+' '+t('bLab'),t('bCon')].filter(Boolean);
 return '<div class="card"><h2>'+t('bH')+'</h2><ul class="why">'+li.map(function(x){return '<li>'+x+'</li>'}).join('')+'</ul></div>'}
function cct(c,t){var k=c.circuits||[];if(!k.length)return '';return '<div class="card"><details><summary><h2 style="display:inline">'+t('qCcts')+'</h2></summary><div class="tw"><table class="tb"><tr><th>'+t('qCct')+'</th><th>'+t('qServ')+'</th><th>'+t('qCab')+'</th><th>'+t('qBrk')+'</th><th>'+t('qLen')+'</th></tr>'+k.map(function(x){return '<tr><td><b>'+x.id+'</b></td><td>'+esc(x.rooms.join(', '))+(x.x?' – '+t(x.x==='cook'?'dCook':x.x==='heat'?'dHeat':'ac'):' ('+x.pts+')')+'</td><td>'+x.cab+'</td><td>'+x.brk+'</td><td>'+Math.round(x.len)+' m</td></tr>'}).join('')+'</table></div><p class="mute">'+k.length+' '+t('qCirc')+(c.ways?', '+c.ways+' '+t('qWays'):'')+'</p></details></div>'}
function dot(col,l){return '<span class="lg"><i style="background:'+col+'"></i>'+l+'</span>'}
function st(l,v){return '<div class="stat"><small>'+l+'</small><strong>'+v+'</strong></div>'}
function sumTxt(c){var t=X.t;return t('qTot')+': '+money(c.tot)+'\n'+c.sv.map(function(k){return t(k)}).join(', ')+'\n'+c.R.map(function(r){return r.n+' '+r.w+'x'+r.l+' m'}).join('; ')}
function roofSvg(c){var sl=c.sol,bb=c.bg&&c.bg.bb;if(!bb){var u0=1e9,v0=1e9,u1=0,v1=0;c.R.forEach(function(r){u0=Math.min(u0,r.x);v0=Math.min(v0,r.y);u1=Math.max(u1,r.x+r.w);v1=Math.max(v1,r.y+r.l)});bb={x:u0,y:v0,w:u1-u0,h:v1-v0}}
 var pw=1.1,ph=1.75,g=.12,Wb=Math.max(bb.w,4),Hb=Math.max(bb.h,4),cols=Math.max(1,Math.floor((Wb-.6+g)/(pw+g))),rowsMax=Math.max(1,Math.floor((Hb/2-.3+g)/(ph+g))),cap=cols*rowsMax,n=Math.min(sl.np,cap),k=360/Math.max(Wb,Hb),
 w=Wb*k+20,h=Hb*k+20,o='<svg class="roofp" viewBox="0 0 '+Math.round(w)+' '+Math.round(h)+'" role="img" aria-label="Roof plan"><rect x="10" y="10" width="'+Wb*k+'" height="'+Hb*k+'" fill="#f8fafc" stroke="#475569" stroke-width="2"/><line x1="10" y1="'+(10+Hb*k/2)+'" x2="'+(10+Wb*k)+'" y2="'+(10+Hb*k/2)+'" stroke="#94a3b8" stroke-dasharray="6 4"/>';
 for(var i=0;i<n;i++){var cx=i%cols,cy=Math.floor(i/cols);o+='<rect x="'+(10+(.3+cx*(pw+g))*k)+'" y="'+(10+(.3+cy*(ph+g))*k)+'" width="'+pw*k+'" height="'+ph*k+'" fill="#1e3a8a" stroke="#93c5fd" stroke-width="1"/>'}
 return o+'<text x="'+(10+Wb*k/2)+'" y="'+(10+Hb*k-8)+'" font-size="11" text-anchor="middle" fill="#475569">'+n+' × 400 W</text></svg>'+(sl.np>cap?'<p class="mute">'+(sl.np-cap)+' '+X.t('qRoofX')+'</p>':'')}
function resHTML(c){var t=X.t,h=function(k){return c.sv.indexOf(k)>-1},hl=h('lights')||h('wiring'),ct=CT(),
 th=[t('qRoom'),t('qSize')].concat(hl?[t('lights')]:[],h('wiring')?[t('cSock')]:[],hl?[t('cSw')]:[],h('ac')?[t('ac')]:[],h('cctv')?[t('cCam')]:[]);
 var o='<div id="out"><div class="card"><h2>'+t('qTot')+'</h2><div class="grid g4">'+st(t('qTot'),money(c.tot))+st(t('qMat'),money(c.mat))+st(t('qLab'),money(c.lab))+'</div><p class="mute" style="margin-top:.8rem">'+t('qNote')+'</p></div>'+
 glance(c,t)+layCard(c,t)+basis(c,t)+
 '<div class="card"><h2>'+t('qPer')+'</h2><div class="tw"><table class="tb"><tr>'+th.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr>'+c.R.map(function(r){return '<tr><td>'+esc(r.n)+'</td><td>'+(r.w0?Math.round(r.w*r.l)+' m²':r.w+'×'+r.l+' m')+'</td>'+(hl?'<td>'+(r.L.length+(r.WL||[]).length)+'</td>':'')+(h('wiring')?'<td>'+r.S.length+'</td>':'')+(hl?'<td>'+r.W.length+'</td>':'')+(h('ac')?'<td>'+(r.btu?r.btu+' BTU':'–')+'</td>':'')+(h('cctv')?'<td>'+r.C.length+'</td>':'')+'</tr>'}).join('')+'</table></div>'+'</div>'+cct(c,t);
 if(c.sol)o+='<div class="card"><h2>'+t('solar')+'</h2><div class="grid g4">'+st(t('qKwhD'),c.sol.kwh+' kWh')+st(t('qPan'),c.sol.np+' × 400 W')+st(t('qInv'),c.sol.kva+' kVA')+st(t('qBat'),c.sol.bat+' kWh')+'</div><p class="mute">'+t('qRoof')+': ~'+c.sol.roof+' m²</p><div class="tw">'+roofSvg(c)+'</div></div>';
 o+='<div class="card"><details><summary><h2 style="display:inline">'+t('qBom')+'</h2></summary><div class="tw"><table class="tb"><tr><th>'+t('qItem')+'</th><th>'+t('qQty')+'</th><th>'+t('qUnit')+'</th><th>'+t('qAmt')+'</th></tr>'+c.B.map(function(i){return '<tr><td>'+esc(PR[i.k][0])+'</td><td>'+i.q+' '+PR[i.k][1]+'</td><td>'+money(i.p)+'</td><td>'+money(i.a)+'</td></tr>'}).join('')+
 '<tr><td colspan="3">'+t('qMat')+'</td><td>'+money(c.mat)+'</td></tr><tr><td colspan="3">'+t('qLab')+' ('+c.hr+' h)</td><td>'+money(c.lab)+'</td></tr><tr><td colspan="3">'+t('qCon')+'</td><td>'+money(c.con)+'</td></tr><tr><th colspan="3">'+t('qTot')+'</th><th>'+money(c.tot)+'</th></tr></table></div>'+
 '</details><div class="row noprint" style="margin-top:1rem"><button class="btn" data-a="qprint">'+t('qPrint')+'</button><a class="btn" href="mailto:'+esc(ct.email)+'?subject='+encodeURIComponent('Estimate')+'&body='+encodeURIComponent(sumTxt(c))+'">'+t('qEmailUs')+'</a><a class="btn" href="tel:'+esc(ct.tel.replace(/[^+\d]/g,''))+'">'+t('qCall')+'</a></div></div></div>';
 return o}
/* ---- customer page ---- */
function TO(){return Object.keys(RT).map(function(k){return '<option value="'+k+'">'+X.t('rt_'+k)+'</option>'}).join('')}
function cell(f,lab,inner){return '<div class="c" style="flex:'+f+'"><small>'+lab+'</small>'+inner+'</div>'}
function draw(){var t=X.t,h='';ST.forEach(function(r,i){h+='<div class="rm">'+cell('2 1 130px',t('rn'),'<input class="rn" value="'+esc(r.n)+'">')+cell('2 1 120px',t('rt'),'<select class="rt">'+TO()+'</select>')+cell('1 1 70px',t('rw'),'<input class="rw" type="number" min="1" max="40" step="0.1" value="'+r.w+'"'+(BG?' readonly':'')+'>')+cell('1 1 70px',t('rl'),'<input class="rl" type="number" min="1" max="40" step="0.1" value="'+r.l+'"'+(BG?' readonly':'')+'>')+cell('1 1 60px',t('rLc'),'<input class="rc" type="number" min="0" max="20" step="1" value="'+(r.lc==null?1:r.lc)+'">')+cell('1 1 60px',t('rWl'),'<input class="rk" type="number" min="0" max="12" step="1" value="'+(r.wl||0)+'">')+cell('1 1 55px',t('rQ'),'<input class="rqn" type="number" min="1" max="60" step="1" value="'+(r.q||1)+'">')+(0?'':'<button type="button" class="btn sm d" data-a="qdel" data-id="'+i+'" aria-label="'+t('del')+'">×</button>')+'</div>'});
 var e=document.getElementById('rooms');e.innerHTML=h;[].forEach.call(e.querySelectorAll('.rt'),function(s,i){s.value=ST[i].type})}
function sync(){ST=[].map.call(document.querySelectorAll('#rooms .rm'),function(e,i){var o=ST[i]||{};return {n:e.querySelector('.rn').value||'Room',type:e.querySelector('.rt').value,w:Math.max(1,+e.querySelector('.rw').value||1),l:Math.max(1,+e.querySelector('.rl').value||1),gx:o.gx,gy:o.gy,geo:o.geo,lc:e.querySelector('.rc').value===''?1:+e.querySelector('.rc').value,wl:+e.querySelector('.rk').value||0,q:+e.querySelector('.rqn').value||1}})}
function head(t){var ct=CT();return '<div class="section-tag">BEZALEEL</div><h2 class="section-title">'+t('qT')+'</h2><p class="section-desc">'+t('qS')+'</p><div class="card talk"><div><strong>'+t('qTalk')+'</strong><div class="mute">'+t('qTalkP')+'</div></div><div class="row"><a class="btn p" href="tel:'+esc(ct.tel.replace(/[^+\d]/g,''))+'">'+t('qCall')+' '+esc(ct.tel)+'</a><a class="btn" href="mailto:'+esc(ct.email)+'">'+t('qMail')+' '+esc(ct.email)+'</a></div></div>'}
/* ---- plan reading: finds the rooms on a dropped floor-plan image (runs in the browser) ---- */
function detectCore(g,W,H,widthM){
 var N=W*H,i,x,y,p,hist=new Array(256).fill(0),sum=0,rd2=function(v){return Math.round(v*20)/20};
 for(i=0;i<N;i++){hist[g[i]]++;sum+=g[i]}
 var wB=0,sB=0,mx=-1,th=128;
 for(i=0;i<256;i++){wB+=hist[i];var wF=N-wB;if(!wB||!wF)continue;sB+=i*hist[i];var mB=sB/wB,mF=(sum-sB)/wF,bt=wB*wF*(mB-mF)*(mB-mF);if(bt>mx){mx=bt;th=i}}
 var inv=sum/N<110,wall=new Uint8Array(N);if(!inv)th=Math.max(th,150);
 for(i=0;i<N;i++)wall[i]=(inv?g[i]>th:g[i]<=th)?1:0;
 var mg=Math.max(3,Math.round(.012*Math.max(W,H)));
 for(y=0;y<H;y++)for(x=0;x<W;x++)if(x<mg||y<mg||x>=W-mg||y>=H-mg)wall[y*W+x]=0;
 /* keep only the building: join nearby wall pieces and keep the biggest drawing (drops text, frames, tables) */
 var rr=Math.max(2,Math.round(.006*Math.max(W,H))),wd=new Uint8Array(N),tmp=new Uint8Array(N),kk,on;
 for(y=0;y<H;y++)for(x=0;x<W;x++){on=0;for(kk=-rr;kk<=rr&&!on;kk++){var xx=x+kk;if(xx>=0&&xx<W&&wall[y*W+xx])on=1}tmp[y*W+x]=on}
 for(y=0;y<H;y++)for(x=0;x<W;x++){on=0;for(kk=-rr;kk<=rr&&!on;kk++){var yy=y+kk;if(yy>=0&&yy<H&&tmp[yy*W+x])on=1}wd[y*W+x]=on}
 var cid=new Int32Array(N),stk=new Int32Array(N),cps=[];
 for(i=0;i<N;i++){if(!wd[i]||cid[i])continue;var sp0=0,ci=cps.length+1,ax=W,bx=0,ay=H,by=0;stk[sp0++]=i;cid[i]=ci;
  while(sp0){var q0=stk[--sp0],qx0=q0%W,qy0=(q0-qx0)/W;if(qx0<ax)ax=qx0;if(qx0>bx)bx=qx0;if(qy0<ay)ay=qy0;if(qy0>by)by=qy0;
   for(var ey=-1;ey<=1;ey++)for(var ex=-1;ex<=1;ex++){var nx2=qx0+ex,ny2=qy0+ey;if(nx2<0||ny2<0||nx2>=W||ny2>=H)continue;var z0=ny2*W+nx2;if(wd[z0]&&!cid[z0]){cid[z0]=ci;stk[sp0++]=z0}}}
  cps.push({ax:ax,bx:bx,ay:ay,by:by})}
 var mc=0,ma=-1;cps.forEach(function(c,j){var ar=(c.bx-c.ax)*(c.by-c.ay);if(ar>ma){ma=ar;mc=j+1}});
 if(!mc)return null;var MC=cps[mc-1],x0=MC.ax+rr,x1=MC.bx-rr,y0=MC.ay+rr,y1=MC.by-rr;
 for(i=0;i<N;i++)if(wall[i]&&cid[i]!==mc)wall[i]=0;
 if(x1-x0<20||y1-y0<20)return null;
 var mpp=widthM/(x1-x0+1),bb={x:x0*mpp,y:y0*mpp,w:(x1-x0+1)*mpp,h:(y1-y0+1)*mpp};
 /* close every doorway (a gap in a wall shorter than a door) so rooms become closed shapes; the closed gaps ARE the doors */
 function close(L){var M=new Uint8Array(wall),last,j;
  for(y=0;y<H;y++){last=-1;for(x=0;x<W;x++)if(wall[y*W+x]){if(last>=0&&x-last-1>0&&x-last-1<L)for(j=last+1;j<x;j++)M[y*W+j]=1;last=x}}
  for(x=0;x<W;x++){last=-1;for(y=0;y<H;y++)if(wall[y*W+x]){if(last>=0&&y-last-1>0&&y-last-1<L)for(j=last+1;j<y;j++)M[j*W+x]=1;last=y}}
  return M}
 function lf(M){var lab=new Int32Array(N),comps=[],st=new Int32Array(N);
  for(var s0=0;s0<N;s0++){if(M[s0]||lab[s0])continue;var id=comps.length+1,sp=0,a=W,b=0,c=H,d=0,n=0;st[sp++]=s0;lab[s0]=id;
   while(sp){var q=st[--sp],qx=q%W,qy=(q-qx)/W;n++;if(qx<a)a=qx;if(qx>b)b=qx;if(qy<c)c=qy;if(qy>d)d=qy;
    if(qx>0&&!M[q-1]&&!lab[q-1]){lab[q-1]=id;st[sp++]=q-1}if(qx<W-1&&!M[q+1]&&!lab[q+1]){lab[q+1]=id;st[sp++]=q+1}
    if(qy>0&&!M[q-W]&&!lab[q-W]){lab[q-W]=id;st[sp++]=q-W}if(qy<H-1&&!M[q+W]&&!lab[q+W]){lab[q+W]=id;st[sp++]=q+W}}
   comps.push({id:id,n:n,out:a<x0||b>x1||c<y0||d>y1})}
  return {lab:lab,comps:comps}}
 var L1=Math.max(3,Math.round(1.15/mpp)),L2=Math.max(L1+2,Math.round(1.9/mpp)),M1=close(L1),P1=lf(M1),minA=.9/(mpp*mpp),fl=new Int32Array(N),ok1={};
 P1.comps.forEach(function(c){if(!c.out&&c.n>=minA)ok1[c.id]=1});
 for(i=0;i<N;i++){var l=P1.lab[i];if(!l)continue;fl[i]=P1.comps[l-1].out?-1:ok1[l]?l:0}
 /* a hall that opens wide onto the outside (double door) is only closed by a bigger gap bridge */
 var M2=close(L2),P2=lf(M2),cn2=new Int32Array(P2.comps.length+1),nid=P1.comps.length+1,q2={};
 for(i=0;i<N;i++){var l2=P2.lab[i];if(l2&&fl[i]===-1)cn2[l2]++}
 P2.comps.forEach(function(c){if(!c.out&&c.n>=minA&&cn2[c.id]>=.6*c.n)q2[c.id]=nid++});
 for(i=0;i<N;i++){var l3=P2.lab[i];if(l3&&q2[l3]&&fl[i]===-1)fl[i]=q2[l3]}
 var extId={},pv=new Uint8Array(N),pst=new Int32Array(N);
 /* open verandas / balconies: pockets of outside space that sit inside the building's outline */
 for(i=0;i<N;i++){if(fl[i]!==-1||pv[i])continue;var px0=i%W,py0=(i-px0)/W;if(px0<x0||px0>x1||py0<y0||py0>y1)continue;
  var sp1=0,cnt=0,a1=W,b1=0,c1=H,d1=0,vis=[];pst[sp1++]=i;pv[i]=1;
  while(sp1){var q=pst[--sp1],qx=q%W,qy=(q-qx)/W;vis.push(q);cnt++;if(qx<a1)a1=qx;if(qx>b1)b1=qx;if(qy<c1)c1=qy;if(qy>d1)d1=qy;
   var nbp=[qx>x0?q-1:-1,qx<x1?q+1:-1,qy>y0?q-W:-1,qy<y1?q+W:-1];for(var u2=0;u2<4;u2++){var z=nbp[u2];if(z>=0&&fl[z]===-1&&!pv[z]){pv[z]=1;pst[sp1++]=z}}}
  var pw=(b1-a1+1)*mpp,ph=(d1-c1+1)*mpp;
  if(cnt*mpp*mpp>=1.8&&Math.min(pw,ph)>=.9&&cnt>=.45*(b1-a1+1)*(d1-c1+1)&&Math.max(pw,ph)<=4*Math.min(pw,ph)&&pw<=.55*(x1-x0+1)*mpp&&ph<=.55*(y1-y0+1)*mpp){var nid2=nid++;extId[nid2]=1;vis.forEach(function(q3){fl[q3]=nid2})}}
 var regs={};for(i=0;i<N;i++){var f=fl[i];if(f>0)(regs[f]||(regs[f]=[])).push(i)}
 var ids=Object.keys(regs).map(Number);
 var rooms=ids.map(function(id){var rp=regs[id],a=W,b=0,c=H,d=0;rp.forEach(function(q){var qx=q%W,qy=(q-qx)/W;if(qx<a)a=qx;if(qx>b)b=qx;if(qy<c)c=qy;if(qy>d)d=qy});
  return {id:id,gx:rd2(a*mpp),gy:rd2(c*mpp),w:Math.round((b-a+1)*mpp*10)/10,l:Math.round((d-c+1)*mpp*10)/10,ext:!!extId[id]}}).filter(function(r){return Math.min(r.w,r.l)>=.6});
 if(!rooms.length)return {wall:wall,doorW:0,rooms:[{gx:rd2(x0*mpp),gy:rd2(y0*mpp),w:Math.round((x1-x0+1)*mpp*10)/10,l:Math.round((y1-y0+1)*mpp*10)/10,one:1}],mpp:mpp,W:W,H:H,bb:bb};
 rooms.sort(function(a,b){return b.w*b.l-a.w*a.l});rooms=rooms.slice(0,14);
 var idx={};rooms.forEach(function(r,j){idx[r.id]=j});
 /* doors = closed gaps between two rooms (or a room and the outside) */
 var cn={},addc=function(a,b,px,py){var key=a<b?a+'_'+b:b+'_'+a;(cn[key]=cn[key]||[]).push([px,py])};
 for(p=0;p<N;p++){if(!M2[p]||wall[p]||fl[p]!==0)continue;var px=p%W,py=(p-px)/W,ls=[];
  if(px>0&&fl[p-1])ls.push(fl[p-1]);if(px<W-1&&fl[p+1])ls.push(fl[p+1]);if(py>0&&fl[p-W])ls.push(fl[p-W]);if(py<H-1&&fl[p+W])ls.push(fl[p+W]);
  for(var u=1;u<ls.length;u++)if(ls[u]!==ls[0]){addc(ls[0],ls[u],px,py);break}}
 var dl=[],cr=Math.round(1.1/mpp),mind=Math.max(2,Math.round(.12/mpp));
 Object.keys(cn).forEach(function(key){var pr=key.split('_').map(Number),cs=[];cn[key].forEach(function(pt){var c=null;for(var j=0;j<cs.length;j++)if(Math.abs(cs[j].x/cs[j].n-pt[0])<cr&&Math.abs(cs[j].y/cs[j].n-pt[1])<cr){c=cs[j];break}
   if(!c){c={x:0,y:0,n:0,a:1e9,b:-1,c:1e9,d:-1};cs.push(c)}c.x+=pt[0];c.y+=pt[1];c.n++;c.a=Math.min(c.a,pt[0]);c.b=Math.max(c.b,pt[0]);c.c=Math.min(c.c,pt[1]);c.d=Math.max(c.d,pt[1])});
  cs.forEach(function(c){if(c.n>=mind)dl.push({a:pr[0],b:pr[1],wd:(Math.max(c.b-c.a,c.d-c.c)+1)*mpp,x:(c.x/c.n+.5)*mpp,y:(c.y/c.n+.5)*mpp})})});
 /* geometry of every room: centre, free floor points, wall points */
 var dt=new Int32Array(N),v;for(i=0;i<N;i++)dt[i]=M1[i]?0:1e6;
 for(y=0;y<H;y++)for(x=0;x<W;x++){p=y*W+x;if(!dt[p])continue;v=dt[p];if(x>0)v=Math.min(v,dt[p-1]+3);if(y>0){v=Math.min(v,dt[p-W]+3);if(x>0)v=Math.min(v,dt[p-W-1]+4);if(x<W-1)v=Math.min(v,dt[p-W+1]+4)}dt[p]=v}
 for(y=H-1;y>=0;y--)for(x=W-1;x>=0;x--){p=y*W+x;if(!dt[p])continue;v=dt[p];if(x<W-1)v=Math.min(v,dt[p+1]+3);if(y<H-1){v=Math.min(v,dt[p+W]+3);if(x<W-1)v=Math.min(v,dt[p+W+1]+4);if(x>0)v=Math.min(v,dt[p+W-1]+4)}dt[p]=v}
 rooms.forEach(function(r){var rp=regs[r.id]||[],bd=-1,cpx=0,cpy=0,ip=[],wq=[],stp=Math.max(2,Math.round(.5/mpp)),dmin=3*Math.max(2,Math.round(.35/mpp));
  rp.forEach(function(q){var qx=q%W,qy=(q-qx)/W,d=dt[q];if(d>bd){bd=d;cpx=qx;cpy=qy}if(d>=dmin&&qx%stp===0&&qy%stp===0)ip.push([qx,qy]);else if(d>0&&d<=4)wq.push([qx,qy])});
  wq.sort(function(a,b){return Math.atan2(a[1]-cpy,a[0]-cpx)-Math.atan2(b[1]-cpy,b[0]-cpx)});
  var sp=.45/mpp,wk=[];wq.forEach(function(q){var l=wk[wk.length-1];if(!l||Math.hypot(q[0]-l[0],q[1]-l[1])>=sp)wk.push(q)});
  var thin=function(a,m){if(a.length<=m)return a;var o=[];for(var j=0;j<m;j++)o.push(a[Math.floor(j*a.length/m)]);return o},
  loc=function(q){return [rd2((q[0]+.5)*mpp-r.gx),rd2((q[1]+.5)*mpp-r.gy)]};
  r.geo={ctr:loc([cpx,cpy]),ip:thin(ip,80).map(loc),wp:thin(wk,100).map(loc),doors:[]}});
 dl.forEach(function(d){[[d.a,d.b],[d.b,d.a]].forEach(function(pq){var r=idx[pq[0]]!=null?rooms[idx[pq[0]]]:null;if(!r)return;var to=pq[1]===-1?-1:idx[pq[1]];if(to==null)return;r.geo.doors.push({x:rd2(d.x-r.gx),y:rd2(d.y-r.gy),to:to})})});
 var dws=dl.filter(function(d){return d.a>0&&d.b>0||true}).map(function(d){return d.wd}).sort(function(a,b){return a-b}),doorW=dws.length>=3?dws[Math.floor(dws.length/2)]:0;
 /* where the drawing hides a doorway, connect the room to its nearest neighbour; make sure there is an entrance */
 var ab=function(r,pp){return [r.gx+pp[0],r.gy+pp[1]]},reach=function(){var sn=rooms.map(function(){return false}),q=[],st=rooms.findIndex(function(r){return r.geo.doors.some(function(d){return d.to===-1})});if(st<0)st=0;sn[st]=true;q.push(st);while(q.length){var u=q.shift();rooms[u].geo.doors.forEach(function(d){if(d.to>=0&&!sn[d.to]){sn[d.to]=true;q.push(d.to)}})}return sn};
 for(var gd=0;gd<rooms.length;gd++){var sn=reach(),bi=-1,bj=-1,bd2=1e9,bp=null,bq=null;
  rooms.forEach(function(ri,i2){if(sn[i2])return;rooms.forEach(function(rj,j2){if(!sn[j2])return;ri.geo.wp.forEach(function(pa){var P1=ab(ri,pa);rj.geo.wp.forEach(function(pb){var Q1=ab(rj,pb),dd=Math.abs(P1[0]-Q1[0])+Math.abs(P1[1]-Q1[1]);if(dd<bd2){bd2=dd;bi=i2;bj=j2;bp=P1;bq=Q1}})})})});
  if(bi<0)break;var mx1=(bp[0]+bq[0])/2,my1=(bp[1]+bq[1])/2;
  rooms[bi].geo.doors.push({x:rd2(mx1-rooms[bi].gx),y:rd2(my1-rooms[bi].gy),to:bj});rooms[bj].geo.doors.push({x:rd2(mx1-rooms[bj].gx),y:rd2(my1-rooms[bj].gy),to:bi})}
 if(!rooms.some(function(r){return r.geo.doors.some(function(d){return d.to===-1})})){var en0=null;rooms.forEach(function(r){var yb=r.gy+r.l;if(!en0||yb>en0.yb+.3||(Math.abs(yb-en0.yb)<=.3&&r.w*r.l>en0.r.w*en0.r.l))en0={r:r,yb:yb}});
  if(en0&&en0.r.geo.wp.length){var wb=en0.r.geo.wp.reduce(function(a,b){return b[1]>a[1]?b:a});en0.r.geo.doors.push({x:wb[0],y:wb[1],to:-1,fb:1})}}
 rooms.forEach(function(r){delete r.id});
 return {wall:wall,doorW:doorW,rooms:rooms,mpp:mpp,W:W,H:H,bb:bb}}
function labType(tx,bt){var s=tx.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),M=[[/kitchen|cuisine|dapur|dapur|\bkit\b/,'kit'],[/bath|toilet|\bwc\b|w\.c|shower|douche|sdb|washroom|restroom|latrine|lavabo|kamar mandi|kamar mandi|\bkm\b/,'bath'],[/bed|chambre|kamar|tidur|master|kamar tidur|\bkt\b|\bch\b/,'bed'],[/living|salon|ruang tamu|ruang keluarga|sejour|lounge|sitting|family|ruang tamu|ruang keluarga/,'living'],[/dining|ruang makan|restaurant|snack|\bbar\b|salle a manger/,bt==='house'?'living':'rest'],[/lobby|reception|accueil/,'rec'],[/hall|corridor|passage|couloir|entree|entrance|lorong|koridor/,'hall'],[/balcon|balcony/,'balc'],[/veranda|terrace|teras|terrasse|porch|patio|teras|beranda/,'out'],[/garage|parking|garasi/,'gar'],[/office|bureau|study|kantor/,'off'],[/store|storage|gudang|magasin|debarras|pantry|stock|laundry|buanderie|gudang/,'store'],[/shop|boutique/,'rec']];
 for(var i=0;i<M.length;i++)if(M[i][0].test(s))return M[i][1];return null}
function typeRooms(R,t,bt,tx){var A=function(r){return r.w*r.l},un=[],hasL=false,hasK=false;
 R.forEach(function(r,i){var q=tx&&tx[i];if(q&&q.ty){r.type=q.ty;r.lab=1;r.n=q.nm&&q.nm.length>=3?q.nm:t('rt_'+q.ty).split(' / ')[0];if(q.ty==='living'||q.ty==='rec')hasL=true;if(q.ty==='kit')hasK=true}else if(r.ext){r.type='out';r.lab=1;r.n=t('rt_out')}else un.push(r)});
 un.sort(function(a,b){return A(b)-A(a)});var rest=[];
 un.forEach(function(r,j){var as=Math.max(r.w,r.l)/Math.min(r.w,r.l);
  if(j===0&&!hasL)r.type=({hotel:'rec',snack:'rest',shop:'rec'})[bt]||'living';else if(Math.min(r.w,r.l)<1.5&&as>2.4)r.type='hall';else if(A(r)<=5.5)r.type='bath';else rest.push(r)});
 rest.reverse();rest.forEach(function(r,j){r.type=(j===0&&!hasK&&A(r)<=13&&rest.length>=2)?'kit':'bed'});
 var n={},c={};R.forEach(function(r){c[r.type]=(c[r.type]||0)+1});
 R.forEach(function(r){n[r.type]=(n[r.type]||0)+1;if(!r.lab)r.n=t('rt_'+r.type).split(' / ')[0]+(c[r.type]>1?' '+n[r.type]:'')});return R}
function dimScale(rooms,words,ow,oh,bg){var num=function(v){return parseFloat(String(v).replace(',','.'))},fs=[];
 rooms.forEach(function(q){var ins=[];words.forEach(function(w){var b=w.bbox||{},xm=((b.x0+b.x1)/2)/ow*bg.w,ym=((b.y0+b.y1)/2)/oh*bg.h;if(xm>=q.gx&&xm<=q.gx+q.w&&ym>=q.gy&&ym<=q.gy+q.l)ins.push(String(w.text||''))});
  var m=/(\d+(?:[.,]\d+)?)\s*(?:m)?\s*[xX×*]\s*(\d+(?:[.,]\d+)?)/.exec(ins.join(' '));if(!m)return;var A=num(m[1]),B=num(m[2]);if(!(A>=1&&B>=1&&A<=40&&B<=40))return;
  var s1=Math.min(A,B)/Math.min(q.w,q.l),s2=Math.max(A,B)/Math.max(q.w,q.l);if(Math.abs(s1-s2)/((s1+s2)/2)<.3)fs.push((s1+s2)/2)});
 if(!fs.length)return 1;fs.sort(function(a,b){return a-b});return fs[Math.floor(fs.length/2)]}
function rescale(rooms,bg,f){var q=function(v){return Math.round(v*f*20)/20},pp=function(a){return a.map(function(t){return [q(t[0]),q(t[1])]})};
 rooms.forEach(function(r){r.gx=q(r.gx);r.gy=q(r.gy);r.w=Math.round(r.w*f*10)/10;r.l=Math.round(r.l*f*10)/10;if(r.geo){var g=r.geo;g.ctr=[q(g.ctr[0]),q(g.ctr[1])];g.ip=pp(g.ip);g.wp=pp(g.wp);g.doors.forEach(function(d){d.x=q(d.x);d.y=q(d.y)})}});
 bg.w*=f;bg.h*=f;bg.bb={x:bg.bb.x*f,y:bg.bb.y*f,w:bg.bb.w*f,h:bg.bb.h*f}}
function ocr(src,cb){var done=false,fin=function(w,a,b){if(!done){done=true;cb(w,a,b)}};setTimeout(function(){fin([],1,1)},60000);
 var oi=new Image();oi.onload=function(){var run=function(){window.Tesseract.recognize(src,'eng+fra').then(function(r){fin((r.data&&r.data.words)||[],oi.width,oi.height)}).catch(function(){fin([],1,1)})};
  if(window.Tesseract)run();else{var sc=document.createElement('script');sc.src='https://cdn.jsdelivr.net/npm/tesseract.js@4.1.1/dist/tesseract.min.js';sc.onload=run;sc.onerror=function(){fin([],1,1)};document.head.appendChild(sc)}};oi.onerror=function(){fin([],1,1)};oi.src=src}
/* keep only the building: crop away the empty page around it */
function cropBg(cvs,rooms,bg){var pad=.8,b=bg.bb,x0=Math.max(0,b.x-pad),y0=Math.max(0,b.y-pad),x1=Math.min(bg.w,b.x+b.w+pad),y1=Math.min(bg.h,b.y+b.h+pad),k=cvs.width/bg.w,sx=Math.round(x0*k),sy=Math.round(y0*k),sw=Math.max(10,Math.round((x1-x0)*k)),sh=Math.max(10,Math.round((y1-y0)*k)),cv=document.createElement('canvas');
 cv.width=sw;cv.height=sh;var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,sw,sh);cx.drawImage(cvs,sx,sy,sw,sh,0,0,sw,sh);
 rooms.forEach(function(q){q.gx=Math.round((q.gx-x0)*20)/20;q.gy=Math.round((q.gy-y0)*20)/20});
 bg.src=cv.toDataURL('image/png');bg.w=sw/k;bg.h=sh/k;bg.bb={x:b.x-x0,y:b.y-y0,w:b.w,h:b.h}}
function detect(src,ocrSrc,widthM,bt,auto,cb){var im=new Image();im.onload=function(){
 var f=Math.min(1,800/Math.max(im.width,im.height)),W=Math.round(im.width*f),H=Math.round(im.height*f),cv=document.createElement('canvas'),s0=Math.min(1,1400/Math.max(im.width,im.height)),w0=Math.round(im.width*s0),h0=Math.round(im.height*s0);
 cv.width=w0;cv.height=h0;var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,w0,h0);cx.drawImage(im,0,0,w0,h0);
 /* shrink keeping the darkest pixel of each block, so thin wall lines never fade away; coloured marks (red wiring, blue boxes) are ignored */
 var d=cx.getImageData(0,0,w0,h0).data,g=new Uint8Array(W*H).fill(255),fx=w0/W,fy=h0/H;
 for(var y0=0;y0<H;y0++)for(var x0=0;x0<W;x0++){var mn=255,ya=Math.floor(y0*fy),yb=Math.max(ya+1,Math.floor((y0+1)*fy)),xa=Math.floor(x0*fx),xb=Math.max(xa+1,Math.floor((x0+1)*fx));
  for(var py=ya;py<yb&&py<h0;py++)for(var px=xa;px<xb&&px<w0;px++){var q4=(py*w0+px)*4,r4=d[q4],g4=d[q4+1],b4=d[q4+2],v4=(Math.max(r4,g4,b4)-Math.min(r4,g4,b4)>50)?255:((r4*.299+g4*.587+b4*.114)|0);if(v4<mn)mn=v4}g[y0*W+x0]=mn}
 var r=detectCore(g,W,H,widthM),dsc=0;
 /* the house width is only a guess: a standard door is about 0.9 m, so use the doors drawn on the plan to find the real scale */
 if(auto&&r&&r.doorW){var fd=.9/r.doorW;if(fd>.55&&fd<1.8&&Math.abs(fd-1)>.08){var r2=detectCore(g,W,H,widthM*fd);if(r2&&r2.rooms.length){r=r2;dsc=1}}}
 if(!r||!r.rooms.length){cb(null);return}
 var cl0=document.createElement('canvas');cl0.width=w0;cl0.height=h0;var x2=cl0.getContext('2d'),id2=x2.createImageData(w0,h0),dd=id2.data,ow0=r.wall;
 for(var yy=0;yy<h0;yy++){var wy=Math.min(H-1,Math.floor(yy/fy));for(var xx=0;xx<w0;xx++){var wx=Math.min(W-1,Math.floor(xx/fx)),on=0;for(var ay=-1;ay<=1&&!on;ay++)for(var ax=-1;ax<=1;ax++){var X1=wx+ax,Y1=wy+ay;if(X1>=0&&Y1>=0&&X1<W&&Y1<H&&ow0[Y1*W+X1]){on=1;break}}
  var o4=(yy*w0+xx)*4,r4=d[o4],g4=d[o4+1],b4=d[o4+2],sat=(Math.max(r4,g4,b4)-Math.min(r4,g4,b4)>50),vv=(on&&!sat&&((r4*.299+g4*.587+b4*.114)|0)<170)?((r4*.299+g4*.587+b4*.114)|0):255;dd[o4]=dd[o4+1]=dd[o4+2]=vv;dd[o4+3]=255}}
 x2.putImageData(id2,0,0);var clean=cl0.toDataURL('image/png');
 var sc=0,bg={src:clean,w:W*r.mpp,h:H*r.mpp,bb:r.bb},fin=function(tx){var n=0;tx.forEach(function(q){if(q&&q.ty)n++});var RM=typeRooms(r.rooms,X.t,bt,tx);cropBg(cl0,r.rooms,bg);cb({rooms:RM,bg:bg,nlab:n,scaled:sc,dscale:dsc})};
 if(r.rooms[0].one){fin([]);return}
 ocr(ocrSrc,function(words,ow,oh){var f=dimScale(r.rooms,words,ow,oh,bg);if(f!==1&&f>.3&&f<3){rescale(r.rooms,bg,f);sc=1}var tx=r.rooms.map(function(){return {t:[],nm:[]}});
  words.forEach(function(w){var b=w.bbox||{},conf=w.confidence==null?100:w.confidence,txt=String(w.text||'').trim();if(conf<35||!/[A-Za-z]{2,}/.test(txt))return;
   var xm=((b.x0+b.x1)/2)/ow*bg.w,ym=((b.y0+b.y1)/2)/oh*bg.h,bi=-1,ba=1e9;
   r.rooms.forEach(function(q,j){if(xm>=q.gx&&xm<=q.gx+q.w&&ym>=q.gy&&ym<=q.gy+q.l&&q.w*q.l<ba){ba=q.w*q.l;bi=j}});
   if(bi>=0){tx[bi].t.push(txt);tx[bi].nm.push(txt.replace(/[^A-Za-zÀ-ÿ\-\/ ]/g,''))}});
  fin(tx.map(function(q){var j=q.t.join(' ');return {ty:j?labType(j,bt):null,nm:q.nm.join(' ').replace(/\s+/g,' ').trim().toLowerCase().replace(/(^|\s)\S/g,function(m){return m.toUpperCase()}).slice(0,24)}}))})};
 im.onerror=function(){cb(null)};im.src=src}
function chk(keys){keys.forEach(function(k){var e=document.querySelector('#svs input[value='+k+']');if(e){e.checked=true;e.parentNode.classList.add('on')}})}
function autoPlan(){var t=X.t,st=document.getElementById('pst'),w=+document.getElementById('bw').value||10;st.textContent=t('qDet')+' '+t('qOcr');
 detect(OCRSRC||PLAN,OCRSRC||PLAN,w,document.getElementById('bt').value,!BWD,function(r){if(!r){BG=null;st.textContent=t('qNoDet');return}
  BG=r.bg;ST=r.rooms;var fin=function(add){add.forEach(function(q){ST.push(q)});draw();understand();st.textContent=ST[0]&&r.rooms[0].one?t('qOne'):ST.length+' '+t('qFound')+(add.length?' · '+add.length+' '+t('qAuto'):'')+(r.nlab?' · '+r.nlab+' '+t('qLab'):'')+(r.scaled?' · '+t('qScale'):r.dscale?' · '+t('qScaleD'):'');
   if(!document.querySelector('#svs input:checked'))chk(['wiring','lights']);ACTR.qgo()};
  if(r.rooms[0].one)fin([]);else fillMissing(BG,ST,fin)})}
window.BZdet=detectCore;window.BZdetect=detect;window.BZroomAt=roomAt;window.BZtype=typeRooms;
function glance(c,t){var G={L:['led','cls','wl','em','sw'],S:['sock'],C:['c15','c25','c4','c6','cond','jb','db','way','rcd','earth'],A:['ac9','ac12','ac18','ac24','ack'],V:['cam','n4','n8','n16','hdd','cat6'],P:['pan','inv','bat','mnt','dcc','sp']},sm={},m=0;
 Object.keys(G).forEach(function(g){sm[g]=0});c.B.forEach(function(i){for(var g in G)if(G[g].indexOf(i.k)>-1)sm[g]+=i.a;if(['c15','c25','c4','c6'].indexOf(i.k)>-1)m+=i.q});
 var rows=[['L',t('gLight'),c.nl+' '+t('gdL')+', '+c.nw+' '+t('gdW')],['S',t('gSock'),c.ns+' '+t('gdS')],['C',t('gCab'),'~'+m+' '+t('gdM')],['A',t('gAc'),c.units.length+' '+t('gdA')],['V',t('gCctv'),c.cam+' '+t('gdC')],['P',t('gSolar'),c.sol?c.sol.np+' '+t('gdP'):'']].filter(function(r){return sm[r[0]]>0}).map(function(r){return [r[1],r[2],sm[r[0]]]});
 rows.push([t('gLab'),c.hr+' '+t('gdH'),c.lab],[t('gCon'),'',c.con]);
 return '<div class="card"><h2>'+t('qGlance')+'</h2>'+rows.map(function(r){var p=Math.round(r[2]*100/c.tot);return '<div class="gl"><div class="gt"><strong>'+r[0]+'</strong><small>'+r[1]+'</small></div><b>'+money(r[2])+'</b><i style="width:'+p+'%"></i></div>'}).join('')+'<div class="gl tot"><div class="gt"><strong>'+t('qTot')+'</strong></div><b>'+money(c.tot)+'</b></div></div>'}
function bigImg(f,cb){if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){pdfImg(f,cb,1400);return}var fr=new FileReader();fr.onload=function(){var im=new Image();im.onload=function(){var z=Math.min(1,1400/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=Math.round(im.width*z);cv.height=Math.round(im.height*z);var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);cx.drawImage(im,0,0,cv.width,cv.height);cb(cv.toDataURL('image/jpeg',.85))};im.onerror=function(){cb(null)};im.src=fr.result};fr.readAsDataURL(f)}
function pdfImg(f,cb,mx){var run=function(){var fr=new FileReader();fr.onload=function(){var L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  L.getDocument({data:new Uint8Array(fr.result)}).promise.then(function(d){return d.getPage(1)}).then(function(pg){var v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:Math.min(3,(mx||1000)/Math.max(v.width,v.height))}),cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;var cx=cv.getContext('2d');cx.fillStyle='#fff';cx.fillRect(0,0,cv.width,cv.height);
   return pg.render({canvasContext:cx,viewport:vp}).promise.then(function(){cb(cv.toDataURL('image/jpeg',.8))})}).catch(function(){cb(null)})};fr.readAsArrayBuffer(f)};
 if(window.pdfjsLib)run();else{var sc=document.createElement('script');sc.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';sc.onload=run;sc.onerror=function(){cb(null)};document.head.appendChild(sc)}}
/* one method at a time: dropped plan OR described rooms */
function applyMode(){var g=function(i){return document.getElementById(i)},p=MODE==='plan',t=X.t;
 g('secPlan').hidden=MODE==='rooms';g('orw').hidden=!!MODE;g('secRooms').hidden=p&&!ST.length;g('radd').hidden=p;g('chg').hidden=!MODE;g('rh').textContent=p?t('qRoomsP'):t('qRooms')}
/* tap on the plan to add a room the reader missed: outline it from the cleaned plan image */
function prepPlan(bg,cb){var im=new Image();im.onload=function(){var W=im.width,H=im.height,cv=document.createElement('canvas');cv.width=W;cv.height=H;var cx=cv.getContext('2d');cx.drawImage(im,0,0);var d=cx.getImageData(0,0,W,H).data,N=W*H,wall=new Uint8Array(N),i;for(i=0;i<N;i++)wall[i]=d[i*4]<150?1:0;cb({W:W,H:H,N:N,k:bg.w/W,wall:wall,dil:{}})};im.onerror=function(){cb(null)};im.src=bg.src}
function dilated(P,R){if(P.dil[R])return P.dil[R];var W=P.W,H=P.H,wall=P.wall,tmp=new Uint8Array(P.N),dil=new Uint8Array(P.N),x,y;
 for(y=0;y<H;y++){var run=-1e9;for(x=0;x<W;x++){if(wall[y*W+x])run=x;tmp[y*W+x]=(x-run<=R)?1:0}run=1e9;for(x=W-1;x>=0;x--){if(wall[y*W+x])run=x;if(run-x<=R)tmp[y*W+x]=1}}
 for(x=0;x<W;x++){var r2=-1e9;for(y=0;y<H;y++){if(tmp[y*W+x])r2=y;dil[y*W+x]=(y-r2<=R)?1:0}r2=1e9;for(y=H-1;y>=0;y--){if(tmp[y*W+x])r2=y;if(r2-y<=R)dil[y*W+x]=1}}
 return P.dil[R]=dil}
function roomFrom(P,xm,ym,rooms,scales){var W=P.W,H=P.H,N=P.N,k=P.k,wall=P.wall,i,x,y,reg=null,R=2,ex0=rooms.map(function(o){return [o.gx+o.w*.2,o.gy+o.l*.2,o.gx+o.w*.8,o.gy+o.l*.8]});
 for(var si=0;si<scales.length&&!reg;si++){R=Math.max(2,Math.round(scales[si]/k));var dil=dilated(P,R),sx=Math.round(xm/k),sy=Math.round(ym/k),s0=-1;
  for(var rr=0;rr<=R&&s0<0;rr++)for(var ey=-rr;ey<=rr&&s0<0;ey++)for(var ex=-rr;ex<=rr;ex++){var px=sx+ex,py=sy+ey;if(px>0&&py>0&&px<W-1&&py<H-1&&!dil[py*W+px]){s0=py*W+px;break}}
  if(s0<0)continue;
  var sn=new Uint8Array(N),st=[s0],r0=[],cap=Math.round(45/(k*k)),out=false;sn[s0]=1;
  while(st.length){var q=st.pop();r0.push(q);var qx=q%W,qy=(q-qx)/W;if(qx<=1||qy<=1||qx>=W-2||qy>=H-2||r0.length>cap){out=true;break}
   [q-1,q+1,q-W,q+W].forEach(function(z){if(!dil[z]&&!sn[z]){sn[z]=1;st.push(z)}})}
  if(out)continue;
  var inside=0,tot=0,stp0=Math.max(1,Math.floor(r0.length/150));
  for(var j=0;j<r0.length;j+=stp0){var mx0=(r0[j]%W)*k,my0=Math.floor(r0[j]/W)*k;tot++;if(ex0.some(function(e){return mx0>=e[0]&&mx0<=e[2]&&my0>=e[1]&&my0<=e[3]}))inside++}
  if(inside>.25*tot)continue;
  reg=r0}
 if(!reg)return null;
 var seen=new Uint8Array(N);reg.forEach(function(q){seen[q]=1});
 var cur=reg.slice();for(var it=0;it<R;it++){var nx=[];cur.forEach(function(q){[q-1,q+1,q-W,q+W].forEach(function(z){if(z>=0&&z<N&&!seen[z]&&!wall[z]){seen[z]=1;nx.push(z);reg.push(z)}})});cur=nx}
 var a=W,b=0,c=H,e=0;reg.forEach(function(q){var qx=q%W,qy=(q-qx)/W;if(qx<a)a=qx;if(qx>b)b=qx;if(qy<c)c=qy;if(qy>e)e=qy});
 var w=(b-a+1)*k,l=(e-c+1)*k;if(Math.min(w,l)<.5||w*l<.8){return null}
 var ww=b-a+1,hh=e-c+1,dt=new Int32Array(ww*hh),inR=new Uint8Array(ww*hh);reg.forEach(function(q){inR[((q/W|0)-c)*ww+(q%W-a)]=1});
 for(i=0;i<dt.length;i++)dt[i]=inR[i]?1e6:0;
 for(y=0;y<hh;y++)for(x=0;x<ww;x++){var p=y*ww+x;if(!dt[p])continue;var v=dt[p];if(x>0)v=Math.min(v,dt[p-1]+3);if(y>0){v=Math.min(v,dt[p-ww]+3);if(x>0)v=Math.min(v,dt[p-ww-1]+4);if(x<ww-1)v=Math.min(v,dt[p-ww+1]+4)}dt[p]=v}
 for(y=hh-1;y>=0;y--)for(x=ww-1;x>=0;x--){var p2=y*ww+x;if(!dt[p2])continue;var v2=dt[p2];if(x<ww-1)v2=Math.min(v2,dt[p2+1]+3);if(y<hh-1){v2=Math.min(v2,dt[p2+ww]+3);if(x<ww-1)v2=Math.min(v2,dt[p2+ww+1]+4);if(x>0)v2=Math.min(v2,dt[p2+ww-1]+4)}dt[p2]=v2}
 var gx=Math.round(a*k*20)/20,gy=Math.round(c*k*20)/20,bd=-1,cpx=0,cpy=0,ip=[],wq=[],stp=Math.max(2,Math.round(.5/k)),dmin=3*Math.max(2,Math.round(.35/k)),r5=function(v){return Math.round(v*20)/20};
 for(y=0;y<hh;y++)for(x=0;x<ww;x++){var dd=dt[y*ww+x];if(!inR[y*ww+x])continue;if(dd>bd){bd=dd;cpx=x;cpy=y}if(dd>=dmin&&x%stp===0&&y%stp===0)ip.push([x,y]);else if(dd>0&&dd<=4)wq.push([x,y])}
 wq.sort(function(m,n){return Math.atan2(m[1]-cpy,m[0]-cpx)-Math.atan2(n[1]-cpy,n[0]-cpx)});
 var sp=.45/k,wk=[];wq.forEach(function(q){var l2=wk[wk.length-1];if(!l2||Math.sqrt((q[0]-l2[0])*(q[0]-l2[0])+(q[1]-l2[1])*(q[1]-l2[1]))>=sp)wk.push(q)});
 var thin=function(arr,m){if(arr.length<=m)return arr;var o=[];for(var j=0;j<m;j++)o.push(arr[Math.floor(j*arr.length/m)]);return o},loc=function(q){return [r5((q[0]+a+.5)*k-gx),r5((q[1]+c+.5)*k-gy)]};
 var type=w*l<7?'bath':'bed',rm={n:X.t('rt_'+type),type:type,lab:1,gx:gx,gy:gy,w:Math.round(w*10)/10,l:Math.round(l*10)/10,geo:{ctr:loc([cpx,cpy]),ip:thin(ip,80).map(loc),wp:thin(wk,100).map(loc),doors:[]}};
 /* connect it to the nearest room so the cables can reach it */
 var bi=-1,bdist=1e9,bp=null,bq=null;rooms.forEach(function(o,j){if(!o.geo)return;o.geo.wp.forEach(function(pa){var P1=[o.gx+pa[0],o.gy+pa[1]];rm.geo.wp.forEach(function(pb){var Q1=[gx+pb[0],gy+pb[1]],dist=Math.abs(P1[0]-Q1[0])+Math.abs(P1[1]-Q1[1]);if(dist<bdist){bdist=dist;bi=j;bp=P1;bq=Q1}})})});
 if(bi>=0){var mx=(bp[0]+bq[0])/2,my=(bp[1]+bq[1])/2;rm.geo.doors.push({x:r5(mx-gx),y:r5(my-gy),to:bi});rooms[bi].geo.doors.push({x:r5(mx-rooms[bi].gx),y:r5(my-rooms[bi].gy),to:rooms.length})}
  return rm}
function roomAt(bg,xm,ym,rooms,cb){prepPlan(bg,function(P){cb(P?roomFrom(P,xm,ym,rooms,[.3,.4,.5,.6,.7,.85]):null)})}
function inPoly(P,x,y){var c=false,i,j;for(i=0,j=P.length-1;i<P.length;j=i++){if(((P[i][1]>y)!=(P[j][1]>y))&&(x<(P[j][0]-P[i][0])*(y-P[i][1])/(P[j][1]-P[i][1])+P[i][0]))c=!c}return c}
function areaOf(r){var G=r.geo;return (G&&G.wp&&G.wp.length>2)?hull(G.wp.map(function(p){return [r.gx+p[0],r.gy+p[1]]})):null}
/* look for enclosed spaces the reader skipped (small toilets, store rooms) and outline them automatically */
function fillMissing(bg,rooms,cb){prepPlan(bg,function(P){if(!P||!bg.bb){cb([]);return}var add=[],all=rooms.slice(),poly=rooms.map(areaOf),b=bg.bb,t0=Date.now();
 for(var y=b.y+.3;y<b.y+b.h-.2&&Date.now()-t0<3500;y+=.4)for(var x=b.x+.3;x<b.x+b.w-.2;x+=.4){
  if(all.some(function(r,i){return poly[i]?inPoly(poly[i],x,y):(x>=r.gx&&x<=r.gx+r.w&&y>=r.gy&&y<=r.gy+r.l)}))continue;
  var px=Math.round(x/P.k),py=Math.round(y/P.k);if(P.wall[py*P.W+px])continue;
  var rm=roomFrom(P,x,y,all,[.3,.4,.5,.65]);if(!rm)continue;var hp=areaOf(rm),ar=rm.w*rm.l,pa=0;
  if(hp){for(var q=0;q<hp.length;q++){var q2=hp[(q+1)%hp.length];pa+=hp[q][0]*q2[1]-q2[0]*hp[q][1]}pa=Math.abs(pa)/2}
  var pts=(rm.geo.ip.length?rm.geo.ip:rm.geo.wp).map(function(p){return [rm.gx+p[0],rm.gy+p[1]]}),cov=0;
  pts.forEach(function(p){if(poly.some(function(pl){return pl&&inPoly(pl,p[0],p[1])}))cov++});
  var cx0=rm.gx+rm.w/2,cy0=rm.gy+rm.l/2,inAny=function(px2,py2){return all.some(function(r,i){return poly[i]?inPoly(poly[i],px2,py2):(px2>=r.gx&&px2<=r.gx+r.w&&py2>=r.gy&&py2<=r.gy+r.l)})},nbc=[[cx0,rm.gy-.45],[cx0,rm.gy+rm.l+.45],[rm.gx-.45,cy0],[rm.gx+rm.w+.45,cy0]].filter(function(p){return inAny(p[0],p[1])}).length,inb=(function(){var ub=rooms.reduce(function(m,r){return [Math.min(m[0],r.gx),Math.min(m[1],r.gy),Math.max(m[2],r.gx+r.w),Math.max(m[3],r.gy+r.l)]},[1e9,1e9,-1e9,-1e9]);return cx0>=ub[0]-.3&&cx0<=ub[2]+.3&&cy0>=ub[1]-.3&&cy0<=ub[3]+.3})(),ins=cx0>b.x+1.2&&cx0<b.x+b.w-1.2&&cy0>b.y+1.2&&cy0<b.y+b.h-1.2;
  if(Math.min(rm.w,rm.l)>=1.5&&ar>=2.2&&ar<=12&&(!hp||pa/ar>=.6)&&cov<=.15*Math.max(1,pts.length)&&inb){rm.auto=1;add.push(rm);all.push(rm);poly.push(hp)}}
 cb(add)})}
var TAP=false;
function hull(P){P=P.slice().sort(function(a,b){return a[0]-b[0]||a[1]-b[1]});if(P.length<3)return P;var cr=function(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0])},lo=[],up=[],i;
 for(i=0;i<P.length;i++){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],P[i])<=0)lo.pop();lo.push(P[i])}
 for(i=P.length-1;i>=0;i--){while(up.length>=2&&cr(up[up.length-2],up[up.length-1],P[i])<=0)up.pop();up.push(P[i])}
 lo.pop();up.pop();return lo.concat(up)}
function understand(){var el=document.getElementById('und'),t=X.t;if(!el)return;if(!BG||!ST.length){el.innerHTML='';return}
 var col=['#e11d48','#2563eb','#16a34a','#d97706','#7c3aed','#0891b2','#db2777','#65a30d'],h='<h3>'+t('qUnd')+'</h3><p class="mute">'+t('qUndH')+'</p><div class="tw"><svg id="usv" viewBox="0 0 '+BG.w+' '+BG.h+'" style="width:100%;max-width:560px;cursor:crosshair;background:#fff;border:1px solid var(--ln);border-radius:8px"><image href="'+BG.src+'" width="'+BG.w+'" height="'+BG.h+'"/>';
 ST.forEach(function(q,i){var c=col[i%col.length],G=q.geo,pts=(G&&G.wp&&G.wp.length>2)?hull(G.wp.map(function(p){return [q.gx+p[0],q.gy+p[1]]})).map(function(p){return p[0]+','+p[1]}).join(' '):q.gx+','+q.gy+' '+(q.gx+q.w)+','+q.gy+' '+(q.gx+q.w)+','+(q.gy+q.l)+' '+q.gx+','+(q.gy+q.l);
  h+='<polygon points="'+pts+'" fill="'+c+'" fill-opacity=".2" stroke="'+c+'" stroke-width=".05"/><text x="'+(q.gx+(G?G.ctr[0]:q.w/2))+'" y="'+(q.gy+(G?G.ctr[1]:q.l/2))+'" font-size=".42" text-anchor="middle" font-weight="700" fill="#0f172a" stroke="#fff" stroke-width=".09" paint-order="stroke">'+esc(q.n)+'</text>';
  ((G&&G.doors)||[]).forEach(function(d){h+='<circle cx="'+(q.gx+d.x)+'" cy="'+(q.gy+d.y)+'" r=".15" fill="'+(d.to===-1?'#16a34a':'#475569')+'" stroke="#fff" stroke-width=".04"/>'})});
 h+='</svg></div><p class="mute">● '+t('qUndD')+'</p><button type="button" class="btn sm" data-a="qtap" id="tapb">'+t('qTap')+'</button>';el.innerHTML=h;
 document.getElementById('usv').onclick=function(e){if(!TAP)return;var r=this.getBoundingClientRect();TAP=false;document.getElementById('tapb').textContent=t('qTap');
  roomAt(BG,(e.clientX-r.left)/r.width*BG.w,(e.clientY-r.top)/r.height*BG.h,ST,function(rm){if(!rm){X.SP.toast(t('qTapErr'));return}sync();ST.push(rm);draw();understand();ACTR.qgo()})}}
function est(a){var t=X.t,q=new URLSearchParams(location.search),rid=+q.get('req')||0,pre=SVK[+q.get('svc')];
 a.className='pub';
 if(rid){var r=X.DB.req().filter(function(x){return x.id===rid})[0];if(r&&r.quote){LAST=r.quote;a.innerHTML='<section class="services-container est"><h2 class="section-title">'+t('qT')+' #'+r.id+'</h2><p class="section-desc">'+esc(r.name)+' · '+esc(r.phone||'')+' · '+esc(r.addr||'')+'</p>'+(r.plan?'<div class="card"><img src="'+r.plan+'" alt="" style="max-width:100%"></div>':'')+resHTML(r.quote)+'</section>';return}}
 var sv=['wiring','lights','ac','cctv','solar'];
 a.innerHTML='<section class="services-container est">'+head(t)+'<div class="card"><h2>'+t('qSvc')+'</h2><div class="chips" style="justify-content:flex-start" id="svs">'+sv.map(function(k){return '<label class="chip'+(k===pre?' on':'')+'"><input type="checkbox" value="'+k+'" '+(k===pre?'checked':'')+' style="display:none">'+t(k)+'</label>'}).join('')+'</div>'+
 '<h2>'+t('qDet2')+'</h2><div class="fg" id="dets"><div><label>'+t('qBt')+'</label><select id="bt"><option value="house">'+t('bt_house')+'</option><option value="guest">'+t('bt_guest')+'</option><option value="hotel">'+t('bt_hotel')+'</option><option value="snack">'+t('bt_snack')+'</option><option value="shop">'+t('bt_shop')+'</option></select></div><div><label>'+t('qLs')+'</label><select id="cs"><option value="bulb">'+t('cs_bulb')+'</option><option value="classic">'+t('cs_classic')+'</option></select></div><div><label>'+t('qLm')+'</label><select id="lm"><option value="one">'+t('lm_one')+'</option><option value="auto">'+t('lm_auto')+'</option></select></div><div><label><input type="checkbox" id="ap" checked> '+t('qAp')+'</label></div></div><br>'+
 '<h2>'+t('qHow2')+'</h2><div id="secPlan">'+
 '<label class="drop" id="drop" for="plf"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M7 9l5-5 5 5M4 20h16"/></svg><strong>'+t('qPlan')+'</strong><small>'+t('qPlanH')+'</small><span id="plp"></span></label><input id="plf" type="file" accept="image/*,application/pdf" hidden><div class="fg"><div><label>'+t('qBw')+'</label><input id="bw" type="number" min="3" max="100" step="0.5" value="10"><small class="mute">'+t('qBwH')+'</small></div><div><p id="pst" class="mute" role="status"></p></div></div><div id="und"></div></div><p class="or" id="orw">'+t('qOr')+'</p><div id="secRooms"><h3 id="rh">'+t('qRooms')+'</h3><div id="rooms"></div><div class="row" id="radd"><button type="button" class="btn sm" data-a="qadd">+ '+t('qAdd')+'</button><button type="button" class="btn sm" data-a="qpre">'+t('qPre')+'</button></div></div><div class="row" id="chg" hidden><button type="button" class="btn sm" data-a="qreset">'+t('qReset')+'</button></div><br><div class="fg"><div><label>'+t('qKwh')+'</label><input id="kwh" type="number" min="0" step="0.5"></div><div><label>'+t('qBk')+'</label><select id="bk"><option value="0">'+t('bk0')+'</option><option value="0.5">'+t('bk5')+'</option><option value="1">'+t('bk1')+'</option></select></div></div>'+
 '<button type="button" class="btn p" data-a="qgo" style="width:100%">'+t('qGo')+'</button></div><div id="res"></div></section>';
 draw();applyMode();
 document.getElementById('svs').onchange=function(e){e.target.parentNode.classList.toggle('on',e.target.checked);if(BG&&LAST)ACTR.qgo()};document.getElementById('dets').onchange=function(){if(LAST)ACTR.qgo()};
 var ld=function(f){if(!f)return;var st=document.getElementById('pst');st.textContent=t('qDet');var go=function(src){if(!src){st.textContent=t('qPdfErr');return}PLAN=src;MODE='plan';document.getElementById('plp').innerHTML='<img src="'+src+'" alt="">';document.getElementById('drop').classList.add('has');applyMode();bigImg(f,function(b){if(b){PLAN=b;document.getElementById('plp').innerHTML='<img src="'+b+'" alt="">'}OCRSRC=PLAN;autoPlan()})};if(f.type==='application/pdf'||/\.pdf$/i.test(f.name))pdfImg(f,go);else X.shrink(f,go)},dr=document.getElementById('drop');
 document.getElementById('plf').onchange=function(){ld(this.files[0])};document.getElementById('bw').addEventListener('input',function(){BWD=1});document.getElementById('bw').onchange=function(){if(PLAN)autoPlan()};
 ['dragover','dragenter'].forEach(function(n){dr.addEventListener(n,function(e){e.preventDefault();dr.classList.add('over')})});
 ['dragleave','drop'].forEach(function(n){dr.addEventListener(n,function(e){e.preventDefault();dr.classList.remove('over');if(n==='drop')ld(e.dataTransfer.files[0])})})}
function reg(ACT){ACTR=ACT;var t=function(k){return X.t(k)},g=function(i){return document.getElementById(i)};
 ACT.qadd=function(){if(BG)return;sync();ST.push({n:'Room '+(ST.length+1),type:'bed',w:3.5,l:3.5});MODE='rooms';draw();applyMode()};
 ACT.qdel=function(i){sync();i=+i;ST.splice(i,1);ST.forEach(function(q){if(q.geo)q.geo.doors=q.geo.doors.filter(function(d){return d.to!==i}).map(function(d){return d.to>i?{x:d.x,y:d.y,to:d.to-1}:d})});if(!ST.length)MODE='';draw();applyMode();understand();if(BG&&ST.length)ACTR.qgo()};
 ACT.qtap=function(i,b){TAP=!TAP;b.textContent=TAP?X.t('qTapNow'):X.t('qTap')};
 ACT.qpre=function(){BG=null;ST=PRE[g('bt').value||'house'].map(function(r){return Object.assign({},r)});MODE='rooms';draw();applyMode()};
 ACT.qview=function(v,b){[].forEach.call(document.querySelectorAll('.sheet'),function(e){e.style.display=e.dataset.s===v?'':'none'});[].forEach.call(b.parentNode.children,function(x){x.classList.toggle('on',x===b)})};
 ACT.pdel=function(){PH='';document.getElementById('pfv').innerHTML=avh(PU,'')};
 ACT.psv=function(){var v=function(i){return document.getElementById(i).value.trim()},n=v('pn'),e=v('pe'),us=X.DB.usr();if(!n||!e){X.SP.toast(t('qNeed'));return}
  if(us.some(function(x){return x.id!==X.cu.id&&String(x.email).toLowerCase()===e.toLowerCase()})){X.SP.toast(t('pDup'));return}
  us.forEach(function(x){if(x.id===X.cu.id){x.name=n;x.email=e;x.phone=v('pp');x.addr=v('pa');if(PH)x.photo=PH;else delete x.photo}});
  X.SP.set('users',us);X.SP.set('user',Object.assign({},X.cu,{name:n,email:e}));X.SP.toast(t('saved'));setTimeout(function(){location.reload()},700)};
 ACT.lang2=function(){document.getElementById('lg').click()};
 ACT.theme2=function(i,b){document.getElementById('th').click();b.setAttribute('aria-checked',document.getElementById('th').getAttribute('aria-checked'))};
 ACT.qreset=function(){BWD=0;PLAN='';BG=null;ST=[];MODE='';LAST=null;g('plp').innerHTML='';g('drop').classList.remove('has');g('pst').textContent='';g('plf').value='';g('res').innerHTML='';TAP=false;draw();understand();applyMode()};
 ACT.qprint=function(){window.print()};
 ACT.qsetd=function(e){var sv=e.currentTarget,pt=sv.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;var q=pt.matrixTransform(sv.getScreenCTM().inverse()),S=+sv.dataset.s,mx=(q.x-sv.dataset.ox)/S,my=(q.y-sv.dataset.oy)/S,best=null,bd=1e9;
  ST.forEach(function(r,i){if(!r.geo)return;(r.geo.wp||[]).forEach(function(p){var d=Math.sqrt(Math.pow(r.gx+p[0]-mx,2)+Math.pow(r.gy+p[1]-my,2));if(d<bd){bd=d;best={i:i,p:p}}})});
  if(!best||bd>3)return;ST.forEach(function(r){if(r.geo)r.geo.doors=(r.geo.doors||[]).filter(function(d){return !(d.to===-1&&(d.fb||d.usr))})});
  ST[best.i].geo.doors.push({x:best.p[0],y:best.p[1],to:-1,usr:1});ACTR.qgo()};
 ACT.qprintX=function(){window.print()};
 ACT.qgo=function(){sync();var sv=[].map.call(document.querySelectorAll('#svs input:checked'),function(e){return e.value});
  if(!sv.length||!ST.length){X.SP.toast(t('qNone'));return}
  var c=calc(ST,sv,{kwh:+g('kwh').value||0,bk:+g('bk').value||0,bg:ST.some(function(r){return r.gx!=null})?BG:null,bt:g('bt').value,cs:g('cs').value,lm:g('lm').value,ap:g('ap').checked});LAST=c;
  g('res').innerHTML=resHTML(c)+'<div class="card noprint" id="sendf"><h2>'+t('qSendH')+'</h2><div class="fg"><div><label>'+t('name')+'</label><input id="sn" value="'+esc(X.cu?X.cu.name:'')+'"></div><div><label>'+t('phone')+'</label><input id="sp" type="tel"></div><div><label>'+t('email')+'</label><input id="se" type="email" value="'+esc(X.cu?X.cu.email:'')+'"></div><div><label>'+t('addr')+'</label><input id="sa"></div></div><label>'+t('notes')+'</label><textarea id="sm" rows="2"></textarea><button type="button" class="btn p" data-a="qsend">'+t('qSend')+'</button></div>';
  var pv=document.querySelector('svg.plan');if(pv&&BG){pv.style.cursor='crosshair';pv.addEventListener('click',ACT.qsetd)}g('out').scrollIntoView({behavior:'smooth'})};
 ACT.qsend=function(){var n=g('sn').value.trim(),ph=g('sp').value.trim();if(!n||!ph){X.SP.toast(t('qNeed'));return}
  var q=X.DB.req(),c=LAST,r={id:X.nid(q),uid:X.cu?X.cu.id:0,name:n,phone:ph,email:g('se').value.trim(),sid:0,svc:'Estimate: '+c.sv.map(function(k){return t(k)}).join(', '),addr:g('sa').value.trim()||'-',date:'',note:g('sm').value.trim(),pay:'cash',emg:0,st:'New',at:X.now(),quote:c,plan:c.bg?'':PLAN};
  q.push(r);if(!X.SP.set('req',q))return;
  X.admins().forEach(function(u){X.SP.mail(u.email,'New estimate request #'+r.id+' ('+money(c.tot)+')',r.name+' ('+r.phone+' '+r.email+')\n'+r.addr+'\n'+sumTxt(c)+'\n'+r.note,1)});
  g('sendf').innerHTML='<h2>'+t('qSent')+' #'+r.id+'</h2>'+(X.cu?'<a class="btn p" href="user/requests.html">'+t('myreq')+'</a>':'')};
 ACT.psave=function(){var o={};[].forEach.call(document.querySelectorAll('[data-k]'),function(e){if(e.value!=='')o[e.dataset.k]=+e.value});
  X.SP.set('prices',o);X.SP.set('contact',{email:g('ce').value.trim(),tel:g('ct').value.trim()});X.SP.toast(t('saved'))}}
/* ---- admin pricing page ---- */
function pricing(a){var t=X.t,ct=CT();
 a.innerHTML='<h1>'+t('pricing')+'</h1><p class="sub"></p><div class="card"><h2>'+t('pcon')+'</h2><div class="fg"><div><label>'+t('email')+'</label><input id="ce" type="email" value="'+esc(ct.email)+'"></div><div><label>'+t('phone')+'</label><input id="ct" value="'+esc(ct.tel)+'"></div></div></div><div class="card"><h2>'+t('pprice')+' ('+X.CUR.trim()+')</h2>'+
 Object.keys(PR).map(function(k){return '<div class="li"><div><strong>'+esc(PR[k][0])+'</strong><div class="mute">/ '+PR[k][1]+'</div></div><input data-k="'+k+'" type="number" min="0" step="1" value="'+P(k)+'" style="width:110px;margin:0"></div>'}).join('')+'<br><button class="btn p" data-a="psave">'+t('save')+'</button></div>'}
/* ---- hooks used by app.js ---- */
var PH='',PU=null;
function avh(u,ph){return ph?'<img src="'+ph+'" alt="">':esc((u.name||'?').charAt(0).toUpperCase())}
function prof(a){var t=X.t,u=X.DB.usr().filter(function(x){return x.id===X.cu.id})[0]||X.cu;PU=u;PH=u.photo||'';
 a.innerHTML='<h1>'+t('prof')+'</h1><p class="sub"></p><div class="card narrow"><div class="pfp"><div class="av big" id="pfv">'+avh(u,PH)+'</div><div class="row"><label class="btn sm" for="pff">'+t('pChg')+'</label><button type="button" class="btn sm" data-a="pdel">'+t('pDel')+'</button></div><input id="pff" type="file" accept="image/*" hidden></div><label>'+t('name')+'</label><input id="pn" value="'+esc(u.name)+'"><label>'+t('email')+'</label><input id="pe" type="email" value="'+esc(u.email)+'"><label>'+t('phone')+'</label><input id="pp" type="tel" value="'+esc(u.phone||'')+'"><label>'+t('addr')+'</label><input id="pa" value="'+esc(u.addr||'')+'"><button type="button" class="btn p" data-a="psv" style="width:100%;margin-top:1rem">'+t('save')+'</button></div>';
 document.getElementById('pff').onchange=function(){var f=this.files[0];if(!f)return;var im=new Image(),fr=new FileReader();fr.onload=function(){im.onload=function(){var cv=document.createElement('canvas'),z=192,m=Math.min(im.width,im.height);cv.width=cv.height=z;cv.getContext('2d').drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,z,z);PH=cv.toDataURL('image/jpeg',.82);document.getElementById('pfv').innerHTML=avh(PU,PH)};im.src=fr.result};fr.readAsDataURL(f)}}
window.BZC=function(){var c=CT();return '<a href="mailto:'+esc(c.email)+'">'+esc(c.email)+'</a> · <a href="tel:'+esc(c.tel.replace(/[^+\d]/g,''))+'">'+esc(c.tel)+'</a>'};
window.BZE=function(s){return SVK[s.id]?'<a class="est-link" href="estimate.html?svc='+s.id+'">'+X.t('qGo2')+'</a>':''};
window.BZH=function(){var t=X.t,c=CT();return '<section class="services-container reveal"><div class="card" style="text-align:center"><h2>'+t('qTalk')+'</h2><p class="mute">'+t('qTalkP')+'</p><div class="row" style="justify-content:center"><a class="btn p" href="tel:'+esc(c.tel.replace(/[^+\d]/g,''))+'">'+t('qCall')+'</a><a class="btn" href="mailto:'+esc(c.email)+'">'+t('qMail')+'</a><a class="btn" href="estimate.html">'+t('qGo2')+'</a></div></div></section>'};
window.BZX=function(c){X=c;c.R.estimate=est;c.R.admin_pricing=pricing;c.R.user_profile=c.R.electrician_profile=c.R.admin_profile=prof;reg(c.ACT)};
window.BZL={en:{quote:'Get a quote',qT:'Instant estimate',qS:'Tell us about your building and we will suggest where bulbs, sockets, cables and equipment go, with a budget.',qTalk:'Prefer to talk to us?',qTalkP:'Call or email us and we will help you directly.',qCall:'Call',qMail:'Email',qSvc:'Services you need',qRooms:'Rooms of the building',qAdd:'Add room',qPre:'Example: 2-bedroom house',rn:'Name',rt:'Type',rw:'Width (m)',rl:'Length (m)',rt_living:'Living room',rt_bed:'Bedroom / guest room',rt_kit:'Kitchen',rt_bath:'Bathroom / toilet',rt_off:'Office',rt_hall:'Corridor / hall',rt_out:'Veranda / outdoor',rt_gar:'Garage',rt_store:'Store room',qPlan:'Drop your house plan here',qKwh:'Daily energy use in kWh (solar, optional)',qBk:'Battery backup (solar)',bk0:'None (no battery)',bk5:'About half a day',bk1:'A full day',qGo:'Generate layout and budget',qGo2:'Get instant estimate',qNone:'Choose at least one service, then drop a plan or add rooms.',qLay:'Suggested layout',lgl:'Light',lgs:'Socket',lgw:'Switch',lgd:'Distribution board',lgc:'Cable route',qPer:'Per room',qRoom:'Room',qSize:'Size',cSock:'Sockets',cSw:'Switches',cCam:'Cameras',qDb:'Distribution board',qCirc:'circuits',qWays:'ways',qKwhD:'Daily energy',qPan:'Panels',qInv:'Inverter',qBat:'Battery',qRoof:'Roof area needed',qBom:'Materials and costs',qItem:'Item',qQty:'Qty',qUnit:'Unit price',qAmt:'Amount',qMat:'Materials',qLab:'Labour',qCon:'Contingency (10%)',qTot:'Estimated budget',qRng:'Likely range',qNote:'Schematic estimate from standard rules of thumb, not a final quote. An electrician confirms quantities, positions and price on site.',qPrint:'Print / save PDF',qEmailUs:'Email this estimate',qSendH:'Send this estimate to Bezaleel',qSend:'Send request',qNeed:'Enter your name and phone.',qSent:'Request sent',pricing:'Pricing',pcon:'Company contact',pprice:'Price list',vAll:'All',vL:'Lights & switches',vS:'Sockets',vD:'AC / cooker / heater',vC:'CCTV',lgcl:'Lighting cable (1.5 mm²)',lgcs:'Socket cable (2.5 mm²)',lgcd:'Dedicated cable (4–6 mm²)',lgcn:'Network cable (CCTV)',dCook:'Cooker',dHeat:'Water heater',qCcts:'Circuits and cables',qCct:'Circuit',qServ:'Serves',qCab:'Cable',qBrk:'Breaker',qLen:'Length',qPlanH:'Image or PDF. We read the rooms from your plan and build the estimate on it.',qDet:'Reading your plan…',dbDown:'We cannot reach the database',dbDownP:'Sign-in and sending requests are paused. Please try again in a few minutes.',chkMail:'Account created. Open the confirmation email we just sent you, click the link, then sign in.',lgleg:'This switch controls these lights',qAuto:'small rooms found automatically',qUnd:'What we understood from your plan',qUndH:'Each coloured area is a room we found. Check every room: change its name or type in the list, delete a wrong one, or tap on the plan to add a room we missed. The layout is built from this.',qUndD:'green dot = entrance door, grey dot = door between rooms',qTap:'Add a room we missed',qTapNow:'Now tap inside the missing room on the plan',qTapErr:'We could not outline a room there. Tap inside a closed room.',lgw2:'Two-way switch (for example by the bed)',shW:'Wiring plan',lgj:'Junction box',lgol:'Outdoor light',whyW:'The main cables leave the board and pass through the doors to every room. Each room has a junction box where its circuits start; lighting, socket and dedicated cables then branch from it to the switches, lights, sockets, cooker and water heater. Outdoor lights sit beside every outside door.',lgcodes:'Appliances: TV · FR fridge · FZ freezer · MW microwave · FN fan · KT kettle · PC computer · WM washing machine',bH:'How this budget was worked out',bRooms:'rooms counted on your plan, with every point counted room by room',bCab:'of cable, measured along the real route from the main board through the doors',bLab:'hours of installation work at our standard rate, plus materials at our standard prices',bCon:'10% is added for small unforeseen items. The final price is confirmed after a short visit to the site.',shL:'Lighting plan',shS:'Power and sockets plan',shA:'Air conditioning plan',shC:'CCTV plan',lgsup:'Supply cable from the board',lgnvr:'Recorder (NVR)',whyL:'Each room gets its light in the centre and a switch beside the door it is entered by. Bedrooms and large rooms get a second switch on the far side, for example by the bed, so the light can be switched off without getting up. The main entrance has its own outdoor light, switched from inside.',whyS:'Sockets are spread along the walls and kept away from doors. Every appliance has its own socket, and the cooker and water heater have their own cables.',whyA:'Each air conditioner is on a wall away from the door, on its own breaker and cable, sized to the room.',whyC:'Outdoor cameras cover each corner and every outside door. Indoor cameras face the entrance. No camera is placed in a bathroom.',qEntr:'The main entrance (board) is shown where we think it is. Tap the plan on the real main door to move it.',qScaleD:'scale worked out from the doors on your plan',qDraw:'Suggested layout. Positions are confirmed on site by our electrician before work starts.',bsT:'How this layout was designed',bsL:'Lights: one central light in each room (wall lights only where requested), switched from beside the door the cable enters by.',bsS:'Sockets: spread along the walls, at least 0.9 m from doors, with a dedicated socket for each appliance shown.',bsC:'Cables: run from the main board at the entrance, through the doors, room by room. The lengths in the budget follow these routes plus 10% for bends and waste.',bsP:'Protection: 6 A for lighting, 20 A for sockets, 32 A for the cooker, 20 A for the water heater and air conditioners, and a 30 mA RCD protecting the installation.',bsA:'Air conditioning: one unit for each living room, bedroom and office, sized to the room (9,000 to 24,000 BTU), on a wall away from the door, each with its own circuit.',bsV:'Cameras: inside and outside every entrance and at the building corners. None in bathrooms.',bsO:'Solar: sized from the building’s load, or the daily kWh you entered, with 4.5 sun hours a day and a 25% margin on the inverter.',bsE:'Our electrician confirms positions and quantities on site before work starts.',qScale:'scale taken from the dimensions on your plan',vB:'Main plan',qOcr:'Reading the room labels, this can take up to a minute.',qLab:'labels read',qHow2:'Describe your building: drop its plan, or add the rooms yourself',qOr:'— or —',qReset:'Change method',qRoomsP:'Rooms found on your plan (you can correct each room’s type)',qPdfErr:'We could not read this PDF. Try an image of the plan instead.',qGlance:'What you are paying for',gLight:'Lights and switches',gSock:'Sockets',gCab:'Cables, breakers and distribution board',gAc:'Air conditioning',gCctv:'CCTV cameras and recorder',gSolar:'Solar power',gLab:'Work by our electricians',gCon:'Extra for the unexpected (10%)',gdL:'light points',gdW:'switches',gdS:'sockets',gdM:'m of cable',gdA:'air conditioners',gdC:'cameras',gdP:'solar panels',gdH:'hours of work',qOne:'The rooms could not be separated, so the whole building is estimated as one space. Add rooms below for a more exact result.',prof:'My profile',pChg:'Change photo',pDel:'Remove photo',pDup:'This email is already used.',qDet2:'Building and lighting details',qBt:'Type of building',bt_house:'House / apartment',bt_guest:'Guest house',bt_hotel:'Hotel',bt_snack:'Snack bar / restaurant',bt_shop:'Shop / office',qLs:'Central light style',cs_bulb:'Normal LED bulb',cs_classic:'Classic / decorative light',qLm:'Number of lights',lm_one:'One central light per room (default)',lm_auto:'More lights in big rooms (automatic)',qAp:'Show where household appliances go (TV, fridge, fan…)',rLc:'Ceiling lights',rWl:'Wall lights',rQ:'Qty',rt_balc:'Balcony',rt_rec:'Reception / shop floor',rt_rest:'Dining / bar / snack area',vA:'Appliances',lgq:'Classic light',lgwl:'Wall light',lgem:'Emergency exit light',lgwall:'Wall',qAppL:'TV television, FN fan, FR fridge, FZ freezer, MW microwave, KT kettle, PC computer, PR printer, OV oven, SP sound system. Each has its own outlet.',profile:'My profile',qPhoto:'Change photo',pNeed:'Name and email are required.',pDup:'This email is already used.',qExt:'outdoor cameras: at the building corners (and the middle of long walls), one outside every external door; each symbol points where the camera looks',qNoDet:'We could not read this plan. Try a clearer image or PDF, or choose Change method and describe the rooms yourself.',qFound:'rooms found. Check them below and adjust if needed.',qBw:'House width (m)',qBwH:'Length of the longest outside wall. Crop the image close to the house for best results.',qHow:'Each sheet shows one of your services on your own plan: where every point goes, how the cables run from the main board through the doors, and what each symbol means. Choose a sheet with the buttons; all sheets print together.'},
fr:{quote:'Devis',qT:'Estimation instantanée',qS:'Décrivez votre bâtiment : nous proposons l’emplacement des ampoules, prises, câbles et équipements, avec un budget.',qTalk:'Vous préférez nous parler ?',qTalkP:'Appelez-nous ou écrivez-nous, nous vous aidons directement.',qCall:'Appeler',qMail:'E-mail',qSvc:'Services souhaités',qRooms:'Pièces du bâtiment',qAdd:'Ajouter une pièce',qPre:'Exemple : maison 2 chambres',rn:'Nom',rt:'Type',rw:'Largeur (m)',rl:'Longueur (m)',rt_living:'Salon',rt_bed:'Chambre / chambre d’hôtes',rt_kit:'Cuisine',rt_bath:'Salle de bain / toilettes',rt_off:'Bureau',rt_hall:'Couloir / hall',rt_out:'Extérieur / véranda',rt_gar:'Garage',rt_store:'Débarras',qPlan:'Déposez le plan de votre maison ici',qKwh:'Consommation quotidienne en kWh (solaire, facultatif)',qBk:'Batterie de secours (solaire)',bk0:'Aucune (sans batterie)',bk5:'Environ une demi-journée',bk1:'Une journée complète',qGo:'Générer le plan et le budget',qGo2:'Estimation instantanée',qNone:'Choisissez un service, puis déposez un plan ou ajoutez des pièces.',qLay:'Plan proposé',lgl:'Lampe',lgs:'Prise',lgw:'Interrupteur',lgd:'Tableau électrique',lgc:'Tracé des câbles',qPer:'Par pièce',qRoom:'Pièce',qSize:'Taille',cSock:'Prises',cSw:'Interrupteurs',cCam:'Caméras',qDb:'Tableau',qCirc:'circuits',qWays:'départs',qKwhD:'Énergie par jour',qPan:'Panneaux',qInv:'Onduleur',qBat:'Batterie',qRoof:'Surface de toit nécessaire',qBom:'Matériel et coûts',qItem:'Article',qQty:'Qté',qUnit:'Prix unitaire',qAmt:'Montant',qMat:'Matériel',qLab:'Main-d’œuvre',qCon:'Imprévus (10 %)',qTot:'Budget estimé',qRng:'Fourchette probable',qNote:'Estimation schématique basée sur des règles usuelles, pas un devis final. Un électricien confirme quantités, emplacements et prix sur place.',qPrint:'Imprimer / PDF',qEmailUs:'Envoyer par e-mail',qSendH:'Envoyer cette estimation à Bezaleel',qSend:'Envoyer la demande',qNeed:'Indiquez votre nom et téléphone.',qSent:'Demande envoyée',pricing:'Tarifs',pcon:'Contact de l’entreprise',pprice:'Liste de prix',vAll:'Tout',vL:'Lampes et interrupteurs',vS:'Prises',vD:'Clim / cuisinière / chauffe-eau',vC:'Vidéosurveillance',lgcl:'Câble d’éclairage (1,5 mm²)',lgcs:'Câble des prises (2,5 mm²)',lgcd:'Câble dédié (4–6 mm²)',lgcn:'Câble réseau (caméras)',dCook:'Cuisinière',dHeat:'Chauffe-eau',qCcts:'Circuits et câbles',qCct:'Circuit',qServ:'Alimente',qCab:'Câble',qBrk:'Disjoncteur',qLen:'Longueur',qPlanH:'Image ou PDF. Nous lisons les pièces de votre plan et construisons l’estimation dessus.',qDet:'Lecture du plan…',dbDown:'Impossible de joindre la base de données',dbDownP:'La connexion et l’envoi de demandes sont suspendus. Veuillez réessayer dans quelques minutes.',chkMail:'Compte créé. Ouvrez l’e-mail de confirmation que nous venons de vous envoyer, cliquez sur le lien, puis connectez-vous.',lgleg:'Cet interrupteur commande ces lampes',qAuto:'petites pièces trouvées automatiquement',qUnd:'Ce que nous avons compris de votre plan',qUndH:'Chaque zone colorée est une pièce trouvée. Vérifiez chaque pièce : changez son nom ou son type dans la liste, supprimez une pièce erronée, ou touchez le plan pour ajouter une pièce oubliée. Le plan d’installation est construit à partir de cela.',qUndD:'point vert = porte d’entrée, point gris = porte entre pièces',qTap:'Ajouter une pièce oubliée',qTapNow:'Touchez maintenant l’intérieur de la pièce manquante sur le plan',qTapErr:'Impossible de dessiner une pièce ici. Touchez l’intérieur d’une pièce fermée.',lgw2:'Va-et-vient (par exemple près du lit)',shW:'Plan de câblage',lgj:'Boîte de dérivation',lgol:'Lampe extérieure',whyW:'Les câbles principaux partent du tableau et passent par les portes jusqu’à chaque pièce. Chaque pièce a une boîte de dérivation où commencent ses circuits ; les câbles d’éclairage, de prises et dédiés partent de là vers les interrupteurs, lampes, prises, cuisinière et chauffe-eau. Des lampes extérieures sont placées près de chaque porte extérieure.',lgcodes:'Appareils : TV · FR réfrigérateur · FZ congélateur · MW micro-ondes · FN ventilateur · KT bouilloire · PC ordinateur · WM lave-linge',bH:'Comment ce budget a été calculé',bRooms:'pièces comptées sur votre plan, chaque point étant compté pièce par pièce',bCab:'de câble, mesurés sur le vrai parcours depuis le tableau principal par les portes',bLab:'heures de travail d’installation à notre tarif standard, plus le matériel à nos prix standard',bCon:'10 % sont ajoutés pour les petits imprévus. Le prix final est confirmé après une courte visite sur place.',shL:'Plan d’éclairage',shS:'Plan des prises et de la force',shA:'Plan de climatisation',shC:'Plan de vidéosurveillance',lgsup:'Câble d’alimentation depuis le tableau',lgnvr:'Enregistreur (NVR)',whyL:'Chaque pièce a sa lampe au centre et un interrupteur à côté de la porte d’entrée. Les chambres et les grandes pièces ont un deuxième interrupteur de l’autre côté, par exemple près du lit, pour éteindre sans se lever. L’entrée principale a sa propre lampe extérieure, allumée depuis l’intérieur.',whyS:'Les prises sont réparties le long des murs et éloignées des portes. Chaque appareil a sa propre prise, et la cuisinière et le chauffe-eau ont leurs propres câbles.',whyA:'Chaque climatiseur est sur un mur éloigné de la porte, avec son propre disjoncteur et câble, adapté à la pièce.',whyC:'Les caméras extérieures couvrent chaque angle et chaque porte extérieure. Les caméras intérieures font face à l’entrée. Aucune caméra dans les salles de bain.',qEntr:'L’entrée principale (tableau) est placée là où nous pensons qu’elle est. Touchez le plan sur la vraie porte principale pour la déplacer.',qRoofX:'panneaux de plus que ce que le toit permet : utilisez l’autre versant ou un support au sol.',qScaleD:'échelle déduite des portes du plan',qDraw:'Plan proposé. Les positions sont confirmées sur place par notre électricien avant les travaux.',bsT:'Comment ce plan a été conçu',bsL:'Éclairage : une lampe centrale par pièce (appliques seulement si demandées), commandée par un interrupteur à côté de la porte d’entrée du câble.',bsS:'Prises : réparties le long des murs, à au moins 0,9 m des portes, avec une prise dédiée pour chaque appareil indiqué.',bsC:'Câbles : partent du tableau à l’entrée, passent par les portes, pièce après pièce. Les longueurs du budget suivent ces trajets plus 10 % pour les coudes et les chutes.',bsP:'Protection : 6 A pour l’éclairage, 20 A pour les prises, 32 A pour la cuisinière, 20 A pour le chauffe-eau et les climatiseurs, et un différentiel 30 mA pour l’installation.',bsA:'Climatisation : un appareil par salon, chambre et bureau, dimensionné selon la pièce (9 000 à 24 000 BTU), sur un mur éloigné de la porte, chacun sur son circuit.',bsV:'Caméras : à l’intérieur et à l’extérieur de chaque entrée et aux angles du bâtiment. Aucune dans les salles de bain.',bsO:'Solaire : dimensionné selon la consommation du bâtiment, ou les kWh par jour saisis, avec 4,5 heures de soleil par jour et 25 % de marge sur l’onduleur.',bsE:'Notre électricien confirme les positions et les quantités sur place avant les travaux.',qScale:'échelle prise des dimensions du plan',vB:'Plan principal',qOcr:'Lecture des noms des pièces, cela peut prendre jusqu’à une minute.',qLab:'noms lus',qHow2:'Décrivez votre bâtiment : déposez son plan, ou ajoutez les pièces vous-même',qOr:'— ou —',qReset:'Changer de méthode',qRoomsP:'Pièces trouvées sur votre plan (vous pouvez corriger le type de chaque pièce)',qPdfErr:'Impossible de lire ce PDF. Essayez une image du plan.',qGlance:'Ce que vous payez',gLight:'Lampes et interrupteurs',gSock:'Prises',gCab:'Câbles, disjoncteurs et tableau',gAc:'Climatisation',gCctv:'Caméras et enregistreur',gSolar:'Énergie solaire',gLab:'Travail de nos électriciens',gCon:'Marge pour imprévus (10 %)',gdL:'points lumineux',gdW:'interrupteurs',gdS:'prises',gdM:'m de câble',gdA:'climatiseurs',gdC:'caméras',gdP:'panneaux solaires',gdH:'heures de travail',qOne:'Les pièces n’ont pas pu être séparées : le bâtiment entier est estimé comme un seul espace. Ajoutez les pièces ci-dessous pour un résultat plus précis.',prof:'Mon profil',pChg:'Changer la photo',pDel:'Supprimer la photo',pDup:'Cet e-mail est déjà utilisé.',qDet2:'Bâtiment et éclairage',qBt:'Type de bâtiment',bt_house:'Maison / appartement',bt_guest:'Maison d’hôtes',bt_hotel:'Hôtel',bt_snack:'Snack-bar / restaurant',bt_shop:'Boutique / bureau',qLs:'Style de la lampe centrale',cs_bulb:'Ampoule LED normale',cs_classic:'Lustre / luminaire classique',qLm:'Nombre de lampes',lm_one:'Une lampe centrale par pièce (par défaut)',lm_auto:'Plus de lampes dans les grandes pièces (auto)',qAp:'Montrer où placer les appareils ménagers (TV, frigo, ventilateur…)',rLc:'Plafonniers',rWl:'Appliques',rQ:'Qté',rt_balc:'Balcon',rt_rec:'Réception / salle de vente',rt_rest:'Salle / bar / snack',vA:'Appareils',lgq:'Luminaire classique',lgwl:'Applique',lgem:'Éclairage de secours',lgwall:'Mur',qAppL:'TV télévision, FN ventilateur, FR frigo, FZ congélateur, MW micro-ondes, KT bouilloire, PC ordinateur, PR imprimante, OV four, SP sono. Chacun a sa prise.',profile:'Mon profil',qPhoto:'Changer la photo',pNeed:'Nom et e-mail obligatoires.',pDup:'Cet e-mail est déjà utilisé.',qExt:'caméras extérieures : aux angles du bâtiment (et au milieu des longs murs), une caméra devant chaque porte extérieure ; le symbole indique la direction',qNoDet:'Impossible de lire ce plan. Essayez une image ou un PDF plus net, ou choisissez Changer de méthode et décrivez les pièces.',qFound:'pièces trouvées. Vérifiez-les ci-dessous et corrigez si besoin.',qBw:'Largeur de la maison (m)',qBwH:'Longueur du mur extérieur le plus long. Recadrez l’image près de la maison pour de meilleurs résultats.',qHow:'Chaque feuille montre un de vos services sur votre propre plan : l’emplacement de chaque point, le passage des câbles depuis le tableau principal par les portes, et la signification de chaque symbole. Choisissez une feuille avec les boutons ; toutes les feuilles s’impriment ensemble.'}};
})();
