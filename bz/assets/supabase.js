/* Bezaleel: connection to Supabase (database + login).
   The URL and the publishable key are meant to be public. NEVER put the secret key here. */
(function(){
'use strict';
var URL_='https://jezmlvwspyuwldhbvptj.supabase.co',KEY_='sb_publishable_ikIOXoP-eM0OOFbFJRpToQ_iKzZ7NNE';
var SBL=window.SBL={on:false,data:{},sb:null,cnt:1},D=SBL.data,sb=null,chain=Promise.resolve();
var PREV={};
var MAP={svc:'services',gal:'gallery',req:'requests',users:'profiles'},SET={prices:1,contact:1};
function strip(o,ks){var r={};for(var k in o)if(ks.indexOf(k)<0)r[k]=o[k];return r}
var ROW={
 svc:function(r){return {id:r.id,data:strip(r,['id'])}},
 gal:function(r){return {id:r.id,data:strip(r,['id'])}},
 req:function(r){return {id:r.id,uid:r.uid||null,status:r.st||'New',data:strip(r,['id'])}},
 users:function(u){return {name:u.name||'',role:u.role,st:u.st||'Active',phone:u.phone||null,addr:u.addr||null,photo:u.photo||null}}};
var OBJ={
 svc:function(r){return Object.assign({id:+r.id},r.data)},
 gal:function(r){return Object.assign({id:+r.id},r.data)},
 req:function(r){return Object.assign({id:+r.id},r.data,{uid:r.uid==null?0:+r.uid})},
 users:function(r){var u={id:+r.id,name:r.name,email:r.email,role:r.role,st:r.st,phone:r.phone||'',addr:r.addr||''};if(r.photo)u.photo=r.photo;return u}};
function snap(k,arr){var m={};arr.forEach(function(r){m[r.id]=JSON.stringify(ROW[k](r))});PREV[k]=m}
function toast(m){if(window.SP&&SP.toast)SP.toast(m)}
function q(fn){chain=chain.then(fn).catch(function(e){console.error(e);toast('Could not save: '+(e&&e.message?e.message:e))});return chain}
SBL.has=function(k){return !!(MAP[k]||SET[k]||k==='user')};
SBL.get=function(k,d){
 var v=D[k];if(v===undefined||v===null)return d;
 if((k==='svc'||k==='gal')&&!v.length)return d;
 return v};
SBL.rid=function(list){var m=0;list.forEach(function(r){m=Math.max(m,r.id)});var id=Math.max(SBL.cnt,m+1);SBL.cnt=id+1;return id};
SBL.set=function(k,v){
 D[k]=v;
 if(k==='user')return true;
 if(SET[k]){q(function(){return sb.from('settings').upsert({key:k,value:v}).then(chk)});return true}
 var t=MAP[k],pm=PREV[k]||{},nm={},prev=Object.keys(pm).map(function(id){return {id:+id}});
 v.forEach(function(r){nm[r.id]=1;var row=ROW[k](r),j=JSON.stringify(row);
  if(pm[r.id]===undefined){if(k==='users')return;insert(k,t,r,row)}
  else if(pm[r.id]!==j){var upd=strip(row,['id']);q(function(){return sb.from(t).update(upd).eq('id',r.id).then(chk)})}});
 if(k!=='users')prev.forEach(function(r){if(!nm[r.id])q(function(){return sb.from(t).delete().eq('id',r.id).then(chk)})});
 snap(k,v);return true};
function chk(res){if(res&&res.error)throw res.error;return res}
function insert(k,t,r,row){q(function(){return sb.from(t).insert(row).then(function(res){
 if(res.error&&res.error.code==='23505'&&k==='req'){            /* number already taken by someone else: take the next one */
  return sb.from('counters').select('*').eq('name','requests').then(function(c){var nx=c.data&&c.data[0]?+c.data[0].next:r.id+1;nx=Math.max(nx,r.id+1);r.id=nx;row.id=nx;SBL.cnt=nx+1;return sb.from(t).insert(row).then(chk)})}
 return chk(res)})})}
function profile(uid){return sb.from('profiles').select('*').eq('auth_id',uid).maybeSingle().then(function(r){if(r.error)throw r.error;return r.data?OBJ.users(r.data):null})}
function setSession(u){D.user=u?{id:u.id,name:u.name,email:u.email,role:u.role}:null}
function load(){
 return sb.auth.getSession().then(function(s){var session=s.data&&s.data.session;
  return Promise.all([sb.from('services').select('*').order('id'),sb.from('gallery').select('*').order('id'),sb.from('settings').select('*'),sb.from('counters').select('*').eq('name','requests')]).then(function(rs){
   rs.forEach(function(r){if(r.error)throw r.error});
   D.svc=rs[0].data.map(OBJ.svc);snap('svc',D.svc);D.gal=rs[1].data.map(OBJ.gal);snap('gal',D.gal);rs[2].data.forEach(function(r){D[r.key]=r.value});
   SBL.cnt=rs[3].data&&rs[3].data[0]?+rs[3].data[0].next:1;D.users=[];D.req=[];D.user=null;snap('users',[]);snap('req',[]);
   if(!session)return;
   return profile(session.user.id).then(function(me){if(!me)return;setSession(me);
    var jobs=[sb.from('requests').select('*').order('id')];if(me.role==='admin')jobs.push(sb.from('profiles').select('*').order('id'));
    return Promise.all(jobs).then(function(r){D.req=(r[0].data||[]).map(OBJ.req);D.users=me.role==='admin'&&r[1]&&r[1].data?r[1].data.map(OBJ.users):[me];snap('req',D.req);snap('users',D.users)})})})})}
SBL.ready=function(cb){
 if(!window.supabase||!window.supabase.createClient){SBL.failed=true;SBL.err='The connection library could not be loaded.';cb();return}
 var done=false,fin=function(){if(!done){done=true;cb()}};
 setTimeout(function(){if(!done&&!SBL.on){SBL.failed=true;SBL.err=SBL.err||'The database did not answer in time.'}fin()},9000);
 try{sb=SBL.sb=window.supabase.createClient(URL_,KEY_)}catch(e){SBL.failed=true;SBL.err=String(e&&e.message||e);fin();return}
 load().then(function(){if(!done)SBL.on=true}).catch(function(e){SBL.failed=true;SBL.err=String(e&&e.message||e);console.warn('Supabase not reachable:',e)}).then(fin)};
SBL.signIn=function(email,pw){return sb.auth.signInWithPassword({email:email,password:pw}).then(function(r){if(r.error)throw r.error;return profile(r.data.user.id)}).then(function(u){if(!u)throw new Error('no profile');setSession(u);return u})};
SBL.signUp=function(email,pw,name){return sb.auth.signUp({email:email,password:pw,options:{data:{name:name}}}).then(function(r){if(r.error)throw r.error;if(!r.data.session)return {confirm:true};
 return profile(r.data.user.id).then(function(u){if(u)setSession(u);return {user:u}})})};
SBL.signOut=function(){setSession(null);return sb.auth.signOut()};
})();
