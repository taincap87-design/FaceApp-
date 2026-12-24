async function faceappDialog({title='FACEAPP',message='',kind='confirm',defaultValue='',placeholder='',confirmLabel='Continue',danger=false}={}){
 return new Promise(resolve=>{
  const previous=document.querySelector('.faceapp-dialog-overlay');if(previous)previous.remove();
  const layer=document.createElement('div');layer.className='faceapp-dialog-overlay';layer.setAttribute('role','presentation');
  const isPrompt=kind==='prompt';
  layer.innerHTML='<section class="faceapp-dialog" role="dialog" aria-modal="true" aria-labelledby="faceappDialogTitle"><div class="faceapp-dialog-mark">f</div><h2 id="faceappDialogTitle">'+esc(title)+'</h2><p>'+esc(message)+'</p>'+(isPrompt?'<textarea class="faceapp-dialog-input" rows="4" placeholder="'+esc(placeholder)+'"></textarea>':'')+'<div class="faceapp-dialog-actions"><button type="button" data-dialog-cancel>Cancel</button><button type="button" class="'+(danger?'danger':'primary')+'" data-dialog-ok>'+esc(confirmLabel)+'</button></div></section>';
  document.body.appendChild(layer);
  const input=layer.querySelector('.faceapp-dialog-input');if(input){input.value=defaultValue;input.focus()}else layer.querySelector('[data-dialog-ok]').focus();
  let finished=false;const done=value=>{if(finished)return;finished=true;layer.remove();resolve(value)};
  layer.querySelector('[data-dialog-cancel]').onclick=()=>done(isPrompt?null:false);
  layer.querySelector('[data-dialog-ok]').onclick=()=>done(isPrompt?input.value:true);
  layer.addEventListener('click',e=>{if(e.target===layer)done(isPrompt?null:false)});
  layer.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();done(isPrompt?null:false)}else if(e.key==='Enter'&&!isPrompt){e.preventDefault();done(true)}});
 });
}

if(!window.supabase||typeof window.supabase.createClient!=="function"){
 const root=document.getElementById("app");
 if(root)root.innerHTML='<div class="boot-error" style="max-width:420px;margin:15vh auto;padding:28px 22px;text-align:center;font:600 15px system-ui;color:#263247"><h2>FACEAPP connection unavailable</h2><p>FACEAPP could not load its secure connection service. Check your internet and refresh.</p><button type="button" onclick="location.reload()" style="border:0;border-radius:24px;padding:13px 24px;background:#1877f2;color:#fff;font-weight:800">Refresh FACEAPP</button></div>';
 throw new Error("FACEAPP Supabase client did not load");
}
const SUPABASE_URL="https://fmwkjiuvablbsyxvawgz.supabase.co";
const SUPABASE_KEY="sb_publishable_EgA3UtYBLXbkNC-ifOMNHQ_q7Xuw9Mu";
const db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{
 auth:{
  persistSession:true,
  autoRefreshToken:true,
  detectSessionInUrl:true,
  storage:window.localStorage
 }
});
const $=s=>document.querySelector(s), esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function avatar(person){
 const name=String(person?.display_name||person?.username||'Member').trim();
 const initials=name.split(/\s+/).filter(Boolean).slice(0,2).map(part=>part[0]?.toUpperCase()||'').join('')||'M';
 const photo=person?.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="" loading="lazy" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="avatar-fallback" hidden>'+esc(initials)+'</span>':'<span class="avatar-fallback">'+esc(initials)+'</span>';
 return '<div class="avatar" aria-label="'+esc(name)+'">'+photo+'</div>';
}
function verifiedBadge(person){return person?.is_verified?'<span class="verified-badge" title="Verified account" aria-label="Verified account">✓</span>':''}

let user=null,profile=null,profileSetupRequired=false,section="Home",searchTerm="",chatChannel=null,activeChat=null,chatLoadSequence=0,chatMessagePollTimer=null,feedOffset=0,feedHasMore=true,feedLoading=false,feedObserver=null;window.__faceappGetCallContext=()=>({db,user});
const nav=[["Home","home"],["Friends","users"],["Reels","play"],["Messages","message"],["Notifications","bell"],["Menu","menu"]];
function navIcon(name,active=false){const paths={home:'<path d="M3.2 10.8 12 4l8.8 6.8v8.1a1.8 1.8 0 0 1-1.8 1.8h-3.4v-6.2H8.4v6.2H5a1.8 1.8 0 0 1-1.8-1.8z" fill="currentColor" stroke="currentColor"/>',users:'<circle cx="12" cy="12" r="9.2"/><circle cx="12" cy="9" r="3.1"/><path d="M6.6 18.8c.9-2.5 2.8-3.8 5.4-3.8s4.5 1.3 5.4 3.8"/>',play:'<circle cx="12" cy="12" r="9.2"/><path d="m10 8 6.2 4-6.2 4z" fill="currentColor" stroke="currentColor"/>',message:'<path d="M12 2.5c-5.5 0-9.5 3.7-9.5 8.5 0 2.2.9 4.2 2.6 5.7L4 21l4.5-2.2c1.1.4 2.3.6 3.5.6 5.5 0 9.5-3.7 9.5-8.4S17.5 2.5 12 2.5Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><circle cx="8" cy="11.5" r="1.35" fill="currentColor" stroke="none"/><circle cx="12" cy="11.5" r="1.35" fill="currentColor" stroke="none"/><circle cx="16" cy="11.5" r="1.35" fill="currentColor" stroke="none"/>',bell:'<path d="M18.2 9a6.2 6.2 0 0 0-12.4 0c0 7-2.8 7.2-2.8 9h18c0-1.8-2.8-2-2.8-9"/><path d="M9.7 21h4.6"/>',menu:'<path d="M4 6.5h16M4 12h16M4 17.5h16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>'};return '<svg class="nav-icon'+(active?' is-active':'')+'" viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(paths[name]||'')+'</svg>'}

function bindKeyboardNavigation(){if(window.__faceappKeyboardNavBound)return;window.__faceappKeyboardNavBound=true;let focused=false,baselineHeight=0;const isEditor=el=>!!el?.matches?.('input,textarea,select,[contenteditable="true"]');const currentHeight=()=>Math.max(window.innerHeight||0,window.visualViewport?.height||0);const setHidden=hidden=>document.documentElement.classList.toggle('faceapp-keyboard-open',!!hidden);const syncViewport=()=>{const root=document.documentElement,viewport=window.visualViewport;if(viewport){root.style.setProperty('--faceapp-visual-viewport-height',viewport.height+'px');root.style.setProperty('--faceapp-visual-viewport-offset-top',viewport.offsetTop+'px')}if(focused){const visualHeight=viewport?.height||window.innerHeight||0;const layoutHeight=window.innerHeight||0;const keyboardReduced=baselineHeight-visualHeight>110||baselineHeight-layoutHeight>110;if(keyboardReduced)setHidden(true)}else{baselineHeight=currentHeight();setHidden(false)}};document.addEventListener('focusin',event=>{if(isEditor(event.target)){focused=true;baselineHeight=currentHeight();setHidden(true);syncViewport();setTimeout(()=>{if(focused&&document.activeElement===event.target){const visualHeight=window.visualViewport?.height||window.innerHeight||0;if(baselineHeight-visualHeight<=110&&baselineHeight-(window.innerHeight||0)<=110)setHidden(false)}},650)}});document.addEventListener('focusout',()=>setTimeout(()=>{focused=isEditor(document.activeElement);if(!focused){setHidden(false);baselineHeight=currentHeight()}syncViewport()},180));window.visualViewport?.addEventListener('resize',syncViewport);window.visualViewport?.addEventListener('scroll',syncViewport);window.addEventListener('resize',syncViewport);syncViewport();document.addEventListener('visibilitychange',()=>{if(document.hidden){focused=false;baselineHeight=currentHeight();setHidden(false)}})}

function navHtml(cls="topnav"){return `<nav class="${cls}" aria-label="${cls==="mobile-nav"?"Main mobile navigation":"Main navigation"}">${nav.map(([n,i])=>`<button type="button" data-nav="${n}" aria-label="${n}" ${section===n?'aria-current="page"':""} class="${section===n?"active":""}">${navIcon(i,section===n)}<span class="label">${n}</span>${n==="Friends"||n==="Messages"||n==="Notifications"?`<span class="nav-badge" data-nav-badge="${n}" hidden></span>`:""}</button>`).join("")}</nav>`}
async function markConversationNotificationsRead(conversationId){
 if(!user||!conversationId)return;
 const {error}=await db.from('notifications').update({read_at:new Date().toISOString()})
  .eq('user_id',user.id).eq('kind','new_message').eq('entity_id',conversationId).is('read_at',null);
 if(error)console.warn('Could not mark conversation notifications as read:',error.message);
 else refreshNavBadges();
}
async function refreshNavBadges(){
 if(!user)return;
 const [nr,mr,rr]=await Promise.all([
  db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null),
  db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).eq('kind','new_message').is('read_at',null),
  db.from('friend_requests').select('id',{count:'exact',head:true}).eq('receiver_id',user.id).eq('status','pending')
 ]);
 if(nr.error||mr.error||rr.error){console.warn('Could not refresh FaceApp notification badges:',nr.error||mr.error||rr.error);return}
 const counts={Notifications:nr.count||0,Messages:mr.count||0,Friends:rr.count||0};
 document.querySelectorAll('[data-nav-badge]').forEach(el=>{
  const count=counts[el.dataset.navBadge]||0;
  el.textContent=count>99?'99+':String(count);
  el.hidden=count===0;
  el.setAttribute('aria-label',count+' unread '+el.dataset.navBadge.toLowerCase());
 });
 const summary=document.querySelector('[data-notifications-summary]');
 if(summary)summary.textContent=counts.Notifications?counts.Notifications+' unread notification'+(counts.Notifications===1?'':'s'):'You are all caught up';
 const markAll=document.querySelector('#markAllNotificationsRead');
 if(markAll)markAll.hidden=counts.Notifications===0;
}
let faceappMessageAlertChannel=null,faceappMessageAlertUserId=null;
function setupGlobalMessageAlerts(){
 if(!user){
  if(faceappMessageAlertChannel)db.removeChannel(faceappMessageAlertChannel);
  faceappMessageAlertChannel=null;faceappMessageAlertUserId=null;return;
 }
 if(faceappMessageAlertChannel&&faceappMessageAlertUserId===user.id)return;
 if(faceappMessageAlertChannel)db.removeChannel(faceappMessageAlertChannel);
 faceappMessageAlertUserId=user.id;
 faceappMessageAlertChannel=db.channel('faceapp-global-notifications-'+user.id)
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'notifications',filter:'user_id=eq.'+user.id},()=>{
   refreshNavBadges();
   if(section==='Notifications'){const view=$('#view');if(view?.isConnected)notifications(view)}
  })
  .on('postgres_changes',{event:'UPDATE',schema:'public',table:'notifications',filter:'user_id=eq.'+user.id},payload=>{
   refreshNavBadges();
   if(section==='Notifications'&&payload.new?.read_at){
    const view=$('#view'),row=view?.querySelector('[data-notification-id="'+payload.new.id+'"]');
    if(row){row.classList.remove('is-unread');row.classList.add('is-read');row.querySelector('.notification-unread-dot')?.remove()}
   }
  })
  .subscribe(status=>{
   if(status==='SUBSCRIBED')refreshNavBadges();
   else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT')console.warn('FaceApp notification realtime status:',status);
  });
}
const SECTION_KEY='faceapp:last-section:';
const BACKGROUND_KEY='faceapp:last-background:';
const RETURN_HOME_AFTER=5*60*1000;
function restoreSection(){if(!user)return;try{const saved=localStorage.getItem(SECTION_KEY+user.id);const backgroundAt=Number(localStorage.getItem(BACKGROUND_KEY+user.id)||0);const navEntry=performance.getEntriesByType?.('navigation')?.[0];const isManualRefresh=navEntry?.type==='reload';const returningAfterIdle=!isManualRefresh&&backgroundAt>0&&(Date.now()-backgroundAt)>=RETURN_HOME_AFTER;const allowed=['Home','Friends','Reels','Messages','Notifications','Menu','Stories','Music','Market Center','Saved posts','Settings','Communities','Search','Profile','Groups','Pages','Meta AI','Birthdays','Events','Mobile Center','Instagram Lite'];section=returningAfterIdle?'Home':(allowed.includes(saved)?saved:'Home');if(returningAfterIdle){localStorage.setItem(SECTION_KEY+user.id,'Home');localStorage.removeItem(BACKGROUND_KEY+user.id)}else if(isManualRefresh){localStorage.removeItem(BACKGROUND_KEY+user.id)}}catch(e){section='Home'}}
function persistSection(){if(!user)return;try{localStorage.setItem(SECTION_KEY+user.id,section)}catch(e){}}
function finishNativeFilePicker(){nativeFilePickerOpen=false;if(user){try{localStorage.removeItem(BACKGROUND_KEY+user.id)}catch(e){}}}
function markFaceAppBackgrounded(){if(!user||nativeFilePickerOpen)return;try{localStorage.setItem(BACKGROUND_KEY+user.id,String(Date.now()))}catch(e){}}
function handleFaceAppForeground(){if(!user)return;try{const key=BACKGROUND_KEY+user.id;if(nativeFilePickerOpen){localStorage.removeItem(key);return}const backgroundAt=Number(localStorage.getItem(key)||0);if(backgroundAt&&Date.now()-backgroundAt>=RETURN_HOME_AFTER){localStorage.removeItem(key);section='Home';persistSection();render();return}if(backgroundAt)localStorage.removeItem(key)}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')markFaceAppBackgrounded();else handleFaceAppForeground()});
window.addEventListener('pagehide',markFaceAppBackgrounded);
window.addEventListener('focus',()=>{if(nativeFilePickerOpen)finishNativeFilePicker()});
window.addEventListener('pageshow',event=>{if(event.persisted)handleFaceAppForeground()});
const APP_PAGES=['Home','Friends','Reels','Messages','Notifications','Menu','Stories','Market Center','Saved posts','Settings','Communities','Search','Profile','Groups','Pages','Meta AI','Birthdays','Events','Mobile Center','Instagram Lite'];
let profileReturnSection='Home';
let appHistoryReady=false;
let nativeFilePickerOpen=false;
function initAppHistory(){
 if(appHistoryReady)return;
 const state={...(history.state||{}),faceapp:true,section};
 history.replaceState(state,'',location.href);
 appHistoryReady=true;
}
function navigateTo(page){
 if(!APP_PAGES.includes(page))return;
 section=page;persistSection();
 if(user){initAppHistory();history.pushState({faceapp:true,section},'',location.href)}
 render();
}
window.addEventListener('popstate',event=>{
 if(!user)return;
 if(nativeFilePickerOpen){history.pushState({faceapp:true,section},'',location.href);return;}
 if(event.state?.faceapp&&APP_PAGES.includes(event.state.section)){
  section=event.state.section;persistSection();render();
 }else{
  history.pushState({faceapp:true,section},'',location.href);
 }
});
function bindNav(){document.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>navigateTo(b.dataset.nav))}
function getSavedTheme(){try{return localStorage.getItem("faceapp:theme")==="dark"?"dark":"light"}catch(e){return "light"}}
function applyTheme(theme){const selected=theme==="dark"?"dark":"light";document.documentElement.dataset.theme=selected;try{localStorage.setItem("faceapp:theme",selected)}catch(e){}const button=$("#themeToggle");if(button){button.textContent=selected==="dark"?"☀ Light":"☾ Dark";button.setAttribute("aria-label",selected==="dark"?"Switch to light mode":"Switch to dark mode");button.setAttribute("aria-pressed",String(selected==="dark"))}}
let faceappPresenceChannel=null,faceappActiveUsers=new Set();
function activeModeEnabled(){return user?.user_metadata?.active_mode_enabled!==false}
function activeStatusMarkup(person){return person?.id&&person.id!==user?.id?'<span class="faceapp-active-status '+(faceappActiveUsers.has(person.id)?'is-active':'')+'" data-active-user="'+esc(person.id)+'"><i></i><span>'+(faceappActiveUsers.has(person.id)?'Online':'Offline')+'</span></span>':''}
function refreshPresenceIndicators(){document.querySelectorAll('[data-active-user]').forEach(el=>{const active=faceappActiveUsers.has(el.dataset.activeUser);el.classList.toggle('is-active',active);const label=el.querySelector('span');if(label)label.textContent=active?'Online':'Offline'})}
async function setActiveMode(enabled){const {data,error}=await db.auth.updateUser({data:{active_mode_enabled:!!enabled}});if(error)throw error;user=data.user||user;await syncFaceAppPresence()}
async function syncFaceAppPresence(){if(!user)return;if(!activeModeEnabled()){if(faceappPresenceChannel){await db.removeChannel(faceappPresenceChannel);faceappPresenceChannel=null}faceappActiveUsers.delete(user.id);refreshPresenceIndicators();return}if(faceappPresenceChannel)return;faceappPresenceChannel=db.channel('faceapp-active-presence',{config:{presence:{key:user.id}}});faceappPresenceChannel.on('presence',{event:'sync'},()=>{const state=faceappPresenceChannel?.presenceState()||{},active=new Set();Object.values(state).forEach(entries=>(entries||[]).forEach(entry=>{if(entry.user_id)active.add(entry.user_id)}));faceappActiveUsers=active;refreshPresenceIndicators()}).subscribe(async status=>{if(status==='SUBSCRIBED')await faceappPresenceChannel.track({user_id:user.id,display_name:profile?.display_name||'',username:profile?.username||'',online_at:new Date().toISOString()})})}

async function setupFaceAppGlobalCallListeners(){if(!user||!window.FaceAppCalls?.listenGlobal)return;try{const {data:mine,error}=await db.from('conversation_members').select('conversation_id').eq('user_id',user.id);if(error)throw error;const ids=[...new Set((mine||[]).map(x=>x.conversation_id).filter(Boolean))];if(!ids.length){await window.FaceAppCalls.listenGlobal(db,user,[]);return}const {data:recent,error:recentError}=await db.from('conversations').select('id').in('id',ids).eq('kind','direct').order('updated_at',{ascending:false}).limit(500);if(recentError)throw recentError;const directIds=(recent||[]).map(x=>x.id);if(!directIds.length){await window.FaceAppCalls.listenGlobal(db,user,[]);return}const {data:members,error:memberError}=await db.from('conversation_members').select('conversation_id,user_id').in('conversation_id',directIds);if(memberError)throw memberError;const people=await loadChatParticipants(members||[]);const byConversation=new Map();for(const row of members||[]){if(row.user_id===user.id)continue;const person=people.find(x=>x.user_id===row.user_id)?.profiles;if(person){const list=byConversation.get(row.conversation_id)||[];list.push(person);byConversation.set(row.conversation_id,list)}}const items=directIds.map(conversationId=>({conversationId,person:(byConversation.get(conversationId)||[])[0]})).filter(x=>x.person);await window.FaceAppCalls.listenGlobal(db,user,items)}catch(error){console.warn('Could not start global FaceApp call listeners:',error.message)}}
function render(){if(!user){window.FaceAppCalls?.listenGlobal?.(db,null,[]);authScreen();return}if(profileSetupRequired){window.FaceAppCalls?.listenGlobal?.(db,null,[]);profileSetupScreen();return}persistSection();$('#app').innerHTML=`<div class="shell"><header class="top"><div class="brand-stack"><button type="button" class="brand brand-home" id="brandHome" aria-label="Go to Home">FACE<span>APP</span></button></div></header><div class="layout"><main class="content" id="view"></main></div>${navHtml("mobile-nav")}</div>`;bindNav();bindKeyboardNavigation();applyTheme(getSavedTheme());refreshNavBadges();setupGlobalMessageAlerts();syncFaceAppPresence();$('#brandHome').onclick=()=>navigateTo('Home');document.querySelectorAll('[data-market]').forEach(b=>b.onclick=()=>navigateTo('Market Center'));loadSection();setupFaceAppGlobalCallListeners()}
function profileSetupScreen(){
 const meta=user?.user_metadata||{},googleName=String(meta.full_name||meta.name||meta.display_name||profile?.display_name||'').trim();
 const initialName=googleName||String(profile?.display_name||'');
 const base=(initialName||user?.email?.split('@')[0]||'member').toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,20)||'member';
 const initialUsername=String(profile?.username||meta.username||base).replace(/^@/,'').toLowerCase();
 $('#app').innerHTML=`<div class="authwrap"><form class="authcard" id="profileSetup"><div class="brand">FACE<span>APP</span></div><h1>Complete your profile</h1><p class="muted small">Google sign-in is connected. Confirm your Google name and choose the username people will use to find you on FACEAPP.</p><label class="auth-label" for="setupName">Your name</label><input class="field" id="setupName" name="display_name" maxlength="60" required value="${esc(initialName)}" placeholder="Enter your name"><label class="auth-label" for="setupUsername">Choose a username</label><input class="field" id="setupUsername" name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" required value="${esc(initialUsername)}" placeholder="e.g. captain_01"><p class="muted small">3–24 characters. Use letters, numbers or underscores.</p><button class="primary" id="saveProfileSetup">Continue to FACEAPP</button><p class="muted small" id="setupMsg"></p></form></div>`;
 $('#profileSetup').onsubmit=async e=>{
  e.preventDefault();const name=$('#setupName').value.trim(),username=$('#setupUsername').value.trim().replace(/^@/,'').toLowerCase(),btn=$('#saveProfileSetup'),msg=$('#setupMsg');
  if(name.length<2){msg.textContent='Enter your name.';return}
  if(!/^[a-z0-9_]{3,24}$/.test(username)){msg.textContent='Username must be 3–24 letters, numbers or underscores.';return}
  btn.disabled=true;msg.textContent='Saving your profile…';
  try{
   const {data,error}=await db.from('profiles').update({display_name:name,username}).eq('id',user.id).select().single();
   if(error)throw error;
   const updated=await db.auth.updateUser({data:{display_name:name,username,faceapp_profile_setup_complete:true}});
   if(updated.error)throw updated.error;
   profile=data;user=updated.data.user||user;profileSetupRequired=false;render();
  }catch(err){msg.textContent=err.message||'Could not save your profile. Try another username.';btn.disabled=false}
 };
}
function authScreen(){
 $('#app').innerHTML=`<div class="authwrap"><form class="authcard" id="auth"><div class="brand">FACE<span>APP</span></div><h1 id="authtitle">Sign in</h1><p class="muted small" id="authhint">Sign in to continue.</p><div id="namefield" class="hidden"><label class="auth-label" for="display_name">Full name</label><input class="field" id="display_name" name="display_name" placeholder="Enter your full name"><label class="auth-label" for="username">Username</label><input class="field" id="username" name="username" placeholder="Choose a username" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}"></div><div class="profile-actions"><button class="secondary" type="button" id="emailMode">Email</button><button class="secondary" type="button" id="phoneMode">Phone number</button></div><div id="emailFields"><label class="auth-label" for="email">Email address</label><input class="field" id="email" name="email" type="email" placeholder="Enter your email address" autocomplete="email"><label class="auth-label" for="password">Password</label><div class="password-field"><input class="field" id="password" name="password" type="password" placeholder="Enter your password" autocomplete="current-password" minlength="8"><button class="password-toggle" type="button" id="togglePassword" aria-controls="password" aria-pressed="false">Show</button></div></div><div id="phoneFields" class="hidden"><label class="auth-label" for="authPhone">Phone number</label><input class="field" id="authPhone" type="tel" autocomplete="tel" placeholder="+2348012345678"><div id="authOtpArea" class="hidden"><label class="auth-label" for="authOtp">SMS verification code</label><input class="field" id="authOtp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Enter the code"></div></div><button class="primary" id="authsubmit">Sign in</button><button class="switch auth-forgot" type="button" id="forgotPassword">Forgot password?</button><button class="switch auth-forgot hidden" type="button" id="phoneTrouble">Trouble signing in?</button><button class="secondary" type="button" id="googleSignIn">Continue with Google</button><button class="switch" type="button" id="toggleauth">Create a new account</button><p class="muted small">You’ll stay signed in on this device. Log out when using a shared device.</p><p class="muted small" id="authmsg"></p></form></div>`;
 $('#auth').onsubmit=authSubmit;$('#googleSignIn').onclick=googleSignIn;$('#forgotPassword').onclick=sendPasswordReset;$('#phoneTrouble').onclick=requestPhoneSignInCode;
 $('#togglePassword').onclick=()=>{const input=$('#password'),btn=$('#togglePassword'),visible=input.type==='password';input.type=visible?'text':'password';btn.textContent=visible?'Hide':'Show';btn.setAttribute('aria-pressed',String(visible));};
 $('#emailMode').onclick=()=>setAuthMode('email');$('#phoneMode').onclick=()=>setAuthMode('phone');
 $('#toggleauth').onclick=()=>{let on=$('#namefield').classList.toggle('hidden')===false;$('#authtitle').textContent=on?'Create your account':'Sign in';$('#authhint').textContent=on?'Join FACEAPP.':'Sign in to continue.';$('#authsubmit').textContent=on?'Create account':'Sign in';$('#toggleauth').textContent=on?'I already have an account':'Create a new account';$('#forgotPassword').classList.toggle('hidden',on||authMode!=='email');$('#phoneTrouble').classList.toggle('hidden',on||authMode!=='phone')};
}
let authMode='email',authOtpSent=false;
function setAuthMode(mode){authMode=mode;authOtpSent=false;$('#emailFields').classList.toggle('hidden',mode!=='email');$('#phoneFields').classList.toggle('hidden',mode!=='phone');$('#authOtpArea').classList.add('hidden');$('#authmsg').textContent='';$('#emailMode').classList.toggle('primary',mode==='email');$('#phoneMode').classList.toggle('primary',mode==='phone');$('#forgotPassword').classList.toggle('hidden',mode!=='email'||!$('#namefield').classList.contains('hidden'));$('#phoneTrouble').classList.toggle('hidden',mode!=='phone'||!$('#namefield').classList.contains('hidden'));$('#authsubmit').textContent=mode==='phone'?(authOtpSent?'Verify code':'Send SMS code'):($('#namefield').classList.contains('hidden')?'Sign in':'Create account');}
async function requestPhoneSignInCode(){
 const phone=String($('#authPhone')?.value||'').trim(),msg=$('#authmsg'),btn=$('#phoneTrouble');
 if(!/^\+[1-9]\d{7,14}$/.test(phone)){msg.textContent='Enter the phone number linked to your account in international format, e.g. +2348012345678.';$('#authPhone')?.focus();return}
 btn.disabled=true;msg.textContent='Sending a fresh SMS verification code…';
 try{
  const {error}=await db.auth.signInWithOtp({phone,options:{shouldCreateUser:false}});
  if(error)throw error;
  authOtpSent=true;$('#authOtpArea').classList.remove('hidden');$('#authOtp')?.focus();$('#authsubmit').textContent='Verify code';
  msg.textContent='If that number is registered, a fresh verification code has been sent. Enter it above to sign in.';
 }catch(error){msg.textContent=error.message||'Could not send a verification code. Check the number and try again.'}
 finally{btn.disabled=false}
}
async function phoneAuthSubmit(){
 const phone=String($('#authPhone').value||'').trim(),msg=$('#authmsg'),signup=!$('#namefield').classList.contains('hidden');
 if(!/^\+[1-9]\d{7,14}$/.test(phone)){msg.textContent='Enter your phone number in international format, e.g. +2348012345678.';return}
 const btn=$('#authsubmit');btn.disabled=true;
 try{
  if(!authOtpSent){
   const data={};if(signup){const name=$('#display_name').value.trim(),username=$('#username').value.trim().replace(/^@/,'').toLowerCase();if(!name){msg.textContent='Enter your full name.';return}if(!/^[a-z0-9_]{3,24}$/.test(username)){msg.textContent='Choose a username with 3–24 letters, numbers or underscores.';return}data.display_name=name;data.username=username}
   const {error}=await db.auth.signInWithOtp({phone,options:{shouldCreateUser:signup,data}});
   if(error)throw error;authOtpSent=true;$('#authOtpArea').classList.remove('hidden');btn.textContent='Verify code';msg.textContent='SMS code sent. Enter the code you received.';
  }else{
   const token=String($('#authOtp').value||'').trim();if(!token){msg.textContent='Enter the SMS verification code.';return}
   const {error}=await db.auth.verifyOtp({phone,token,type:'sms'});if(error)throw error;msg.textContent='Phone verified. Signing you in…';
  }
 }catch(error){msg.textContent=error.message||'Phone sign-in failed.'}
 finally{btn.disabled=false}
}

async function sendPasswordReset(){
 const email=String($('#email')?.value||'').trim(),msg=$('#authmsg'),btn=$('#forgotPassword');
 if(!email){msg.textContent='Enter your email address first.';$('#email')?.focus();return}
 btn.disabled=true;msg.textContent='Sending password reset link…';
 try{
  const redirectTo=window.location.origin+window.location.pathname;
  const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo});
  if(error)throw error;
  msg.textContent='If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.';
 }catch(error){msg.textContent=error.message||'Could not send the reset link. Try again.'}
 finally{btn.disabled=false}
}
function passwordRecoveryScreen(){
 $('#app').innerHTML=`<div class="authwrap"><form class="authcard" id="recoveryForm"><div class="brand">FACE<span>APP</span></div><h1>Set a new password</h1><p class="muted small">Choose a new password for your FaceApp account.</p><label class="auth-label" for="newPassword">New password</label><input class="field" id="newPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="Enter new password"><label class="auth-label" for="confirmPassword">Confirm password</label><input class="field" id="confirmPassword" type="password" autocomplete="new-password" minlength="8" required placeholder="Confirm new password"><button class="primary" id="saveNewPassword" type="submit">Update password</button><p class="muted small" id="recoveryMsg" role="status"></p></form></div>`;
 $('#recoveryForm').onsubmit=async e=>{
  e.preventDefault();const password=$('#newPassword').value,confirm=$('#confirmPassword').value,msg=$('#recoveryMsg'),btn=$('#saveNewPassword');
  if(password.length<8){msg.textContent='Use at least 8 characters.';return}
  if(password!==confirm){msg.textContent='The passwords do not match.';return}
  btn.disabled=true;msg.textContent='Updating password…';
  try{const {error}=await db.auth.updateUser({password});if(error)throw error;msg.textContent='Password updated. Opening FaceApp…';await db.auth.getSession().then(({data})=>applyAuthSession(data?.session||null,'PASSWORD_UPDATED'))}
  catch(error){msg.textContent=error.message||'Could not update your password.';btn.disabled=false}
 };
}
async function googleSignIn(){const msg=$('#authmsg'),btn=$('#googleSignIn');btn.disabled=true;msg.textContent='Opening Google sign-in…';try{const {error}=await db.auth.signInWithOAuth({provider:'google',options:{redirectTo:window.location.origin+window.location.pathname}});if(error)throw error;}catch(error){msg.textContent=error.message||'Google sign-in could not start.';btn.disabled=false;}}

async function authSubmit(e){e.preventDefault();if(authMode==='phone'){await phoneAuthSubmit();return}const f=new FormData(e.currentTarget),signup=!$('#namefield').classList.contains('hidden'),msg=$('#authmsg'),btn=$('#authsubmit');btn.disabled=true;msg.textContent='Please wait…';try{const username=String(f.get('username')||'').trim().replace(/^@/,'').toLowerCase();if(signup&&!/^[a-z0-9_]{3,24}$/.test(username)){msg.textContent='Choose a username with 3–24 letters, numbers or underscores.';btn.disabled=false;return}let r=signup?await db.auth.signUp({email:String(f.get('email')).trim(),password:String(f.get('password')) ,options:{data:{display_name:String(f.get('display_name')||'').trim(),username},emailRedirectTo:window.location.origin+window.location.pathname}}):await db.auth.signInWithPassword({email:String(f.get('email')).trim(),password:String(f.get('password'))});msg.textContent=r.error?r.error.message:(signup?(r.data.session?'Account ready.':'Account created. Check your email to confirm your address.'):'Signed in.')}catch(x){msg.textContent=x.message||'Unable to continue.'}finally{btn.disabled=false}}
async function loadProfile(){
 const meta=user.user_metadata||{},googleName=String(meta.full_name||meta.name||meta.display_name||'').trim();
 const base=(user.email?.split('@')[0]||'member').toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,18)||'member';
 const suggested=(googleName||base).toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,20)||'member';
 const username=String(meta.username||suggested+'_'+user.id.slice(0,4)).trim().toLowerCase();
 let {data,error}=await db.from('profiles').select('*').eq('id',user.id).maybeSingle();
 if(error)throw error;
 if(!data){
  const result=await db.from('profiles').insert({id:user.id,username,display_name:googleName||meta.display_name||'New member'}).select().single();
  if(result.error)throw result.error;data=result.data;
 }else if(!data.username){
  const result=await db.from('profiles').update({username}).eq('id',user.id).select().single();
  if(result.error)throw result.error;data=result.data||data;
 }
 profile=data;
 profileSetupRequired=user.app_metadata?.provider==='google'&&meta.faceapp_profile_setup_complete!==true;
}
async function loadSection(){
 document.querySelector('.layout')?.classList.remove('dm-fullscreen-layout');
 const v=$('#view');if(!v)return;
 const page=section;
 v.innerHTML='<div class="empty" id="faceapp-section-loading" role="status">Loading FACEAPP…</div>';
 // Never leave the app on an endless loading screen if a network request or
 // section renderer stops responding. The retry starts the current section again.
 const loadingWatchdog=setTimeout(()=>{
  const loading=$('#faceapp-section-loading');
  if(!loading||!v.isConnected||section!==page)return;
  loading.innerHTML='<p>FACEAPP is taking longer than expected to load.</p><button type="button" class="primary" id="faceapp-section-retry">Try again</button>';
  $('#faceapp-section-retry')?.addEventListener('click',()=>loadSection());
 },18000);
 try{
  if(page==='Profile')return await openMemberProfile(user.id,true);
  if(page==='Home')return await home(v);
  if(page==='Friends')return await friends(v);
  if(page==='Reels')return await reels(v);
  if(page==='Messages')return await messages(v);
  if(page==='Notifications')return await notifications(v);
  if(page==='Menu')return await menu(v);
  if(page==='Stories')return await stories(v);
  if(page==='Music')return await music(v);
  if(page==='Market Center')return await market(v);
  if(page==='Saved posts')return await savedPosts(v);
  if(page==='Settings')return await settings(v);
  if(page==='Communities')return await communities(v);
  if(page==='Groups')return await groupsPage(v);
  if(page==='Pages')return await pagesPage(v);
  if(page==='Search')return await runSearch();
  if(['Meta AI','Birthdays','Events','Mobile Center','Instagram Lite'].includes(page))return await menuShortcutPlaceholder(v,page);
  v.innerHTML='<section class="panel" style="padding:24px;text-align:center"><h2>Section unavailable</h2><p class="muted">This section is not available right now.</p><button type="button" class="primary" id="reloadFaceAppSection">Reload</button></section>';
 }catch(error){
  console.error('FACEAPP section failed:',page,error);
  if(!v.isConnected)return;
  v.innerHTML='<section class="panel" role="alert" style="max-width:620px;margin:20px auto;padding:24px;text-align:center"><div class="brand" style="font-size:18px;letter-spacing:2px">FACEAPP</div><h2 style="margin:14px 0 8px">We couldn’t load '+esc(page)+'</h2><p class="muted" style="line-height:1.6">Your account is still signed in. Check your connection and try again.</p><p class="hint" style="overflow-wrap:anywhere">'+esc(error?.message||'Temporary loading error')+'</p><button type="button" class="primary" id="reloadFaceAppSection">Try again</button></section>';
  $('#reloadFaceAppSection')?.addEventListener('click',()=>loadSection());
 }finally{
  clearTimeout(loadingWatchdog);
 }
}
function fileInput(id,accept,multiple=false){return `<input class="hidden" type="file" id="${id}" accept="${accept}" ${multiple?'multiple':''}>`}
async function upload(file,kind){if(!file)throw new Error('Choose a file first.');if((kind==='avatar'||kind==='cover')&&(!file.type||!['image/jpeg','image/png','image/webp','image/gif','image/avif'].includes(file.type)))throw new Error('Profile and cover pictures must be photo files (JPG, PNG, WEBP, GIF or AVIF).');if((kind==='avatar'||kind==='cover')&&file.size>15*1024*1024)throw new Error('Profile and cover photos must be 15 MB or smaller.');const ext=(file.name.split('.').pop()||'bin').toLowerCase(),path=`${user.id}/${kind}/${Date.now()}-${crypto.randomUUID()}.${ext}`;const {data,error}=await db.storage.from('faceapp-media').upload(path,file,{upsert:false,contentType:file.type||undefined});if(error)throw error;return db.storage.from('faceapp-media').getPublicUrl(data.path).data.publicUrl}
async function getHomeFeedAuthorIds(){
 try{
  const request=db.from('friend_requests').select('sender_id,receiver_id').eq('status','accepted').or('sender_id.eq.'+user.id+',receiver_id.eq.'+user.id);
  const result=await Promise.race([request,new Promise(resolve=>setTimeout(()=>resolve({data:null,error:new Error('Friends list timed out')}),6000))]);
  if(result.error)throw result.error;
  const friends=(result.data||[]).map(r=>r.sender_id===user.id?r.receiver_id:r.sender_id).filter(Boolean);
  return [...new Set([user.id,...friends])];
 }catch(error){
  console.warn('FACEAPP feed using personal posts while friends list is unavailable:',error?.message||error);
  return [user.id];
 }
}
function filterHomeFeedRows(rows){
 return (rows||[]).filter(p=>p.author_id===user.id||p.audience==='public'||p.audience==='friends');
}
async function home(v){const authorIds=await getHomeFeedAuthorIds();const feedRequests=Promise.all([db.from('posts').select('*,profiles:author_id(display_name,username,avatar_url,is_verified),reactions:post_reactions(user_id),comments:comments(count),poll:post_polls(id,question,poll_options(id,option_text,poll_votes(id,user_id)))').in('author_id',authorIds).order('created_at',{ascending:false}).range(0,24),db.from('stories').select('*,profiles:user_id(display_name,username,avatar_url)').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(40)]);const [postResult,storyResult]=await Promise.race([feedRequests,new Promise(resolve=>setTimeout(()=>resolve([{data:[],error:{message:'Feed is taking too long to respond.'}},{data:[],error:{message:'Stories are taking too long to respond.'}}]),10000))]);const {data:rawPosts,error}=postResult;const posts=filterHomeFeedRows(rawPosts);const activeStories=storyResult.data||[];const homeStoryGroups=[...new Map(activeStories.map(story=>[String(story.user_id),activeStories.filter(item=>String(item.user_id)===String(story.user_id))])).values()];feedOffset=(rawPosts||[]).length;feedHasMore=feedOffset===25;v.innerHTML=`<div class="section-head home-section-head"><div class="home-profile-shortcut-wrap"><button type="button" class="composer-profile home-profile-shortcut" id="homeProfileShortcut" aria-label="Open your profile">${avatar(profile)}<span class="composer-profile-identity"><strong>${esc(profile?.display_name||profile?.username||"Your profile")}</strong><small>@${esc(profile?.username||"member")}</small></span></button></div><div class="home-create-wrap"><button type="button" class="add-media-button home-create-button" id="openPostChoices" aria-label="Create a post" title="Create a post">＋</button></div></div><form class="composer hidden" id="composer"><div class="composehead"><button type="button" class="composer-profile" id="composerProfile" aria-label="Open your profile">${avatar(profile)}<span class="composer-profile-identity"><strong>${esc(profile?.display_name||profile?.username||"Your profile")}</strong><small>@${esc(profile?.username||"member")}</small></span></button><textarea name="body" placeholder="What's on your mind?" rows="1"></textarea></div><div id="pollFields" class="poll-fields hidden"><input class="field" name="poll_question" placeholder="Ask a poll question"><input class="field" name="poll_option1" placeholder="Option 1"><input class="field" name="poll_option2" placeholder="Option 2"></div><input class="post-media-picker" type="file" id="postMedia" accept="image/*,video/*" multiple aria-label="Choose multiple photos or a video"><div id="mediaEditor" class="media-editor hidden"><div class="media-editor-heading"><b>Edit your media</b><button type="button" class="toolbtn" id="removePostMedia">Remove</button></div><div class="media-editor-preview" id="mediaEditorPreview"></div><div class="media-editor-tools hidden" id="photoEditTools"><button type="button" class="secondary" id="rotateMedia">↻ Rotate</button><select class="select" id="mediaFilter" aria-label="Photo filter"><option value="none">Original</option><option value="grayscale(1)">Black &amp; white</option><option value="sepia(.65)">Warm</option><option value="contrast(1.25) saturate(1.15)">Vivid</option><option value="brightness(1.12) contrast(1.08)">Bright</option></select></div><p class="hint" id="mediaEditorHint">Preview your media before posting.</p><button type="button" class="primary" id="usePostMedia">Use media</button></div><div class="composefoot"><div class="compose-tools"></div><button class="primary">Post</button></div><div id="postOptions" class="post-options hidden"><label class="small muted" for="postAudience">Who can see this post?</label><select class="select" id="postAudience" name="audience"><option value="public">Public</option><option value="friends">Friends</option><option value="only_me">Only me</option></select><label class="toolbtn filelabel">♫ Add music (optional)${fileInput('postMusic','audio/*')}</label></div><p class="hint" id="postHint"></p></form><section class="home-stories" aria-label="Stories"><div class="home-stories-heading"><h2>Stories</h2><button type="button" class="toolbtn" id="allStories">See all</button></div><div class="home-story-rail"><button type="button" class="home-story-card create-story-card" id="createHomeStory"><div class="home-story-image create-story-image">${profile?.avatar_url?`<img src="${esc(profile.avatar_url)}" alt="">`:'<span class="home-story-placeholder">＋</span>'}<span class="create-story-plus">＋</span></div><span class="home-story-name">Create story</span></button>${homeStoryGroups.map((group,i)=>{const s=group[0];return `<button type="button" class="home-story-card home-story-stack" data-home-story="${i}" aria-label="View ${group.length} stories by ${esc(s.profiles?.display_name||'Member')}"><div class="home-story-image">${s.media_type==='video'?`<video src="${esc(s.media_url)}" muted playsinline></video>`:`<img src="${esc(s.media_url)}" alt="">`}<span class="home-story-avatar">${avatar(s.profiles)}</span></div><span class="home-story-name">${String(s.user_id)===String(user?.id||'')?'Your story':esc(s.profiles?.display_name||'Member')}</span></button>`}).join('')}</div><input class="hidden" type="file" id="homeStoryMedia" accept="image/*,video/*">${storyResult.error?`<p class="hint">Stories couldn't load: ${esc(storyResult.error.message)}</p>`:''}</section><div id="posts">${error?`<div class="notice">${esc(error.message)}</div>`:(posts||[]).map(postHtml).join('')||'<div class="panel empty">No posts yet.</div>'}</div><div id="feedSentinel" class="hint">${feedHasMore?'Loading more posts…':''}</div>`;let pullStartY=0,pullStartX=0,pullTracking=false,pullRefreshing=false;
 v.addEventListener('touchstart',e=>{if(section!=='Home'||window.scrollY>2||!e.touches?.length)return;pullStartY=e.touches[0].clientY;pullStartX=e.touches[0].clientX;pullTracking=true},{passive:true});
 v.addEventListener('touchmove',e=>{if(!pullTracking||pullRefreshing||!e.touches?.length)return;const dy=e.touches[0].clientY-pullStartY,dx=Math.abs(e.touches[0].clientX-pullStartX);if(dx>65||dy<0)pullTracking=false},{passive:true});
 v.addEventListener('touchend',async e=>{if(!pullTracking)return;pullTracking=false;const dy=(e.changedTouches?.[0]?.clientY||pullStartY)-pullStartY;if(dy<=80||window.scrollY>2)return;pullRefreshing=true;try{await home(v)}catch(err){console.warn('Could not refresh the home feed:',err)}finally{pullRefreshing=false}},{passive:true});
 v.addEventListener('touchcancel',()=>{pullTracking=false},{passive:true});
 $('#homeProfileShortcut').onclick=()=>{profileReturnSection=section;navigateTo('Profile')};const homeStoryPicker=$('#homeStoryMedia');$('#createHomeStory').onclick=()=>{if(!homeStoryPicker)return;nativeFilePickerOpen=true;if(user){try{localStorage.removeItem(BACKGROUND_KEY+user.id)}catch(e){}}try{if(typeof homeStoryPicker.showPicker==='function')homeStoryPicker.showPicker();else homeStoryPicker.click()}catch(pickerError){try{homeStoryPicker.click()}catch(clickError){finishNativeFilePicker();showInlineActionMessage('Could not open your photo gallery. Please try again.')}}};homeStoryPicker?.addEventListener('change',()=>{const media=homeStoryPicker.files?.[0];finishNativeFilePicker();if(media)openStoryEditor(media,'friends',()=>home(v));homeStoryPicker.value=''});$('#allStories').onclick=()=>navigateTo('Stories');v.querySelectorAll('[data-home-story]').forEach(card=>card.onclick=()=>{const selectedGroup=homeStoryGroups[Number(card.dataset.homeStory)]||[];const allStories=homeStoryGroups.flat();const startIndex=selectedGroup.length?allStories.findIndex(story=>story.id===selectedGroup[0].id):0;if(startIndex>=0&&allStories.length)openStoryViewer(allStories,startIndex)});$('#openPostChoices').onclick=()=>{const composer=$('#composer'),input=$('#postMedia');composer.classList.remove('hidden');input.dataset.postKind='media';input.accept='image/*,video/*';nativeFilePickerOpen=true;if(user){try{localStorage.removeItem(BACKGROUND_KEY+user.id)}catch(e){}}try{if(typeof input.showPicker==='function')input.showPicker();else input.click()}catch(pickerError){try{input.click()}catch(clickError){finishNativeFilePicker();$('#postHint').textContent='Could not open your photo gallery. Please try again.'}}};$('#postMedia').addEventListener('change',()=>{const input=$('#postMedia'),composer=$('#composer'),files=[...(input?.files||[])];finishNativeFilePicker();if(composer)composer.classList.remove('hidden');if(files.length){try{if(files.length===1){showMediaEditor(files[0]);mediaEditObjectUrls=[mediaEditObjectUrl]}else{mediaEditObjectUrls.forEach(url=>URL.revokeObjectURL(url));mediaEditObjectUrls=files.map(file=>URL.createObjectURL(file));mediaEditObjectUrl=mediaEditObjectUrls[0];mediaEditRotation=0;$('#mediaEditor').classList.remove('hidden');$('#photoEditTools').classList.add('hidden');$('#mediaEditorPreview').innerHTML=mediaEditObjectUrls.map((url,i)=>'<img src="'+url+'" alt="Selected photo '+(i+1)+'">').join('');$('#mediaEditorHint').textContent=files.length+' photos selected. They will appear together in one post.'}$('#postHint').textContent=files.length+' '+(files.length===1?'item':'photos')+' selected. Add a caption if you like, then tap Post.';requestAnimationFrame(()=>composer?.scrollIntoView({behavior:'smooth',block:'start'}))}catch(previewError){$('#postHint').textContent='The media was selected, but its preview could not be opened: '+(previewError?.message||'Please choose again.');console.error('FACEAPP media preview failed:',previewError)}}else if(input?.dataset.postKind==='media'&&composer){$('#postHint').textContent='No media was selected. Tap + to choose media.'}});$('#postMedia').addEventListener('cancel',finishNativeFilePicker);$('#rotateMedia').onclick=()=>{mediaEditRotation=(mediaEditRotation+90)%360;updateMediaEditorPreview()};$('#mediaFilter').onchange=updateMediaEditorPreview;$('#removePostMedia').onclick=clearPostMedia;$('#usePostMedia').onclick=()=>{$('#mediaEditor').classList.add('hidden');$('#mediaEditorHint').textContent='Media ready to post.'};$('#composer').onsubmit=createPost;bindPostActions(v);if(feedObserver)feedObserver.disconnect();if(feedHasMore&&'IntersectionObserver'in window){feedObserver=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting))loadMorePosts()},{rootMargin:'500px'});feedObserver.observe($('#feedSentinel'))}else if(feedHasMore){$('#feedSentinel').innerHTML='<button class="secondary" id="loadMorePosts">Load more</button>';$('#loadMorePosts').onclick=loadMorePosts}}
async function loadMorePosts(){if(feedLoading||!feedHasMore||section!=='Home')return;feedLoading=true;const sentinel=$('#feedSentinel');if(sentinel)sentinel.textContent='Loading more posts…';let authorIds;try{authorIds=await getHomeFeedAuthorIds()}catch(err){feedLoading=false;if(sentinel)sentinel.textContent=err.message;return}const {data,error}=await db.from('posts').select('*,profiles:author_id(display_name,username,avatar_url,is_verified),comments:comments(count),poll:post_polls(id,question,poll_options(id,option_text,poll_votes(id,user_id)))').in('author_id',authorIds).order('created_at',{ascending:false}).range(feedOffset,feedOffset+24);feedLoading=false;if(error){if(sentinel)sentinel.textContent=error.message;return}const rawRows=data||[],rows=filterHomeFeedRows(rawRows);feedOffset+=rawRows.length;feedHasMore=rawRows.length===25;const list=$('#posts');if(list&&rows.length){list.insertAdjacentHTML('beforeend',rows.map(postHtml).join(''));bindPostActions(list)}if(!feedHasMore){if(sentinel)sentinel.remove();if(feedObserver)feedObserver.disconnect()}else if(sentinel&&feedObserver)feedObserver.observe(sentinel)}
function uniqueReactionUserCount(rows){return new Set((rows||[]).map(row=>String(row.user_id||'')).filter(Boolean)).size}
function postHtml(p){const hasMedia=!!(p.media_urls?.length||p.media_url);const viewerId=String(user?.id||"").trim().toLowerCase(),ownerCandidates=[p.author_id,p.user_id,p.profiles?.id,p.profiles?.user_id].map(x=>String(x||"").trim().toLowerCase()).filter(Boolean),isOwnPost=!!viewerId&&ownerCandidates.includes(viewerId);return `<article class="post ${hasMedia?"post--media":"post--text-only"}" data-post="${p.id}" data-post-author="${p.author_id||p.user_id||""}" data-own-post="${isOwnPost?"true":"false"}"><div class="posthead">${avatar(p.profiles)}<div><div class="postname">${esc(p.profiles?.display_name||'FaceApp member')} ${verifiedBadge(p.profiles)}</div><div class="posttime">@${esc(p.profiles?.username||'member')} · ${new Date(p.created_at).toLocaleString()}</div></div></div>${p.body?`<div class="postbody">${esc(p.body)}</div>`:''}${(p.media_urls?.length||p.media_url)?(p.media_type==='video'?`<div class="post-video-launch" data-open-reel="${p.id}" role="button" tabindex="0" aria-label="Open this video in Reels"><video class="postmedia post-video-preview" src="${esc(p.media_urls?.[0]||p.media_url)}" playsinline muted preload="metadata"></video></div>`:(p.media_urls?.length>1?`<div class="post-media-gallery" aria-label="${p.media_urls.length} photos">${p.media_urls.map((url,i)=>`<img class="postmedia" src="${esc(url)}" alt="Post photo ${i+1}" loading="lazy">`).join('')}</div>`:`<img class="postmedia" src="${esc(p.media_urls?.[0]||p.media_url)}" alt="Post media">`)):''}${p.music_url?`<audio controls src="${esc(p.music_url)}" style="width:100%;margin-top:8px"></audio>`:''}${p.poll?`<div class="poll-card"><b>${esc(p.poll.question)}</b>${(p.poll.poll_options||[]).map(o=>`<button class="poll-option" data-vote="${o.id}" data-poll="${p.poll.id}">${esc(o.option_text)} <small>${(o.poll_votes||[]).length} votes</small></button>`).join('')}<small class="muted">${(p.poll.poll_options||[]).reduce((n,o)=>n+(o.poll_votes||[]).length,0)} total votes</small></div>`:''}<div class="faceapp-post-actions"><div class="faceapp-action-rail"><button type="button" class="faceapp-action-like" data-like="${p.id}" data-like-count="${uniqueReactionUserCount(p.reactions)}" aria-pressed="${(p.reactions||[]).some(r=>r.user_id===user.id)}" aria-label="Like post"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><small>${uniqueReactionUserCount(p.reactions)}</small></button><button type="button" data-comment="${p.id}" aria-label="Comment on post"><svg class="fa-comment-dots" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 5.82 2 10.55c0 2.16.94 4.13 2.5 5.57L3.2 22l6.02-3.12c.9.22 1.83.33 2.78.33 5.52 0 10-3.82 10-8.55S17.52 2 12 2Z"/><circle cx="7.5" cy="10.8" r="1.15"/><circle cx="12" cy="10.8" r="1.15"/><circle cx="16.5" cy="10.8" r="1.15"/></svg><small>${p.comments?.[0]?.count||0}</small></button><button type="button" data-save="${p.id}" aria-label="Save post" aria-pressed="false" title="Save post"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2.5h12a1.5 1.5 0 0 1 1.5 1.5V22L12 17.2 4.5 22V4A1.5 1.5 0 0 1 6 2.5Z"/></svg></button><button type="button" data-share="${p.id}" aria-label="Share post"><svg class="fa-share-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 9V4l8 8-8 8v-5C8.5 15 4.5 16.5 2 21c1-7 5-12 12-12Z"/></svg></button><details class="post-more-menu"><summary aria-label="More post options" title="More options">⋯</summary><div class="post-more-dropdown">${isOwnPost?`<button type="button" data-edit="${p.id}">✎ Edit post</button><button type="button" class="post-delete-option" data-delete="${p.id}">⌫ Delete post</button>`:`<button type="button" data-repost="${p.id}">↻ Repost</button>`}</div></details></div></div><p class="post-feedback hint" id="post-feedback-${p.id}" aria-live="polite"></p><div class="comments-area hidden" id="comments-${p.id}"></div></article>`}
function bindDoubleTapLike(root=document){
 const surfaces=root.querySelectorAll('.postmedia,.reel-video');
 surfaces.forEach(el=>{
  if(el.dataset.doubleTapLikeBound==='1')return;
  el.dataset.doubleTapLikeBound='1';
  const isReel=el.matches('.reel-video');
  let lastTap=0,lastX=0,lastY=0,singleTapTimer=null,lastTouchAt=0;
  const trigger=()=>{
   if(singleTapTimer){clearTimeout(singleTapTimer);singleTapTimer=null}
   const card=el.closest('[data-post],[data-reel]');const id=card?.dataset.post||card?.dataset.reel;if(!id)return;
   const likeButton=card.querySelector('[data-like="'+id+'"]');if(likeButton?.getAttribute('aria-pressed')!=='true')like(id);
   const heart=document.createElement('span');heart.className='faceapp-double-like-heart';heart.textContent='♥';card.appendChild(heart);setTimeout(()=>heart.remove(),850);
  };
  const singleTap=()=>{if(isReel){const video=el;video.paused?video.play().catch(()=>{}):video.pause()}};
  el.addEventListener('touchend',e=>{
   if(e.target.closest('button,a,input,textarea'))return;
   const t=e.changedTouches?.[0];if(!t)return;
   lastTouchAt=Date.now();const now=lastTouchAt,dx=Math.abs(t.clientX-lastX),dy=Math.abs(t.clientY-lastY);
   if(now-lastTap<360&&dx<44&&dy<44){e.preventDefault();lastTap=0;trigger()}
   else{lastTap=now;lastX=t.clientX;lastY=t.clientY;if(singleTapTimer)clearTimeout(singleTapTimer);singleTapTimer=setTimeout(()=>{singleTapTimer=null;singleTap()},370)}
  },{passive:false});
  el.addEventListener('click',e=>{
   if(e.target.closest('button,a,input,textarea')||Date.now()-lastTouchAt<550)return;
   if(singleTapTimer){clearTimeout(singleTapTimer);singleTapTimer=null;trigger()}
   else singleTapTimer=setTimeout(()=>{singleTapTimer=null;singleTap()},280);
  });
 });
}
function ensureOwnPostDeleteButton(card){
 const menu=card.querySelector('.post-more-dropdown');
 if(!menu)return;
 // Owner menus must never offer repost; viewer menus must never offer edit/delete.
 menu.querySelector('[data-repost]')?.remove();
 if(menu.querySelector('[data-delete]'))return;
 const button=document.createElement('button');
 button.type='button';
 button.className='post-delete-option';
 button.dataset.delete=card.dataset.post;
 button.textContent='Delete post';
 menu.appendChild(button);
}
async function refreshOwnPostDeleteActions(root=document){
 if(!user?.id)return;
 const cards=[...root.querySelectorAll('article.post[data-post]')];
 if(!cards.length)return;
 // Render immediately for posts already identified as the signed-in user's own.
 cards.filter(card=>card.dataset.ownPost==='true').forEach(ensureOwnPostDeleteButton);
 const candidates=cards.filter(card=>card.dataset.ownPost!=='true');
 const ids=[...new Set(candidates.map(card=>card.dataset.post).filter(Boolean))];
 if(!ids.length)return;
 const {data:ownedRows,error}=await db.from('posts').select('id').eq('author_id',user.id).in('id',ids);
 if(error){console.warn('Could not verify additional owner Delete actions:',error.message);return}
 const ownedIds=new Set((ownedRows||[]).map(row=>String(row.id)));
 candidates.forEach(card=>{
  if(!ownedIds.has(String(card.dataset.post)))return;
  card.dataset.ownPost='true';
  ensureOwnPostDeleteButton(card);
 });
}
async function refreshSavedPostButtons(root=document){
 if(!user?.id)return;
 const buttons=[...root.querySelectorAll('[data-save]')];
 const ids=[...new Set(buttons.map(button=>button.dataset.save).filter(Boolean))];
 if(!ids.length)return;
 const {data,error}=await db.from('saved_posts').select('post_id').eq('user_id',user.id).in('post_id',ids);
 if(error){console.warn('Could not refresh saved-post indicators:',error.message);return}
 const savedIds=new Set((data||[]).map(row=>String(row.post_id)));
 buttons.forEach(button=>{
  const saved=savedIds.has(String(button.dataset.save));
  button.setAttribute('aria-pressed',String(saved));
  button.setAttribute('aria-label',saved?'Remove saved post':'Save post');
  button.title=saved?'Saved':'Save post';
  button.classList.toggle('is-saved',saved);
 });
}
function bindPostActions(root=document){
 refreshOwnPostDeleteActions(root);
 refreshSavedPostButtons(root);
 root.querySelectorAll('[data-open-reel]').forEach(el=>{const open=()=>openReelsAt(el.dataset.openReel);el.onclick=open;el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open()}}});
 bindDoubleTapLike(root);
 root.querySelectorAll('[data-like]').forEach(b=>b.onclick=()=>like(b.dataset.like));
 root.querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>{const details=b.closest('details');if(details)details.open=false;deletePost(b.dataset.delete)});
 root.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>editPost(b.dataset.edit));
 root.querySelectorAll('[data-comment]').forEach(b=>b.onclick=()=>openComments(b.dataset.comment,b.closest('article')));
 root.querySelectorAll('[data-share]').forEach(b=>b.onclick=()=>sharePost(b.dataset.share));
 root.querySelectorAll('[data-repost]').forEach(b=>b.onclick=()=>repost(b.dataset.repost));
 root.querySelectorAll('[data-save]').forEach(b=>b.onclick=()=>toggleSaved(b.dataset.save,b));
 root.querySelectorAll('[data-creator-profile]').forEach(b=>b.onclick=()=>openMemberProfile(b.dataset.creatorProfile,false,'Reels'));
 root.querySelectorAll('[data-vote]').forEach(b=>b.onclick=()=>votePoll(b.dataset.poll,b.dataset.vote));
}
async function votePoll(pollId,optionId){const {error}=await db.from('poll_votes').insert({poll_id:pollId,option_id:optionId,user_id:user.id});if(error)showInlineActionMessage(error.message);else loadSection()}
async function editPost(id){const postEl=document.querySelector('[data-post="'+id+'"] .postbody');const next=await faceappDialog({title:'Edit post',message:'Update the text of your post.',kind:'prompt',defaultValue:postEl?.textContent||'',placeholder:'Write your post…',confirmLabel:'Save'});if(next===null)return;const {error}=await db.from('posts').update({body:next.trim(),updated_at:new Date().toISOString()}).eq('id',id).eq('author_id',user.id);if(error)showInlineActionMessage(error.message);else loadSection()}
async function openComments(id,container){
 if(!id)return;
 document.querySelector('.face-comments-overlay')?.remove();
 const source=container||document.querySelector('[data-post="'+CSS.escape(String(id))+'"],[data-reel="'+CSS.escape(String(id))+'"]');
 const overlay=document.createElement('div');
 overlay.className='face-comments-overlay';
 overlay.setAttribute('role','presentation');
 overlay.innerHTML='<section class="face-comments-sheet" role="dialog" aria-modal="true" aria-label="Comments"><div class="face-comments-grabber" aria-hidden="true"></div><div class="comments-area" data-post-id="'+esc(id)+'" data-post-owner="'+esc(source?.dataset.postAuthor||'')+'"></div></section>';
 document.body.appendChild(overlay);
 const area=overlay.querySelector('.comments-area');
 const close=()=>{overlay.remove();document.body.classList.remove('face-comments-open');if(source?.matches('.reel-view')){const video=source.querySelector('video');if(video&&source.dataset.commentsWasPlaying==='true')video.play().catch(()=>{});delete source.dataset.commentsWasPlaying}};
 overlay.__faceappCloseComments=close;
 overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
 overlay.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close()}});
 const video=source?.matches('.reel-view')?source.querySelector('video'):null;
 if(video){source.dataset.commentsWasPlaying=String(!video.paused);video.pause()}
 document.body.classList.add('face-comments-open');
 await renderCommentsArea(area,id);
 overlay.querySelector('.comment-close')?.focus({preventScroll:true});
}
function commentCardHtml(c,postOwner){
 const reactions=c.comment_reactions||[],mine=reactions.some(r=>String(r.user_id)===String(user.id)),reactionCount=uniqueReactionUserCount(reactions),replies=c.reply_count||0;
 const canDelete=String(c.author_id)===String(user?.id)||String(postOwner)===String(user?.id);
 const canEdit=String(c.author_id)===String(user?.id);
 return '<article class="face-comment" data-comment-id="'+c.id+'">'+avatar(c.profiles)+'<div class="face-comment-main"><div class="face-comment-bubble"><b>'+esc(c.profiles?.display_name||'FACEAPP member')+' '+verifiedBadge(c.profiles)+'</b><p>'+esc(c.body)+'</p></div><div class="face-comment-tools"><time>'+new Date(c.created_at).toLocaleString()+'</time><button type="button" data-comment-like="'+c.id+'" aria-pressed="'+mine+'">'+(mine?'Liked':'Like')+(reactionCount?' · '+reactionCount:'')+'</button><button type="button" data-comment-reply="'+c.id+'">Reply</button>'+(canEdit?'<button type="button" data-edit-comment="'+c.id+'">Edit</button>':'')+(canDelete?'<button type="button" class="face-comment-delete" data-delete-comment="'+c.id+'" aria-label="Delete comment" title="Delete comment">Delete</button>':'')+'</div>'+(replies?'<button type="button" class="comment-view-replies" data-view-replies="'+c.id+'">⌄ View '+replies+' '+(replies===1?'reply':'replies')+'</button>':'')+'</div></article>';
}
async function renderCommentsArea(area,postId,threadId=''){
 area.dataset.threadId=threadId||'';
 const postOwner=area.dataset.postOwner||area.closest('[data-post]')?.dataset.postAuthor||area.closest('[data-reel]')?.dataset.postAuthor||'';
 area.innerHTML='<div class="face-comments-head">'+(threadId?'<button type="button" class="comment-thread-back">‹ All comments</button><b>Replies</b>':'<b>Comments</b><label> <select class="comment-sort" aria-label="Sort comments"><option value="newest">Newest</option><option value="oldest">Oldest</option></select></label>')+'<button type="button" class="comment-close" aria-label="Close comments">×</button></div><div class="face-comments-list"><p class="muted small">Loading comments…</p></div><form class="comment-form face-comment-composer"><input class="field" name="body" maxlength="2000" placeholder="'+(threadId?'Write a reply…':'Write a comment…')+'" required><button class="primary" type="submit">Send</button></form>';
 const list=area.querySelector('.face-comments-list');
 const form=area.querySelector('.face-comment-composer');
 form.onsubmit=async e=>{
  e.preventDefault();
  const input=form.querySelector('input'),body=input.value.trim(),send=form.querySelector('button');
  if(!body||send.disabled)return;
  const parentId=threadId||(area.dataset.replyTo||null);
  send.disabled=true;send.textContent='Sending…';
  const payload={post_id:postId,author_id:user.id,body};if(parentId)payload.parent_id=parentId;
  try{
   const {error:insertError}=await db.from('comments').insert(payload);
   if(insertError)throw insertError;
   area.dataset.replyTo='';
   const nextThread=parentId?(threadId||parentId):'';
   await renderCommentsArea(area,postId,nextThread);
   const {count,error:countError}=await db.from('comments').select('id',{count:'exact',head:true}).eq('post_id',postId);
   if(!countError)updateCommentCount(postId,count||0);
  }catch(error){
   showInlineActionMessage('Could not send comment: '+(error?.message||'Please try again.'));
   send.disabled=false;send.textContent='Send';
  }
 };
 const close=area.querySelector('.comment-close');close.onclick=()=>{const overlay=area.closest('.face-comments-overlay');if(overlay?.__faceappCloseComments){overlay.__faceappCloseComments();return}if(overlay){overlay.remove();document.body.classList.remove('face-comments-open')}else area.classList.add('hidden')};
 const back=area.querySelector('.comment-thread-back');if(back)back.onclick=()=>renderCommentsArea(area,postId,'');
 const {data,error}=await db.from('comments').select('id,post_id,parent_id,body,author_id,created_at,profiles:author_id(id,display_name,username,avatar_url,is_verified),comment_reactions(user_id,reaction)').eq('post_id',postId).order('created_at',{ascending:area.querySelector('.comment-sort')?.value==='oldest'});
 if(error){list.innerHTML='<p class="hint error-text">'+esc(error.message)+'</p>';return}
 const all=data||[];
 if(threadId){
  const parent=all.find(c=>c.id===threadId);
  if(!parent){list.innerHTML='<p class="muted">This comment is no longer available.</p>';return}
  const replies=all.filter(c=>c.parent_id===threadId);
  list.innerHTML=commentCardHtml(parent,postOwner)+'<div class="face-comment-replies">'+(replies.map(c=>commentCardHtml(c,postOwner)).join('')||'<p class="muted small">No replies yet. Start the conversation.</p>')+'</div>';
 }else{
  const roots=all.filter(c=>!c.parent_id);
  const counts=new Map();all.filter(c=>c.parent_id).forEach(c=>counts.set(c.parent_id,(counts.get(c.parent_id)||0)+1));
  roots.forEach(c=>c.reply_count=counts.get(c.id)||0);
  const sort=area.querySelector('.comment-sort');
  if(sort)sort.onchange=()=>renderCommentsArea(area,postId,'');
  list.innerHTML=roots.map(c=>commentCardHtml(c,postOwner)).join('')||'<p class="muted small">No comments yet. Be the first to comment.</p>';
 }
 list.querySelectorAll('[data-view-replies]').forEach(b=>b.onclick=()=>renderCommentsArea(area,postId,b.dataset.viewReplies));
 list.querySelectorAll('[data-comment-reply]').forEach(b=>b.onclick=()=>{const input=area.querySelector('.face-comment-composer input');if(!input)return;area.dataset.replyTo=b.dataset.commentReply;input.placeholder='Write a reply…';input.focus()});
 list.querySelectorAll('[data-comment-like]').forEach(b=>b.onclick=async()=>{
  const commentId=b.dataset.commentLike; b.disabled=true;
  const {data:existingRows,error:readError}=await db.from('comment_reactions').select('id').eq('comment_id',commentId).eq('user_id',user.id);
  if(readError){showInlineActionMessage(readError.message);b.disabled=false;return}
  const result=existingRows?.length?await db.from('comment_reactions').delete().eq('comment_id',commentId).eq('user_id',user.id):await db.from('comment_reactions').insert({comment_id:commentId,user_id:user.id,reaction:'like'});
  if(result.error)showInlineActionMessage(result.error.message);else await renderCommentsArea(area,postId,threadId);
 });
 list.querySelectorAll('[data-delete-comment]').forEach(b=>b.onclick=()=>deleteComment(b.dataset.deleteComment,postId,area));
 list.querySelectorAll('[data-edit-comment]').forEach(b=>b.onclick=()=>editComment(b.dataset.editComment,postId,area));
}
async function editComment(commentId,postId,commentsArea){
 const card=commentsArea?.querySelector('[data-comment-id="'+CSS.escape(String(commentId))+'"]');
 const current=card?.querySelector('.face-comment-bubble>p')?.textContent||'';
 const next=await faceappDialog({title:'Edit comment',message:'Update your comment.',kind:'prompt',defaultValue:current,placeholder:'Write a comment…',confirmLabel:'Save'});
 if(next===null)return;
 const body=String(next).trim();
 if(!body){showInlineActionMessage('A comment cannot be empty.');return}
 const {data,error}=await db.from('comments').update({body}).eq('id',commentId).eq('author_id',user.id).select('id').maybeSingle();
 if(error){showInlineActionMessage('Could not edit comment: '+error.message);return}
 if(!data){showInlineActionMessage('This comment could not be edited. It may have been removed or you may no longer have permission.');return}
 await renderCommentsArea(commentsArea,postId,commentsArea.dataset.threadId||'');
}
async function deleteComment(commentId,postId,commentsArea){
 if(!await faceappDialog({title:'Delete comment?',message:'This will delete the comment and its replies.',confirmLabel:'Delete',danger:true}))return;
 const {error}=await db.from('comments').delete().eq('id',commentId);
 if(error){showInlineActionMessage('Could not delete comment: '+error.message);return}
 const area=commentsArea||document.querySelector('[data-post="'+postId+'"] .comments-area')||document.querySelector('[data-reel="'+postId+'"] .comments-area');
 if(area){const thread=area.dataset.threadId||'';await renderCommentsArea(area,postId,thread)}
 const {count,error:countError}=await db.from('comments').select('id',{count:'exact',head:true}).eq('post_id',postId);
 if(!countError)updateCommentCount(postId,count||0);
}
function updateCommentCount(id,count){document.querySelectorAll('[data-comment]').forEach(b=>{if(b.dataset.comment!==id)return;const small=b.querySelector('small');if(small){small.textContent=b.closest('.reel-side-actions')?'Comment '+count:String(count)}else b.innerHTML='Comment <small>'+count+'</small>'})}
function postFeedback(id,message,isError=false){const el=$('#post-feedback-'+id);if(el){el.textContent=message;el.classList.toggle('error-text',isError)}}
async function withPostButton(button,work){if(button?.disabled)return;const original=button?.innerHTML;if(button){button.disabled=true;button.textContent='Please wait…'}try{await work()}finally{if(button){button.disabled=false;if(button.textContent==='Please wait…')button.innerHTML=original}}}
async function repost(id){const button=document.querySelector('[data-repost="'+id+'"]');return withPostButton(button,async()=>{const {error}=await db.from('post_reposts').upsert({post_id:id,user_id:user.id},{onConflict:'user_id,post_id',ignoreDuplicates:true});if(error){postFeedback(id,'Repost failed: '+error.message,true);return}if(button)button.textContent='Reposted';postFeedback(id,'Post reposted successfully.')})}
async function sharePost(id){
 const url=location.origin+location.pathname+location.search+'#post-'+encodeURIComponent(id);
 const layer=document.createElement('div');layer.className='faceapp-share-overlay';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Share post');
 layer.innerHTML='<section class="faceapp-share-dialog"><header><div><h2>Share post</h2><p>Send this post to people on FACEAPP</p></div><button type="button" class="faceapp-share-close" aria-label="Close">×</button></header><input class="field faceapp-share-search" type="search" placeholder="Search users by name or username…" autocomplete="off"><div class="faceapp-share-section-title">Your mutual friends</div><div class="faceapp-share-people" id="faceappSharePeople"><p class="muted small">Loading friends…</p></div><div class="faceapp-share-selection" id="faceappShareSelection">Select one or more people</div><button type="button" class="primary faceapp-share-send" id="faceappShareSend" disabled>Send post</button><p class="hint faceapp-share-hint" id="faceappShareHint"></p></section>';
 document.body.appendChild(layer);
 const close=()=>layer.remove();layer.querySelector('.faceapp-share-close').onclick=close;layer.addEventListener('click',e=>{if(e.target===layer)close()});
 const list=layer.querySelector('#faceappSharePeople'),search=layer.querySelector('.faceapp-share-search'),send=layer.querySelector('#faceappShareSend'),selection=layer.querySelector('#faceappShareSelection'),hint=layer.querySelector('#faceappShareHint'),chosen=new Map();
 let friendPeople=[],searchPeople=[];
 const renderPeople=()=>{
  const q=search.value.trim().toLowerCase();
  const people=q?searchPeople.filter(p=>(p.display_name||'').toLowerCase().includes(q)||(p.username||'').toLowerCase().includes(q)):friendPeople;
  list.innerHTML=people.map(p=>'<button type="button" class="faceapp-share-person '+(chosen.has(p.id)?'selected':'')+'" data-share-person="'+p.id+'">'+avatar(p)+'<span><b>'+esc(p.display_name||'FACEAPP member')+' '+verifiedBadge(p)+'</b><small>@'+esc(p.username||'member')+'</small></span><i>'+(chosen.has(p.id)?'✓':'+')+'</i></button>').join('')||'<p class="muted small">'+(q?'No users found.':'No mutual friends yet. Search for any FACEAPP user above.')+'</p>';
  list.querySelectorAll('[data-share-person]').forEach(b=>b.onclick=()=>{const p=[...friendPeople,...searchPeople].find(x=>x.id===b.dataset.sharePerson);if(!p)return;if(chosen.has(p.id))chosen.delete(p.id);else chosen.set(p.id,p);selection.textContent=chosen.size?chosen.size+' recipient'+(chosen.size===1?'':'s')+' selected':'Select one or more people';send.disabled=!chosen.size;renderPeople()});
 };
 try{
  const {data:relations,error}=await db.from('friend_requests').select('sender_id,receiver_id').eq('status','accepted').or('sender_id.eq.'+user.id+',receiver_id.eq.'+user.id);
  if(error)throw error;
  const ids=[...new Set((relations||[]).map(r=>r.sender_id===user.id?r.receiver_id:r.sender_id).filter(Boolean))];
  if(ids.length){const {data,error:peopleError}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').in('id',ids).order('display_name');if(peopleError)throw peopleError;friendPeople=data||[]}
  renderPeople();
 }catch(error){list.innerHTML='<p class="hint error-text">Could not load mutual friends: '+esc(error.message)+'</p>'}
 let searchTimer=null;
 search.oninput=()=>{
  clearTimeout(searchTimer);const q=search.value.trim();
  if(!q){searchPeople=[];renderPeople();return}
  searchTimer=setTimeout(async()=>{const safe=q.replace(/[,%()]/g,' ').trim();const {data,error}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').neq('id',user.id).or('display_name.ilike.%'+safe+'%,username.ilike.%'+safe+'%').limit(30);if(error){hint.textContent='Search failed: '+error.message;return}searchPeople=data||[];renderPeople()},250);
 };
 send.onclick=async()=>{
  if(!chosen.size)return;send.disabled=true;send.textContent='Sending…';hint.textContent='Sending post to selected people…';
  const {data:sharedPost,error:postError}=await db.from('posts').select('id,author_id,body,media_url,media_type,created_at,profiles:author_id(display_name,username,avatar_url,is_verified)').eq('id',id).maybeSingle();
  if(postError||!sharedPost){hint.textContent='Could not load this post to share: '+(postError?.message||'Post not found.');send.disabled=false;send.textContent='Send post';return}
  const shareSnapshot={id:sharedPost.id,is_reel:sharedPost.media_type==='video',author_id:sharedPost.author_id,author_name:sharedPost.profiles?.display_name||sharedPost.profiles?.username||'FACEAPP member',author_username:sharedPost.profiles?.username||'member',author_avatar:sharedPost.profiles?.avatar_url||'',author_verified:!!sharedPost.profiles?.is_verified,body:sharedPost.body||'',media_url:sharedPost.media_url||'',media_type:sharedPost.media_type||'',created_at:sharedPost.created_at};
  const content='FACEAPP_POST_SHARE::'+encodeURIComponent(JSON.stringify(shareSnapshot));
  let sent=0,failures=[];
  for(const person of chosen.values()){try{const conversationId=await openDirectConversation(person.id);const {error}=await db.from('messages').insert({conversation_id:conversationId,sender_id:user.id,body:content});if(error)throw error;sent++}catch(error){failures.push((person.display_name||person.username||'User')+': '+error.message)}}
  if(sent){postFeedback(id,'Post sent to '+sent+' '+(sent===1?'person.':'people.'));hint.textContent=failures.length?'Sent to '+sent+'. Some could not be sent: '+failures.join('; '):'Sent successfully to '+sent+' '+(sent===1?'person.':'people.');if(!failures.length)setTimeout(close,800)}
  else hint.textContent='Could not send: '+failures.join('; ');
  send.disabled=!chosen.size;send.textContent='Send post';
 };
}

async function toggleSaved(id,button){return withPostButton(button,async()=>{const {data,error:readError}=await db.from('saved_posts').select('post_id').eq('user_id',user.id).eq('post_id',id).maybeSingle();if(readError){postFeedback(id,'Could not check saved posts: '+readError.message,true);return}if(data){const {error}=await db.from('saved_posts').delete().eq('user_id',user.id).eq('post_id',id);if(error){postFeedback(id,'Could not remove saved post: '+error.message,true);return}if(button){button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Save post');button.title='Save post';button.classList.remove('is-saved')}postFeedback(id,'Removed from Saved posts.')}else{const {error}=await db.from('saved_posts').upsert({user_id:user.id,post_id:id},{onConflict:'user_id,post_id',ignoreDuplicates:true});if(error){postFeedback(id,'Could not save post: '+error.message,true);return}if(button){button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Remove saved post');button.title='Saved';button.classList.add('is-saved')}postFeedback(id,'Post saved. Find it under Menu → Saved posts.')}})}

let mediaEditRotation=0,mediaEditObjectUrl=null,mediaEditObjectUrls=[];function updateMediaEditorPreview(){const media=$('#postMedia')?.files?.[0],preview=$('#mediaEditorPreview');if(!media||!preview)return;const filter=$('#mediaFilter')?.value||'none';if(media.type.startsWith('image/')){preview.innerHTML='<img id="editableMediaPreview" alt="Media preview">';const img=$('#editableMediaPreview');img.src=mediaEditObjectUrl;img.style.transform='rotate('+mediaEditRotation+'deg)';img.style.filter=filter}else{preview.innerHTML='<video id="editableMediaPreview" playsinline muted></video>';const video=$('#editableMediaPreview');video.src=mediaEditObjectUrl}}function showMediaEditor(media){if(!media)return;mediaEditRotation=0;if(mediaEditObjectUrl)URL.revokeObjectURL(mediaEditObjectUrl);mediaEditObjectUrl=URL.createObjectURL(media);$('#mediaEditor').classList.remove('hidden');$('#photoEditTools').classList.toggle('hidden',!media.type.startsWith('image/'));$('#mediaEditorHint').textContent=media.type.startsWith('image/')?'Rotate or apply a filter, then use the edited photo.':'Preview your video before sharing it as a post or reel.';updateMediaEditorPreview()}function clearPostMedia(){const input=$('#postMedia');input.value='';input.dataset.postKind='';$('#mediaEditor').classList.add('hidden');mediaEditObjectUrls.forEach(url=>URL.revokeObjectURL(url));mediaEditObjectUrls=[];mediaEditObjectUrl=null;mediaEditRotation=0}async function getEditedPostMedia(file){if(!file||!file.type.startsWith('image/')||(mediaEditRotation===0&&($('#mediaFilter')?.value||'none')==='none'))return file;const img=new Image();img.src=mediaEditObjectUrl||URL.createObjectURL(file);await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject});const swap=Math.abs(mediaEditRotation)%180===90,canvas=document.createElement('canvas');canvas.width=swap?img.naturalHeight:img.naturalWidth;canvas.height=swap?img.naturalWidth:img.naturalHeight;const ctx=canvas.getContext('2d');ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(mediaEditRotation*Math.PI/180);ctx.filter=$('#mediaFilter')?.value||'none';ctx.drawImage(img,-img.naturalWidth/2,-img.naturalHeight/2);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92));if(!blob)throw new Error('Could not process this photo.');return new File([blob],file.name.replace(/\\.[^.]+$/,'')+'-edited.jpg',{type:'image/jpeg'})}async function createPost(e){e.preventDefault();const form=e.currentTarget;let f=new FormData(form),body=String(f.get('body')||'').trim(),mediaFiles=[...($('#postMedia')?.files||[])],music=$('#postMusic').files[0],question=String(f.get('poll_question')||'').trim(),options=[String(f.get('poll_option1')||'').trim(),String(f.get('poll_option2')||'').trim()].filter(Boolean),hint=$('#postHint');hint.textContent='Preparing your post…';try{if(!body&&!mediaFiles.length&&!question)throw new Error('Write something or tap + to add media or a poll.');if(question&&options.length<2)throw new Error('A poll needs at least two answer options.');if(mediaFiles.some(file=>file.type.startsWith('video/'))&&mediaFiles.length>1)throw new Error('Choose one video per post, or select multiple photos.');let media_url=null,media_urls=[],media_type=null,music_url=null;if(mediaFiles.length){hint.textContent='Uploading '+mediaFiles.length+' '+(mediaFiles.length===1?'item':'photos')+'…';for(let i=0;i<mediaFiles.length;i++){const file=mediaFiles[i],prepared=mediaFiles.length===1?await getEditedPostMedia(file):file;media_urls.push(await upload(prepared,'posts'))}media_url=media_urls[0];media_type=mediaFiles[0].type.startsWith('video/')?'video':'image'}if(music)music_url=await upload(music,'music');const postBody=body||question;const {data:post,error}=await db.from('posts').insert({author_id:user.id,body:postBody,audience:f.get('audience')||'public',media_url,media_urls,media_type,music_url}).select('id').single();if(error)throw error;if(question){const {data:poll,error:pollError}=await db.from('post_polls').insert({post_id:post.id,question}).select('id').single();if(pollError)throw pollError;const {error:optionError}=await db.from('poll_options').insert(options.map(option_text=>({poll_id:poll.id,option_text})));if(optionError)throw optionError}form.reset();clearPostMedia();hint.textContent='Posted successfully.';await loadSection()}catch(x){hint.textContent=x?.message||'Your post could not be published. Please try again.';console.error('FACEAPP createPost failed:',x)}}
async function like(id){const buttons=[...document.querySelectorAll('[data-like]')].filter(b=>b.dataset.like===id);if(buttons.some(b=>b.dataset.busy==='1'))return;buttons.forEach(b=>{b.dataset.busy='1';b.disabled=true});try{const {data:existingRows,error:readError}=await db.from('post_reactions').select('id').eq('post_id',id).eq('user_id',user.id);if(readError)throw readError;if(existingRows?.length){const {error}=await db.from('post_reactions').delete().eq('post_id',id).eq('user_id',user.id);if(error)throw error;buttons.forEach(b=>{const count=Math.max(0,Number(b.dataset.likeCount||0)-1);b.dataset.likeCount=String(count);b.innerHTML=b.closest('.reel-side-actions,.faceapp-action-rail')?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><small>'+count+'</small>':'♡ Like · '+count;b.setAttribute('aria-pressed','false')})}else{const {error}=await db.from('post_reactions').insert({post_id:id,user_id:user.id,reaction:'like'});if(error)throw error;buttons.forEach(b=>{const count=Number(b.dataset.likeCount||0)+1;b.dataset.likeCount=String(count);b.innerHTML=b.closest('.reel-side-actions,.faceapp-action-rail')?'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><small>'+count+'</small>':'♥ Liked · '+count;b.setAttribute('aria-pressed','true')})}}catch(error){const post=document.querySelector('[data-post="'+id+'"],[data-reel="'+id+'"]');const feedback=post?.querySelector('.post-feedback,.reel-feedback');if(feedback)feedback.textContent='Like could not be saved: '+error.message;else showInlineActionMessage('Like could not be saved: '+error.message)}finally{buttons.forEach(b=>{delete b.dataset.busy;b.disabled=false})}}async function deletePost(id){if(!id||!user?.id)return;const card=document.querySelector('article.post[data-post="'+CSS.escape(String(id))+'"]');const isMarkedOwner=card?.dataset.ownPost==='true';const {data:owned,error:checkError}=await db.from('posts').select('id').eq('id',id).eq('author_id',user.id).maybeSingle();if(checkError){showInlineActionMessage('Could not verify post ownership: '+checkError.message);return}if(!owned){if(isMarkedOwner)showInlineActionMessage('Your account could not be confirmed as the owner of this post. Refresh and try again.');else showInlineActionMessage('You can only delete posts you published.');return}if(!await faceappDialog({title:'Delete your post?',message:'This post and its Reel will be permanently deleted.',confirmLabel:'Delete',danger:true}))return;const {error}=await db.from('posts').delete().eq('id',id).eq('author_id',user.id);if(error){showInlineActionMessage('Could not delete post: '+error.message);return}reelRows=reelRows.filter(p=>String(p.id)!==String(id));loadSection()}
async function friends(v){
 const {data:requests,error:requestError}=await db.from('friend_requests').select('id,sender_id,receiver_id,status').or('sender_id.eq.'+user.id+',receiver_id.eq.'+user.id);
 if(requestError){v.innerHTML='<h1>Friends</h1><div class="notice">'+esc(requestError.message)+'</div>';return}
 const rows=requests||[];
 const relatedIds=[...new Set(rows.flatMap(x=>[x.sender_id,x.receiver_id]).filter(id=>id&&id!==user.id))];
 let people=[];
 if(relatedIds.length){
  const {data,error}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').in('id',relatedIds);
  if(error){v.innerHTML='<h1>Friends</h1><div class="notice">'+esc(error.message)+'</div>';return}
  people=data||[];
 }
 const byId=new Map(people.map(p=>[p.id,p]));
 const incoming=rows.filter(x=>x.receiver_id===user.id&&x.status==='pending');
 const outgoing=rows.filter(x=>x.sender_id===user.id&&x.status==='pending');
 const accepted=rows.filter(x=>x.status==='accepted');
 const friendIds=[...new Set(accepted.map(x=>x.sender_id===user.id?x.receiver_id:x.sender_id).filter(id=>id!==user.id))];
 const friendsList=friendIds.map(id=>byId.get(id)).filter(Boolean);
 v.innerHTML=`<div class="section-head"><h1>Friends</h1></div>
 <div class="panel"><h3>Find people</h3><p class="muted small">People won't be listed here automatically. Search by name or username when you want to find someone.</p><button type="button" class="primary" id="openPeopleSearch">Search people</button></div>
 <div class="panel"><h3>Friend requests <span class="muted small">(${incoming.length})</span></h3>
 ${incoming.map(x=>{const p=byId.get(x.sender_id);return p?`<div class="person">${avatar(p)}<div class="grow"><b>${esc(p.display_name||'Member')} ${verifiedBadge(p)}</b><div class="muted small">@${esc(p.username||'member')}</div>${activeStatusMarkup(p)}</div><button class="primary" data-accept="${x.id}">Accept</button><button class="secondary" data-decline="${x.id}">Decline</button></div>`:''}).join('')||'<div class="muted small">No incoming requests.</div>'}</div>
 <div class="panel"><h3>Sent requests <span class="muted small">(${outgoing.length})</span></h3>
 ${outgoing.map(x=>{const p=byId.get(x.receiver_id);return p?`<div class="person">${avatar(p)}<div class="grow"><b>${esc(p.display_name||'Member')} ${verifiedBadge(p)}</b><div class="muted small">@${esc(p.username||'member')}</div>${activeStatusMarkup(p)}</div><span class="muted small">Pending</span><button class="secondary" data-cancel-request="${x.id}">Cancel</button></div>`:''}).join('')||'<div class="muted small">No sent requests.</div>'}</div>
 <div class="panel"><h3>Your friends <span class="muted small">(${friendsList.length})</span></h3>
 ${friendsList.map(p=>`<div class="person">${avatar(p)}<div class="grow"><b>${esc(p.display_name||'Member')} ${verifiedBadge(p)}</b><div class="muted small">@${esc(p.username||'member')}</div>${activeStatusMarkup(p)}</div><button class="secondary" data-open-friend="${p.id}">View profile</button><button class="secondary" data-remove-friend="${p.id}">Remove</button></div>`).join('')||'<div class="muted small">You have not added any friends yet.</div>'}</div>`;
 $('#openPeopleSearch').onclick=()=>navigateTo('Search');
 v.querySelectorAll('[data-accept]').forEach(b=>b.onclick=()=>requestUpdate(b.dataset.accept,'accepted',v));
 v.querySelectorAll('[data-decline]').forEach(b=>b.onclick=()=>requestUpdate(b.dataset.decline,'declined',v));
 v.querySelectorAll('[data-cancel-request]').forEach(b=>b.onclick=async()=>{const {error}=await db.from('friend_requests').delete().eq('id',b.dataset.cancelRequest).eq('sender_id',user.id);if(error)showInlineActionMessage(error.message);else friends(v)});
 v.querySelectorAll('[data-remove-friend]').forEach(b=>b.onclick=async()=>{if(!await faceappDialog({title:'Remove friend?',message:'This person will be removed from your friends.',confirmLabel:'Remove',danger:true}))return;const relation=rows.find(x=>x.status==='accepted'&&((x.sender_id===user.id&&x.receiver_id===b.dataset.removeFriend)||(x.receiver_id===user.id&&x.sender_id===b.dataset.removeFriend)));if(!relation)return;const {error}=await db.from('friend_requests').delete().eq('id',relation.id);if(error)showInlineActionMessage(error.message);else friends(v)});
 v.querySelectorAll('[data-open-friend]').forEach(b=>b.onclick=()=>openMemberProfile(b.dataset.openFriend));
}
async function requestUpdate(id,status,v){let {error}=await db.from('friend_requests').update({status}).eq('id',id);if(error)showInlineActionMessage(error.message);else friends(v)}
async function sendFriendRequest(targetId){if(!targetId||targetId===user.id)throw new Error('You cannot add yourself.');const {data:rows,error:lookupError}=await db.from('friend_requests').select('id,sender_id,receiver_id,status,created_at').or('and(sender_id.eq.'+user.id+',receiver_id.eq.'+targetId+'),and(sender_id.eq.'+targetId+',receiver_id.eq.'+user.id+')').order('created_at',{ascending:false}).limit(10);if(lookupError)throw lookupError;const list=rows||[];if(list.some(x=>x.status==='accepted'))throw new Error('You are already friends.');const pending=list.find(x=>x.status==='pending');if(pending)throw new Error(pending.receiver_id===user.id?'This person has already sent you a request. Open their profile to accept it.':'A friend request is already pending.');const previousOutgoing=list.find(x=>x.sender_id===user.id);if(previousOutgoing){const {error}=await db.from('friend_requests').update({status:'pending'}).eq('id',previousOutgoing.id).eq('sender_id',user.id);if(error)throw error;return}const {error}=await db.from('friend_requests').insert({sender_id:user.id,receiver_id:targetId,status:'pending'});if(error)throw error}
async function openMemberProfile(id,isOwn=false,returnPage=null){const v=$('#view');if(!v||!id)return;v.innerHTML='<div class="empty">Loading profile…</div>';const [{data:person,error:profileError},{data:posts,error:postsError}]=await Promise.all([db.from('profiles').select('id,display_name,username,bio,avatar_url,cover_url,is_verified').eq('id',id).maybeSingle(),db.from('posts').select('*,profiles:author_id(display_name,username,avatar_url,is_verified)').eq('author_id',id).order('created_at',{ascending:false}).limit(30)]);if(profileError||!person){v.innerHTML='<div class="notice">This profile could not be loaded.</div><button class="secondary" data-profile-back>Back</button>';v.querySelector('[data-profile-back]').onclick=()=>isOwn?navigateTo(profileReturnSection):returnPage?navigateTo(returnPage):runSearch();return}let relation=null;if(!isOwn){const rel=await db.from('friend_requests').select('id,sender_id,receiver_id,status,created_at').or('and(sender_id.eq.'+user.id+',receiver_id.eq.'+id+'),and(sender_id.eq.'+id+',receiver_id.eq.'+user.id+')').order('created_at',{ascending:false}).limit(5);if(rel.error){console.warn('Could not load friendship status',rel.error.message)}else{const relations=rel.data||[];relation=relations.find(x=>x.status==='accepted')||relations.find(x=>x.status==='pending')||relations[0]||null}}const relationshipAction=isOwn?'<button type="button" class="secondary" id="editOwnProfile">Edit profile</button>':relation?.status==='accepted'?'<span class="friend-status">Friends</span>':relation?.status==='pending'?(relation.sender_id===user.id?'<button type="button" class="secondary" id="cancelProfileFriend">Cancel request</button>':'<button type="button" class="secondary" id="acceptProfileFriend">Accept friend request</button>'):'<button type="button" class="secondary" id="addProfileFriend">Add friend</button>';v.innerHTML=`<div class="section-head"><h1>Profile</h1><button class="secondary" data-profile-back>${isOwn?'Back':'Back to search'}</button></div><div class="profile-card"><div class="profile-cover">${person.cover_url?`<img class="viewable-photo" data-view-photo="${esc(person.cover_url)}" src="${esc(person.cover_url)}" alt="Cover photo">`:''}${isOwn?`<label class="profile-upload cover-upload" for="coverPhotoInput">＋ ${person.cover_url?'Change cover photo':'Add cover photo'}</label>${fileInput('coverPhotoInput','image/*')}`:''}</div><div class="profile-info"><div class="profile-avatar-wrap"><button type="button" class="profile-avatar-button" id="profileAvatarView" aria-label="View profile picture">${avatar(person)}</button>${isOwn?`<label class="profile-upload avatar-upload" for="avatarPhotoInput">＋ ${person.avatar_url?'Change profile picture':'Add profile picture'}</label>${fileInput('avatarPhotoInput','image/*')}`:''}</div><h2>${esc(person.display_name||person.username||'FaceApp member')} ${verifiedBadge(person)}</h2><div class="muted">@${esc(person.username||'member')}</div>${activeStatusMarkup(person)}<p>${esc(person.bio||'')}</p><div class="profile-actions">${relationshipAction}${!isOwn?'<button type="button" class="secondary" id="messageProfileUser">Message</button>':''}</div></div></div><h2>Posts</h2>${postsError?'<div class="notice">Could not load posts.</div>':(posts||[]).map(postHtml).join('')||'<div class="panel empty">No posts yet.</div>'}`;v.querySelector('[data-profile-back]').onclick=()=>isOwn?navigateTo(profileReturnSection):runSearch();if(isOwn)v.querySelector('#editOwnProfile')?.addEventListener('click',()=>navigateTo('Settings'));
 const addBtn=v.querySelector('#addProfileFriend');if(addBtn)addBtn.onclick=async()=>{addBtn.disabled=true;try{await sendFriendRequest(id);await openMemberProfile(id,false)}catch(error){showInlineActionMessage('Could not send friend request: '+error.message);addBtn.disabled=false}};
 const cancelBtn=v.querySelector('#cancelProfileFriend');if(cancelBtn)cancelBtn.onclick=async()=>{cancelBtn.disabled=true;cancelBtn.textContent='Cancelling…';const {error}=await db.from('friend_requests').update({status:'cancelled'}).eq('id',relation.id).eq('sender_id',user.id).eq('status','pending');if(error){showInlineActionMessage('Could not cancel friend request: '+error.message);cancelBtn.disabled=false;cancelBtn.textContent='Cancel request'}else openMemberProfile(id,false)};
 const acceptBtn=v.querySelector('#acceptProfileFriend');if(acceptBtn)acceptBtn.onclick=async()=>{acceptBtn.disabled=true;const {error}=await db.from('friend_requests').update({status:'accepted'}).eq('id',relation.id).eq('receiver_id',user.id);if(error){showInlineActionMessage(error.message);acceptBtn.disabled=false}else openMemberProfile(id,false)};
 const messageBtn=v.querySelector('#messageProfileUser');if(messageBtn)messageBtn.onclick=async()=>{messageBtn.disabled=true;messageBtn.textContent='Opening chat…';try{const conversationId=await openDirectConversation(id);await navigateTo('Messages');await openChat(conversationId)}catch(err){showInlineActionMessage('Could not start a direct message: '+err.message);messageBtn.disabled=false;messageBtn.textContent='Message'}};
 const profileAvatar=v.querySelector('#profileAvatarView');if(profileAvatar&&person.avatar_url)profileAvatar.onclick=()=>showPhotoViewer(person.avatar_url);v.querySelectorAll('[data-view-photo]').forEach(img=>img.onclick=()=>showPhotoViewer(img.dataset.viewPhoto));if(isOwn){for(const [inputId,kind] of [['avatarPhotoInput','avatar'],['coverPhotoInput','cover']]){const input=v.querySelector('#'+inputId);if(input)input.onchange=async()=>{const file=input.files?.[0];if(!file)return;try{const url=await upload(file,kind);const {error}=await db.from('profiles').update({[kind+'_url']:url}).eq('id',user.id);if(error)throw error;profile={...profile,[kind+'_url']:url};openMemberProfile(user.id,true)}catch(err){showInlineActionMessage('Could not update '+kind+' photo: '+err.message)}}}}bindPostActions(v)}
async function runSearch(){let v=$('#view');if(!v)return;let q=$('#peopleSearchInput')?.value.trim()||searchTerm;searchTerm=q;if(!q){v.innerHTML=`<div class="section-head"><h1>Search people</h1></div><form class="panel" id="peopleSearchForm"><input class="field" id="peopleSearchInput" placeholder="Search people by name or username" value="${esc(searchTerm)}" autocomplete="off"><button class="primary" type="submit">Search</button></form>`;$('#peopleSearchForm').onsubmit=e=>{e.preventDefault();searchTerm=$('#peopleSearchInput').value.trim();runSearch()};return}const safe=q.replace(/[,%()]/g,' ').trim();const {data:people,error}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').or(`display_name.ilike.%${safe}%,username.ilike.%${safe}%`).neq('id',user.id).limit(30);v.innerHTML=`<div class="section-head"><h1>Search people</h1><button class="secondary" id="newPeopleSearch">New search</button></div><p class="muted small">Matches for “${esc(q)}”</p><div class="panel">${error?esc(error.message):(people||[]).map(p=>`<button class="person" type="button" data-profile="${p.id}" style="width:100%;border:0;background:transparent;text-align:left;color:inherit;cursor:pointer">${avatar(p)}<div class="grow"><b>${esc(p.display_name||'FaceApp member')} ${verifiedBadge(p)}</b><div class="muted small">@${esc(p.username||'member')}</div></div><span>›</span></button>`).join('')||'<span class="muted small">No people found.</span>'}</div>`;$('#newPeopleSearch').onclick=()=>{searchTerm='';runSearch()};v.querySelectorAll('[data-profile]').forEach(b=>b.onclick=()=>openMemberProfile(b.dataset.profile))}
async function stories(v){
 const {data,error}=await db.from('stories').select('*,profiles:user_id(display_name,username,avatar_url)').gt('expires_at',new Date().toISOString()).order('created_at',{ascending:false}).limit(40);
 const activeStories=data||[];
 const storyIds=activeStories.map(x=>x.id);
 const [storyLikes,storyViews]=storyIds.length?await Promise.all([db.from('story_likes').select('story_id,user_id').in('story_id',storyIds),db.from('story_views').select('story_id,viewer_id').in('story_id',storyIds)]):[{data:[]},{data:[]}];
 const storyLikeCounts={},storyViewCounts={},myStoryLikes=new Set();
 (storyLikes.data||[]).forEach(x=>{storyLikeCounts[x.story_id]=(storyLikeCounts[x.story_id]||0)+1;if(x.user_id===user.id)myStoryLikes.add(x.story_id)});
 (storyViews.data||[]).forEach(x=>storyViewCounts[x.story_id]=(storyViewCounts[x.story_id]||0)+1);
 v.innerHTML=`<div class="section-head"><h1>Stories</h1><button class="secondary" data-nav="Home">Back to Home</button></div>
 <div class="panel story-create-panel"><div class="story-create-heading"><div class="story-create-avatar">${avatar(profile)}</div><div><h3>Create a story</h3><p class="muted small">Choose a photo or video from your gallery. It disappears after 24 hours.</p></div></div>
 <div class="story-file-row"><label class="small muted" for="storyAudience">Who can see your story?</label><select class="select" id="storyAudience"><option value="friends" selected>Friends</option><option value="public">Public</option><option value="only_me">Only me</option></select><button type="button" class="primary" id="addStoryButton">＋ Add story</button>${fileInput('storyMedia','image/*,video/*')}<p class="hint" id="storyHint" aria-live="polite"></p></div></div>
 <h3 class="stories-section-title">Recent stories</h3>
 <div class="story-list" id="storyList">${error?`<div class="notice">${esc(error.message)}</div>`:activeStories.map((s,i)=>`<div class="story-entry"><button type="button" class="story-card story-open" data-story-index="${i}" aria-label="View story by ${esc(s.profiles?.display_name||'Member')}"><div class="story-thumb">${s.media_type==='video'?`<video src="${esc(s.media_url)}" muted playsinline></video>`:`<img src="${esc(s.media_url)}" alt="Story">`}<span class="story-ring">${avatar(s.profiles)}</span></div><div class="story-meta"><b>${esc(s.profiles?.display_name||'Member')}</b><div class="muted">${new Date(s.created_at).toLocaleString()}</div><div class="story-card-stats"><span>♥ ${storyLikeCounts[s.id]||0} likes</span>${s.user_id===user.id?`<span>◉ ${storyViewCounts[s.id]||0} views</span>`:""}</div></div></button>${s.user_id===user.id?`<button type="button" class="story-delete" data-delete-story="${s.id}">Delete story</button>`:''}</div>`).join('')||'<div class="muted small">No active stories yet. Share the first one.</div>'}</div>`;
 bindNav();
 const storyPicker=$('#storyMedia');storyPicker.accept='image/*,video/*';storyPicker.onchange=()=>{const media=storyPicker.files?.[0];if(media)openStoryEditor(media,$('#storyAudience')?.value||'friends',()=>stories(v));storyPicker.value=''};
 $('#addStoryButton').onclick=()=>storyPicker.click();
 v.querySelectorAll('[data-story-index]').forEach(card=>card.onclick=()=>openStoryViewer(activeStories,Number(card.dataset.storyIndex)));
  v.querySelectorAll('[data-delete-story]').forEach(button=>button.onclick=async e=>{e.preventDefault();e.stopPropagation();const id=button.dataset.deleteStory;if(!id||!await faceappDialog({title:'Delete story?',message:'This cannot be undone.',confirmLabel:'Delete',danger:true}))return;button.disabled=true;button.textContent='Deleting…';const {error:deleteError}=await db.from('stories').delete().eq('id',id).eq('user_id',user.id);if(deleteError){button.disabled=false;button.textContent='Delete story';showInlineActionMessage('Could not delete story: '+deleteError.message);return}await stories(v)});

}
function openStoryViewer(items,index){
 let current=index,timer=null,closed=false,showToken=0;
 const layer=document.createElement('div');layer.className='story-viewer';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');document.body.appendChild(layer);
 let storyTapTimer=null,storyTapPending=null;const close=()=>{closed=true;if(timer)clearTimeout(timer);if(storyTapTimer)clearTimeout(storyTapTimer);storyTapPending=null;const media=layer.querySelector('video');if(media)media.pause();const audio=layer.querySelector('audio');if(audio)audio.pause();layer.remove();document.removeEventListener('keydown',keys)};
 const advance=()=>{if(timer)clearTimeout(timer);if(current<items.length-1){current++;show()}else close()};
 const show=async()=>{
  if(timer)clearTimeout(timer);const token=++showToken,s=items[current];if(!s||closed)return;
  const isOwner=s.user_id===user.id,isVideo=s.media_type==='video',name=esc(s.profiles?.display_name||'Member');
  if(!isOwner){const {error:viewError}=await db.from('story_views').upsert({story_id:s.id,viewer_id:user.id},{onConflict:'story_id,viewer_id',ignoreDuplicates:true});if(viewError)console.warn('Story view could not be recorded:',viewError.message)}
  const [likesResult,viewsResult]=await Promise.all([db.from('story_likes').select('user_id').eq('story_id',s.id),isOwner?db.from('story_views').select('viewer_id,viewed_at').eq('story_id',s.id).order('viewed_at',{ascending:false}):Promise.resolve({data:[],error:null})]);
  if(closed||token!==showToken)return;
  const likes=likesResult.data||[],liked=likes.some(x=>x.user_id===user.id),viewRows=(viewsResult.data||[]).filter(row=>row.viewer_id!==s.user_id);
  let viewerNames=[];
  if(isOwner&&viewRows.length){const ids=[...new Set(viewRows.map(row=>row.viewer_id))];const {data:people}=await db.from('profiles').select('id,display_name,username,avatar_url').in('id',ids);const byId=new Map((people||[]).map(person=>[person.id,person]));viewerNames=viewRows.map(row=>({row,person:byId.get(row.viewer_id)})).filter(x=>x.person)}
  if(closed||token!==showToken)return;
  const media=isVideo?'<video class="story-viewer-media" src="'+esc(s.media_url)+'" autoplay playsinline></video>':'<img class="story-viewer-media" src="'+esc(s.media_url)+'" alt="Story by '+name+'">';
  layer.innerHTML='<div class="story-progress" aria-label="Story progress">'+items.map((item,i)=>'<span class="story-progress-segment"><i class="'+(i<current?'is-complete':i===current?'is-current':'')+'"></i></span>').join('')+'</div><div class="story-viewer-top"><div class="story-viewer-user">'+(s.profiles?.avatar_url?'<img src="'+esc(s.profiles.avatar_url)+'" alt="">':'')+(isOwner?'':'<b>'+name+'</b>')+'<small>'+new Date(s.created_at).toLocaleString()+'</small></div><button type="button" class="story-viewer-close" aria-label="Close story">×</button></div><div class="story-viewer-stage">'+media+'<button type="button" class="story-tap-zone story-tap-prev" aria-label="Previous story"></button><button type="button" class="story-tap-zone story-tap-next" aria-label="Next story"></button></div>'+(s.music_url?'<audio class="story-viewer-audio" src="'+esc(s.music_url)+'" autoplay></audio>':'')+'<div class="story-viewer-actions"><button type="button" class="story-like-button '+(liked?'is-liked':'')+'" id="storyLikeButton" aria-pressed="'+liked+'">♥ <span>'+likes.length+'</span></button>'+(isOwner?'<button type="button" class="story-viewers-button" id="storyViewersButton">◉ '+viewRows.length+' views</button>':'<span class="story-viewer-like-note">♥ '+likes.length+' likes</span>')+'</div><button type="button" class="story-viewer-prev" aria-label="Previous story">‹</button><button type="button" class="story-viewer-next" aria-label="Next story">›</button><div class="story-viewer-count"></div><div class="story-viewers-panel hidden" id="storyViewersPanel"><div class="story-viewers-panel-head"><b>Story viewers</b><button type="button" id="closeStoryViewers" aria-label="Close viewers">×</button></div>'+(viewerNames.map(({person,row})=>'<div class="story-viewer-person">'+(person.avatar_url?'<img src="'+esc(person.avatar_url)+'" alt="">':'')+'<span><b>'+esc(person.display_name||person.username||'Member')+'</b><small>'+new Date(row.viewed_at).toLocaleString()+'</small></span></div>').join('')||'<p class="muted small">No views yet.</p>')+'</div>';
  layer.querySelector('.story-viewer-close').onclick=close;const goPrevious=()=>{if(current>0){if(timer)clearTimeout(timer);current--;show()}};layer.querySelector('.story-viewer-prev').onclick=goPrevious;layer.querySelector('.story-viewer-next').onclick=advance;
  let currentLiked=liked,currentLikeCount=likes.length;
  const persistStoryLike=async nextLiked=>{
   if(nextLiked===currentLiked)return true;
   likeButton.disabled=true;
   const result=nextLiked?await db.from('story_likes').insert({story_id:s.id,user_id:user.id}):await db.from('story_likes').delete().eq('story_id',s.id).eq('user_id',user.id);
   if(result.error){likeButton.disabled=false;showInlineActionMessage('Could not update story like: '+result.error.message);return false}
   currentLiked=nextLiked;currentLikeCount=Math.max(0,currentLikeCount+(nextLiked?1:-1));
   likeButton.classList.toggle('is-liked',currentLiked);likeButton.setAttribute('aria-pressed',String(currentLiked));likeButton.innerHTML='♥ <span>'+currentLikeCount+'</span>';likeButton.disabled=false;
   const note=layer.querySelector('.story-viewer-like-note');if(note)note.textContent='♥ '+currentLikeCount+' likes';
   return true;
  };
  const showDoubleTapHeart=()=>{
   const stage=layer.querySelector('.story-viewer-stage');if(!stage)return;
   const heart=document.createElement('span');heart.className='story-reaction-float';heart.textContent='♥';heart.style.color='#ff315b';heart.style.left='calc(50% - 28px)';heart.style.bottom='24%';stage.appendChild(heart);setTimeout(()=>heart.remove(),700);
  };
  const handleStoryTap=(event)=>{
   event.preventDefault();event.stopPropagation();
   const now=Date.now(),x=event.clientX||0,y=event.clientY||0;
   if(storyTapPending&&now-storyTapPending.started<300&&Math.abs(x-storyTapPending.x)<60&&Math.abs(y-storyTapPending.y)<60){
    clearTimeout(storyTapTimer);storyTapTimer=null;storyTapPending=null;persistStoryLike(true);showDoubleTapHeart();return;
   }
   if(storyTapTimer)clearTimeout(storyTapTimer);
   const stage=layer.querySelector('.story-viewer-stage'),bounds=stage.getBoundingClientRect(),direction=x<bounds.left+bounds.width/2?'prev':'next';
   storyTapPending={started:now,x,y};
   storyTapTimer=setTimeout(()=>{storyTapTimer=null;storyTapPending=null;if(direction==='next')advance();else goPrevious()},320);
  };
  layer.querySelector('.story-viewer-stage').onclick=handleStoryTap;
  if(!isOwner){
   const reply=document.createElement('form');reply.className='story-reply-form';reply.innerHTML='<input class="field" name="reply" maxlength="2000" placeholder="Send message…" autocomplete="off"><div class="story-emoji-rail" aria-label="Quick story reactions">'+['❤️','👍','😂','😮','😢','🙏','🔥','🥰','👏','😍','🎉','💯'].map(emoji=>'<button type="button" class="story-emoji-button" data-story-emoji="'+emoji+'" aria-label="React '+emoji+'">'+emoji+'</button>').join('')+'</div><button type="submit" aria-label="Send story reply">➤</button>';
   layer.appendChild(reply);
   const sendStoryReply=async body=>{body=String(body||'').trim();if(!body)return;const send=reply.querySelector('[type=submit]');send.disabled=true;try{const conversationId=await openDirectConversation(s.user_id);const storyOwnerName=s.profiles?.display_name||s.profiles?.username||'their';const messageBody='FACEAPP_STORY_REPLY::'+(s.media_type==='video'?'video':'image')+'::'+s.media_url+'::'+s.user_id+'::'+encodeURIComponent(storyOwnerName)+'\n'+body;const {error:sendError}=await db.from('messages').insert({conversation_id:conversationId,sender_id:user.id,body:messageBody});if(sendError)throw sendError;close();await openChat(conversationId)}catch(error){send.disabled=false;showInlineActionMessage('Could not send story reply: '+error.message)}};reply.onsubmit=async event=>{event.preventDefault();await sendStoryReply(reply.querySelector('input').value)};reply.querySelectorAll('[data-story-emoji]').forEach(button=>button.onclick=()=>{if(button.dataset.animating==='true')return;button.dataset.animating='true';const stage=layer.querySelector('.story-viewer-stage');const burst=document.createElement('span');burst.className='story-reaction-float';burst.textContent=button.dataset.storyEmoji;const buttonRect=button.getBoundingClientRect(),stageRect=stage.getBoundingClientRect();burst.style.left=Math.max(8,Math.min(stageRect.width-58,buttonRect.left+buttonRect.width/2-stageRect.left-24))+'px';stage.appendChild(burst);button.classList.add('is-reacting');setTimeout(()=>{burst.remove();button.classList.remove('is-reacting');button.dataset.animating='false';sendStoryReply(button.dataset.storyEmoji)},620)});
  }
  const likeButton=layer.querySelector('#storyLikeButton');likeButton.onclick=()=>persistStoryLike(!currentLiked);
  const viewersButton=layer.querySelector('#storyViewersButton');if(viewersButton)viewersButton.onclick=()=>layer.querySelector('#storyViewersPanel').classList.toggle('hidden');
  const closeViewers=layer.querySelector('#closeStoryViewers');if(closeViewers)closeViewers.onclick=()=>layer.querySelector('#storyViewersPanel').classList.add('hidden');
  const video=layer.querySelector('video');if(video){video.onended=advance;video.onerror=advance}else{timer=setTimeout(advance,5000)}
 };
 const keys=e=>{if(e.key==='Escape')close();if(e.key==='ArrowRight')advance();if(e.key==='ArrowLeft'&&current>0){if(timer)clearTimeout(timer);current--;show()}};
 document.addEventListener('keydown',keys);layer.addEventListener('click',e=>{if(e.target===layer)close()});show();
}
function showPhotoViewer(url){const layer=document.createElement('div');layer.className='photo-viewer';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.innerHTML='<button type="button" class="photo-viewer-close" aria-label="Close photo">×</button><img src="'+esc(url)+'" alt="Full-size photo">';document.body.appendChild(layer);const close=()=>layer.remove();layer.addEventListener('click',e=>{if(e.target===layer||e.target.closest('.photo-viewer-close'))close()});const onKey=e=>{if(e.key==='Escape'){close();document.removeEventListener('keydown',onKey)}};document.addEventListener('keydown',onKey)}
async function menu(v){
 const [{data:badgeRequest},{data:verificationAdmin}] = await Promise.all([db.from('verification_requests').select('status,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(1).maybeSingle(),db.from('verification_admins').select('user_id').eq('user_id',user.id).maybeSingle()]);
 const emailConfirmed=!!user?.email_confirmed_at, phoneConfirmed=!!user?.phone_confirmed_at;
 const shortcuts=[['Stories','memories','Stories'],['Saved posts','saved','Saved posts']];
 const menuIcon=(name)=>({
  messages:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5h16v12H9l-5 3v-15Z"/><path d="m5 7 7 6 7-6"/></svg>',
  friends:'<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20Z"/><path d="M16 5.5a3 3 0 0 1 0 5.8M17 14a5 5 0 0 1 3.5 4.8V20h-4"/></svg>',
  reels:'<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m10 8 6 4-6 4Z"/><path d="m7 4 4 5m3-5 4 5"/></svg>',
  saved:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h12v16l-6-4-6 4Z"/></svg>',
  memories:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.7L4 8.5"/><path d="M4 4.5v4h4M12 7v5l3 2"/></svg>',
  birthdays:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16v7H4zM3 21h18"/><path d="M6 12V9a2 2 0 0 1 4 0v3m4 0V9a2 2 0 0 1 4 0v3M12 3v2m-7 1 1.5 1.5M19 6l-1.5 1.5"/></svg>'
 }[name]||'');

 const menuRows=[
  ['Settings','Settings','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="m19 15 2 1-2 4-2-1-2 1-1 2h-4l-1-2-2-1-2 1-2-4 2-1v-2l-2-1 2-4 2 1 2-1 1-2h4l1 2 2 1 2-1 2 4-2 1z"/></svg>'],
  ['Find friends','Friends','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><path d="M3.5 20v-1.5a5.5 5.5 0 0 1 11 0V20ZM17 8h5m-2.5-2.5v5"/></svg>'],
  ['Saved posts','Saved','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4.5h12v16l-6-4-6 4Z"/></svg>'],
  ['Communities','Communities','<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20v-1.5a6 6 0 0 1 12 0V20Zm13-6a5 5 0 0 1 5 5v1"/></svg>'],
  ...(verificationAdmin?[['Verification Admin Center','VerificationAdmin','<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 19 6v5c0 5-3 8-7 10-4-2-7-5-7-10V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>']]:[])
 ];
 v.innerHTML='<div class="face-menu-head"><button type="button" class="face-menu-back" data-nav="Home" aria-label="Back"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><h1>Menu</h1></div>'+
 '<nav class="face-menu-list" aria-label="Menu items">'+menuRows.map(([label,page,svg])=>'<button type="button" class="face-menu-row" data-nav="'+page+'"><span class="face-menu-row-icon">'+svg+'</span><span>'+label+'</span><span class="face-menu-chevron">›</span></button>').join('')+
 '<button type="button" class="face-menu-row" id="accountOpen"><span class="face-menu-row-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M4 21a8 8 0 0 1 16 0"/></svg></span><span>Account Center</span><span class="face-menu-chevron">›</span></button></nav>'+
 '<div class="menu-logout-wrap"><button class="secondary menu-logout" id="logout" type="button">Log out</button></div>';
 v.insertAdjacentHTML('beforeend', `<div id="accountPanel" class="panel hidden"><h3>Account Center</h3><label class="small muted">Display name</label><input class="field" id="displayname" value="${esc(profile?.display_name)}"><label class="small muted">Username</label><input class="field" id="username" value="${esc(profile?.username||'')}"><label class="small muted">Bio</label><textarea class="field" id="bio">${esc(profile?.bio||'')}</textarea><label class="small muted">Profile visibility</label><select class="field" id="visibility"><option value="public" ${profile?.visibility==='public'?'selected':''}>Public</option><option value="friends" ${profile?.visibility==='friends'?'selected':''}>Friends</option><option value="private" ${profile?.visibility==='private'?'selected':''}>Private</option></select><button class="primary" id="saveprofile">Save changes</button><p class="hint" id="savehint"></p><div class="verification-block"><h3>Verification</h3><div class="verify-row"><span>Email address</span><strong class="${emailConfirmed?'status-ok':'status-pending'}">${emailConfirmed?'Verified':'Not verified'}</strong></div><div class="muted small">${esc(user?.email||'No email address')}</div>${emailConfirmed?'':'<button class="secondary" id="resendEmail">Resend confirmation email</button>'}<p class="hint" id="emailVerifyHint"></p><div class="divider-line"></div><div class="verify-row"><span>Phone number</span><strong class="${phoneConfirmed?'status-ok':'status-pending'}">${phoneConfirmed?'Verified':'Not verified'}</strong></div><form id="phoneVerifyForm"><label class="small muted" for="verifyPhone">Phone number (include country code, e.g. +234...)</label><input class="field" id="verifyPhone" type="tel" autocomplete="tel" placeholder="+2348012345678" value="${esc(user?.phone||'')}"><button class="secondary" id="sendPhoneCode" type="submit">${phoneConfirmed?'Change phone number':'Send OTP code'}</button></form><div id="phoneCodeArea" class="hidden"><label class="small muted" for="phoneOtp">Enter the SMS code</label><input class="field" id="phoneOtp" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="Verification code"><button class="primary" id="verifyPhoneCode" type="button">Verify phone</button></div><p class="hint" id="phoneVerifyHint">Phone verification requires an SMS provider to be enabled in Supabase Auth settings.</p><div class="divider-line"></div><div class="verify-row"><span>FaceApp profile badge</span><strong class="${profile?.is_verified?'status-ok':'status-pending'}">${profile?.is_verified?'Verified':'Not verified'}</strong></div><p class="muted small">Profile badges are granted by FaceApp administrators after review. Confirming email or phone does not automatically grant this badge.</p><p class="hint" id="badgeRequestStatus">Request a badge for your authentic identity. Requests are reviewed by administrators.</p><form id="badgeRequestForm"><input class="field" name="full_name" placeholder="Full legal name" required><textarea class="field" name="reason" placeholder="Why should your profile be verified?" required></textarea><button class="primary">Request verification</button></form></div></div>`);
 bindNav();
 $('#accountOpen').onclick=()=>$('#accountPanel').classList.toggle('hidden');
 const adminMenuRow=v.querySelector('[data-nav="VerificationAdmin"]');if(adminMenuRow){adminMenuRow.removeAttribute('data-nav');adminMenuRow.onclick=async()=>{const panel=$('#accountPanel');panel.classList.remove('hidden');panel.scrollIntoView({behavior:'smooth',block:'start'});if(window.openFaceAppVerificationAdmin)await window.openFaceAppVerificationAdmin(panel);panel.querySelector('.verification-admin')?.scrollIntoView({behavior:'smooth',block:'start'});};}
 $('#saveprofile').onclick=saveProfile;$('#logout').onclick=async()=>{const b=$('#logout');b.disabled=true;b.textContent='Logging out…';const {error}=await db.auth.signOut();if(error){b.disabled=false;b.textContent='Log out';showInlineActionMessage(error.message)}};
 $('#resendEmail')?.addEventListener('click',resendVerificationEmail);$('#phoneVerifyForm').onsubmit=sendPhoneVerificationCode;$('#verifyPhoneCode').onclick=verifyPhoneCode;
 const badgeForm=$('#badgeRequestForm'),badgeStatus=$('#badgeRequestStatus');if(profile?.is_verified){badgeStatus.textContent='Your profile is verified.';badgeForm.remove()}else if(badgeRequest?.status==='pending'){badgeStatus.textContent='Your verification request is awaiting review.';badgeForm.remove()}else if(badgeRequest?.status==='rejected'){badgeStatus.textContent='Your previous request was not approved. You may apply again.'}badgeForm?.addEventListener('submit',async e=>{e.preventDefault();const f=new FormData(e.currentTarget);badgeStatus.textContent='Submitting…';const {error}=await db.from('verification_requests').insert({user_id:user.id,full_name:String(f.get('full_name')).trim(),reason:String(f.get('reason')).trim()});if(error){badgeStatus.textContent=error.message;return}badgeStatus.textContent='Request submitted. FaceApp administrators will review it.';e.currentTarget.remove()});
}
function menuShortcutPlaceholder(v,name){
 v.innerHTML=`<div class="section-head"><h1>${esc(name)}</h1><button class="secondary" data-nav="Menu">Back to Menu</button></div><section class="panel menu-shortcut-coming"><h3>${esc(name)}</h3><p class="muted">This shortcut is reserved in the FACEAPP menu. Its full feature is not available yet.</p><button class="primary" data-nav="Menu">Return to Menu</button></section>`;
 bindNav();
}

async function groupsPage(v){
 const {data:mine,error:memberError}=await db.from('conversation_members').select('conversation_id').eq('user_id',user.id);
 if(memberError){v.innerHTML='<h1>Groups</h1><div class="notice">'+esc(memberError.message)+'</div>';return}
 const ids=(mine||[]).map(x=>x.conversation_id);let rows=[];
 if(ids.length){const {data,error}=await db.from('conversations').select('id,title,updated_at').in('id',ids).eq('kind','group').order('updated_at',{ascending:false});if(error){v.innerHTML='<h1>Groups</h1><div class="notice">'+esc(error.message)+'</div>';return}rows=data||[]}
 v.innerHTML='<div class="section-head"><h1>Groups</h1><button class="secondary" data-nav="Messages">Messages</button></div><div class="panel"><h3>Your group chats</h3>'+(rows.map(g=>'<button type="button" class="menu-item" data-open-group="'+g.id+'">'+esc(g.title||'Group conversation')+' <span>›</span></button>').join('')||'<p class="muted small">Your group conversations will appear here.</p>')+'</div><div class="panel"><p class="muted small">Create a group from Messages to start a conversation with several friends.</p><button class="primary" data-nav="Messages">Open Messages</button></div>';
 v.querySelectorAll('[data-open-group]').forEach(b=>b.onclick=()=>openChat(b.dataset.openGroup));
 bindNav();
}
async function pagesPage(v){
 const [{data:pages,error}, {data:mine}]=await Promise.all([
  db.from('pages').select('id,owner_id,name,username,category,description,avatar_url,created_at,page_followers(user_id)').order('created_at',{ascending:false}).limit(60),
  db.from('page_followers').select('page_id').eq('user_id',user.id)
 ]);
 const followed=new Set((mine||[]).map(x=>x.page_id));
 v.innerHTML='<div class="section-head"><h1>Pages</h1><button class="secondary" data-nav="Menu">Back to Menu</button></div><div class="panel"><h3>Create a Page</h3><form id="facePageForm"><input class="field" name="name" maxlength="80" placeholder="Page name" required><input class="field" name="username" maxlength="30" pattern="[A-Za-z0-9_]{3,30}" placeholder="page_username" required><input class="field" name="category" maxlength="50" placeholder="Category (e.g. Creator, Business)"><textarea class="field" name="description" maxlength="500" placeholder="Describe your Page"></textarea><button class="primary">Create Page</button><p class="hint" id="pageHint"></p></form></div><div class="panel"><h3>Discover Pages</h3>'+(error?'<div class="notice">'+esc(error.message)+'</div>':(pages||[]).map(p=>'<div class="person">'+(p.avatar_url?'<img class="avatar" src="'+esc(p.avatar_url)+'" alt="">':avatar({display_name:p.name}))+'<div class="grow"><b>'+esc(p.name)+'</b><div class="muted small">@'+esc(p.username)+' · '+esc(p.category||'Page')+' · '+(p.page_followers||[]).length+' followers</div><div class="muted small">'+esc(p.description||'')+'</div></div>'+(p.owner_id===user.id?'<span class="muted small">Your Page</span>':(followed.has(p.id)?'<button class="secondary" data-unfollow-page="'+p.id+'">Following</button>':'<button class="primary" data-follow-page="'+p.id+'">Follow</button>'))+'</div>').join('')||'<p class="muted small">No Pages yet. Create the first one.</p>')+'</div>';
 $('#facePageForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),hint=$('#pageHint'),name=String(f.get('name')).trim(),username=String(f.get('username')).trim().toLowerCase().replace(/^@/,'');hint.textContent='Creating Page…';const {error}=await db.from('pages').insert({owner_id:user.id,name,username,category:String(f.get('category')||'Community').trim()||'Community',description:String(f.get('description')||'').trim()});if(error){hint.textContent=error.message;return}pagesPage(v)};
 v.querySelectorAll('[data-follow-page]').forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await db.from('page_followers').insert({page_id:b.dataset.followPage,user_id:user.id});if(error)showInlineActionMessage(error.message);pagesPage(v)});
 v.querySelectorAll('[data-unfollow-page]').forEach(b=>b.onclick=async()=>{b.disabled=true;const {error}=await db.from('page_followers').delete().eq('page_id',b.dataset.unfollowPage).eq('user_id',user.id);if(error)showInlineActionMessage(error.message);pagesPage(v)});
 bindNav();
}

async function refreshAuthUser(){const {data,error}=await db.auth.getUser();if(error)throw error;user=data.user;return user}
async function resendVerificationEmail(){const hint=$('#emailVerifyHint'),button=$('#resendEmail');button.disabled=true;hint.textContent='Sending confirmation email…';try{const {error}=await db.auth.resend({type:'signup',email:user.email,options:{emailRedirectTo:`${location.origin}/`}});if(error)throw error;hint.textContent='Confirmation email sent. Check your inbox and spam folder.'}catch(e){hint.textContent=e.message||'Could not send the email.'}finally{button.disabled=false}}
async function sendPhoneVerificationCode(e){e.preventDefault();const phone=$('#verifyPhone').value.trim(),hint=$('#phoneVerifyHint'),button=$('#sendPhoneCode');if(!/^\+[1-9]\d{7,14}$/.test(phone)){hint.textContent='Enter a valid phone number in international format, starting with + and country code.';return}button.disabled=true;hint.textContent='Requesting SMS code…';try{const {error}=await db.auth.updateUser({phone});if(error)throw error;$('#phoneCodeArea').classList.remove('hidden');hint.textContent='SMS code requested. Enter the code sent to your phone.'}catch(e){hint.textContent=e.message||'Could not send an SMS code. Check that Phone Auth and an SMS provider are enabled in Supabase.'}finally{button.disabled=false}}
async function verifyPhoneCode(){const phone=$('#verifyPhone').value.trim(),token=$('#phoneOtp').value.trim(),hint=$('#phoneVerifyHint'),button=$('#verifyPhoneCode');if(!token){hint.textContent='Enter the SMS verification code.';return}button.disabled=true;hint.textContent='Verifying phone…';try{const {error}=await db.auth.verifyOtp({phone,token,type:'phone_change'});if(error)throw error;await refreshAuthUser();hint.textContent='Phone number verified successfully.';menu($('#view'));$('#accountPanel').classList.remove('hidden')}catch(e){hint.textContent=e.message||'Phone verification failed. Check the code and try again.'}finally{button.disabled=false}}
async function updatePhoto(field,file){if(!file)return;let hint=$('#photoHint');hint.textContent='Uploading…';try{let url=await upload(file,field==='avatar_url'?'avatars':'covers'),{error}=await db.from('profiles').update({[field]:url,updated_at:new Date().toISOString()}).eq('id',user.id);if(error)throw error;await loadProfile();menu($('#view'))}catch(e){hint.textContent=e.message}}
async function saveProfile(){let updates={display_name:$('#displayname').value.trim(),username:$('#username').value.trim().toLowerCase()||null,bio:$('#bio').value,visibility:$('#visibility').value,updated_at:new Date().toISOString()},hint=$('#savehint');let {error}=await db.from('profiles').update(updates).eq('id',user.id);hint.textContent=error?error.message:'Saved.';if(!error){await loadProfile();menu($('#view'))}}
async function communities(v){
 const {data,error}=await db.from('communities').select('id,name,description,created_by,visibility,community_members(user_id)').order('created_at',{ascending:false});
 v.innerHTML='<h1>Communities</h1><div class="panel"><h3>Create a community</h3><form id="communityForm"><input class="field" name="name" maxlength="80" placeholder="Community name" required><textarea class="field" name="description" placeholder="What is this community about?"></textarea><button class="primary">Create community</button><p class="hint" id="communityHint"></p></form></div><div class="panel"><h3>Discover communities</h3>'+(error?'<div class="notice">'+esc(error.message)+'</div>':(data||[]).map(x=>{const joined=(x.community_members||[]).some(m=>m.user_id===user.id)||x.created_by===user.id;return '<div class="person"><div class="grow"><b>'+esc(x.name)+'</b><div class="muted small">'+esc(x.description||'')+'</div></div>'+(joined?'<button class="secondary" data-open-community="'+x.id+'">Open</button>':'<button class="primary" data-join-community="'+x.id+'">Join</button>')+'</div>'}).join('')||'<p class="muted small">No communities yet. Create the first one.</p>')+'</div>';
 $('#communityForm').onsubmit=async e=>{e.preventDefault();const f=new FormData(e.currentTarget),hint=$('#communityHint');hint.textContent='Creating…';const {data:community,error}=await db.from('communities').insert({name:String(f.get('name')).trim(),description:String(f.get('description')||'').trim(),created_by:user.id,visibility:'public'}).select('id').single();if(error){hint.textContent=error.message;return}const {error:memberError}=await db.from('community_members').insert({community_id:community.id,user_id:user.id,role:'owner'});if(memberError){hint.textContent=memberError.message;return}await communityPage(community.id)};
 document.querySelectorAll('[data-open-community]').forEach(b=>b.onclick=()=>communityPage(b.dataset.openCommunity));
 document.querySelectorAll('[data-join-community]').forEach(b=>b.onclick=async()=>{const {error}=await db.from('community_members').insert({community_id:b.dataset.joinCommunity,user_id:user.id,role:'member'});if(error)showInlineActionMessage(error.message);else communityPage(b.dataset.joinCommunity)});
}
async function communityPage(id){
 const v=$('#view');if(!v)return;
 const [{data:community,error:communityError},{data:posts,error:postsError}]=await Promise.all([
  db.from('communities').select('id,name,description,created_by').eq('id',id).single(),
  db.from('posts').select('*,profiles:author_id(display_name,username,avatar_url,is_verified),poll:post_polls(id,question,poll_options(id,option_text,poll_votes(id,user_id)))').eq('community_id',id).order('created_at',{ascending:false})
 ]);
 if(communityError){v.innerHTML='<div class="notice">'+esc(communityError.message)+'</div>';return}
 v.innerHTML='<div class="section-head"><div><h1>'+esc(community.name)+'</h1><p class="muted small">'+esc(community.description||'')+'</p></div><button class="secondary" id="backCommunities">All communities</button></div><form class="composer" id="communityPostForm"><textarea class="field" name="body" placeholder="Share with this community…" required></textarea><button class="primary">Publish to community</button><p class="hint" id="communityPostHint"></p></form><div id="communityPosts">'+(postsError?'<div class="notice">'+esc(postsError.message)+'</div>':(posts||[]).map(postHtml).join('')||'<div class="panel empty">No posts in this community yet.</div>')+'</div>';
 $('#backCommunities').onclick=()=>communities(v);
 $('#communityPostForm').onsubmit=async e=>{e.preventDefault();const body=String(new FormData(e.currentTarget).get('body')||'').trim(),hint=$('#communityPostHint');if(!body)return;const {error}=await db.from('posts').insert({author_id:user.id,body,audience:'public',community_id:id});if(error){hint.textContent=error.message;return}await communityPage(id)};
 bindPostActions(v);
}
const FACEAPP_VAPID_PUBLIC_KEY='BOI9-j_8ICafi0WW6MnOfJsI8RIy1vYimLjs4PgkSqLYoSFvqzHmijCTY5e-lOOiUCTzDy8msOnVN-ag0MoilPI';
function faceappVapidBytes(value){const pad='='.repeat((4-value.length%4)%4);const raw=atob((value+pad).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from(raw,c=>c.charCodeAt(0))}
async function faceappSavePushSubscription(){
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window))throw new Error('Push notifications are not supported in this browser.');
 const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
 if(permission!=='granted')throw new Error('Notification permission was not granted. Enable notifications in your browser settings.');
 const registration=await navigator.serviceWorker.register('./service-worker.js');
 const ready=await navigator.serviceWorker.ready;
 let subscription=await ready.pushManager.getSubscription();
 if(!subscription)subscription=await ready.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:faceappVapidBytes(FACEAPP_VAPID_PUBLIC_KEY)});
 const json=subscription.toJSON();
 const {error}=await db.from('push_subscriptions').upsert({user_id:user.id,endpoint:json.endpoint,p256dh:json.keys?.p256dh,auth:json.keys?.auth,expiration_time:json.expirationTime?new Date(json.expirationTime).toISOString():null,enabled:true},{onConflict:'endpoint'});
 if(error)throw error;
 return subscription;
}
async function faceappDisablePushSubscription(){
 const registration=await navigator.serviceWorker.getRegistration('./');
 const subscription=await registration?.pushManager?.getSubscription();
 if(subscription){const endpoint=subscription.endpoint;await subscription.unsubscribe();const {error}=await db.from('push_subscriptions').delete().eq('user_id',user.id).eq('endpoint',endpoint);if(error)throw error}
}
async function settings(v){
 v.innerHTML=`<div class="section-head"><h1>Settings</h1><button class="secondary" data-nav="Menu">Back to Menu</button></div>
 <div class="panel"><h3>Edit profile information</h3><p class="muted small">Update the name and username shown across FACEAPP. You can also change your bio.</p>
 <form id="editProfileForm"><label class="auth-label" for="editDisplayName">Full name</label><input class="field" id="editDisplayName" name="display_name" maxlength="60" required value="${esc(profile?.display_name||'')}" placeholder="Your name">
 <label class="auth-label" for="editUsername">Username</label><input class="field" id="editUsername" name="username" autocomplete="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" required value="${esc(profile?.username||'')}" placeholder="your_username">
 <label class="auth-label" for="editBio">Bio</label><textarea class="field" id="editBio" name="bio" maxlength="300" rows="3" placeholder="Tell people a little about yourself">${esc(profile?.bio||'')}</textarea>
 <p class="muted small">Username must be 3–24 characters: letters, numbers or underscores.</p><button class="primary" id="saveProfileInfo">Save profile changes</button><p class="hint" id="profileEditHint"></p></form></div>
 <div class="panel" id="pushSettingsPanel"><h3>Push notifications</h3><p class="muted small">Receive FaceApp alerts even when the app is not open. Browser and device settings may affect delivery.</p><button type="button" class="primary" id="enablePushNotifications">Enable push notifications</button><button type="button" class="secondary" id="disablePushNotifications" style="margin-left:8px">Turn off</button><div class="push-category-list" style="display:grid;gap:10px;margin-top:14px"><label><input type="checkbox" data-push-category="messages" checked> Messages</label><label><input type="checkbox" data-push-category="calls" checked> Voice and video calls</label><label><input type="checkbox" data-push-category="friends" checked> Friend requests</label><label><input type="checkbox" data-push-category="interactions" checked> Likes, comments and replies</label><label><input type="checkbox" data-push-category="stories" checked> Story activity</label><label><input type="checkbox" data-push-category="communities" checked> Communities</label><label><input type="checkbox" data-push-category="account" checked> Account and security</label></div><button type="button" class="secondary" id="savePushCategories" style="margin-top:14px">Save notification preferences</button><p class="hint" id="pushSettingsHint" aria-live="polite"></p></div>\n <div class="panel"><h3>Appearance</h3><p class="muted small">Choose the FaceApp theme you prefer.</p><button type="button" class="theme-toggle settings-theme-toggle" id="settingsThemeToggle">☾ Dark</button></div>\n <div class="panel active-mode-panel"><div class="active-mode-heading"><div><h3>Active mode</h3><p class="muted small">Let friends see when you’re active on FaceApp. You can turn this off anytime.</p></div><label class="faceapp-switch"><input type="checkbox" id="activeModeToggle" ${activeModeEnabled()?'checked':''}><span></span></label></div><p class="hint" id="activeModeHint" aria-live="polite"></p></div>\n <div class="panel"><h3>Privacy</h3><label class="small muted" for="settingsVisibility">Who can view your profile?</label><select class="field" id="settingsVisibility"><option value="public">Everyone (public)</option><option value="friends">Friends only</option><option value="private">Only me</option></select><button class="primary" id="saveSettings">Save settings</button><p class="hint" id="settingsHint"></p></div>`;
 bindNav();$('#settingsVisibility').value=profile?.visibility||'public';
 const pushHint=$('#pushSettingsHint'),pushRows=await db.from('push_subscriptions').select('categories,enabled').eq('user_id',user.id).eq('enabled',true).limit(1);
 if(pushRows.data?.[0]?.categories)document.querySelectorAll('[data-push-category]').forEach(el=>{el.checked=pushRows.data[0].categories[el.dataset.pushCategory]!==false});
 const pushOn=!!pushRows.data?.length;$('#enablePushNotifications').textContent=pushOn?'Push notifications enabled':'Enable push notifications';
 $('#enablePushNotifications').onclick=async()=>{const btn=$('#enablePushNotifications');btn.disabled=true;pushHint.textContent='Requesting permission and registering this device…';try{await faceappSavePushSubscription();btn.textContent='Push notifications enabled';pushHint.textContent='This device is registered for FaceApp push notifications.'}catch(err){pushHint.textContent=err.message||'Could not enable push notifications.'}finally{btn.disabled=false}};
 $('#disablePushNotifications').onclick=async()=>{const btn=$('#disablePushNotifications');btn.disabled=true;try{await faceappDisablePushSubscription();$('#enablePushNotifications').textContent='Enable push notifications';pushHint.textContent='Push notifications are turned off on this device.'}catch(err){pushHint.textContent=err.message||'Could not turn off push notifications.'}finally{btn.disabled=false}};
 $('#savePushCategories').onclick=async()=>{const categories={};document.querySelectorAll('[data-push-category]').forEach(el=>categories[el.dataset.pushCategory]=el.checked);const {data,error}=await db.from('push_subscriptions').select('endpoint').eq('user_id',user.id).eq('enabled',true).limit(1).maybeSingle();if(error||!data){pushHint.textContent='Enable push notifications on this device first.';return}const saved=await db.from('push_subscriptions').update({categories,updated_at:new Date().toISOString()}).eq('user_id',user.id).eq('endpoint',data.endpoint);pushHint.textContent=saved.error?saved.error.message:'Notification preferences saved.'};
const themeButton=$('#settingsThemeToggle');if(themeButton){const syncThemeButton=()=>{const dark=getSavedTheme()==='dark';themeButton.textContent=dark?'☀ Light mode':'☾ Dark mode'};syncThemeButton();themeButton.onclick=()=>{applyTheme(getSavedTheme()==='dark'?'light':'dark');syncThemeButton()}}
 $('#activeModeToggle').onchange=async e=>{const toggle=e.currentTarget,hint=$('#activeModeHint');toggle.disabled=true;hint.textContent='Updating active mode…';try{await setActiveMode(toggle.checked);hint.textContent=toggle.checked?'Active mode is on. Friends can see when you’re active.':'Active mode is off. Your active status is hidden.'}catch(err){toggle.checked=!toggle.checked;hint.textContent=err.message||'Could not update active mode.'}finally{toggle.disabled=false}};
 $('#editProfileForm').onsubmit=async e=>{
  e.preventDefault();const name=$('#editDisplayName').value.trim(),username=$('#editUsername').value.trim().replace(/^@/,'').toLowerCase(),bio=$('#editBio').value.trim(),btn=$('#saveProfileInfo'),hint=$('#profileEditHint');
  if(name.length<2){hint.textContent='Enter a valid name.';return}
  if(!/^[a-z0-9_]{3,24}$/.test(username)){hint.textContent='Username must be 3–24 letters, numbers or underscores.';return}
  btn.disabled=true;hint.textContent='Saving changes…';
  try{
   const {data,error}=await db.from('profiles').update({display_name:name,username,bio,updated_at:new Date().toISOString()}).eq('id',user.id).select().single();
   if(error)throw error;
   const authUpdate=await db.auth.updateUser({data:{display_name:name,username}});
   if(authUpdate.error)throw authUpdate.error;
   profile={...profile,...data};user=authUpdate.data.user||user;hint.textContent='Your profile has been updated.';
  }catch(err){hint.textContent=err.message||'Could not save profile changes.'}
  finally{btn.disabled=false}
 };
 $('#saveSettings').onclick=async()=>{const {error}=await db.from('profiles').update({visibility:$('#settingsVisibility').value,updated_at:new Date().toISOString()}).eq('id',user.id);$('#settingsHint').textContent=error?error.message:'Privacy settings saved.';if(!error)await loadProfile()}
}
async function savedPosts(v){const {data,error}=await db.from('saved_posts').select('post_id,posts:post_id(*,profiles:author_id(display_name,username,avatar_url,is_verified))').eq('user_id',user.id).order('created_at',{ascending:false});v.innerHTML='<div class="section-head"><h1>Saved posts</h1><button class="secondary" data-nav="Home">Back to Home</button></div>'+(error?'<div class="notice">'+esc(error.message)+'</div>':(data||[]).map(x=>x.posts?postHtml(x.posts):'').join('')||'<div class="panel empty">You have not saved any posts yet.</div>');bindNav();bindPostActions(v)}
async function market(v){
 const {data:listings,error}=await db.from('market_listings').select('*,seller:profiles!market_listings_seller_id_fkey(display_name,username,avatar_url,is_verified)').eq('status','active').order('created_at',{ascending:false}).limit(40);
 if(error){v.innerHTML='<div class="section-head"><h1>FACEAPP Store</h1><button class="secondary" data-nav="Home">Back to Home</button></div><div class="notice">'+esc(error.message)+'</div>';bindNav();return}
 const rows=listings||[],ids=rows.map(x=>x.id);
 if(ids.length){
  const viewRows=ids.map(listing_id=>({listing_id,user_id:user.id}));
  const {error:viewError}=await db.from('market_listing_views').upsert(viewRows,{onConflict:'listing_id,user_id',ignoreDuplicates:true});
  if(viewError)console.warn('Store view tracking unavailable:',viewError.message);
 }
 const [viewsResult,likesResult]=ids.length?await Promise.all([
  db.from('market_listing_views').select('listing_id,user_id').in('listing_id',ids),
  db.from('market_listing_likes').select('listing_id,user_id').in('listing_id',ids)
 ]):[{data:[],error:null},{data:[],error:null}];
 const viewCounts={},likeCounts={},likedByMe=new Set();
 (viewsResult.data||[]).forEach(x=>viewCounts[x.listing_id]=(viewCounts[x.listing_id]||0)+1);
 (likesResult.data||[]).forEach(x=>{likeCounts[x.listing_id]=(likeCounts[x.listing_id]||0)+1;if(x.user_id===user.id)likedByMe.add(x.listing_id)});
 v.innerHTML=`<div class="section-head"><div><h1>FACEAPP Store</h1><p class="muted small">Discover products shared by the FACEAPP community.</p></div><button class="secondary" data-nav="Home">Back to Home</button></div>
 <div class="panel market-sell-panel"><h3>List a product</h3><form id="listingForm"><input class="field" name="title" placeholder="Product name" maxlength="100" required><input class="field" name="price" type="number" min="0" step="0.01" placeholder="Price in NGN" required><textarea class="field" name="description" placeholder="Description" maxlength="1500"></textarea>${fileInput('listingImage','image/*')}<label class="secondary filelabel" for="listingImage">Add product photo</label><button class="primary" type="submit">Publish listing</button><p class="hint" id="marketHint" aria-live="polite"></p></form></div>
 <div class="market-discover-heading"><h2>Discover products</h2><span class="muted small">${rows.length} ${rows.length===1?'item':'items'}</span></div>
 <div class="market-grid">${rows.map(x=>{const seller=x.seller||{},liked=likedByMe.has(x.id);return `<article class="market-card">
  ${x.image_url?`<img src="${esc(x.image_url)}" alt="${esc(x.title)}" loading="lazy">`:`<div class="market-placeholder">FACEAPP STORE</div>`}
  <div class="market-card-copy"><b class="market-product-title">${esc(x.title)}</b><p class="muted small market-description">${esc(x.description||'')}</p><b class="market-price">₦${Number(x.price).toLocaleString('en-NG')}</b>
  <div class="market-seller">${avatar(seller)}<span>${esc(seller.display_name||seller.username||'FACEAPP seller')}</span>${verifiedBadge(seller)}</div>
  <div class="market-stats"><span aria-label="${viewCounts[x.id]||0} views">◉ ${viewCounts[x.id]||0} <small>views</small></span><button type="button" class="market-like ${liked?'is-liked':''}" data-market-like="${esc(x.id)}" aria-pressed="${liked}" aria-label="${liked?'Unlike':'Like'} ${esc(x.title)}">♥ <span>${likeCounts[x.id]||0}</span> <small>likes</small></button></div>
  </div></article>`}).join('')||'<div class="panel empty market-empty">No products have been listed yet. Be the first to add one.</div>'}</div>`;
 bindNav();
 v.querySelectorAll('[data-market-like]').forEach(button=>button.onclick=async()=>{
  const listingId=button.dataset.marketLike;button.disabled=true;
  const action=button.getAttribute('aria-pressed')==='true'
   ?db.from('market_listing_likes').delete().eq('listing_id',listingId).eq('user_id',user.id)
   :db.from('market_listing_likes').insert({listing_id:listingId,user_id:user.id});
  const {error:likeError}=await action;
  if(likeError){button.disabled=false;const hint=document.createElement('p');hint.className='hint market-inline-error';hint.textContent=likeError.message;button.closest('.market-card-copy')?.appendChild(hint);return}
  await market(v);
 });
 $('#listingForm').onsubmit=async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget),file=$('#listingImage').files[0],hint=$('#marketHint'),submit=e.currentTarget.querySelector("button[type=submit]");
  try{submit.disabled=true;hint.textContent='Publishing your product…';const image_url=file?await upload(file,'market'):null;
   const {error:insertError}=await db.from('market_listings').insert({seller_id:user.id,title:String(f.get('title')).trim(),price:Number(f.get('price')),description:String(f.get('description')||''),currency:'NGN',image_url});
   if(insertError)throw insertError;await market(v);
  }catch(x){hint.textContent=x.message||'Could not publish this product.';submit.disabled=false}
 };
}
async function openNotificationTarget(n){
 const kind=String(n.kind||'').toLowerCase(),id=n.entity_id||n.post_id||n.story_id||null;
 await db.from('notifications').update({read_at:new Date().toISOString()}).eq('id',n.id).eq('user_id',user.id);
 refreshNavBadges();
 if(kind.includes('message')&&id){
  let targetMessageId=null;
  if(n.actor_id&&n.created_at){
   const stamp=Date.parse(n.created_at);
   if(Number.isFinite(stamp)){
    const from=new Date(stamp-30000).toISOString(),to=new Date(stamp+30000).toISOString();
    const {data:candidates,error}=await db.from('messages').select('id,created_at').eq('conversation_id',id).eq('sender_id',n.actor_id).gte('created_at',from).lte('created_at',to).order('created_at',{ascending:false}).limit(12);
    if(!error&&candidates?.length)targetMessageId=candidates.reduce((best,row)=>Math.abs(Date.parse(row.created_at)-stamp)<Math.abs(Date.parse(best.created_at)-stamp)?row:best,candidates[0]).id;
   }
  }
  await openChat(id,false,targetMessageId);return
 }
 if(kind.includes('friend')||kind.includes('request')){
  if(id){const {data:request}=await db.from('friend_requests').select('sender_id,receiver_id').eq('id',id).maybeSingle();const personId=request?(request.sender_id===user.id?request.receiver_id:request.sender_id):id;if(personId){await openMemberProfile(personId);return}}
  navigateTo('Friends');return;
 }
 if(kind.includes('story')&&id){
  const {data:story}=await db.from('stories').select('*,profiles:user_id(display_name,username,avatar_url)').eq('id',id).maybeSingle();
  if(story){openStoryViewer([story],0);return}
  navigateTo('Stories');return;
 }
 if(kind.includes('reel')&&id){openReelsAt(id);return}
 if(id){
  const {data:post}=await db.from('posts').select('id,author_id,media_type').eq('id',id).maybeSingle();
  if(post){
   if(post.media_type==='video'){await openReelsAt(post.id);return}
   navigateTo('Home');
   setTimeout(async()=>{
    let card=document.querySelector('[data-post="'+post.id+'"]');
    if(!card){await openMemberProfile(post.author_id);card=document.querySelector('[data-post="'+post.id+'"]')}
    if(card){card.scrollIntoView({behavior:'smooth',block:'center'});card.classList.add('notification-target-highlight');setTimeout(()=>card.classList.remove('notification-target-highlight'),2400)}
    if(kind.includes('comment')&&card)openComments(post.id,card);
   },250);
   return;
  }
  const {data:person}=await db.from('profiles').select('id').eq('id',id).maybeSingle();
  if(person){await openMemberProfile(person.id);return}
 }
 if(kind.includes('friend'))navigateTo('Friends');
 else if(kind.includes('message'))navigateTo('Messages');
 else navigateTo('Notifications');
}
function notificationIcon(kind){const icons={post_like:'<path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.7Z"/>',post_comment:'<path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.2 9 9 0 0 1-3.8-.8L3 20l1.2-4.6a8 8 0 0 1-1.2-4c0-4.6 3.8-8.2 9-8.2s8.5 3.7 8.5 8.3Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/>',post_repost:'<path d="m16 3 4 4-4 4"/><path d="M4 7h16M8 21l-4-4 4-4"/><path d="M20 17H4"/>',friend_request:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.6-3.4 2.8-5.2 6.5-5.2 2 0 3.5.5 4.6 1.5M18 8v7M14.5 11.5h7"/>',new_message:'<path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.2 9 9 0 0 1-3.8-.8L3 20l1.2-4.6a8 8 0 0 1-1.2-4c0-4.6 3.8-8.2 9-8.2s8.5 3.7 8.5 8.3Z"/><path d="M8 11.5h.01M12 11.5h.01M16 11.5h.01"/>',story_like:'<path d="M20.8 8.8c0 5.2-8.8 10-8.8 10s-8.8-4.8-8.8-10A4.7 4.7 0 0 1 12 6.1a4.7 4.7 0 0 1 8.8 2.7Z"/>',story_mention:'<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.8" r=".8" fill="currentColor" stroke="none"/>',story_reply:'<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 13h8M12 9v8"/>',default:'<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/>'};return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(icons[String(kind||'').toLowerCase()]||icons.default)+'</svg>'}
function notificationTitle(n){
 const actor=String(n.actor?.display_name||n.actor?.username||'FACEAPP').trim()||'FACEAPP';
 return actor;
}
function notificationPurpose(n){
 const actions={post_like:'Liked your post',post_comment:'Commented on your post',post_repost:'Reposted your post',friend_request:'Sent you a friend request',new_message:'Sent you a message',story_like:'Liked your story',story_mention:'Mentioned you in a story',story_reply:'Replied to your story'};
 const kind=String(n.kind||'').toLowerCase();
 if(actions[kind])return actions[kind];
 const body=String(n.body||'').trim().replace(/FACEAPP_(?:REPLY|STORY_REPLY)::[^\\r\\n]*(?:\\r?\\n|\\\\n)?/g,'').trim();
 return body||'New activity on FACEAPP';
}
function notificationDisplayText(value,kind='',actor={}){
 const raw=String(value||'').trim();
 const markerIndex=raw.indexOf('FACEAPP_REPLY::');
 if(markerIndex>=0){
  const prefix=raw.slice(0,markerIndex).replace(/\\n/g,' ').replace(/[\\r\\n]+/g,' ').trim();
  const header=raw.slice(markerIndex).split(/\\r?\\n|\\\\n/,1)[0];
  const parts=header.split('::');
  let quotedText='';
  try{quotedText=decodeURIComponent(parts[3]||'').trim()}catch(error){quotedText=String(parts[3]||'').trim()}
  const label=prefix||'Message reply';
  return label+(quotedText?' ('+quotedText+')':'');
 }
 const storyMarker=raw.indexOf('FACEAPP_STORY_REPLY::');
 if(storyMarker>=0){
  const prefix=raw.slice(0,storyMarker).replace(/\\n/g,' ').replace(/[\\r\\n]+/g,' ').trim();
  return prefix||'Story reply';
 }
 const clean=raw.replace(/FACEAPP_(?:REPLY|STORY_REPLY)::[^\\r\\n]*(?:\\r?\\n|\\\\n)?/g,'').trim();
 const actorName=String(actor?.display_name||actor?.username||'Someone').trim()||'Someone';
 const actions={post_like:'liked your post.',post_comment:'commented on your post.',post_repost:'reposted your post.',friend_request:'sent you a friend request.',new_message:'sent you a message.',story_like:'liked your story.',story_mention:'mentioned you in a story.',story_reply:'replied to your story.'};
 const action=actions[String(kind||'').toLowerCase()];
 if(action)return actorName+' '+action;
 if(!clean&&String(kind).toLowerCase().includes('message'))return actorName+' sent you a message.';
 return clean||'New notification';
}
async function notifications(v){
 const [{data,error},{count:unreadCount,error:countError}]=await Promise.all([
  db.from('notifications').select('*').eq('user_id',user.id).order('created_at',{ascending:false}),
  db.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null)
 ]);
 if(error){v.innerHTML='<h1>Notifications</h1><div class="notice">'+esc(error.message)+'</div>';return}
 if(countError)console.warn('Could not count all unread notifications:',countError.message);
 const rows=data||[];
 // Load actor profiles separately so a missing/renamed PostgREST relationship cannot
 // make the entire notifications screen fail to load.
 const actorIds=[...new Set(rows.map(n=>n.actor_id).filter(Boolean))];
 if(actorIds.length){
  const {data:actors,error:actorError}=await db.from('profiles').select('id,display_name,username,avatar_url').in('id',actorIds);
  if(actorError)console.warn('Could not load notification actor profiles:',actorError.message);
  const byActorId=new Map((actors||[]).map(actor=>[actor.id,actor]));
  rows.forEach(n=>{n.actor=byActorId.get(n.actor_id)||null});
 }
 const unread=typeof unreadCount==='number'?unreadCount:rows.filter(n=>!n.read_at).length;
 v.innerHTML='<section class="notifications-page"><div class="notifications-heading"><div><h1>Notifications</h1><p class="muted small" data-notifications-summary>'+(unread?unread+' unread notification'+(unread===1?'':'s'):'You are all caught up')+'</p></div>'+(unread?'<button type="button" class="secondary" id="markAllNotificationsRead">Mark all read</button>':'')+'</div><div class="notifications-list">'+(rows.map(n=>'<button type="button" class="notification-row '+(n.read_at?'is-read':'is-unread')+'" data-notification-id="'+esc(n.id)+'"><span class="notification-symbol" aria-hidden="true">'+notificationIcon(n.kind)+'</span><span class="notification-copy"><b>'+esc(notificationTitle(n))+'</b><small>'+esc(notificationPurpose(n))+'</small></span>'+(n.read_at?'':'<span class="notification-unread-dot" aria-label="Unread"></span>')+'<span class="notification-chevron" aria-hidden="true">›</span></button>').join('')||'<div class="empty">No notifications yet.</div>')+'</div></section>';
 v.querySelectorAll('[data-notification-id]').forEach(row=>row.addEventListener('click',()=>{const n=rows.find(x=>x.id===row.dataset.notificationId);if(n)openNotificationTarget(n)}));
 const all=v.querySelector('#markAllNotificationsRead');
 if(all)all.onclick=async()=>{
  all.disabled=true;all.textContent='Marking…';
  const {error:readError}=await db.from('notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).is('read_at',null);
  if(readError){showInlineActionMessage(readError.message);all.disabled=false;all.textContent='Mark all read';return}
  await notifications(v);refreshNavBadges();
 };
}
let reelRows=[],reelOffset=0,reelLoading=false,reelHasMore=true,reelStartPostId=null;
async function openReelsAt(postId){reelStartPostId=postId;section='Reels';persistSection();render()}
function reelCard(p){const reactions=p.reactions||[],mine=reactions.some(r=>r.user_id===user.id),count=uniqueReactionUserCount(reactions),owner=String(p.author_id)===String(user?.id);return '<article class="reel-view" data-reel="'+p.id+'" data-post-author="'+p.author_id+'"><video class="reel-video" src="'+esc(p.media_url)+'" playsinline loop muted preload="metadata"></video><div class="reel-shade"></div><div class="reel-top"><button type="button" class="reel-back" aria-label="Back to Home">‹</button><b>Reels</b><span>FACEAPP</span>'+'</div><div class="reel-side-actions faceapp-action-rail"><button type="button" class="faceapp-action-like" data-like="'+p.id+'" data-like-count="'+count+'" aria-pressed="'+mine+'" aria-label="Like Reel"><svg viewBox="0 0 24 24"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/></svg><small>'+count+'</small></button><button type="button" data-comment="'+p.id+'" aria-label="Comments"><svg class="fa-comment-dots" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2C6.48 2 2 5.82 2 10.55c0 2.16.94 4.13 2.5 5.57L3.2 22l6.02-3.12c.9.22 1.83.33 2.78.33 5.52 0 10-3.82 10-8.55S17.52 2 12 2Z"/><circle cx="7.5" cy="10.8" r="1.15"/><circle cx="12" cy="10.8" r="1.15"/><circle cx="16.5" cy="10.8" r="1.15"/></svg><small>'+(p.comments?.[0]?.count||0)+'</small></button><button type="button" data-save="'+p.id+'" aria-label="Save Reel" aria-pressed="false" title="Save Reel"><svg viewBox="0 0 24 24"><path d="M6 2.5h12a1.5 1.5 0 0 1 1.5 1.5V22L12 17.2 4.5 22V4A1.5 1.5 0 0 1 6 2.5Z"/></svg></button><button type="button" data-share="'+p.id+'" aria-label="Share Reel"><svg class="fa-share-arrow" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 9V4l8 8-8 8v-5C8.5 15 4.5 16.5 2 21c1-7 5-12 12-12Z"/></svg></button><details class="post-more-menu reel-more-menu"><summary aria-label="More Reel options" title="More options">⋯</summary><div class="post-more-dropdown">'+(owner?'<button type="button" data-delete="'+p.id+'">Delete Reel</button>':'<button type="button" data-repost="'+p.id+'">Repost</button>')+'</div></details><button type="button" class="reel-creator-profile" data-creator-profile="'+p.author_id+'" aria-label="Open creator profile" title="View creator profile">'+avatar(p.profiles)+'</button></div><div class="reel-details"><div class="reel-author">'+avatar(p.profiles)+'<span><b>'+esc(p.profiles?.display_name||'FACEAPP member')+' '+verifiedBadge(p.profiles)+'</b><small>@'+esc(p.profiles?.username||'member')+'</small></span></div><p>'+esc(p.body||'')+'</p><div class="reel-audio">♫ Original audio</div></div></article>'}
async function fetchReelsPage(){if(reelLoading||!reelHasMore)return;reelLoading=true;const start=reelOffset;const {data,error}=await db.from('posts').select('*,profiles:author_id(display_name,username,avatar_url,is_verified),reactions:post_reactions(user_id),comments:comments(count)').eq('media_type','video').not('media_url','is',null).order('created_at',{ascending:false}).range(start,start+19);reelLoading=false;if(error)throw error;const rows=data||[];reelRows.push(...rows);reelOffset+=rows.length;reelHasMore=rows.length===20;return rows}
async function reels(v){reelRows=[];reelOffset=0;reelHasMore=true;v.innerHTML='<div class="reels-loading">Loading real videos from FACEAPP members…</div>';try{await fetchReelsPage();if(!reelRows.length){v.innerHTML='<div class="section-head"><h1>Reels</h1></div><div class="panel empty">No member videos yet. When people publish a video post, it appears here automatically.</div>';return}v.innerHTML='<div class="reels-feed" id="reelsFeed">'+reelRows.map(reelCard).join('')+'</div><div class="reels-more" id="reelsMore">'+(reelHasMore?'Scroll for more videos…':'You’re all caught up')+'</div>';const feed=$('#reelsFeed');bindDoubleTapLike(feed);const targetIndex=reelStartPostId?reelRows.findIndex(p=>p.id===reelStartPostId):-1;reelStartPostId=null;if(targetIndex>=0)feed.children[targetIndex]?.scrollIntoView({block:'start'});feed.querySelectorAll('.reel-view').forEach(card=>{const video=card.querySelector('video');const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting&&entry.intersectionRatio>.65){video.play().catch(()=>{});video.muted=false}else video.pause()}),{root:feed,threshold:[.2,.65,.9]});observer.observe(card);/* Reel taps are handled by bindDoubleTapLike so a double tap never pauses playback. */});const loadNext=async()=>{if(!reelHasMore||reelLoading)return;const more=$('#reelsMore');if(more)more.textContent='Loading more member videos…';try{const rows=await fetchReelsPage();if(rows.length){feed.insertAdjacentHTML('beforeend',rows.map(reelCard).join(''));const added=[...feed.querySelectorAll('.reel-view')].slice(-rows.length);added.forEach(card=>{const video=card.querySelector('video');const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting&&entry.intersectionRatio>.65){video.play().catch(()=>{});video.muted=false}else video.pause()}),{root:feed,threshold:[.2,.65,.9]});observer.observe(card);video.onclick=()=>{video.paused?video.play().catch(()=>{}):video.pause()}});bindPostActions(feed)}if(more)more.textContent=reelHasMore?'Scroll for more videos…':'You’re all caught up'}catch(err){if(more)more.textContent='Could not load more videos: '+err.message}};feed.addEventListener('scroll',()=>{if(feed.scrollTop+feed.clientHeight>=feed.scrollHeight-700)loadNext()},{passive:true});feed.addEventListener('click',event=>{const back=event.target.closest('.reel-back');if(!back)return;event.preventDefault();event.stopPropagation();navigateTo('Home')},true);bindPostActions(feed)}catch(err){v.innerHTML='<div class="notice">Could not load Reels: '+esc(err.message)+'</div>'}}
async function openDirectConversation(targetId){
 if(!targetId||targetId===user.id)throw new Error('You cannot message your own account.');
 const {data:mine,error:mineError}=await db.from('conversation_members').select('conversation_id').eq('user_id',user.id);
 if(mineError)throw mineError;
 const mineIds=(mine||[]).map(x=>x.conversation_id);
 if(mineIds.length){
  const {data:theirs,error:theirError}=await db.from('conversation_members').select('conversation_id').eq('user_id',targetId).in('conversation_id',mineIds);
  if(theirError)throw theirError;
  const sharedIds=(theirs||[]).map(x=>x.conversation_id);
  if(sharedIds.length){
   const {data:existing,error:existingError}=await db.from('conversations').select('id,updated_at').in('id',sharedIds).eq('kind','direct').order('updated_at',{ascending:false}).limit(1);
   if(existingError)throw existingError;
   if(existing?.[0])return existing[0].id;
  }
 }
 const {data:conv,error:convError}=await db.from('conversations').insert({kind:'direct',title:null,created_by:user.id}).select('id').single();
 if(convError)throw convError;
 const {error:memberError}=await db.from('conversation_members').insert([{conversation_id:conv.id,user_id:user.id},{conversation_id:conv.id,user_id:targetId}]);
 if(memberError)throw memberError;
 return conv.id;
}
async function loadChatParticipants(rows){
 const userIds=[...new Set((rows||[]).map(x=>x.user_id).filter(Boolean))];
 if(!userIds.length)return [];
 // Profile lookup is part of opening both the inbox and an individual DM.
 // Bound it explicitly so a stalled profiles request cannot leave either view
 // displaying an endless loading state.
 let timeoutId;
 try{
  const profileRequest=db.from('profiles').select('id,display_name,username,avatar_url').in('id',userIds);
  const timeout=new Promise((_,reject)=>{timeoutId=setTimeout(()=>reject(new Error('Chat profiles are taking too long to respond.')),2500)});
  const {data,error}=await Promise.race([profileRequest,timeout]);
  if(error)throw error;
  const byId=new Map((data||[]).map(p=>[p.id,p]));
  return (rows||[]).map(row=>({...row,profiles:byId.get(row.user_id)||null}));
 }finally{if(timeoutId)clearTimeout(timeoutId)}
}
function getChatPreferences(){try{return JSON.parse(localStorage.getItem('faceapp_chat_preferences_'+user.id)||'{}')}catch(error){return {}}}
function saveChatPreferences(value){try{localStorage.setItem('faceapp_chat_preferences_'+user.id,JSON.stringify(value));return true}catch(error){showInlineActionMessage('Could not save chat preferences on this device.');return false}}
function chatPreference(id){const all=getChatPreferences();return all[id]||{pinned:false,nickname:''}}
async function faceappRequestWithTimeout(request,label,ms=10000){
 let timer;
 try{return await Promise.race([request,new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error(label+' request timed out. Please try again.')),ms)})])}
 finally{if(timer)clearTimeout(timer)}
}
async function messages(v){
 if(chatMessagePollTimer){clearInterval(chatMessagePollTimer);chatMessagePollTimer=null}
 chatLoadSequence++;
 if(window.__faceappInboxChannel){db.removeChannel(window.__faceappInboxChannel);window.__faceappInboxChannel=null}
 document.querySelector('.shell')?.classList.remove('dm-chat-active');document.querySelectorAll('.shell .top,.shell .mobile-nav').forEach(node=>{node.style.removeProperty('display');node.style.removeProperty('visibility');node.style.removeProperty('pointer-events')});
 document.querySelector('.layout')?.classList.remove('dm-fullscreen-layout');
 if(chatChannel){db.removeChannel(chatChannel);chatChannel=null}activeChat=null;
 let members,error;try{({data:members,error}=await faceappRequestWithTimeout(db.from('conversation_members').select('conversation_id,user_id').eq('user_id',user.id),'Inbox membership',10000))}catch(requestError){v.innerHTML='<h1>Messages</h1><div class="notice">'+esc(requestError.message||'Could not load your conversations.')+'</div><button class="secondary" id="retryMessages">Try again</button>';v.querySelector('#retryMessages').onclick=()=>messages(v);return}
 if(error){v.innerHTML='<h1>Messages</h1><div class="notice">'+esc(error.message)+'</div>';return}
 const ids=[...new Set((members||[]).map(x=>x.conversation_id))];let conversations=[],participantRows=[],latestByConversation=new Map();
 if(ids.length){
  let cr,pr,mr;try{[cr,pr,mr]=await faceappRequestWithTimeout(Promise.all([
   db.from('conversations').select('id,kind,title,updated_at').in('id',ids),
   db.from('conversation_members').select('conversation_id,user_id').in('conversation_id',ids),
   db.from('messages').select('id,conversation_id,sender_id,body,created_at').in('conversation_id',ids).order('created_at',{ascending:false}).limit(Math.min(ids.length*20,1000))
  ]),'Inbox conversations',12000)}catch(requestError){v.innerHTML='<h1>Messages</h1><div class="notice">'+esc(requestError.message||'Could not load your conversations.')+'</div><button class="secondary" id="retryMessages">Try again</button>';v.querySelector('#retryMessages').onclick=()=>messages(v);return}
  if(cr.error||pr.error||mr.error){v.innerHTML='<h1>Messages</h1><div class="notice">'+esc(cr.error?.message||pr.error?.message||mr.error?.message)+'</div>';return}
  conversations=cr.data||[];try{participantRows=await faceappRequestWithTimeout(loadChatParticipants(pr.data||[]),'Inbox profiles',4000)}catch(profileError){console.warn('Inbox profile lookup timed out; showing fallback identities:',profileError);participantRows=(pr.data||[]).map(row=>({...row,profiles:null}))}
  for(const message of mr.data||[])if(!latestByConversation.has(message.conversation_id))latestByConversation.set(message.conversation_id,message);
 }
 const peopleFor=id=>participantRows.filter(x=>x.conversation_id===id).map(x=>x.profiles).filter(Boolean);
 // Collapse historical duplicate one-to-one threads into one inbox entry per other user.
 const seenDirectUsers=new Set();
 conversations=conversations.filter(c=>{
  if(c.kind!=='direct')return true;
  const other=peopleFor(c.id).find(p=>p.id!==user.id);
  if(!other)return true;
  if(seenDirectUsers.has(other.id))return false;
  seenDirectUsers.add(other.id);return true;
 });
 const cleanLabel=(value,fallback)=>{const text=String(value||'').trim();return !text||text.toLowerCase()==='private chat'?fallback:text};
 let unreadByConversation=new Map();
 if(ids.length){try{const {data:unreadRows}=await faceappRequestWithTimeout(db.from('notifications').select('entity_id').eq('user_id',user.id).eq('kind','new_message').is('read_at',null).in('entity_id',ids),'Unread message count',3000);for(const row of unreadRows||[])unreadByConversation.set(row.entity_id,(unreadByConversation.get(row.entity_id)||0)+1)}catch(unreadError){console.warn('Inbox unread counts deferred:',unreadError)}}
 conversations.sort((a,b)=>{const ap=chatPreference(a.id),bp=chatPreference(b.id);if(!!ap.pinned!==!!bp.pinned)return ap.pinned?-1:1;return new Date(latestByConversation.get(b.id)?.created_at||b.updated_at||0)-new Date(latestByConversation.get(a.id)?.created_at||a.updated_at||0)});
 v.innerHTML='<section class="dm-inbox"><h1>Messages</h1><div id="conversationRows" class="dm-conversation-list">'+(conversations.map(x=>{
  const others=peopleFor(x.id).filter(p=>p.id!==user.id),names=others.map(p=>cleanLabel(p.display_name,p.username||'FaceApp member')),primary=others[0]||null;
  const prefs=chatPreference(x.id);const title=x.kind==='group'?cleanLabel(x.title,names.join(', ')||'Group chat'):(prefs.nickname?.trim()||cleanLabel(primary?.display_name,primary?.username?'@'+primary.username:'FaceApp member'));
  const pics=others.slice(0,3).map(avatar).join(''),latest=latestByConversation.get(x.id);
  const preview=latest?messagePreviewText(latest.body).replace(/\\s+/g,' ').slice(0,90):'No messages yet';
  const previewOwner=latest&&latest.sender_id===user.id?'You: ':'';
  return '<button class="conversation-row" data-chat="'+x.id+'" aria-label="Open conversation with '+esc(title)+'"><span class="conversation-avatars">'+(pics||'<span class="avatar">?</span>')+'</span><span class="conversation-identity"><b>'+esc(title)+'</b><small class="conversation-preview">'+(previewOwner?'<span class="conversation-preview-label">'+esc(previewOwner)+'</span>':'')+'<span class="conversation-preview-text">'+esc(preview)+'</span></small></span></button>';
 }).join('')||'<p class="muted small">No conversations yet. Start a chat from someone&#39;s profile.</p>')+'</div></section>';
 document.querySelectorAll('[data-chat]').forEach(btn=>{
  btn.onclick=()=>{if(btn.dataset.longPressed==='1')return;openChat(btn.dataset.chat)};
  bindLongPress(btn,()=>openChat(btn.dataset.chat,true));
 });
 // Keep inbox previews in sync as soon as a new message is inserted.
 window.__faceappInboxChannel=db.channel('faceapp-inbox-'+user.id+'-'+Date.now())
  .on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},payload=>{
   if(!activeChat&&section==='Messages'&&document.querySelector('#conversationRows')){
    clearTimeout(window.__faceappInboxRefreshTimer);
    window.__faceappInboxRefreshTimer=setTimeout(()=>{if(!activeChat&&section==='Messages')messages($('#view'))},180);
   }
  }).subscribe();
}
function showInlineActionMessage(message,tone='info'){
 if(/^attachment sent\.?$/i.test(String(message||'').trim()))return;
 const host=document.querySelector('#view')||document.querySelector('main')||document.body;
 let note=host.querySelector(':scope > .faceapp-inline-status');
 if(!note){note=document.createElement('div');note.className='faceapp-inline-status';note.setAttribute('role','status');note.setAttribute('aria-live','polite');host.prepend(note)}
 note.textContent=String(message||'');note.dataset.tone=tone;note.hidden=!message;
}
async function blockChatUser(conversationId,person){
 if(!await faceappDialog({title:'Block this person?',message:(person.display_name||person.username||'This person')+' will disappear from your DMs and neither of you will be able to send direct messages to the other.',confirmLabel:'Block',danger:true}))return;
 const {error}=await db.from('user_blocks').insert({blocker_id:user.id,blocked_id:person.id});
 // A duplicate block already exists; treat it as success instead of attempting an RLS-protected UPDATE.
 if(error&&error.code!=='23505'){showInlineActionMessage('Could not block this person. Please try again.','error');return}
 if(chatChannel){db.removeChannel(chatChannel);chatChannel=null}activeChat=null;
 // Remove every direct thread with this person from the blocker's inbox, including older duplicate threads.
 const {data:mine,error:mineError}=await db.from('conversation_members').select('conversation_id').eq('user_id',user.id);
 let removeIds=[conversationId];
 if(!mineError&&mine?.length){
  const ids=[...new Set(mine.map(x=>x.conversation_id))];
  const [{data:threads,error:threadsError},{data:members,error:membersError}]=await Promise.all([
   db.from('conversations').select('id,kind').in('id',ids).eq('kind','direct'),
   db.from('conversation_members').select('conversation_id,user_id').in('conversation_id',ids)
  ]);
  if(!threadsError&&!membersError){
   const directIds=new Set((threads||[]).map(x=>x.id));
   removeIds=[...new Set((members||[]).filter(x=>x.user_id===person.id&&directIds.has(x.conversation_id)).map(x=>x.conversation_id))];
   if(!removeIds.includes(conversationId))removeIds.push(conversationId);
  }
 }
 const {error:leaveError}=await db.from('conversation_members').delete().eq('user_id',user.id).in('conversation_id',removeIds);
 if(leaveError)showInlineActionMessage('The user was blocked, but some DM threads could not be hidden.','error');else showInlineActionMessage('User blocked. They can no longer message you.','success');
 await messages($('#view'));
}
async function reportChatSpam(conversationId,person){
 const details=await faceappDialog({title:'Report conversation',message:'Tell us briefly why you are reporting this conversation as spam (optional).',kind:'prompt',placeholder:'Add details…',confirmLabel:'Submit'});
 if(details===null)return;
 const {error}=await db.from('user_reports').insert({reporter_id:user.id,reported_user_id:person.id,conversation_id:conversationId,reason:'spam',details:details.trim()});
 if(error){showInlineActionMessage('Could not submit report: '+error.message);return}
 showInlineActionMessage('Report submitted. Thank you for helping keep FACEAPP safe.');
}
async function deleteConversationForMe(id){
 if(!await faceappDialog({title:'Delete conversation?',message:'It will disappear from your inbox, but the other participant may still see their copy.',confirmLabel:'Delete',danger:true}))return;
 const {data:removed,error}=await db.from('conversation_members').delete().eq('conversation_id',id).eq('user_id',user.id).select('conversation_id');
 if(error){showInlineActionMessage('Could not delete conversation. Please try again.','error');return}
 if(!removed||removed.length===0){showInlineActionMessage('This conversation was not removed. Refresh your inbox and try again.','error');return}
 if(activeChat===id){if(chatChannel){db.removeChannel(chatChannel);chatChannel=null}activeChat=null}
 await messages($('#view'));
 showInlineActionMessage('Conversation deleted from your inbox.','success');
}
function bindLongPress(element,action){
 let timer=null,handled=false;
 const cancel=()=>{if(timer){clearTimeout(timer);timer=null}};
 element.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0)return;
  handled=false;cancel();
  timer=setTimeout(()=>{timer=null;handled=true;element.dataset.longPressed='1';action()},550);
 });
 ['pointerup','pointerleave','pointercancel'].forEach(name=>element.addEventListener(name,cancel));
 element.addEventListener('contextmenu',event=>{event.preventDefault();handled=true;element.dataset.longPressed='1';action()});
 element.addEventListener('click',event=>{
  if(handled||element.dataset.longPressed==='1'){event.preventDefault();event.stopImmediatePropagation();handled=false;delete element.dataset.longPressed}
 },true);
}
async function openChat(id,openOptions=false,targetMessageId=null){
 if(chatMessagePollTimer){clearInterval(chatMessagePollTimer);chatMessagePollTimer=null}
 const loadSequence=++chatLoadSequence;
 document.querySelector('.shell')?.classList.add('dm-chat-active');document.querySelectorAll('.shell .top,.shell .mobile-nav').forEach(node=>{node.style.setProperty('display','none','important');node.style.setProperty('visibility','hidden','important');node.style.setProperty('pointer-events','none','important')});
 document.querySelector('.layout')?.classList.add('dm-fullscreen-layout');
 activeChat=id;const view=$('#view');if(!view)return;view.innerHTML='<section class="dm-screen"><div class="dm-loading">Loading conversation…</div></section>';
 let data,participantRows=[];
 const withChatTimeout=(request,label,ms)=>Promise.race([request,new Promise((_,reject)=>setTimeout(()=>reject(new Error(label+' request timed out.')),ms))]);
 const [messageResult,memberResult]=await Promise.allSettled([
  withChatTimeout(db.from('messages').select('id,sender_id,body,created_at').eq('conversation_id',id).order('created_at',{ascending:false}).limit(150),'Messages',15000),
  withChatTimeout(db.from('conversation_members').select('conversation_id,user_id').eq('conversation_id',id),'Conversation members',1800)
 ]);
 if(loadSequence!==chatLoadSequence||activeChat!==id)return;
 const messageFailure=messageResult.status==='rejected'?messageResult.reason:messageResult.value?.error;
 if(messageFailure){
  const message=messageFailure?.message||'Could not load this conversation.';
  view.innerHTML='<section class="dm-screen"><button class="dm-back" id="dmErrorBack" type="button">‹ Back</button><div class="notice">'+esc(message)+'</div><button class="dm-retry" id="dmRetry" type="button">Try again</button></section>';
  $('#dmErrorBack').onclick=()=>messages($('#view'));
  $('#dmRetry').onclick=()=>openChat(id,openOptions);
  return;
 }
 data=(messageResult.value.data||[]).reverse();
 if(memberResult.status==='fulfilled'&&!memberResult.value?.error)participantRows=memberResult.value.data||[];
 else console.warn('Conversation members unavailable; opening messages without participant details:',memberResult.status==='rejected'?memberResult.reason:memberResult.value?.error);
 let participants=[];
 try{participants=await loadChatParticipants(participantRows)}
 catch(profileError){
  if(loadSequence!==chatLoadSequence||activeChat!==id)return;
  console.warn('Chat profiles unavailable; showing messages without profile details:',profileError);
 }
 if(loadSequence!==chatLoadSequence||activeChat!==id)return;
 const people=(participants||[]).map(x=>x.profiles).filter(Boolean),others=people.filter(p=>p.id!==user.id),isGroup=people.length>2;
 markConversationNotificationsRead(id).catch(error=>console.warn('Could not mark chat notifications read:',error));
 const currentChatPrefs=chatPreference(id);const title=isGroup?others.map(p=>p.display_name||p.username||'Member').join(', '):(currentChatPrefs.nickname?.trim()||others[0]?.display_name||others[0]?.username||'Member');
 const identity=people.map(p=>'<div class="chat-person">'+avatar(p)+'<span><b>'+esc(p.display_name||p.username||'FaceApp member')+'</b><small>@'+esc(p.username||'member')+'</small></span></div>').join('');
 const primary=others[0]||people[0]||null;
 const headerIdentity=isGroup?'<div class="dm-group-people">'+identity+'</div>':(primary?'<button class="dm-person-link" id="dmPersonProfile" type="button">'+avatar(primary)+'<span><b>'+esc(currentChatPrefs.nickname?.trim()||primary.display_name||primary.username||'FaceApp member')+'</b><small>@'+esc(primary.username||'member')+'</small>'+activeStatusMarkup(primary)+'</span></button>':'');
 const chatRows=data||[];
 window.__faceappChatMessages=chatRows;
 const chatMessageIds=chatRows.map(m=>m.id);
 let initialMessageReactions=[];
 if(chatMessageIds.length){const reactionResult=await Promise.race([db.from('message_reactions').select('message_id,user_id,emoji,created_at').in('message_id',chatMessageIds),new Promise(resolve=>setTimeout(()=>resolve({data:[],error:{message:'Reaction lookup deferred'}}),250))]);if(reactionResult.error)console.warn('Could not load message reactions:',reactionResult.error.message);else initialMessageReactions=reactionResult.data||[]}
 window.__faceappMessageReactions=initialMessageReactions;
 window.__faceappChatPeople=people;window.__faceappActiveConversationId=id;window.__faceappActiveChatPerson=primary;
 markIncomingMessagesSeen(chatRows).catch(error=>console.warn('Could not mark incoming messages seen:',error));
 const sentIds=chatRows.filter(m=>m.sender_id===user.id).map(m=>m.id);
 let seenMessageIds=new Set();
 if(sentIds.length){const seenResult=await Promise.race([db.from('message_receipts').select('message_id').in('message_id',sentIds),new Promise(resolve=>setTimeout(()=>resolve({data:[],error:{message:'Receipt lookup deferred'}}),250))]);if(seenResult.error)console.warn('Could not load message receipts:',seenResult.error.message);else seenMessageIds=new Set((seenResult.data||[]).map(x=>x.message_id))}
 view.innerHTML='<section class="dm-screen"><header class="dm-topbar"><button class="dm-back" id="dmBack" type="button" aria-label="Back to messages">‹</button><div class="dm-top-identity">'+headerIdentity+(isGroup?'<h3>'+esc(title||'Group chat')+'</h3>':'')+'</div><div class="dm-call-actions">'+(isGroup?'':'<button type="button" class="dm-call-button dm-voice-call-button" id="dmVoiceCall" aria-label="Voice call" title="Voice call"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.1 3.5h3l1.5 4.2-2 1.8a15 15 0 0 0 4.9 4.9l1.8-2 4.2 1.5v3c0 1.1-.9 2-2 2A15.5 15.5 0 0 1 5.1 5.5c0-1.1.9-2 2-2Z"/></svg></button><button type="button" class="dm-call-button dm-video-call-button" id="dmVideoCall" aria-label="Video call" title="Video call"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6.5" width="12.5" height="11" rx="2.2"/><path d="m15.5 10 5-3v10l-5-3"/></svg></button>')+'</div><div class="dm-menu-wrap"><button class="dm-menu-trigger" id="dmMenuTrigger" type="button" aria-label="Conversation options" aria-expanded="false">⋮</button><div class="dm-menu hidden" id="dmMenu"><button type="button" data-dm-action="pin">'+(currentChatPrefs.pinned?'Unpin chat':'Pin chat')+'</button>'+(isGroup?'':'<button type="button" data-dm-action="nickname">Set chat nickname</button>')+'<button type="button" data-dm-action="delete">Delete conversation</button>'+(isGroup?'':'<button type="button" data-dm-action="block">Block user</button><button type="button" data-dm-action="report">Report spam</button>')+'</div></div></header><div class="dm-chat-messages" id="chatMessages">'+chatRows.map(m=>safeChatMessageHtml(m,seenMessageIds.has(m.id),people.find(p=>p.id===m.sender_id)||null)).join('')+'</div><div class="dm-reply-preview hidden" id="replyingTo"><div><b id="replyingToName">Replying to message</b><span id="replyingToText"></span></div><button type="button" id="cancelReply" aria-label="Cancel reply">×</button></div><div class="chat-typing hidden" id="chatTyping" aria-live="polite"><span></span><span></span><span></span><small>typing</small></div><form class="dm-chat-send" id="chatSend"><button class="chat-emoji" type="button" id="chatEmoji" aria-label="Open device emoji keyboard" aria-expanded="false" title="Emoji"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 14.2s1.4 2 4 2 4-2 4-2M8.5 9.5h.01M15.5 9.5h.01"/></svg></button><button class="chat-attach" type="button" id="chatAttach" aria-label="Attach media">＋</button><input type="file" id="chatMediaPicker" accept="image/*,video/*" multiple hidden><input class="field" type="text" name="body" inputmode="text" enterkeyhint="send" autocomplete="off" placeholder="Message…" required><span class="chat-recording-status" id="chatRecordingStatus" hidden aria-live="polite"></span><button class="chat-mic" type="button" id="chatMic" aria-label="Record voice message" title="Record voice message"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.8" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2M8.5 21.2h7"/></svg></button><button class="chat-submit" aria-label="Send message" type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 21 3l-6.5 18-3.2-7.3L3 11.5Zm8.3 2.2L21 3"/></svg></button></form></section>';
 $('#dmBack').onclick=()=>{if(chatChannel){db.removeChannel(chatChannel);chatChannel=null}activeChat=null;messages($('#view'))};
 const profileBtn=$('#dmPersonProfile');if(profileBtn&&primary)profileBtn.onclick=()=>openMemberProfile(primary.id,false);
 if(!isGroup&&primary)window.FaceAppCalls?.setup(id,primary);
 const menuButton=$('#dmMenuTrigger'),menu=$('#dmMenu');
 menuButton.onclick=()=>{menu.classList.toggle('hidden');menuButton.setAttribute('aria-expanded',String(!menu.classList.contains('hidden')))};if(openOptions){menu.classList.remove('hidden');menuButton.setAttribute('aria-expanded','true')}
 menu.querySelector('[data-dm-action="delete"]').onclick=()=>deleteConversationForMe(id);
 const pinAction=menu.querySelector('[data-dm-action="pin"]');if(pinAction)pinAction.onclick=()=>{const prefs=getChatPreferences();prefs[id]={...(prefs[id]||{}),pinned:!currentChatPrefs.pinned};if(saveChatPreferences(prefs)){showInlineActionMessage(prefs[id].pinned?'Chat pinned to the top.':'Chat unpinned.','success');messages($('#view'))}};
 const nicknameAction=menu.querySelector('[data-dm-action="nickname"]');if(nicknameAction&&primary)nicknameAction.onclick=async()=>{const next=await faceappDialog({title:'Set chat nickname',message:'Choose a nickname shown only in your FaceApp inbox on this device.',kind:'prompt',defaultValue:currentChatPrefs.nickname||'',placeholder:'e.g. My love ❤️',confirmLabel:'Save'});if(next===null)return;const prefs=getChatPreferences();prefs[id]={...(prefs[id]||{}),nickname:String(next).trim().slice(0,40)};if(saveChatPreferences(prefs)){showInlineActionMessage(prefs[id].nickname?'Chat nickname saved.':'Chat nickname removed.','success');openChat(id)}};
 const blockAction=menu.querySelector('[data-dm-action="block"]');
 if(blockAction&&primary)blockAction.onclick=()=>blockChatUser(id,primary);
 const reportAction=menu.querySelector('[data-dm-action="report"]');
 if(reportAction&&primary)reportAction.onclick=()=>reportChatSpam(id,primary);
 let replyTarget=null;
 const replyBar=$('#replyingTo'),replyName=$('#replyingToName'),replyText=$('#replyingToText'),chatInput=$('#chatSend input[name="body"]');

 const clearReply=()=>{replyTarget=null;replyBar?.classList.add('hidden');if(replyName)replyName.textContent='Replying to message';if(replyText)replyText.textContent=''};
 if($('#cancelReply'))$('#cancelReply').onclick=clearReply;
 window.__faceappReplyToMessage=message=>{replyTarget=message;const person=(window.__faceappChatPeople||[]).find(p=>p.id===message.sender_id);if(replyName)replyName.textContent='Replying to '+(message.sender_id===user.id?'yourself':(person?.display_name||person?.username||'member'));if(replyText)replyText.textContent=messagePreviewText(message.body).slice(0,120);replyBar?.classList.remove('hidden');chatInput?.focus()};
 const box=$('#chatMessages');if(box)box.scrollTop=box.scrollHeight;
 // Load the complete conversation history in 150-message pages as the user scrolls upward.
 let olderMessagesLoading=false,hasMoreOlderMessages=chatRows.length===150;
 const loadOlderChatMessages=async()=>{
  if(!box||olderMessagesLoading||!hasMoreOlderMessages||activeChat!==id||!chatRows.length)return;
  olderMessagesLoading=true;
  const oldest=window.__faceappChatMessages?.[0]||chatRows[0];
  const previousHeight=box.scrollHeight,previousTop=box.scrollTop;
  try{
   const {data:older,error:olderError}=await withChatTimeout(db.from('messages').select('id,sender_id,body,created_at').eq('conversation_id',id).lt('created_at',oldest.created_at).order('created_at',{ascending:false}).limit(150),'Older messages',15000);
   if(olderError)throw olderError;
   const page=older||[];
   if(page.length<150)hasMoreOlderMessages=false;
   if(!page.length)return;
   const ordered=page.reverse().filter(message=>!chatMessageIds.includes(message.id));
   if(!ordered.length){if(page.length===150)hasMoreOlderMessages=true;return}
   const html=ordered.map(message=>safeChatMessageHtml(message,false,people.find(person=>person.id===message.sender_id)||null)).join('');
   box.insertAdjacentHTML('afterbegin',html);
   chatMessageIds.unshift(...ordered.map(message=>message.id));
   window.__faceappChatMessages=[...ordered,...(window.__faceappChatMessages||[])];
   loadEncryptedChatMedia(box);bindChatMessageActions(box);
   box.scrollTop=previousTop+(box.scrollHeight-previousHeight);
   const olderSentIds=ordered.filter(message=>message.sender_id===user.id).map(message=>message.id);
   if(olderSentIds.length){
    const receipts=await db.from('message_receipts').select('message_id').in('message_id',olderSentIds);
    if(!receipts.error){const seen=new Set((receipts.data||[]).map(row=>row.message_id));for(const messageId of seen){const bubble=box.querySelector('[data-message="'+CSS.escape(messageId)+'"]');const status=bubble?.querySelector('.message-seen-status');if(status){status.classList.add('is-seen');status.classList.remove('is-sent');status.setAttribute('aria-label','Seen')}}}
   }
   const reactionRows=await db.from('message_reactions').select('message_id,user_id,emoji,created_at').in('message_id',ordered.map(message=>message.id));
   if(!reactionRows.error&&reactionRows.data?.length){window.__faceappMessageReactions=[...(window.__faceappMessageReactions||[]),...reactionRows.data];ordered.forEach(message=>renderMessageReactions(message.id))}
  }catch(olderLoadError){console.warn('Could not load older conversation messages:',olderLoadError);showInlineActionMessage('Could not load older messages. Scroll up to try again.','error')}
  finally{olderMessagesLoading=false}
 };
 if(box)box.addEventListener('scroll',()=>{if(box.scrollTop<90)loadOlderChatMessages()},{passive:true});
 if(box&&targetMessageId){
  setTimeout(()=>{if(activeChat!==id)return;const target=box.querySelector('.chat-bubble[data-message="'+CSS.escape(targetMessageId)+'"]');if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('message-reply-target-highlight');setTimeout(()=>target.classList.remove('message-reply-target-highlight'),2200)}else showInlineActionMessage('That message is older than the messages currently loaded. Open the chat and scroll up to find it.')},120);
 }
  const typingNode=$('#chatTyping');let typingTimer=null,lastTypingSent=0,recentlySubmittedBody=null;
  const setComposerValue=(target,value)=>{if(!target)return;const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;if(setter)setter.call(target,value);else target.value=value;try{target.setSelectionRange(value.length,value.length)}catch(error){}target.dispatchEvent(new Event('input',{bubbles:true}));target.dispatchEvent(new Event('change',{bubbles:true}))};
  const sendTyping=async active=>{if(!chatChannel)return;try{await chatChannel.send({type:'broadcast',event:'typing',payload:{user_id:user.id,active}})}catch(error){}};
  chatInput?.addEventListener('compositionend',()=>{if(recentlySubmittedBody&&chatInput.value.trim()===recentlySubmittedBody){setComposerValue(chatInput,'');recentlySubmittedBody=null}});
  chatInput?.addEventListener('input',()=>{if(recentlySubmittedBody&&chatInput.value.trim()&&chatInput.value.trim()!==recentlySubmittedBody)recentlySubmittedBody=null;if(!chatInput.value.trim()){sendTyping(false);return}const now=Date.now();if(now-lastTypingSent>1200){lastTypingSent=now;sendTyping(true)}clearTimeout(typingTimer);typingTimer=setTimeout(()=>sendTyping(false),1800)});
  let pendingVoiceBlob=null,pendingVoiceDuration=0;
  const micButton=$('#chatMic');
  if(micButton){
   let voiceRecorder=null,voiceStream=null,voiceChunks=[],voiceStartedAt=0,voiceTicker=null,voiceStatus=$('#chatRecordingStatus');
   const micIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="2.8" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2M8.5 21.2h7"/></svg>';
   const stopIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
   const stopVoiceUI=()=>{if(voiceTicker){clearInterval(voiceTicker);voiceTicker=null}if(voiceStream){voiceStream.getTracks().forEach(track=>track.stop());voiceStream=null}micButton.classList.remove('is-recording');micButton.innerHTML=micIcon;micButton.setAttribute('aria-label','Record voice message');micButton.title='Record voice message'};
   const updateVoiceTimer=()=>{if(!voiceStatus)return;const seconds=Math.max(0,Math.floor((Date.now()-voiceStartedAt)/1000));voiceStatus.textContent='Recording '+String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0')};
   const startVoiceRecording=async()=>{
    if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){showInlineActionMessage('Voice recording is not supported by this browser.');return}
    try{
     voiceStream=await navigator.mediaDevices.getUserMedia({audio:true});
     const mimeCandidates=['audio/webm;codecs=opus','audio/mp4','audio/webm'];
     const mimeType=mimeCandidates.find(type=>window.MediaRecorder.isTypeSupported?.(type));
     voiceChunks=[];
     voiceRecorder=mimeType?new MediaRecorder(voiceStream,{mimeType}):new MediaRecorder(voiceStream);
     voiceRecorder.ondataavailable=event=>{if(event.data?.size)voiceChunks.push(event.data)};
     voiceRecorder.onerror=()=>{stopVoiceUI();if(voiceStatus){voiceStatus.textContent='Recording failed';voiceStatus.hidden=false}showInlineActionMessage('Voice recording failed. Please try again.')};
     voiceRecorder.onstop=()=>{
      const duration=Math.max(1,Math.round((Date.now()-voiceStartedAt)/1000));
      const blob=new Blob(voiceChunks,{type:voiceRecorder?.mimeType||mimeType||'audio/webm'});
      stopVoiceUI();
      if(!blob.size){if(voiceStatus)voiceStatus.hidden=true;showInlineActionMessage('No audio was captured. Please try again.');return}
      if(blob.size>25*1024*1024){if(voiceStatus)voiceStatus.hidden=true;showInlineActionMessage('That recording is too large. Keep voice messages under 25 MB.');return}
      pendingVoiceBlob=blob;pendingVoiceDuration=duration;
      if(voiceStatus){voiceStatus.textContent='Voice ready · '+String(Math.floor(duration/60)).padStart(2,'0')+':'+String(duration%60).padStart(2,'0')+' — tap send to send';voiceStatus.hidden=false}
      const send=$('#chatSend button[type="submit"]');if(send)send.disabled=false;
      voiceChunks=[];voiceRecorder=null;
     };
     voiceStartedAt=Date.now();voiceRecorder.start(250);micButton.classList.add('is-recording');micButton.innerHTML=stopIcon;micButton.setAttribute('aria-label','Stop recording');micButton.title='Tap to stop recording';if(voiceStatus){voiceStatus.hidden=false;updateVoiceTimer()}voiceTicker=setInterval(updateVoiceTimer,500);
     setTimeout(()=>{if(voiceRecorder?.state==='recording')voiceRecorder.stop()},120000);
    }catch(error){stopVoiceUI();if(voiceStatus)voiceStatus.hidden=true;showInlineActionMessage(error.name==='NotAllowedError'?'Allow microphone access to record a voice message.':(error.message||'Could not access the microphone.'))}
   };
   micButton.onclick=()=>{if(voiceRecorder?.state==='recording'){voiceRecorder.stop();return}startVoiceRecording()};
  }
  const attachButton=$('#chatAttach'),mediaPicker=$('#chatMediaPicker'),chatForm=$('#chatSend'),chatEditor=chatForm?.querySelector('input[name="body"]');let pendingChatMediaFiles=[],pendingChatMediaUrls=[];const chatMediaPreview=document.createElement('div');chatMediaPreview.className='chat-media-compose-preview hidden';chatMediaPreview.style.cssText='display:none;padding:10px 12px;margin:0 12px 8px;border:1px solid rgba(120,150,190,.25);border-radius:16px;background:rgba(255,255,255,.72);gap:8px;align-items:center;overflow-x:auto';chatForm?.parentElement?.insertBefore(chatMediaPreview,chatForm);const clearPendingChatMedia=()=>{pendingChatMediaUrls.forEach(url=>URL.revokeObjectURL(url));pendingChatMediaUrls=[];pendingChatMediaFiles=[];chatMediaPreview.innerHTML='';chatMediaPreview.style.display='none';chatMediaPreview.classList.add('hidden');if(chatEditor){chatEditor.placeholder='Message…';chatEditor.required=true}};if(attachButton&&mediaPicker){attachButton.onclick=()=>{nativeFilePickerOpen=true;mediaPicker.click()};mediaPicker.onchange=()=>{finishNativeFilePicker();const files=[...(mediaPicker.files||[])];mediaPicker.value='';if(!files.length)return;if(files.length>10){showInlineActionMessage('Choose up to 10 photos or videos at a time.');return}if(files.some(file=>file.size>25*1024*1024)){showInlineActionMessage('Each attachment must be 25 MB or smaller.');return}const chatFileMime=file=>{const ext=(String(file.name||'').split('.').pop()||'').toLowerCase();const map={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',avif:'image/avif',heic:'image/heic',heif:'image/heif',mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',ogv:'video/ogg','3gp':'video/3gpp'};const reported=String(file.type||'').split(';')[0].trim().toLowerCase();return reported.startsWith('image/')||reported.startsWith('video/')?reported:(map[ext]||'')};if(files.some(file=>!chatFileMime(file).startsWith('image/')&&!chatFileMime(file).startsWith('video/'))){showInlineActionMessage('Only photos and videos can be attached.');return}clearPendingChatMedia();pendingChatMediaFiles=files;pendingChatMediaUrls=files.map(file=>URL.createObjectURL(file));chatMediaPreview.innerHTML=pendingChatMediaUrls.map((url,index)=>'<div style="flex:0 0 76px;width:76px;height:76px;border-radius:10px;overflow:hidden;background:#dce7f5">'+(chatFileMime(files[index]).startsWith('video/')?'<video src="'+url+'" muted playsinline style="width:100%;height:100%;object-fit:cover"></video>':'<img src="'+url+'" alt="Selected photo" style="width:100%;height:100%;object-fit:cover">')+'</div>').join('')+'<button type="button" id="chatCancelMedia" aria-label="Remove selected media" style="flex:0 0 34px;width:34px;height:34px;border:0;border-radius:50%;font-size:22px">×</button>';chatMediaPreview.style.display='flex';chatMediaPreview.classList.remove('hidden');$('#chatCancelMedia')?.addEventListener('click',clearPendingChatMedia);if(chatEditor){chatEditor.placeholder='Write a caption…';chatEditor.required=false;chatEditor.focus({preventScroll:true})}showInlineActionMessage(files.length+' media item'+(files.length===1?'':'s')+' ready. Add a caption, then tap send.','success')}}$('#chatEmoji')?.addEventListener('click',event=>{
 event.preventDefault();
 const form=$('#chatSend'),editor=form?.querySelector('input[name="body"]');
 if(!form||!editor)return;
 let picker=form.parentElement?.querySelector('.faceapp-chat-emoji-picker');
 if(picker){picker.remove();$('#chatEmoji')?.setAttribute('aria-expanded','false');editor.focus({preventScroll:true});return}
 picker=document.createElement('section');picker.className='faceapp-chat-emoji-picker';picker.setAttribute('role','dialog');picker.setAttribute('aria-label','Choose an emoji');
 const groups=[
  {name:'Smileys',icon:'☺️',items:'😀 😃 😄 😁 😆 😅 😂 🤣 🥲 ☺️ 😊 😇 🙂 🙃 😉 😌 😍 🥰 😘 😗 😙 😚 😋 😛 😝 😜 🤪 🤨 🧐 🤓 😎 🥸 🤩 🥳 😏 😒 😞 😔 😟 😕 🙁 ☹️ 😣 😖 😫 😩 🥺 😢 😭 😤 😠 😡 🤯 😳 🥵 🥶 😱 😨 😰 😥 😓 🤗 🤔 🫣 🤭 🫢 🫡 🤫 🫠 🤥 😶 🫥 😐 🫤 😑 🙄 😬 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 🫨 😵 😵‍💫 🤠 🤑 😈 👿 👹 👺 💀 ☠️ 👻 👽 👾 🤖 💩 🤡 🎃 😺 😸 😹 😻 😼 😽 🙀 😿 😾'.split(' ')},
  {name:'People',icon:'👋',items:'👋 🤚 🖐️ ✋ 🖖 👌 🤌 🤏 ✌️ 🤞 🫰 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ 👍 👎 ✊ 👊 🤛 🤜 👏 🙌 🫶 🤝 🙏 💪 🦾 🦿 🫀 🧠 👀 👁️ 👄 🫆 🫅 🫃 🫄 🧑‍🍼 👶 🧒 👦 👧 🧑 👨 👩 🧓 👴 👵 🙍 🙎 🙅 🙆 💁 🙋 🧏 🙇 🤦 🤷 👮 🕵️ 💂 🥷 👷 🤴 👸 👳 👲 🧕 🤵 👰 🤰 🧑‍⚕️ 👨‍⚕️ 👩‍⚕️ 🧑‍🎓 🧑‍🏫 🧑‍⚖️ 🧑‍🌾 🧑‍🍳 🧑‍🔧 🧑‍🏭 🧑‍💼 🧑‍🔬 🧑‍💻 🧑‍🎤 🧑‍🎨 🧑‍🚀 🧑‍🚒 🧑‍✈️ 🏃 💃 🕺 🧘 🛀 🛌'.split(' ')},
  {name:'Hearts',icon:'❤️',items:'❤️ 🩷 🧡 💛 💚 💙 🩵 💜 🖤 🩶 🤍 🤎 💔 ❤️‍🔥 ❤️‍🩹 💕 💞 💓 💗 💖 💘 💝 💟 ❣️ 💌 💋 💍 💎 🥰 😍 😘 😻'.split(' ')},
  {name:'Animals',icon:'🐻',items:'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🙈 🙉 🙊 🐔 🐧 🐦 🐤 🐣 🦆 🦅 🦉 🦇 🐺 🐗 🐴 🦄 🫎 🐝 🪱 🦋 🐌 🐞 🐜 🪰 🪲 🪳 🦟 🦗 🕷️ 🦂 🐢 🐍 🦎 🦖 🦕 🐙 🦑 🦐 🦞 🦀 🐡 🐠 🐟 🐬 🐳 🐋 🦈 🐊 🐅 🐆 🦓 🦍 🦧 🦣 🐘 🦛 🦏 🐪 🐫 🦒 🦘 🦬 🐃 🐂 🐄 🐎 🐖 🐏 🐑 🦙 🐐 🦌 🐕 🦮 🐩 🐈 🐓 🦃 🦚 🦜 🪽 🪿 🦢 🦩 🕊️ 🐇 🦝 🦨 🦡 🦫 🦦 🦥 🐁 🐀 🐿️ 🦔 🪼 🪸 🪻 🐦‍🔥 🪺'.split(' ')},
  {name:'Nature',icon:'🌿',items:'🌵 🎄 🌲 🌳 🌴 🪵 🌱 🌿 ☘️ 🍀 🎍 🪴 🎋 🍃 🍂 🍁 🪺 🌾 💐 🌷 🪷 🌹 🥀 🌺 🌸 🌼 🌻 🌞 🌝 🌛 🌜 🌚 🌕 🌖 🌗 🌘 🌑 🌒 🌓 🌔 🌙 🌎 🌍 🌏 🪐 💫 ⭐ 🌟 ✨ 🌠 ☄️ 🌈 🌤️ ⛅ 🌥️ 🌦️ 🌧️ ⛈️ 🌩️ 🌨️ ❄️ ☃️ ⛄ 🌬️ 💨 💧 💦 ☔ ☂️ 🌊 🔥'.split(' ')},
  {name:'Food',icon:'🍕',items:'🍏 🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🫐 🍈 🍒 🍑 🥭 🍍 🥥 🥝 🍅 🫒 🥑 🍆 🥔 🥕 🌽 🌶️ 🫑 🥒 🥬 🥦 🧄 🧅 🍄 🥜 🫘 🌰 🍞 🥐 🥖 🫓 🥨 🥯 🥞 🧇 🧀 🍖 🍗 🥩 🥓 🍔 🍟 🍕 🌭 🥪 🌮 🌯 🫔 🥙 🧆 🥚 🍳 🥘 🍲 🫕 🥣 🥗 🍿 🧈 🧂 🥫 🍱 🍘 🍙 🍚 🍛 🍜 🍝 🍠 🍢 🍣 🍤 🍥 🥮 🍡 🥟 🥠 🥡 🦪 🍦 🍧 🍨 🍩 🍪 🎂 🍰 🧁 🥧 🍫 🍬 🍭 🍮 🍯 🍼 🥛 ☕ 🫖 🍵 🍶 🍾 🍷 🍸 🍹 🍺 🧋 🧃 🥤 🧉'.split(' ')},
  {name:'Activities',icon:'⚽',items:'⚽ 🏀 🏈 ⚾ 🥎 🎾 🏐 🏉 🥏 🎱 🪀 🏓 🏸 🏒 🏑 🥍 🏏 🪃 🥅 ⛳ 🪁 🏹 🎣 🤿 🥊 🥋 🎽 🛹 🛼 🛷 ⛸️ 🥌 🎿 ⛷️ 🏂 🏋️ 🤼 🤸 ⛹️ 🤺 🏇 🧘 🏄 🏊 🚣 🧗 🚵 🚴 🏆 🥇 🥈 🥉 🏅 🎖️ 🏵️ 🎗️ 🎫 🎟️ 🎪 🤹 🎭 🩰 🎨 🎬 🎤 🎧 🎼 🎹 🥁 🪘 🪇 🪈 🪉 🎷 🎺 🪗 🎸 🪕 🎻 🎲 ♟️ 🎯 🎳 🎮 🕹️ 🧩 🪅 🪩'.split(' ')},
  {name:'Travel',icon:'🚗',items:'🚗 🚕 🚙 🚌 🚎 🏎️ 🚓 🚑 🚒 🚐 🛻 🚚 🚛 🚜 🏍️ 🛵 🚲 🛴 🛹 🛼 🚏 🛣️ 🛤️ 🚨 🚥 🚦 🛑 🚧 ⚓ 🛟 ⛵ 🛶 🚤 🛳️ ⛴️ 🚢 ✈️ 🛩️ 🛫 🛬 🪂 💺 🚁 🚟 🚠 🚡 🚀 🛸 🌍 🏖️ 🏝️ 🏜️ 🏕️ ⛺ 🏞️ 🏔️ 🗻 🌋 🏟️ 🏛️ 🏗️ 🧱 🏘️ 🏚️ 🏠 🏡 🏢 🏣 🏤 🏥 🏦 🏨 🏩 🏪 🏫 🏬 🏭 🏯 🏰 💒 🗼 🗽 ⛪ 🕌 🛕 🕍 ⛩️ 🌇 🌆 🏙️ 🌃 🌉 🌁'.split(' ')},
  {name:'Objects',icon:'💡',items:'⌚ 📱 📲 💻 🖥️ 🖨️ ⌨️ 🖱️ 🖲️ 💽 💾 💿 📀 📼 🎥 🎞️ 📽️ 🎬 📷 📸 📹 📺 📻 🎙️ 🎚️ 🎛️ 🧭 ⏱️ ⏲️ ⏰ 🕰️ ⌛ ⏳ 📡 🔋 🪫 🔌 💡 🔦 🕯️ 🪔 🧯 🛢️ 💸 💵 💴 💶 💷 💰 💳 🪙 💎 ⚖️ 🪜 🧰 🔧 🔨 ⚒️ 🛠️ ⛏️ 🪚 🔩 ⚙️ 🪛 🧲 💣 🔫 🪃 🏹 🛡️ 🔗 ⛓️ 🧪 🧫 🧬 🔬 🔭 📚 📖 📝 ✏️ ✒️ 🖋️ 🖊️ 🖌️ 🖍️ 📌 📍 📎 🖇️ 📐 📏 ✂️ 🗃️ 🗄️ 🗑️ 🔒 🔓 🔑 🗝️ 🪞 🪟 🛏️ 🛋️ 🪑 🚪 🧸 🪆 🖼️ 🛍️ 🎁 🎈 🎀 🪄 🪅 🧿 🪬 🪭 🪮 🪯 🛜'.split(' ')},
  {name:'Symbols',icon:'💯',items:'💯 🔥 ✨ 💫 💥 💦 💨 💬 🗨️ 🗯️ 💭 💤 ❤️‍🔥 ❗ ❕ ❓ ❔ ‼️ ⁉️ ⚠️ 🚫 ⛔ 🔞 ♻️ 🔰 🔱 ⚜️ 🔆 🔅 ☢️ ☣️ 📴 📳 🈶 🈚 🈸 🈺 🈷️ ✴️ 🆚 💮 🉐 ㊙️ ㊗️ 🆗 🆕 🆙 🆒 🆓 🆖 🆘 🆔 Ⓜ️ 🅿️ 🚾 🛂 🛃 🛄 🛅 🔟 🔢 🔣 🔤 🔡 🔠 🅰️ 🆎 🅱️ 🆑 🅾️ 🆘 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ 🟤 🔴 🟥 🟧 🟨 🟩 🟦 🟪 ⬛ ⬜ ◼️ ◻️ 🔺 🔻 🔸 🔹 🔶 🔷 🔳 🔲 ➡️ ⬅️ ⬆️ ⬇️ ↗️ ↘️ ↙️ ↖️ 🔄 🔃 🔁 🔂 ➕ ➖ ➗ ✖️ ♾️ ™️ ©️ ®️'.split(' ')},
  {name:'Flags',icon:'🏳️‍🌈',items:'🏳️ 🏴 🏁 🚩 🏳️‍🌈 🏳️‍⚧️ 🏴‍☠️ 🇳🇬 🇬🇭 🇿🇦 🇰🇪 🇺🇬 🇹🇿 🇪🇬 🇲🇦 🇩🇿 🇹🇳 🇸🇳 🇨🇮 🇨🇲 🇧🇯 🇳🇪 🇹🇬 🇧🇫 🇱🇷 🇸🇱 🇬🇲 🇬🇳 🇺🇸 🇨🇦 🇬🇧 🇮🇪 🇫🇷 🇩🇪 🇪🇸 🇮🇹 🇵🇹 🇳🇱 🇧🇪 🇨🇭 🇦🇹 🇸🇪 🇳🇴 🇩🇰 🇫🇮 🇵🇱 🇺🇦 🇷🇺 🇹🇷 🇸🇦 🇦🇪 🇶🇦 🇮🇳 🇵🇰 🇧🇩 🇨🇳 🇯🇵 🇰🇷 🇸🇬 🇲🇾 🇮🇩 🇹🇭 🇵🇭 🇦🇺 🇳🇿 🇧🇷 🇦🇷 🇲🇽 🇯🇲 🇹🇹'.split(' ')}
 ];
 let active=0;
 picker.innerHTML='<div class="faceapp-emoji-picker-head"><strong>Emoji</strong><button type="button" aria-label="Close emoji picker">×</button></div><input class="faceapp-emoji-search" type="search" placeholder="Search emoji…" autocomplete="off"><nav class="faceapp-emoji-tabs" aria-label="Emoji categories"></nav><div class="faceapp-emoji-grid"></div>';
 form.insertAdjacentElement('afterend',picker);
 // Hand the keyboard area to the in-app emoji panel; restore the native keyboard after selection/close.
 editor.blur();
 const grid=picker.querySelector('.faceapp-emoji-grid'),tabs=picker.querySelector('.faceapp-emoji-tabs'),search=picker.querySelector('.faceapp-emoji-search');
 // Telegram-derived animated emoji artwork (Telemoji WebP mirror; original Telegram sticker assets remain subject to Telegram terms).
 const emojiAssetMarkup=emoji=>{const points=Array.from(emoji).map(char=>char.codePointAt(0)).filter(point=>point!==0xfe0f);const single=points.length===1;const src=single?'https://saeedtahmtan.github.io/telemoji/webp/animated/U+'+points[0].toString(16).toUpperCase()+'.webp':'';return '<span class="faceapp-emoji-stage">'+(single?'<img class="faceapp-emoji-art" src="'+src+'" alt="" loading="lazy" decoding="async" onerror="this.hidden=true;this.nextElementSibling.hidden=false">':'')+'<span class="faceapp-emoji-fallback"'+(single?' hidden':'')+'>'+emoji+'</span><i class="faceapp-emoji-gloss" aria-hidden="true"></i></span>'};
 const draw=()=>{const query=search.value.trim().toLowerCase();const items=query?groups.flatMap(group=>group.items).filter((emoji,index,array)=>array.indexOf(emoji)===index):groups[active].items;grid.innerHTML=items.map(emoji=>'<button type="button" class="faceapp-emoji-choice" data-emoji="'+emoji+'" aria-label="'+emoji+'">'+emojiAssetMarkup(emoji)+'</button>').join('')||'<span class="faceapp-emoji-empty">No emoji found</span>';tabs.innerHTML=groups.map((group,index)=>'<button type="button" class="'+(index===active?'active':'')+'" data-emoji-category="'+index+'" aria-label="'+group.name+'" title="'+group.name+'">'+emojiAssetMarkup(group.icon)+'</button>').join('')};
 draw();
 tabs.addEventListener('click',e=>{const button=e.target.closest('[data-emoji-category]');if(!button)return;active=Number(button.dataset.emojiCategory);search.value='';draw()});
 let emojiSwipeStart=null,ignoreEmojiClick=false;
 const changeEmojiCategory=step=>{active=(active+step+groups.length)%groups.length;search.value='';draw()};
 grid.addEventListener('pointerdown',event=>{if(event.pointerType==='mouse'&&event.button!==0)return;emojiSwipeStart={x:event.clientX,y:event.clientY}});
 grid.addEventListener('pointerup',event=>{if(!emojiSwipeStart)return;const dx=event.clientX-emojiSwipeStart.x,dy=event.clientY-emojiSwipeStart.y;emojiSwipeStart=null;if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.25){ignoreEmojiClick=true;changeEmojiCategory(dx<0?1:-1);setTimeout(()=>{ignoreEmojiClick=false},350)}});
 grid.addEventListener('pointercancel',()=>{emojiSwipeStart=null});
 grid.addEventListener('click',event=>{if(ignoreEmojiClick){event.preventDefault();event.stopImmediatePropagation()}},true);
 search.addEventListener('input',draw);
 grid.addEventListener('click',e=>{const button=e.target.closest('[data-emoji]');if(!button)return;const emoji=button.dataset.emoji;const start=editor.selectionStart??editor.value.length,end=editor.selectionEnd??start;editor.setRangeText(emoji,start,end,'end');editor.dispatchEvent(new Event('input',{bubbles:true}));editor.blur();});
 picker.querySelector('.faceapp-emoji-picker-head button').onclick=()=>{picker.remove();$('#chatEmoji')?.setAttribute('aria-expanded','false');editor.focus({preventScroll:true})};
 $('#chatEmoji')?.setAttribute('aria-expanded','true');
});
document.addEventListener('pointerdown',event=>{const picker=document.querySelector('.faceapp-chat-emoji-picker');if(picker&&!picker.contains(event.target)&&!event.target.closest('#chatEmoji')){picker.remove();$('#chatEmoji')?.setAttribute('aria-expanded','false')}},{passive:true});
const appendPersistedChatMessage=message=>{if(!message||activeChat!==id)return;const list=$('#chatMessages');if(!list)return;const alreadyPresent=[...list.querySelectorAll('[data-message]')].some(node=>node.dataset.message===String(message.id));if(alreadyPresent)return;if(!chatMessageIds.includes(message.id))chatMessageIds.push(message.id);window.__faceappChatMessages=[...(window.__faceappChatMessages||[]),message];list.insertAdjacentHTML('beforeend',safeChatMessageHtml(message,false,(window.__faceappChatPeople||[]).find(person=>person.id===message.sender_id)||null));loadEncryptedChatMedia(list);bindChatMessageActions(list);list.scrollTop=list.scrollHeight};
$('#chatSend').onsubmit=async e=>{
  e.preventDefault();
  const form=e.currentTarget,input=form.querySelector('input[name="body"]');
  if(form.dataset.sending==='true')return;
  const textBody=String(input?.value||'').trim();
  const voiceBlob=pendingVoiceBlob,voiceDuration=pendingVoiceDuration;
  if(!voiceBlob&&!textBody&&!pendingChatMediaFiles.length)return;
  form.dataset.sending='true';
  const sendButton=form.querySelector('button[type="submit"]');
  if(sendButton)sendButton.disabled=true;
  try{
   sendTyping(false);
   if(primary){
    const {data:blocked,error:blockError}=await db.from('user_blocks').select('blocked_id').eq('blocker_id',user.id).eq('blocked_id',primary.id).maybeSingle();
    if(blockError)throw blockError;
    if(blocked)throw new Error('You blocked this person. Unblock them before sending messages.');
   }
   if(pendingChatMediaFiles.length){const files=[...pendingChatMediaFiles],caption=textBody;const chatFileMime=file=>{const ext=(String(file.name||'').split('.').pop()||'').toLowerCase();const map={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',avif:'image/avif',heic:'image/heic',heif:'image/heif',mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',ogv:'video/ogg','3gp':'video/3gpp'};const reported=String(file.type||'').split(';')[0].trim().toLowerCase();return reported.startsWith('image/')||reported.startsWith('video/')?reported:(map[ext]||'')};const toBase64=value=>btoa(String.fromCharCode(...new Uint8Array(value)));const attachments=[];for(const file of files){const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);const iv=crypto.getRandomValues(new Uint8Array(12));const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,await file.arrayBuffer());const rawKey=await crypto.subtle.exportKey('raw',key);const type=chatFileMime(file);const ext=(file.name.split('.').pop()||(type.startsWith('video/')?'mp4':'jpg')).toLowerCase().replace(/[^a-z0-9]/g,'').slice(0,8);const blob=new Blob([encrypted],{type:'application/octet-stream'});const url=await upload(new File([blob],'chat-'+Date.now()+'-'+crypto.randomUUID()+'.'+ext,{type}),'chat');attachments.push({url,key:toBase64(rawKey),iv:toBase64(iv),type,name:file.name||'Attachment',kind:type.startsWith('video/')?'video':'image'})}attachments[0].caption=caption;const body='FACEAPP_MEDIA::'+encodeURIComponent(JSON.stringify(attachments));const {data:sentMessage,error}=await db.from('messages').insert({conversation_id:id,sender_id:user.id,body}).select('id,sender_id,body,created_at').single();if(error)throw error;appendPersistedChatMessage(sentMessage);clearPendingChatMedia();if(input)setComposerValue(input,'');clearReply();}else if(voiceBlob){
    const type=voiceBlob.type||'audio/webm',extension=type.includes('mp4')?'m4a':type.includes('ogg')?'ogg':'webm';
    const encryptionKey=await crypto.subtle.generateKey({name:'AES-GCM',length:256},true,['encrypt','decrypt']);
    const iv=crypto.getRandomValues(new Uint8Array(12));
    const encryptedData=await crypto.subtle.encrypt({name:'AES-GCM',iv},encryptionKey,await voiceBlob.arrayBuffer());
    const rawKey=await crypto.subtle.exportKey('raw',encryptionKey);
    const toBase64=value=>btoa(String.fromCharCode(...new Uint8Array(value)));
    const encryptedBlob=new Blob([encryptedData],{type});
    const audioFile=new File([encryptedBlob],'voice-'+Date.now()+'.'+extension,{type});
    const url=await upload(audioFile,'voice');
    const body='FACEAPP_VOICE::'+encodeURIComponent(JSON.stringify({url,duration:voiceDuration,type,key:toBase64(rawKey),iv:toBase64(iv)}));
    const {data:sentMessage,error}=await db.from('messages').insert({conversation_id:id,sender_id:user.id,body}).select('id,sender_id,body,created_at').single();
    if(error)throw error;
    appendPersistedChatMessage(sentMessage);
    pendingVoiceBlob=null;pendingVoiceDuration=0;
    const status=$('#chatRecordingStatus');if(status)status.hidden=true;
   }else{
    const reply=replyTarget;
    const body=reply?'FACEAPP_REPLY::'+reply.id+'::'+encodeURIComponent(reply.sender_id===user.id?'You':((window.__faceappChatPeople||[]).find(p=>p.id===reply.sender_id)?.display_name||'Member'))+'::'+encodeURIComponent(messageReplyQuoteText(reply.body).slice(0,120))+'\n'+textBody:textBody;
    const {data:sentMessage,error}=await db.from('messages').insert({conversation_id:id,sender_id:user.id,body}).select('id,sender_id,body,created_at').single();
    if(error)throw error;
    appendPersistedChatMessage(sentMessage);
    if(input&&input.value.trim()===textBody)setComposerValue(input,'');
    clearReply();
   }
   await markConversationNotificationsRead(id);
  }catch(error){
   showInlineActionMessage(error.message||'Could not send message.');
  }finally{
   form.dataset.sending='false';
   if(sendButton)sendButton.disabled=false;
  }
 };
 const chatMessageContainer=$('#chatMessages');
 let activeVoiceAudio=null,activeVoiceButton=null,activeVoiceUrl=null;
 const voicePlayIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10-6.5z" fill="currentColor" stroke="none"/></svg>';
 const voicePauseIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM15 5h4v14h-4z" fill="currentColor" stroke="none"/></svg>';
 const resetVoiceButton=button=>{if(!button)return;button.classList.remove('is-playing');button.innerHTML=voicePlayIcon;button.setAttribute('aria-label','Play voice message');button.title='Play voice message'};
 if(chatMessageContainer)chatMessageContainer.addEventListener('click',async event=>{
  const button=event.target.closest('[data-play-voice]');if(!button||button.disabled)return;
  if(activeVoiceButton===button&&activeVoiceAudio){
   if(activeVoiceAudio.paused){try{await activeVoiceAudio.play();button.innerHTML=voicePauseIcon;button.classList.add('is-playing');button.setAttribute('aria-label','Pause voice message')}catch(error){showInlineActionMessage('Could not play this voice message.')}}
   else{activeVoiceAudio.pause();resetVoiceButton(button)}
   return;
  }
  if(activeVoiceAudio){activeVoiceAudio.pause();resetVoiceButton(activeVoiceButton)}
  if(activeVoiceUrl){URL.revokeObjectURL(activeVoiceUrl);activeVoiceUrl=null}
  button.disabled=true;button.innerHTML='<span class="voice-play-loading" aria-hidden="true"></span>';button.setAttribute('aria-label','Loading voice message');
  try{
   const response=await fetch(button.dataset.voiceUrl);if(!response.ok)throw new Error('Could not load this voice message.');
   const encrypted=await response.arrayBuffer();
   const fromBase64=value=>Uint8Array.from(atob(value),character=>character.charCodeAt(0));
   const key=await crypto.subtle.importKey('raw',fromBase64(button.dataset.voiceKey),{name:'AES-GCM'},false,['decrypt']);
   const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromBase64(button.dataset.voiceIv)},key,encrypted);
   const storedVoiceType=String(button.dataset.voiceType||'').split(';')[0].trim().toLowerCase();
   const responseVoiceType=String(response.headers.get('content-type')||'').split(';')[0].trim().toLowerCase();
   const voiceUrlPath=String(button.dataset.voiceUrl||'').split('?')[0].toLowerCase();
   const bytes=new Uint8Array(clear,0,Math.min(clear.byteLength,16));
   const starts=(...values)=>values.every((value,index)=>bytes[index]===value);
   const detectedVoiceType=starts(0x1a,0x45,0xdf,0xa3)?'audio/webm':starts(0x4f,0x67,0x67,0x53)?'audio/ogg':starts(0x52,0x49,0x46,0x46)&&bytes[8]===0x57&&bytes[9]===0x41&&bytes[10]===0x56&&bytes[11]===0x45?'audio/wav':bytes[4]===0x66&&bytes[5]===0x74&&bytes[6]===0x79&&bytes[7]===0x70?'audio/mp4':'';
   const genericTypes=['','application/octet-stream','binary/octet-stream','audio/octet-stream','audio/x-octet-stream'];
   const usableType=value=>value.startsWith('audio/')&&!genericTypes.includes(value);
   const extensionVoiceType=voiceUrlPath.endsWith('.m4a')||voiceUrlPath.endsWith('.mp4')?'audio/mp4':voiceUrlPath.endsWith('.ogg')||voiceUrlPath.endsWith('.oga')?'audio/ogg':voiceUrlPath.endsWith('.wav')?'audio/wav':'audio/webm';
   const playableVoiceType=detectedVoiceType||(usableType(storedVoiceType)?storedVoiceType:usableType(responseVoiceType)?responseVoiceType:extensionVoiceType);
   activeVoiceUrl=URL.createObjectURL(new Blob([clear],{type:playableVoiceType}));
   activeVoiceAudio=new Audio(activeVoiceUrl);activeVoiceAudio.preload='auto';activeVoiceButton=button;
   activeVoiceAudio.onended=()=>{resetVoiceButton(button);if(activeVoiceUrl)URL.revokeObjectURL(activeVoiceUrl);activeVoiceAudio=null;activeVoiceButton=null;activeVoiceUrl=null};
   activeVoiceAudio.onerror=()=>{resetVoiceButton(button);showInlineActionMessage('Could not play this voice message.');activeVoiceAudio=null;activeVoiceButton=null;if(activeVoiceUrl)URL.revokeObjectURL(activeVoiceUrl);activeVoiceUrl=null};
   await activeVoiceAudio.play();button.innerHTML=voicePauseIcon;button.classList.add('is-playing');button.setAttribute('aria-label','Pause voice message');
  }catch(error){resetVoiceButton(button);showInlineActionMessage(error.message||'Could not play this voice message.')}
  finally{button.disabled=false}
 });
 loadEncryptedChatMedia(chatMessageContainer);bindChatMessageActions(chatMessageContainer);
 if(chatChannel)db.removeChannel(chatChannel);
 chatChannel=db.channel('web-chat-'+id,{config:{broadcast:{self:false}}}).on('broadcast',{event:'typing'},payload=>{const info=payload.payload||{};if(info.user_id===user.id||!typingNode)return;typingNode.classList.toggle('hidden',!info.active);if(info.active){clearTimeout(typingTimer);typingTimer=setTimeout(()=>typingNode.classList.add('hidden'),2600)}}).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+id},async payload=>{if(activeChat!==id)return;const list=$('#chatMessages');if(list&&!list.querySelector('[data-message="'+payload.new.id+'"]')){if(!chatMessageIds.includes(payload.new.id))chatMessageIds.push(payload.new.id);window.__faceappChatMessages=[...(window.__faceappChatMessages||[]),payload.new];list.insertAdjacentHTML('beforeend',messageHtml(payload.new,false));loadEncryptedChatMedia(list);bindChatMessageActions(list);list.scrollTop=list.scrollHeight}if(payload.new.sender_id!==user.id){await markConversationNotificationsRead(id);await markMessageSeen(payload.new)}else{const bubble=list?.querySelector('[data-message="'+payload.new.id+'"] .message-seen-status');if(bubble){bubble.classList.remove('is-seen');bubble.classList.add('is-sent');bubble.setAttribute('aria-label','Sent');bubble.innerHTML='<span class="message-status-ticks" aria-hidden="true">✓</span><span class="message-status-label">Sent</span>'}}}).on('postgres_changes',{event:'DELETE',schema:'public',table:'messages'},payload=>{if(activeChat!==id)return;const messageId=payload.old?.id;if(messageId)document.querySelector('[data-message=\"'+messageId+'\"]')?.remove()}).on('postgres_changes',{event:'INSERT',schema:'public',table:'message_receipts'},payload=>{const receipt=payload.new||{};if(activeChat===id)refreshSentMessageSeen(receipt.message_id)}).on('postgres_changes',{event:'*',schema:'public',table:'message_reactions'},async payload=>{if(activeChat!==id)return;const row=payload.new?.message_id?payload.new:payload.old;if(!row?.message_id||!chatMessageIds.includes(row.message_id))return;const {data:latest,error:loadError}=await db.from('message_reactions').select('message_id,user_id,emoji,created_at').in('message_id',chatMessageIds);if(loadError){console.warn('Could not refresh message reactions:',loadError.message);return}window.__faceappMessageReactions=latest||[];chatMessageIds.forEach(renderMessageReactions)}).subscribe();
 // Realtime can silently miss INSERT events on some mobile sessions. Reconcile with
 // persisted messages so inbox previews and the open conversation stay in sync.
 chatMessagePollTimer=setInterval(async()=>{
  if(activeChat!==id||!$('#chatMessages'))return;
  try{
   const {data:latest,error}=await db.from('messages').select('id,sender_id,body,created_at').eq('conversation_id',id).order('created_at',{ascending:false}).limit(150);
   if(error)throw error;
   const list=$('#chatMessages');if(!list||activeChat!==id)return;
   const orderedLatest=(latest||[]).reverse();
   const missing=orderedLatest.filter(message=>!chatMessageIds.includes(message.id));
   if(!missing.length)return;
   const wasNearBottom=list.scrollHeight-list.scrollTop-list.clientHeight<120;
   for(const message of missing){
    chatMessageIds.push(message.id);
    list.insertAdjacentHTML('beforeend',safeChatMessageHtml(message,false,(window.__faceappChatPeople||[]).find(person=>person.id===message.sender_id)||null));
    if(message.sender_id!==user.id)markMessageSeen(message).catch(error=>console.warn('Could not mark refreshed message seen:',error));
   }
   window.__faceappChatMessages=orderedLatest;
   loadEncryptedChatMedia(list);bindChatMessageActions(list);
   if(wasNearBottom)list.scrollTop=list.scrollHeight;
   if(missing.some(message=>message.sender_id!==user.id))markConversationNotificationsRead(id).catch(error=>console.warn('Could not mark refreshed chat notifications read:',error));
  }catch(error){console.warn('FaceApp message refresh failed:',error?.message||error)}
 },5000);
}
const FACEAPP_REACTION_EMOJIS=['❤️','👍','👎','😂','‼️','😮','😢','🙏','🥰','🫶','🫡','🫠','🥹','🩷','🩵','🩶','🫨','🫪','🫯','🫈','🫍','🛘','🪊','🪎','🧑‍🩰','🔥','🎉','💯','👏','🙌','🤝','👀','😎'];
function messageReactionHtml(messageId){const rows=(window.__faceappMessageReactions||[]).filter(r=>r.message_id===messageId);if(!rows.length)return '<div class="message-reaction-list" data-reaction-list="'+messageId+'" hidden></div>';const grouped=new Map();rows.forEach(r=>{const item=grouped.get(r.emoji)||{emoji:r.emoji,count:0,mine:false};item.count++;if(r.user_id===user.id)item.mine=true;grouped.set(r.emoji,item)});return '<div class="message-reaction-list" data-reaction-list="'+messageId+'">'+[...grouped.values()].map(r=>'<button type="button" class="message-reaction-chip '+(r.mine?'mine':'')+'" data-message-reaction="'+messageId+'" data-emoji="'+esc(r.emoji)+'" aria-label="'+esc(r.emoji)+' reaction, '+r.count+'">'+esc(r.emoji)+' <small>'+r.count+'</small></button>').join('')+'</div>'}
function renderMessageReactions(messageId){const bubble=document.querySelector('[data-message="'+messageId+'"]');if(!bubble)return;const old=bubble.querySelector('[data-reaction-list]');const html=messageReactionHtml(messageId);if(old)old.outerHTML=html;else bubble.insertAdjacentHTML('beforeend',html);bindMessageReactionButtons(bubble)}
async function toggleMessageReaction(messageId,emoji){const existing=(window.__faceappMessageReactions||[]).find(r=>r.message_id===messageId&&r.user_id===user.id);if(existing?.emoji===emoji){const {error}=await db.from('message_reactions').delete().eq('message_id',messageId).eq('user_id',user.id);if(error){showInlineActionMessage('Could not remove reaction: '+error.message,'error');return}}else{if(existing){const {error:removeError}=await db.from('message_reactions').delete().eq('message_id',messageId).eq('user_id',user.id);if(removeError){showInlineActionMessage('Could not update reaction: '+removeError.message,'error');return}}const {error}=await db.from('message_reactions').insert({message_id:messageId,user_id:user.id,emoji});if(error){showInlineActionMessage('Could not add reaction: '+error.message,'error');return}}const {data,error}=await db.from('message_reactions').select('message_id,user_id,emoji,created_at').eq('message_id',messageId);if(!error){window.__faceappMessageReactions=(window.__faceappMessageReactions||[]).filter(r=>r.message_id!==messageId).concat(data||[]);renderMessageReactions(messageId)}}
function bindMessageReactionButtons(container){if(!container)return;container.querySelectorAll('[data-message-reaction]:not([data-reaction-bound])').forEach(button=>{button.dataset.reactionBound='1';button.onclick=e=>{e.stopPropagation();toggleMessageReaction(button.dataset.messageReaction,button.dataset.emoji)}})}
function showMessageActions(message,bubble){const old=document.querySelector('.faceapp-message-actions-overlay');if(old)old.remove();const own=message.sender_id===user.id;const layer=document.createElement('div');layer.className='faceapp-message-actions-overlay';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Message options');const quick=FACEAPP_REACTION_EMOJIS;layer.innerHTML='<section class="faceapp-message-actions-menu"><div class="faceapp-reaction-heading"><div><b>React to message</b><small>Choose an emoji</small></div><span class="faceapp-reaction-spark">✦</span></div><div class="faceapp-message-reaction-quick">'+quick.map(emoji=>'<button type="button" data-message-action="emoji" data-emoji="'+esc(emoji)+'" aria-label="React '+esc(emoji)+'">'+emoji+'</button>').join('')+'<button type="button" class="more-emoji" data-message-action="react" aria-label="More reactions">＋</button></div><div class="faceapp-message-actions-label">Message actions</div><div class="faceapp-message-action-grid"><button type="button" data-message-action="reply"><span>↩</span>Reply</button><button type="button" data-message-action="share"><span>↗</span>Share</button><button type="button" data-message-action="copy"><span>▢</span>Copy</button>'+(own?((!String(message.body||'').startsWith('FACEAPP_'))?'<button type="button" data-message-action="edit"><span>✎</span>Edit</button>':'')+'<button type="button" class="danger" data-message-action="delete"><span>⌫</span>Delete</button>':'')+'</div></section>';document.body.appendChild(layer);const panel=layer.querySelector('.faceapp-message-actions-menu'),rect=bubble.getBoundingClientRect(),panelWidth=Math.min(370,window.innerWidth-24),left=Math.max(12,Math.min(window.innerWidth-panelWidth-12,rect.left+(rect.width-panelWidth)/2)),top=rect.top>180?Math.max(12,rect.top-146):Math.min(window.innerHeight-175,rect.bottom+10);panel.style.position='fixed';panel.style.width=panelWidth+'px';panel.style.left=left+'px';panel.style.top=top+'px';const close=()=>layer.remove();layer.addEventListener('click',e=>{if(e.target===layer)close()});const bindEmoji=container=>container.querySelectorAll('[data-message-action="emoji"]').forEach(button=>button.onclick=async()=>{await toggleMessageReaction(message.id,button.dataset.emoji);close()});bindEmoji(panel);layer.querySelector('[data-message-action="reply"]').onclick=()=>{close();window.__faceappReplyToMessage?.(message)};layer.querySelector('[data-message-action="share"]').onclick=()=>{close();shareChatMessageToFriends(message)};layer.querySelector('[data-message-action="edit"]')?.addEventListener('click',()=>{close();const editor=document.createElement('div');editor.className='faceapp-message-edit-overlay';editor.innerHTML='<form class="faceapp-message-edit-dialog" role="dialog" aria-modal="true" aria-label="Edit message"><label for="faceappEditMessage">Edit message</label><textarea id="faceappEditMessage" maxlength="5000"></textarea><div class="faceapp-message-edit-actions"><button type="button" data-edit-cancel>Cancel</button><button type="submit" class="save">Save</button></div></form>';document.body.appendChild(editor);const form=editor.querySelector('form'),field=editor.querySelector('textarea');field.value=String(message.body||'');field.focus();const dismiss=()=>editor.remove();editor.addEventListener('click',event=>{if(event.target===editor)dismiss()});editor.querySelector('[data-edit-cancel]').onclick=dismiss;form.onsubmit=async event=>{event.preventDefault();const next=field.value.trim();if(!next){field.focus();return}if(next===String(message.body||'')){dismiss();return}const save=form.querySelector('.save');save.disabled=true;const {data:updated,error}=await db.from('messages').update({body:next}).eq('id',message.id).eq('sender_id',user.id).select('id').maybeSingle();if(error||!updated){save.disabled=false;showInlineActionMessage('Could not edit message: '+(error?.message||'Message was not updated.'),'error');return}dismiss();await openChat(message.conversation_id)}});layer.querySelector('[data-message-action="copy"]').onclick=async()=>{const raw=String(message.body||'');const text=raw.replace(/^FACEAPP_REPLY::[^\n]*\n/,'').replace(/^FACEAPP_STORY_REPLY::[^\n]*\n/,'').replace(/^FACEAPP_POST_SHARE::/,'Shared a post on FACEAPP');try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(text);else{const input=document.createElement('textarea');input.value=text;document.body.appendChild(input);input.select();document.execCommand('copy');input.remove()}close();showInlineActionMessage('Message copied.','success')}catch(error){showInlineActionMessage('Could not copy this message.','error')}};const del=layer.querySelector('[data-message-action="delete"]');if(del)del.onclick=async()=>{if(!await faceappDialog({title:'Delete message?',message:'Delete this message for everyone?',confirmLabel:'Delete',danger:true}))return;del.disabled=true;const {data:deleted,error}=await db.from('messages').delete().eq('id',message.id).eq('sender_id',user.id).select('id').maybeSingle();if(error||!deleted){showInlineActionMessage('Could not delete message: '+(error?.message||'Message was not deleted.'),'error');del.disabled=false;return}close();bubble.remove();showInlineActionMessage('Message deleted for everyone.','success')}}
function shareChatMessageToFriends(message){
 const layer=document.createElement('div');layer.className='faceapp-share-overlay';layer.setAttribute('role','dialog');layer.setAttribute('aria-modal','true');layer.setAttribute('aria-label','Share message');
 layer.innerHTML='<section class="faceapp-share-dialog"><header><div><h2>Share message</h2><p>Send this message to your friends</p></div><button type="button" class="faceapp-share-close" aria-label="Close">×</button></header><input class="field faceapp-share-search" type="search" placeholder="Search friends…" autocomplete="off"><div class="faceapp-share-people"><p class="muted small">Loading friends…</p></div><div class="faceapp-share-selection">Select a friend</div><button type="button" class="primary faceapp-share-send" disabled>Share message</button><p class="hint faceapp-share-hint"></p></section>';
 document.body.appendChild(layer);
 const close=()=>layer.remove(),list=layer.querySelector('.faceapp-share-people'),search=layer.querySelector('.faceapp-share-search'),selection=layer.querySelector('.faceapp-share-selection'),send=layer.querySelector('.faceapp-share-send'),hint=layer.querySelector('.faceapp-share-hint'),chosen=new Map();
 layer.querySelector('.faceapp-share-close').onclick=close;layer.addEventListener('click',e=>{if(e.target===layer)close()});
 let friends=[],matches=[];
 const render=()=>{const q=search.value.trim().toLowerCase(),rows=q?matches:friends;list.innerHTML=rows.map(p=>'<button type="button" class="faceapp-share-person '+(chosen.has(p.id)?'selected':'')+'" data-person="'+p.id+'">'+avatar(p)+'<span><b>'+esc(p.display_name||'FACEAPP member')+'</b><small>@'+esc(p.username||'member')+'</small></span><i>'+(chosen.has(p.id)?'✓':'+')+'</i></button>').join('')||'<p class="muted small">No friends found. Search by name or username.</p>';list.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>{const person=[...friends,...matches].find(p=>p.id===b.dataset.person);if(!person)return;if(chosen.has(person.id))chosen.delete(person.id);else chosen.set(person.id,person);selection.textContent=chosen.size?chosen.size+' friend(s) selected':'Select a friend';send.disabled=!chosen.size;render()})};
 (async()=>{const {data:rels,error}=await db.from('friend_requests').select('sender_id,receiver_id').eq('status','accepted').or('sender_id.eq.'+user.id+',receiver_id.eq.'+user.id);if(error){hint.textContent='Could not load friends: '+error.message;return}const ids=[...new Set((rels||[]).map(x=>x.sender_id===user.id?x.receiver_id:x.sender_id).filter(Boolean))];if(ids.length){const {data,error:e}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').in('id',ids).order('display_name');if(e){hint.textContent=e.message;return}friends=data||[]}render()})();
 let timer=null;search.oninput=()=>{clearTimeout(timer);const q=search.value.trim();if(!q){matches=[];render();return}timer=setTimeout(async()=>{const safe=q.replace(/[,%()]/g,' ').trim();const {data,error}=await db.from('profiles').select('id,display_name,username,avatar_url,is_verified').neq('id',user.id).or('display_name.ilike.%'+safe+'%,username.ilike.%'+safe+'%').limit(25);if(error){hint.textContent=error.message;return}matches=data||[];render()},250)};
 send.onclick=async()=>{send.disabled=true;send.textContent='Sharing…';let sent=0,errors=[];for(const p of chosen.values()){try{const conversationId=await openDirectConversation(p.id);const {error}=await db.from('messages').insert({conversation_id:conversationId,sender_id:user.id,body:String(message.body||'')});if(error)throw error;sent++}catch(e){errors.push((p.display_name||p.username||'Friend')+': '+e.message)}}hint.textContent=sent?'Shared with '+sent+' friend(s).'+(errors.length?' Some failed: '+errors.join('; '):''):('Could not share: '+errors.join('; '));send.disabled=!chosen.size;send.textContent='Share message';if(sent&&!errors.length)setTimeout(close,800)};
}
function bindChatMessageActions(container){
 if(!container)return;
 container.querySelectorAll('[data-open-shared-post]').forEach(button=>{button.onclick=async()=>{const postId=button.dataset.openSharedPost;section='Home';await loadSection();setTimeout(()=>{const target=document.querySelector('[data-post="'+postId+'"]');if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('post-notification-highlight');setTimeout(()=>target.classList.remove('post-notification-highlight'),2200)}else showInlineActionMessage('This post may no longer be available in your feed.')},350)}});
 container.querySelectorAll('[data-open-shared-reel]').forEach(button=>{button.onclick=()=>{const reelId=button.dataset.openSharedReel;if(!reelId)return;openReelsAt(reelId)}});
 container.querySelectorAll('[data-reply-target]').forEach(quote=>{quote.onclick=()=>{const id=quote.dataset.replyTarget;const target=container.querySelector('.chat-bubble[data-message="'+CSS.escape(id)+'"]');if(!target){showInlineActionMessage('The original message is not currently loaded. Scroll up to load older messages, then tap the reply again.');return}target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.remove('message-reply-target-highlight');void target.offsetWidth;target.classList.add('message-reply-target-highlight');setTimeout(()=>target.classList.remove('message-reply-target-highlight'),1800)}});
 container.querySelectorAll('.chat-bubble:not([data-tap-actions-bound])').forEach(bubble=>{
  bubble.dataset.tapActionsBound='1';
  let swipeStart=null;
  bubble.addEventListener('pointerdown',event=>{
   if(event.pointerType==='mouse'&&event.button!==0)return;
   swipeStart={x:event.clientX,y:event.clientY};
  });
  bubble.addEventListener('pointerup',event=>{
   if(!swipeStart)return;
   const dx=event.clientX-swipeStart.x,dy=event.clientY-swipeStart.y;swipeStart=null;
   if(dx>48&&Math.abs(dy)<42){
    const id=bubble.dataset.message;
    const message=(window.__faceappChatMessages||[]).find(m=>m.id===id)||{id,sender_id:bubble.classList.contains('mine')?user.id:null,body:bubble.innerText};
    bubble.dataset.suppressTapUntil=String(Date.now()+420);
    bubble.classList.add('message-swipe-replied');setTimeout(()=>bubble.classList.remove('message-swipe-replied'),180);
    window.__faceappReplyToMessage?.(message);
   }
  });
  bubble.addEventListener('pointercancel',()=>{swipeStart=null});
  bindLongPress(bubble,()=>{
   const id=bubble.dataset.message;
   const message=(window.__faceappChatMessages||[]).find(m=>m.id===id)||{id,sender_id:bubble.classList.contains('mine')?user.id:null,body:bubble.innerText};
   showMessageActions(message,bubble);
  });
 });
 bindMessageReactionButtons(container);
}
function messagePreviewText(value){let body=String(value||'');body=body.replace(/^(?:FACEAPP_REPLY::[^\n]*\n|FACEAPP_STORY_REPLY::[^\n]*\n)/,'');if(body.startsWith('FACEAPP_VOICE::'))return 'Voice message';if(body.startsWith('FACEAPP_MEDIA::'))return 'Photo or video';if(body.startsWith('FACEAPP_POST_SHARE::'))return 'Shared a post';return body.replace(/\s+/g,' ').trim()}
function messageReplyQuoteText(value,depth=0){
 let body=String(value||'').replace(/\\n/g,'\n');
 if(depth<6){const match=body.match(/^FACEAPP_REPLY::[^:]+::[^:]*::[^\n]*\n([\s\S]*)$/);if(match)return messageReplyQuoteText(match[1],depth+1);}
 return body.replace(/^FACEAPP_STORY_REPLY::[^\n]*\n/,'').replace(/\s+/g,' ').trim();
}
function faceappChatMimeType(name,kind){const ext=String(name||'').split('.').pop().toLowerCase();const types={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',gif:'image/gif',webp:'image/webp',avif:'image/avif',heic:'image/heic',heif:'image/heif',mp4:'video/mp4',m4v:'video/mp4',mov:'video/quicktime',webm:'video/webm',ogv:'video/ogg','3gp':'video/3gpp'};return types[ext]||(kind==='video'?'video/mp4':'image/jpeg')}
async function loadEncryptedChatMedia(container){if(!container)return;for(const button of container.querySelectorAll('[data-chat-media-url]:not([data-media-ready])')){button.dataset.mediaReady='1';try{const response=await fetch(button.dataset.chatMediaUrl);if(!response.ok)throw new Error('download failed');const encrypted=await response.arrayBuffer();const fromBase64=value=>Uint8Array.from(atob(value),character=>character.charCodeAt(0));const key=await crypto.subtle.importKey('raw',fromBase64(button.dataset.chatMediaKey),{name:'AES-GCM'},false,['decrypt']);const clear=await crypto.subtle.decrypt({name:'AES-GCM',iv:fromBase64(button.dataset.chatMediaIv)},key,encrypted);let type=button.dataset.chatMediaType||'';if(!type||type==='application/octet-stream'||type==='binary/octet-stream')type=faceappChatMimeType(button.dataset.chatMediaName,button.dataset.chatMediaKind);const localUrl=URL.createObjectURL(new Blob([clear],{type}));button.dataset.localMediaUrl=localUrl;button.innerHTML=type.startsWith('video/')?'<video src="'+localUrl+'" controls playsinline preload="metadata"></video>':'<img src="'+localUrl+'" alt="Photo attachment" loading="lazy">';button.onclick=()=>{const media=button.querySelector('img,video');if(media?.tagName==='IMG'){const viewer=document.createElement('div');viewer.className='chat-media-viewer';viewer.innerHTML='<button type="button" aria-label="Close">×</button><img src="'+localUrl+'" alt="Photo attachment">';document.body.appendChild(viewer);viewer.querySelector('button').onclick=()=>viewer.remove();viewer.onclick=event=>{if(event.target===viewer)viewer.remove()}}}}catch(error){button.textContent='Attachment unavailable';button.disabled=true}}}
function renderAnimatedEmojiText(value){
 const text=String(value??'');
 const escapeHtml=typeof esc==='function'?esc:(v=>String(v).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])));
 const segments=typeof Intl!=='undefined'&&Intl.Segmenter
  ?Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text),part=>part.segment)
  :Array.from(text);
 return segments.map(part=>{
  const points=Array.from(part).map(char=>char.codePointAt(0)).filter(point=>point!==0xfe0f);
  if(points.length!==1)return escapeHtml(part);
  const code=points[0].toString(16).toUpperCase();
  const src='https://saeedtahmtan.github.io/telemoji/webp/animated/U+'+code+'.webp';
  return '<img class="chat-inline-animated-emoji" src="'+src+'" alt="'+escapeHtml(part)+'" title="'+escapeHtml(part)+'" loading="lazy" decoding="async" onerror="this.replaceWith(document.createTextNode(this.alt))">';
 }).join('');
}
function renderAnimatedEmojiText(value){
 const text=String(value??'');
 // Emoji animation data is optional; never let a missing optional registry break message rendering.
 if(typeof faceAppEmojiAnimationRegex==='undefined'||!faceAppEmojiAnimationRegex||typeof faceAppEmojiAnimationByEmoji==='undefined'||!faceAppEmojiAnimationByEmoji?.get)return esc(text);
 return text.split(faceAppEmojiAnimationRegex).map(part=>{
  const code=faceAppEmojiAnimationByEmoji.get(part);
  return code?'<img class="chat-inline-animated-emoji" src="https://fonts.gstatic.com/s/e/notoemoji/latest/'+code+'/512.gif" alt="'+esc(part)+'" title="'+esc(part)+'" loading="lazy" decoding="async" onerror="this.replaceWith(document.createTextNode(this.alt))">':esc(part);
 }).join('');
}
function safeChatMessageHtml(message,seen=false,senderProfile=null){
 try{return messageHtml(message,seen,senderProfile)}
 catch(error){
  console.error('FaceApp could not render one chat message:',message?.id,error);
  const text=String(message?.body||'Message could not be displayed.');
  return '<div class="chat-bubble '+(String(message?.sender_id)===String(user?.id)?'mine':'')+'" data-message="'+esc(message?.id||'')+'"><div class="message-body-text">'+esc(text)+'</div><small class="message-meta">Message display fallback</small></div>';
 }
}
function messageHtml(m,seen=false,senderProfile=null){
 const isMine=String(m.sender_id)===String(user.id);
 const original=String(m.body||'').replace(/\\n/g,'\n');let body=original,replyHeaders=[],storyReply=null,replyDepth=0;
 while(replyDepth++<6){
  const match=body.match(/^FACEAPP_REPLY::([^:]+)::([^:]*?)::([^\n]*)\n([\s\S]*)$/);
  if(match){let quotedName='Member',quotedText='';try{quotedName=decodeURIComponent(match[2])||'Member';quotedText=decodeURIComponent(match[3])}catch(e){}const target=(window.__faceappChatMessages||[]).find(row=>String(row.id)===String(match[1]));if(target){const resolvedQuote=messageReplyQuoteText(target.body);if(resolvedQuote)quotedText=resolvedQuote;}const responder=isMine?'You':(senderProfile?.display_name||senderProfile?.username||'A friend');let label;if(isMine){label='You replied to '+(target?.sender_id===user.id?'yourself':quotedName)+"’s message"}else if(target?.sender_id===user.id){label=responder+' replied to your message'}else{label=responder+' replied to '+quotedName+"'s message"}replyHeaders.push('<div class="message-reply-label">'+esc(label)+'</div>');if(quotedText)replyHeaders.push('<button type="button" class="message-reply-context" data-reply-target="'+esc(match[1])+'" aria-label="Jump to replied message"><span>'+esc(quotedText)+'</span></button>');body=match[4];continue}
  const storyReplyMatch=body.match(/^FACEAPP_STORY_REPLY::(image|video)::([^\n]+)\n([\s\S]*)$/);
  if(storyReplyMatch){const header=body.slice(0,body.indexOf('\n'));const fields=header.split('::');storyReply={kind:fields[1],url:fields[2],ownerId:fields.length>=5?fields[3]:'',ownerName:fields.length>=5?fields[4]:(fields[3]||''),reply:storyReplyMatch[3]};}
  break;
 }
 let content,voiceMessage=null;
 if(body.startsWith('FACEAPP_VOICE::')){try{voiceMessage=JSON.parse(decodeURIComponent(body.slice('FACEAPP_VOICE::'.length)))}catch(error){voiceMessage=null}}
 if(voiceMessage?.url&&voiceMessage?.key&&voiceMessage?.iv){content='<div class="voice-message"><span class="voice-message-label">Voice message</span><button type="button" class="voice-message-play" data-play-voice data-voice-url="'+esc(voiceMessage.url)+'" data-voice-key="'+esc(voiceMessage.key)+'" data-voice-iv="'+esc(voiceMessage.iv)+'" data-voice-type="'+esc(voiceMessage.type||'audio/webm')+'">▶ Play voice message</button></div>'}else if(body.startsWith('FACEAPP_VOICE::')){content='<div class="voice-message"><span class="voice-message-label">Voice message unavailable</span></div>'}
 else if(storyReply){const {kind,url,ownerId,ownerName:encodedOwnerName,reply}=storyReply;let ownerName='their';try{if(encodedOwnerName)ownerName=decodeURIComponent(encodedOwnerName)}catch(e){}const senderName=senderProfile?.display_name||senderProfile?.username||'A friend';const sentByCurrentUser=String(m.sender_id)===String(user.id);const storyBelongsToCurrentUser=ownerId?String(ownerId)===String(user.id):!sentByCurrentUser;const label=sentByCurrentUser?(storyBelongsToCurrentUser?'You replied to your own story':'You replied to '+ownerName+"’s story"):(storyBelongsToCurrentUser?senderName+' replied to your story':senderName+' replied to '+ownerName+"’s story");const preview=kind==='video'?'<video class="story-reply-media" src="'+esc(url)+'" muted playsinline preload="metadata"></video>':'<img class="story-reply-media" src="'+esc(url)+'" alt="Story preview" loading="lazy">';content='<div class="story-reply-card"><div class="story-reply-label">'+esc(label)+'</div>'+preview+'<div class="story-reply-text">'+esc(reply)+'</div></div>';
 }else if(body.startsWith('FACEAPP_MEDIA::')){let media=[];try{media=JSON.parse(decodeURIComponent(body.slice('FACEAPP_MEDIA::'.length)))}catch(e){}content='<div class="chat-media-grid">'+(Array.isArray(media)?media.map((item,index)=>'<button type="button" class="chat-media-item" data-chat-media-index="'+index+'" data-chat-media-url="'+esc(item.url)+'" data-chat-media-key="'+esc(item.key)+'" data-chat-media-iv="'+esc(item.iv)+'" data-chat-media-type="'+esc(item.type)+'" data-chat-media-name="'+esc(item.name||'')+'" data-chat-media-kind="'+esc(item.kind||'')+'" aria-label="Open '+((item.kind==='video'||String(item.type||'').startsWith('video/'))?'video':'photo')+' attachment">'+((item.kind==='video'||String(item.type||'').startsWith('video/'))?'<span class="chat-media-video-placeholder">▶ Video</span>':'<span class="chat-media-photo-placeholder">Photo</span>')+'</button>').join(''):'')+'</div>'+(media?.[0]?.caption?'<div class="chat-media-caption">'+esc(media[0].caption)+'</div>':'')}else if(body.startsWith('FACEAPP_POST_SHARE::')){let post=null;try{post=JSON.parse(decodeURIComponent(body.slice('FACEAPP_POST_SHARE::'.length)))}catch(e){}if(post){const senderName=senderProfile?.display_name||senderProfile?.username||'A friend';const label=isMine?'You shared a post':senderName+' shared a post with you';const author='<div class="shared-post-author">'+(post.author_avatar?'<img src="'+esc(post.author_avatar)+'" alt="">':'<span class="shared-post-avatar">f</span>')+'<span><b>'+esc(post.author_name||'FACEAPP member')+'</b><small>@'+esc(post.author_username||'member')+'</small></span></div>';const media=post.media_url?(post.media_type==='video'?'<video class="shared-post-media" src="'+esc(post.media_url)+'" muted playsinline preload="metadata"></video>':'<img class="shared-post-media" src="'+esc(post.media_url)+'" alt="Shared post image" loading="lazy">'):'';content='<button type="button" class="shared-post-card '+(post.media_type==='video'?'shared-reel-card':'')+'" '+(post.media_type==='video'?'data-open-shared-reel="'+esc(post.id)+'"':'data-open-shared-post="'+esc(post.id)+'"')+'><span class="shared-post-label">↗ '+esc(label)+'</span>'+author+(post.body?'<span class="shared-post-excerpt">'+esc(post.body)+'</span>':'')+media+'<span class="shared-post-open">'+(post.media_type==='video'?'▶ Watch reel':'View post on FACEAPP')+'</span></button>'}else content='<div>Shared a post on FACEAPP</div>'}else content='<div class="message-body-text" data-raw-message="'+esc(body)+'">'+renderAnimatedEmojiText(body)+'</div>';
 return '<div class="chat-bubble '+(isMine?'mine':'')+'" data-message="'+m.id+'">'+replyHeaders.join('')+content+'<small class="message-meta"><time>'+new Date(m.created_at).toLocaleTimeString()+'</time>'+(isMine?'<span class="message-seen-status '+(seen?'is-seen':'is-sent')+'" aria-label="'+(seen?'Seen':'Sent')+'"><span class="message-status-ticks" aria-hidden="true">'+(seen?'✓✓':'✓')+'</span><span class="message-status-label">'+(seen?'Seen':'Sent')+'</span></span>':'')+'</small>'+messageReactionHtml(m.id)+'</div>';
}
async function markMessageSeen(message){
 if(!user||!message||message.sender_id===user.id)return false;
 const {error}=await db.from('message_receipts').insert({message_id:message.id,user_id:user.id});
 if(error&&error.code!=='23505'){console.warn('Could not mark message seen:',error.message);return false}
 return true;
}
async function markIncomingMessagesSeen(rows){
 const incoming=(rows||[]).filter(m=>m.sender_id!==user.id);
 if(!incoming.length)return;
 const results=await Promise.all(incoming.map(markMessageSeen));
 return results.some(Boolean);
}
async function refreshSentMessageSeen(messageId){
 const {data,error}=await db.from('message_receipts').select('seen_at').eq('message_id',messageId).limit(1);
 if(error){console.warn('Could not load message seen status:',error.message);return}
 const bubble=document.querySelector('[data-message="'+messageId+'"] .message-seen-status');
 if(bubble&&data?.length){bubble.classList.remove('is-sent');bubble.classList.add('is-seen');bubble.setAttribute('aria-label','Seen');bubble.innerHTML='<span class="message-status-ticks" aria-hidden="true">✓✓</span><span class="message-status-label">Seen</span>'}
}
let authStateInitialized=false;
let startupSession=null;
function showStartupFailure(error){
 const root=document.getElementById('app');if(!root)return;
 const message=String(error?.message||error||'FACEAPP could not finish loading.');
 root.innerHTML='<main role="alert" style="max-width:460px;margin:12vh auto;padding:28px 22px;text-align:center;font:500 15px system-ui;color:var(--ink,#111);background:var(--panel,#fff);border:1px solid var(--line,#ddd);border-radius:22px"><div style="font-size:13px;font-weight:900;letter-spacing:3px">FACEAPP</div><h2 style="margin:18px 0 8px;font-size:24px">We couldn’t load your account</h2><p style="color:var(--muted,#666);line-height:1.6">Your account is safe. This may be a temporary connection problem. Try loading again.</p><p style="font-size:12px;overflow-wrap:anywhere;color:var(--muted,#666)">'+esc(message)+'</p><button id="faceappStartupRetry" type="button" style="width:100%;padding:14px;border:0;border-radius:14px;background:#050505;color:#fff;font-weight:800">Try again</button><button id="faceappStartupSignout" type="button" style="margin-top:10px;padding:10px;border:0;background:transparent;color:inherit;font-weight:700">Sign out</button></main>';
 document.getElementById('faceappStartupRetry')?.addEventListener('click',async()=>{const b=document.getElementById('faceappStartupRetry');if(b){b.disabled=true;b.textContent='Trying…'}try{const result=await Promise.race([db.auth.getSession(),new Promise((_,reject)=>setTimeout(()=>reject(new Error('Session recovery timed out. Check your connection and try again.')),15000))]);if(result.error)throw result.error;await applyAuthSession(result.data?.session||startupSession||null,'RETRY')}catch(retryError){showStartupFailure(retryError)}});
 document.getElementById('faceappStartupSignout')?.addEventListener('click',async()=>{await db.auth.signOut();user=null;profile=null;authStateInitialized=false;authScreen()});
}
async function applyAuthSession(session,eventName='INITIAL_SESSION'){
 const previousUserId=user?.id||null,nextUserId=session?.user?.id||null;
 if(previousUserId&&previousUserId!==nextUserId&&faceappMessageAlertChannel){
  const previousChannel=faceappMessageAlertChannel;faceappMessageAlertChannel=null;faceappMessageAlertUserId=null;
  db.removeChannel(previousChannel);
 }
 startupSession=session||null;authStateInitialized=true;user=session?.user||null;
 // A routine token refresh must not rebuild the app shell. In particular, Android may refresh
 // the Supabase session while the native photo picker is open; rendering here would discard
 // the selected File object and close the media editor before its change handler can run.
 if(previousUserId&&session?.user?.id===previousUserId&&(eventName==='TOKEN_REFRESHED'||nativeFilePickerOpen))return;
 try{
  if(user){
   // Restore the last visited section on reload and auth refresh.
   // Fall back to Home only when this account has no saved section.
   restoreSection();
   initAppHistory();
   // Do not leave the initial FACEAPP boot screen indefinitely when the profile
   // request stalls (for example, on a weak mobile connection).
   let profileLoadTimer;
   try{
    await Promise.race([
     loadProfile(),
     new Promise((_,reject)=>{profileLoadTimer=setTimeout(()=>reject(new Error('Your profile is taking too long to load. Check your connection and try again.')),15000)})
    ]);
   }finally{clearTimeout(profileLoadTimer)}
  }else{section='Home';appHistoryReady=false;profile=null;profileSetupRequired=false}
  render();
 }catch(error){
  console.error('FACEAPP startup failed:',error);
  showStartupFailure(error);
 }
}
db.auth.onAuthStateChange((event,session)=>{
 if(event==='PASSWORD_RECOVERY'){passwordRecoveryScreen();return}
 // Supabase invokes this callback while holding its auth-state lock. Defer all
 // profile/database work until after the callback returns to avoid a startup deadlock.
 authStateInitialized=true;
 startupSession=session||null;
 setTimeout(()=>{applyAuthSession(session,event).catch(showStartupFailure)},0);
});
Promise.race([
 db.auth.getSession(),
 new Promise((_,reject)=>setTimeout(()=>reject(new Error('FaceApp session restoration timed out. Your saved login has not been removed.')),15000))
]).then(async({data,error})=>{
 if(error)throw error;
 if(!authStateInitialized)await applyAuthSession(data?.session||null,'INITIAL_SESSION');
}).catch(error=>{
 console.error('Could not restore FACEAPP session:',error);
 if(!authStateInitialized)showStartupFailure(error);
});
