import 'react-native-url-polyfill/auto';
import React, { useEffect, useState } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { VideoView, useVideoPlayer } from 'expo-video';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text, TextInput, Image, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, Session } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://fmwkjiuvablbsyxvawgz.supabase.co';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_EgA3UtYBLXbkNC-ifOMNHQ_q7Xuw9Mu';
const supabase = url && key ? createClient(url, key, { auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }) : null;

type Post = { id:string; body:string; created_at:string; author_id:string; media_type?:string|null; media_url?:string|null; profiles?:{username?:string;display_name?:string;avatar_url?:string|null}|null };
const tabs = ['Home','Friends','Reels','Messages','Notifications','Menu'] as const;
type Tab = typeof tabs[number];

function VideoPost({uri}:{uri:string}){ const player=useVideoPlayer(uri,p=>{p.loop=true;}); return <VideoView player={player} style={{width:'100%',height:520,borderRadius:14,backgroundColor:'#08090c'}} contentFit="contain" nativeControls/>; }

export default function App() {
 const [session,setSession] = useState<Session|null>(null);
 const [loading,setLoading] = useState(true);
 const [tab,setTab] = useState<Tab>('Home');
 const [email,setEmail] = useState('');
 const [password,setPassword] = useState('');
 const [confirmPassword,setConfirmPassword] = useState('');
 const [name,setName] = useState('');
 const [signupUsername,setSignupUsername] = useState('');
 const [signup,setSignup] = useState(false);
 const [busy,setBusy] = useState(false);
 const [posts,setPosts] = useState<Post[]>([]);
 const [draft,setDraft] = useState('');
 const [pickedImage,setPickedImage] = useState<ImagePicker.ImagePickerAsset|null>(null);
 const [refreshing,setRefreshing] = useState(false);
 const [loadingMore,setLoadingMore] = useState(false);
 const [hasMorePosts,setHasMorePosts] = useState(true);
 const [conversations,setConversations] = useState<any[]>([]);
 const [activeConversation,setActiveConversation] = useState<string|null>(null);
 const [chatMessages,setChatMessages] = useState<any[]>([]);
 const [chatDraft,setChatDraft] = useState('');
 const [recipientUsername,setRecipientUsername] = useState('');
 const [chatBusy,setChatBusy] = useState(false);
 const [memberSearch,setMemberSearch] = useState('');
 const [memberResults,setMemberResults] = useState<any[]>([]);
 const [viewedProfile,setViewedProfile] = useState<any>(null);
 const [viewedProfilePosts,setViewedProfilePosts] = useState<any[]>([]);
 const [incomingRequests,setIncomingRequests] = useState<any[]>([]);
 const [outgoingRequests,setOutgoingRequests] = useState<any[]>([]);
 const [likedPostIds,setLikedPostIds] = useState<string[]>([]);
 const [commentPost,setCommentPost] = useState<string|null>(null);
 const [commentDraft,setCommentDraft] = useState('');
 const [postComments,setPostComments] = useState<any[]>([]);
 const [notifications,setNotifications] = useState<any[]>([]);
 const [verifyName,setVerifyName] = useState('');
 const [verifyReason,setVerifyReason] = useState('');
 const [verifyStatus,setVerifyStatus] = useState<string|null>(null);
 const [isVerified,setIsVerified] = useState(false);
 const [myProfile,setMyProfile] = useState<any>(null);
 const [profileName,setProfileName] = useState('');
 const [profileUsername,setProfileUsername] = useState('');
 const [profileBio,setProfileBio] = useState('');

 useEffect(()=>{ if(!supabase){setLoading(false);return;} supabase.auth.getSession().then(({data})=>{setSession(data.session);setLoading(false)}); const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setSession(s)); return ()=>subscription.unsubscribe(); },[]);
 useEffect(()=>{ if(session) { ensureProfile(); loadPosts(); } },[session]);
 async function ensureProfile(){ if(!supabase||!session)return; const {data}=await supabase.from('profiles').select('id,username,display_name,avatar_url,cover_url,bio,visibility').eq('id',session.user.id).maybeSingle(); const displayName=String(session.user.user_metadata?.display_name||session.user.email?.split('@')[0]||'New member'); const base=(session.user.email?.split('@')[0]||'member').toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,18)||'member'; const username=String(session.user.user_metadata?.username||'').trim().toLowerCase()||base+'_'+session.user.id.slice(0,5); if(!data){ const {error}=await supabase.from('profiles').insert({id:session.user.id,display_name:displayName,username}); if(error) console.warn('Profile setup:',error.message); } else if(!data.username){ const {error}=await supabase.from('profiles').update({username}).eq('id',session.user.id); if(error) console.warn('Username setup:',error.message); } const {data:profile}=await supabase.from('profiles').select('id,username,display_name,avatar_url,cover_url,bio,visibility').eq('id',session.user.id).maybeSingle(); if(profile){setMyProfile(profile);setProfileName(profile.display_name||displayName);setProfileUsername(profile.username||username);setProfileBio(profile.bio||'');} }
 async function loadPosts(){ if(!supabase)return; setRefreshing(true); const {data,error}=await supabase.from('posts').select('id,body,created_at,author_id,media_url,media_type,profiles!posts_author_id_fkey(username,display_name,avatar_url)').order('created_at',{ascending:false}).range(0,39); if(error){const fallback=await supabase.from('posts').select('id,body,created_at,author_id,media_url,media_type').order('created_at',{ascending:false}).range(0,39); const rows=(fallback.data||[]) as Post[];setPosts(rows);setHasMorePosts(rows.length===40);}else{const rows=(data||[]) as Post[];setPosts(rows);setHasMorePosts(rows.length===40);} setRefreshing(false); }
 async function loadMorePosts(){ if(!supabase||loadingMore||refreshing||!hasMorePosts)return;setLoadingMore(true);const start=posts.length;const {data,error}=await supabase.from('posts').select('id,body,created_at,author_id,media_url,media_type,profiles!posts_author_id_fkey(username,display_name,avatar_url)').order('created_at',{ascending:false}).range(start,start+39);let rows:Post[]=[];if(error){const fallback=await supabase.from('posts').select('id,body,created_at,author_id,media_url,media_type').order('created_at',{ascending:false}).range(start,start+39);rows=(fallback.data||[]) as Post[];}else rows=(data||[]) as Post[];setPosts(old=>{const known=new Set(old.map(p=>p.id));return [...old,...rows.filter(p=>!known.has(p.id))];});setHasMorePosts(rows.length===40);setLoadingMore(false); }
 async function authenticate(){ if(!supabase)return; if(!email.trim()||!password){Alert.alert('Missing details','Enter your email address and password.');return;} if(signup&&!name.trim()){Alert.alert('Missing details','Enter your full name.');return;} if(signup&&!/^[a-zA-Z0-9_]{3,24}$/.test(signupUsername.trim().replace(/^@/,''))){Alert.alert('Username','Choose a username with 3–24 letters, numbers or underscores.');return;} if(signup&&password!==confirmPassword){Alert.alert('Passwords do not match','Check both password fields and try again.');return;} if(password.length<8){Alert.alert('Password too short','Use at least 8 characters.');return;} setBusy(true); const result=signup?await supabase.auth.signUp({email:email.trim(),password,options:{data:{display_name:name.trim(),username:signupUsername.trim().toLowerCase().replace(/^@/,'')}}}):await supabase.auth.signInWithPassword({email:email.trim(),password}); setBusy(false); if(result.error)Alert.alert('FaceApp',result.error.message); else if(signup&&!result.data.session)Alert.alert('Check your email','We sent a confirmation link. Verify your email address, then return here to sign in.'); }
 async function resetPassword(){ if(!supabase||!email.trim()){Alert.alert('Reset password','Enter your email address first.');return;} setBusy(true); const {error}=await supabase.auth.resetPasswordForEmail(email.trim()); setBusy(false); Alert.alert(error?'Could not send reset link':'Check your email',error?.message||'If an account exists for this address, a password reset link has been sent.'); }
 async function loadFriendRequests(){
  if(!supabase||!session)return;
  const [{data,error},{data:sent,error:sentError}]=await Promise.all([
   supabase.from('friend_requests').select('id,sender_id,created_at').eq('receiver_id',session.user.id).eq('status','pending').order('created_at',{ascending:false}),
   supabase.from('friend_requests').select('id,receiver_id,status,created_at').eq('sender_id',session.user.id).in('status',['pending','accepted']).order('created_at',{ascending:false})
  ]);
  if(error||sentError){Alert.alert('Friends',(error||sentError)?.message||'Could not load requests.');return;}
  setOutgoingRequests(sent||[]);
  const requests=data||[];
  const senderIds=[...new Set(requests.map((r:any)=>r.sender_id))];
  if(!senderIds.length){setIncomingRequests([]);return;}
  const {data:people, error:peopleError}=await supabase.from('profiles').select('id,username,display_name,avatar_url').in('id',senderIds);
  if(peopleError){setIncomingRequests(requests);return;}
  const profilesById=new Map((people||[]).map((p:any)=>[p.id,p]));
  setIncomingRequests(requests.map((r:any)=>({...r,sender:profilesById.get(r.sender_id)||null})));
 }
 async function searchMembers(){
  if(!supabase||!session||!memberSearch.trim())return;
  const term=memberSearch.trim().replace(/^@/,'');
  const {data,error}=await supabase.from('profiles').select('id,username,display_name,avatar_url,cover_url,bio').or('username.ilike.%'+term+'%,display_name.ilike.%'+term+'%').neq('id',session.user.id).limit(20);
  if(error){Alert.alert('Friends',error.message);return;}
  setMemberResults(data||[]);
 }
 async function openMemberProfile(person:any){
  if(!supabase||!person?.id)return;
  setTab('Friends');
  setViewedProfile(person);
  setViewedProfilePosts([]);
  const [{data:profile,error:profileError},{data:posts,error}]=await Promise.all([
   supabase.from('profiles').select('id,username,display_name,avatar_url,cover_url,bio').eq('id',person.id).maybeSingle(),
   supabase.from('posts').select('id,body,created_at,media_url,media_type').eq('author_id',person.id).order('created_at',{ascending:false}).limit(30)
  ]);
  if(profileError){Alert.alert('Profile',profileError.message);return;}
  if(profile)setViewedProfile(profile);
  if(error){Alert.alert('Profile',error.message);return;}
  setViewedProfilePosts(posts||[]);
 }
 async function findDirectConversation(userId:string){
  if(!supabase||!session)return null;
  const {data:mine,error:mineError}=await supabase.from('conversation_members').select('conversation_id').eq('user_id',session.user.id);
  if(mineError)throw mineError;
  const ids=(mine||[]).map((m:any)=>m.conversation_id);
  if(!ids.length)return null;
  const {data:shared,error:sharedError}=await supabase.from('conversation_members').select('conversation_id').in('conversation_id',ids).eq('user_id',userId);
  if(sharedError)throw sharedError;
  const sharedIds=(shared||[]).map((m:any)=>m.conversation_id);
  if(!sharedIds.length)return null;
  const {data:existing,error}=await supabase.from('conversations').select('id').in('id',sharedIds).eq('kind','direct').limit(1).maybeSingle();
  if(error)throw error;
  return existing?.id||null;
 }
 async function messageMember(userId:string){
  if(!supabase||!session||!userId||userId===session.user.id||chatBusy)return;
  setChatBusy(true);
  try{
   let conversationId=await findDirectConversation(userId);
   if(!conversationId){
    const {data:created,error:createError}=await supabase.from('conversations').insert({kind:'direct',title:null,created_by:session.user.id}).select('id').single();
    if(createError||!created)throw createError||new Error('Could not start a conversation.');
    const {error:memberError}=await supabase.from('conversation_members').insert([
     {conversation_id:created.id,user_id:session.user.id},
     {conversation_id:created.id,user_id:userId}
    ]);
    if(memberError)throw memberError;
    conversationId=created.id;
   }
   setTab('Messages');
   setActiveConversation(conversationId);
   await loadConversations();
  }catch(error:any){
   Alert.alert('Messages',error?.message||'Could not open this conversation.');
  }finally{setChatBusy(false);}
 }
 async function sendFriendRequest(userId:string){
  if(!supabase||!session||userId===session.user.id)return;
  const {data:existing,error:checkError}=await supabase.from('friend_requests').select('id,status').eq('sender_id',session.user.id).eq('receiver_id',userId).maybeSingle();
  if(checkError){Alert.alert('Friend request',checkError.message);return;}
  if(existing?.status==='pending'){Alert.alert('FaceApp','You have already sent this request.');return;}
  if(existing?.status==='accepted'){Alert.alert('FaceApp','You are already friends.');return;}
  if(existing?.id){
   const {error}=await supabase.from('friend_requests').update({status:'pending'}).eq('id',existing.id);
   if(error){Alert.alert('Friend request',error.message);return;}
  }else{
   const {error}=await supabase.from('friend_requests').insert({sender_id:session.user.id,receiver_id:userId,status:'pending'});
   if(error){Alert.alert('Friend request',error.message);return;}
  }
  setOutgoingRequests(old=>[...old.filter(r=>r.receiver_id!==userId),{id:existing?.id||'local-'+userId,receiver_id:userId,status:'pending'}]);
  Alert.alert('FaceApp','Friend request sent.');
 }
 async function answerFriendRequest(id:string,status:'accepted'|'declined'){
  if(!supabase)return;
  const {error}=await supabase.from('friend_requests').update({status}).eq('id',id);
  if(error)Alert.alert('Friends',error.message);else loadFriendRequests();
 }
 async function changeProfilePhoto(kind:'avatar'|'cover'){
  if(!supabase||!session)return;
  const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
  if(!permission.granted){Alert.alert('Permission needed','Allow FaceApp to access your photos.');return;}
  const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,aspect:kind==='avatar'?[1,1]:[16,9],quality:0.85});
  if(result.canceled||!result.assets[0])return;
  setBusy(true);
  try{
   const asset=result.assets[0];const response=await fetch(asset.uri);const blob=await response.blob();
   const ext=(asset.mimeType?.split('/')[1]||'jpg').replace('jpeg','jpg');
   const path=session.user.id+'/'+(kind==='avatar'?'avatars':'covers')+'/'+Date.now()+'.'+ext;
   const {error:uploadError}=await supabase.storage.from('faceapp-media').upload(path,blob,{contentType:asset.mimeType||'image/jpeg',upsert:false});
   if(uploadError)throw uploadError;
   const publicUrl=supabase.storage.from('faceapp-media').getPublicUrl(path).data.publicUrl;
   const field=kind==='avatar'?'avatar_url':'cover_url';
   const {error}=await supabase.from('profiles').update({[field]:publicUrl}).eq('id',session.user.id);
   if(error)throw error;
   setMyProfile((old:any)=>({...old,[field]:publicUrl}));
   Alert.alert('FaceApp',kind==='avatar'?'Profile photo updated.':'Cover photo updated.');
  }catch(e:any){Alert.alert('Upload failed',e.message||'Could not update photo.');}
  finally{setBusy(false);}
 }
 async function saveProfileDetails(){
  if(!supabase||!session)return;
  if(!profileName.trim()||!profileUsername.trim()){Alert.alert('Profile','Display name and username are required.');return;}
  const username=profileUsername.trim().toLowerCase().replace(/^@/,'');
  if(!/^[a-z0-9_]{3,24}$/.test(username)){Alert.alert('Username','Use 3–24 letters, numbers or underscores.');return;}
  const {error}=await supabase.from('profiles').update({display_name:profileName.trim(),username,bio:profileBio.trim()}).eq('id',session.user.id);
  if(error){Alert.alert('Could not save profile',error.message);return;}
  setMyProfile((old:any)=>({...old,display_name:profileName.trim(),username,bio:profileBio.trim()}));
  Alert.alert('FaceApp','Profile details saved.');
 }
 async function loadVerification(){
  if(!supabase||!session)return;
  const [{data:profile},{data:request}] = await Promise.all([
   supabase.from('profiles').select('is_verified').eq('id',session.user.id).maybeSingle(),
   supabase.from('verification_requests').select('status').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(1).maybeSingle()
  ]);
  setIsVerified(!!profile?.is_verified);setVerifyStatus(request?.status||null);
 }
 async function submitVerification(){
  if(!supabase||!session||!verifyName.trim()||!verifyReason.trim()){Alert.alert('Verification','Enter your full name and explain why you’re requesting verification.');return;}
  const {error}=await supabase.from('verification_requests').insert({user_id:session.user.id,full_name:verifyName.trim(),reason:verifyReason.trim()});
  if(error){Alert.alert('Verification',error.message);return;}
  setVerifyStatus('pending');setVerifyName('');setVerifyReason('');Alert.alert('Request submitted','Your verification request has been received for review.');
 }
 async function loadNotifications(){
  if(!supabase||!session)return;
  const {data,error}=await supabase.from('notifications').select('id,kind,body,created_at,read_at').eq('user_id',session.user.id).order('created_at',{ascending:false}).limit(50);
  if(error){Alert.alert('Notifications',error.message);return;}
  const rows=data||[];
  const unreadIds=rows.filter((n:any)=>!n.read_at).map((n:any)=>n.id);
  if(unreadIds.length){
   const readAt=new Date().toISOString();
   const {error:readError}=await supabase.from('notifications').update({read_at:readAt}).in('id',unreadIds).eq('user_id',session.user.id);
   if(!readError){
    setNotifications(rows.map((n:any)=>unreadIds.includes(n.id)?{...n,read_at:readAt}:n));
    return;
   }
  }
  setNotifications(rows);
 }
 async function toggleLike(postId:string){
  if(!supabase||!session)return;
  const liked=likedPostIds.includes(postId);
  if(liked){
   const {error}=await supabase.from('post_reactions').delete().eq('post_id',postId).eq('user_id',session.user.id);
   if(error){Alert.alert('Like',error.message);return;}
   setLikedPostIds(old=>old.filter(id=>id!==postId));
  }else{
   const {error}=await supabase.from('post_reactions').insert({post_id:postId,user_id:session.user.id,reaction:'like'});
   if(error){Alert.alert('Like',error.message);return;}
   setLikedPostIds(old=>[...old,postId]);
  }
 }
 async function openComments(postId:string){
  if(!supabase)return;
  setCommentPost(postId);
  const {data,error}=await supabase.from('comments').select('id,body,author_id,created_at').eq('post_id',postId).order('created_at',{ascending:true});
  if(error){Alert.alert('Comments',error.message);return;}
  setPostComments(data||[]);
 }
 async function sendComment(){
  if(!supabase||!session||!commentPost||!commentDraft.trim())return;
  const {error}=await supabase.from('comments').insert({post_id:commentPost,author_id:session.user.id,body:commentDraft.trim()});
  if(error){Alert.alert('Comment',error.message);return;}
  setCommentDraft('');await openComments(commentPost);
 }
 async function loadConversations(){
  if(!supabase||!session)return;
  const {data:members,error}=await supabase.from('conversation_members').select('conversation_id').eq('user_id',session.user.id);
  if(error){Alert.alert('Messages',error.message);return;}
  const ids=(members||[]).map((m:any)=>m.conversation_id);
  if(!ids.length){setConversations([]);return;}
  const {data,error:convError}=await supabase.from('conversations').select('id,kind,title,updated_at').in('id',ids).order('updated_at',{ascending:false});
  if(convError){Alert.alert('Messages',convError.message);return;}
  const conversationRows=data||[];
  const {data:allMembers,error:membersError}=await supabase.from('conversation_members').select('conversation_id,user_id').in('conversation_id',ids).neq('user_id',session.user.id);
  if(membersError){setConversations(conversationRows);return;}
  const otherIds=[...new Set((allMembers||[]).map((m:any)=>m.user_id))];
  const {data:people,error:peopleError}=otherIds.length?await supabase.from('profiles').select('id,display_name,username,avatar_url').in('id',otherIds):{data:[],error:null};
  if(peopleError){setConversations(conversationRows);return;}
  const peopleById=new Map((people||[]).map((p:any)=>[p.id,p]));
  const membersByConversation=new Map<string,any[]>();
  (allMembers||[]).forEach((m:any)=>{const list=membersByConversation.get(m.conversation_id)||[];const person=peopleById.get(m.user_id);if(person)list.push(person);membersByConversation.set(m.conversation_id,list);});
  setConversations(conversationRows.map((conv:any)=>({...conv,participants:membersByConversation.get(conv.id)||[]})));
 }
 async function loadMessages(conversationId:string){
  if(!supabase)return;
  const {data,error}=await supabase.from('messages').select('id,conversation_id,sender_id,body,created_at').eq('conversation_id',conversationId).order('created_at',{ascending:true}).limit(100);
  if(error){Alert.alert('Messages',error.message);return;}
  setChatMessages(data||[]);
 }
 async function startChat(){
  if(!supabase||!session||!recipientUsername.trim())return;
  setChatBusy(true);
  const handles=recipientUsername.split(',').map(v=>v.trim().replace(/^@/,'')).filter(Boolean);
  const {data:people,error:peopleError}=await supabase.from('profiles').select('id,username,display_name').in('username',handles);
  if(peopleError||!people||people.length!==handles.length){setChatBusy(false);Alert.alert('FaceApp','One or more usernames could not be found.');return;}
  if(people.some((p:any)=>p.id===session.user.id)){setChatBusy(false);Alert.alert('FaceApp','Remove your own username from the participants.');return;}
  const kind=people.length>1?'group':'direct';
  if(kind==='direct'){
   try{
    const existingId=await findDirectConversation(people[0].id);
    if(existingId){
     setChatBusy(false);setRecipientUsername('');setActiveConversation(existingId);await loadConversations();return;
    }
   }catch(error:any){setChatBusy(false);Alert.alert('Messages',error?.message||'Could not check existing conversations.');return;}
  }
  const {data:created,error:createError}=await supabase.from('conversations').insert({kind,title:kind==='group'?'Group chat':null,created_by:session.user.id}).select('id').single();
  if(createError||!created){setChatBusy(false);Alert.alert('FaceApp',createError?.message||'Could not start chat.');return;}
  const participants=[{conversation_id:created.id,user_id:session.user.id},...people.map((p:any)=>({conversation_id:created.id,user_id:p.id}))];
  const {error:memberError}=await supabase.from('conversation_members').insert(participants);
  setChatBusy(false);
  if(memberError){Alert.alert('FaceApp',memberError.message);return;}
  setRecipientUsername('');setActiveConversation(created.id);await loadConversations();
 }
 async function sendMessage(){
  if(!supabase||!session||!activeConversation||!chatDraft.trim())return;
  const body=chatDraft.trim();setChatDraft('');
  const {error}=await supabase.from('messages').insert({conversation_id:activeConversation,sender_id:session.user.id,body});
  if(error){setChatDraft(body);Alert.alert('Message not sent',error.message);return;}
  await loadMessages(activeConversation);
 }
 useEffect(()=>{if(tab==='Messages'&&!activeConversation)loadConversations();if(tab==='Friends')loadFriendRequests();if(tab==='Notifications')loadNotifications();if(tab==='Menu')loadVerification();},[tab,activeConversation]);
 useEffect(()=>{
  if(!supabase||!activeConversation)return;
  loadMessages(activeConversation);
  const channel=supabase.channel('faceapp-chat-'+activeConversation).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'conversation_id=eq.'+activeConversation},(payload:any)=>setChatMessages((old:any[])=>old.some(m=>m.id===payload.new.id)?old:[...old,payload.new])).subscribe();
  return ()=>{supabase.removeChannel(channel);};
 },[activeConversation]);
 useEffect(()=>{
  if(!supabase||!session||tab!=='Messages'||activeConversation)return;
  const channel=supabase.channel('faceapp-inbox-'+session.user.id).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages'},()=>{loadConversations();}).subscribe();
  return ()=>{supabase.removeChannel(channel);};
 },[tab,activeConversation,session?.user.id]);
 async function chooseImage(){
  const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
  if(!permission.granted){Alert.alert('Permission needed','Allow FaceApp to access your photos to attach an image.');return;}
  const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:true,quality:0.82});
  if(!result.canceled&&result.assets[0])setPickedImage(result.assets[0]);
 }
 async function chooseVideo(){
  const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();
  if(!permission.granted){Alert.alert('Permission needed','Allow FaceApp to access your videos.');return;}
  const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['videos'],allowsEditing:false,quality:0.82,videoMaxDuration:90});
  if(!result.canceled&&result.assets[0])setPickedImage(result.assets[0]);
 }
 async function publish(){
  if(!supabase||!session||(!draft.trim()&&!pickedImage))return;
  setBusy(true);
  let media_url:string|null=null;
  if(pickedImage){
   try{
    const response=await fetch(pickedImage.uri);const blob=await response.blob();
    const ext=(pickedImage.mimeType?.split('/')[1]||'jpg').replace('jpeg','jpg');
    const path=session.user.id+'/'+Date.now()+'.'+ext;
    const {error:uploadError}=await supabase.storage.from('faceapp-media').upload(path,blob,{contentType:pickedImage.mimeType||'image/jpeg',upsert:false});
    if(uploadError)throw uploadError;
    media_url=supabase.storage.from('faceapp-media').getPublicUrl(path).data.publicUrl;
   }catch(e:any){setBusy(false);Alert.alert('Upload failed',e.message||'Could not upload image.');return;}
  }
  const {error}=await supabase.from('posts').insert({author_id:session.user.id,body:draft.trim(),audience:'public',media_url,media_type:pickedImage?(pickedImage.type==='video'?'video':'image'):null});
  setBusy(false);
  if(error)Alert.alert('Could not publish',error.message);else{setDraft('');setPickedImage(null);loadPosts();}
 }
 if(loading)return <View style={s.center}><ActivityIndicator size="large" color="#111111"/></View>;
 if(!supabase)return <View style={s.center}><Text style={s.logo}>FACEAPP</Text><Text style={s.muted}>Add your Supabase URL and publishable key to mobile/.env to connect this app.</Text></View>;
 if(!session)return <SafeAreaView style={s.auth}><StatusBar barStyle="dark-content"/><KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={s.authInner}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.authContent}><Text style={s.logo}>FACEAPP</Text><Text style={s.tagline}>Meet. Connect. Belong.</Text><Text style={s.heading}>{signup?'Create your account':'Sign in'}</Text><Text style={s.authIntro}>{signup?'Create an account to connect, share and communicate.':'Enter your account details to continue.'}</Text>{signup&&<><Text style={s.fieldLabel}>Full name</Text><TextInput value={name} onChangeText={setName} placeholder="Enter your full name" autoCapitalize="words" style={s.input}/><Text style={s.fieldLabel}>Username</Text><TextInput value={signupUsername} onChangeText={setSignupUsername} placeholder="Choose a username" autoCapitalize="none" autoCorrect={false} style={s.input}/></>}<Text style={s.fieldLabel}>Email address</Text><TextInput value={email} onChangeText={setEmail} placeholder="you@example.com" autoCapitalize="none" keyboardType="email-address" style={s.input}/><Text style={s.fieldLabel}>Password</Text><TextInput value={password} onChangeText={setPassword} placeholder="At least 8 characters" secureTextEntry style={s.input}/>{signup&&<><Text style={s.fieldLabel}>Confirm password</Text><TextInput value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Enter your password again" secureTextEntry style={s.input}/><Text style={s.helper}>Use at least 8 characters. Your password must match in both fields.</Text></>}{!signup&&<TouchableOpacity onPress={resetPassword} disabled={busy} style={s.forgotWrap}><Text style={s.forgot}>Forgot password?</Text></TouchableOpacity>}<TouchableOpacity style={s.primary} onPress={authenticate} disabled={busy}><Text style={s.primaryText}>{busy?'Please wait…':signup?'Create account':'Sign in'}</Text></TouchableOpacity><TouchableOpacity onPress={()=>{setSignup(!signup);setPassword('');setConfirmPassword('');setSignupUsername('');}}><Text style={s.switch}>{signup?'Already have an account? Sign in':'Don’t have an account? Create one'}</Text></TouchableOpacity></ScrollView></KeyboardAvoidingView></SafeAreaView>;
 return <SafeAreaView style={s.app}><StatusBar barStyle="light-content"/><View style={s.header}><Text style={s.logoSmall}>FACEAPP</Text><View style={s.headerActions}><Text style={s.headerIcon}>⌕</Text><TouchableOpacity onPress={()=>setTab('Home')}><Text style={s.headerIcon}>＋</Text></TouchableOpacity></View></View><ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.topNav} contentContainerStyle={s.topNavContent}>{tabs.map(t=><TouchableOpacity key={t} accessibilityRole="button" accessibilityState={{selected:tab===t}} onPress={()=>setTab(t)} style={[s.topNavItem,tab===t&&s.topNavItemActive]}><Text style={[s.topNavIcon,tab===t&&s.topNavTextActive]}>{({Home:'⌂',Friends:'♙',Reels:'▷',Messages:'◌',Notifications:'♢',Menu:'☰'} as Record<Tab,string>)[t]}</Text><Text style={[s.topNavText,tab===t&&s.topNavTextActive]}>{t}</Text></TouchableOpacity>)}</ScrollView>
 <View style={s.pageTitle}><Text style={s.heading}>{tab==='Home'?'Your world':tab}</Text><Text style={s.muted}>{tab==='Home'?'Discover what your people are sharing.':'Connect with people and communities.'}</Text></View>
 {tab==='Friends'?<ScrollView contentContainerStyle={{padding:16}}>
 {viewedProfile?<><TouchableOpacity onPress={()=>setViewedProfile(null)}><Text style={s.switch}>← Back to people</Text></TouchableOpacity><View style={[s.profileCard,{marginTop:14}]}><View style={s.coverPhoto}>{viewedProfile.cover_url?<Image source={{uri:viewedProfile.cover_url}} style={s.coverImage}/>:<Text style={s.coverPlaceholder}>FACEAPP COVER</Text>}</View><View style={s.profileAvatarWrap}>{viewedProfile.avatar_url?<Image source={{uri:viewedProfile.avatar_url}} style={s.profileAvatar}/>:<View style={s.profileAvatarFallback}><Text style={s.profileAvatarInitial}>{(viewedProfile.display_name||viewedProfile.username||'F').slice(0,1).toUpperCase()}</Text></View>}</View><Text style={s.profileDisplayName}>{viewedProfile.display_name||viewedProfile.username||'FaceApp member'}</Text><Text style={s.muted}>@{viewedProfile.username||'member'}</Text>{viewedProfile.bio?<Text style={[s.postBody,{marginTop:10,marginBottom:0}]}>{viewedProfile.bio}</Text>:null}<View style={{flexDirection:'row',gap:8,marginTop:14}}><TouchableOpacity onPress={()=>messageMember(viewedProfile.id)} disabled={chatBusy} style={[s.primary,{flex:1,marginTop:0,opacity:chatBusy?0.65:1}]}><Text style={s.primaryText}>{chatBusy?'Opening…':'Message'}</Text></TouchableOpacity><TouchableOpacity disabled={!!outgoingRequests.find(r=>r.receiver_id===viewedProfile.id)} onPress={()=>sendFriendRequest(viewedProfile.id)} style={[outgoingRequests.find(r=>r.receiver_id===viewedProfile.id)?s.secondary:s.primary,{flex:1,marginTop:0}]}><Text style={outgoingRequests.find(r=>r.receiver_id===viewedProfile.id)?s.secondaryText:s.primaryText}>{outgoingRequests.find(r=>r.receiver_id===viewedProfile.id)?.status==='accepted'?'Friends':outgoingRequests.find(r=>r.receiver_id===viewedProfile.id)?'Requested':'Add friend'}</Text></TouchableOpacity></View></View><Text style={[s.composerLabel,{marginTop:24,marginBottom:12}]}>Posts</Text>{viewedProfilePosts.length===0?<Text style={s.muted}>No posts yet.</Text>:viewedProfilePosts.map(post=><View key={post.id} style={s.post}>{post.media_url?<Image source={{uri:post.media_url}} style={{width:'100%',height:220,borderRadius:12}} resizeMode="cover"/>:null}{post.body?<Text style={s.postBody}>{post.body}</Text>:null}<Text style={s.muted}>{new Date(post.created_at).toLocaleString()}</Text></View>)}</>:<><Text style={s.composerLabel}>Find people</Text><View style={{flexDirection:'row',gap:8,alignItems:'center'}}><TextInput value={memberSearch} onChangeText={setMemberSearch} placeholder="Search by name or username" autoCapitalize="none" style={[s.input,{flex:1,marginTop:10}]}/><TouchableOpacity onPress={searchMembers} style={[s.primary,{marginTop:10,paddingHorizontal:16}]}><Text style={s.primaryText}>Search</Text></TouchableOpacity></View>
 {memberResults.map(person=>{const sent=outgoingRequests.find(r=>r.receiver_id===person.id);return <View key={person.id} style={[s.post,{marginTop:10,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:12}]}><TouchableOpacity onPress={()=>openMemberProfile(person)} style={{flex:1,flexDirection:'row',alignItems:'center',gap:12}}>{person.avatar_url?<Image source={{uri:person.avatar_url}} style={{width:46,height:46,borderRadius:24,backgroundColor:'#111827'}}/>:<View style={{width:46,height:46,borderRadius:24,backgroundColor:'#155EEF',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#fff',fontWeight:'900',fontSize:17}}>{(person.display_name||person.username||'F').slice(0,1).toUpperCase()}</Text></View>}<View style={{flex:1}}><Text style={s.postName}>{person.display_name||person.username||'FaceApp member'}</Text><Text style={s.muted}>@{person.username||'member'}</Text></View></TouchableOpacity><TouchableOpacity disabled={!!sent} onPress={()=>sendFriendRequest(person.id)} style={[sent?s.secondary:s.primary,{marginTop:0,paddingHorizontal:12,paddingVertical:9}]}><Text style={sent?s.secondaryText:s.primaryText}>{sent?.status==='accepted'?'Friends':sent?'Requested':'Add'}</Text></TouchableOpacity></View>})}</>}
 <Text style={[s.composerLabel,{marginTop:26,marginBottom:12}]}>Friend requests</Text>
 {incomingRequests.length===0?<Text style={s.muted}>No pending friend requests.</Text>:incomingRequests.map(req=><View key={req.id} style={[s.post,{marginBottom:9}]}><TouchableOpacity onPress={()=>req.sender&&openMemberProfile(req.sender)}><Text style={s.postName}>{req.sender?.display_name||req.sender?.username||'FaceApp member'}</Text><Text style={s.muted}>@{req.sender?.username||'member'}</Text></TouchableOpacity><View style={{flexDirection:'row',gap:8}}><TouchableOpacity onPress={()=>answerFriendRequest(req.id,'accepted')} style={[s.primary,{flex:1}]}><Text style={s.primaryText}>Accept</Text></TouchableOpacity><TouchableOpacity onPress={()=>answerFriendRequest(req.id,'declined')} style={[s.secondary,{flex:1,marginTop:18}]}><Text style={s.secondaryText}>Decline</Text></TouchableOpacity></View></View>)}
 </ScrollView>:tab==='Notifications'?<ScrollView contentContainerStyle={{padding:16}}>{notifications.length===0?<Text style={s.muted}>You’re all caught up. New activity will appear here.</Text>:notifications.map(n=><View key={n.id} style={[s.post,!n.read_at&&{borderColor:'#155EEF',borderWidth:1}]}><View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:8}}><Text style={s.postName}>{n.kind.replace(/_/g,' ')}</Text>{!n.read_at?<Text style={{color:'#155EEF',fontSize:11,fontWeight:'700'}}>NEW</Text>:null}</View><Text style={s.postBody}>{n.body}</Text><Text style={s.muted}>{new Date(n.created_at).toLocaleString()}</Text></View>)}</ScrollView>:tab==='Messages'?(activeConversation?<View style={{flex:1,padding:14}}>
 <TouchableOpacity onPress={()=>setActiveConversation(null)}><Text style={s.switch}>← All conversations</Text></TouchableOpacity>
 <FlatList style={{flex:1}} data={chatMessages} keyExtractor={m=>m.id} contentContainerStyle={{paddingVertical:14}} ListEmptyComponent={<Text style={s.muted}>No messages yet. Say hello.</Text>} renderItem={({item})=><View style={{alignSelf:item.sender_id===session.user.id?'flex-end':'flex-start',backgroundColor:item.sender_id===session.user.id?'#111111':'#fff',borderRadius:16,padding:12,marginVertical:5,maxWidth:'85%'}}><Text style={{color:item.sender_id===session.user.id?'#fff':'#15171b',fontSize:14}}>{item.body}</Text><Text style={{color:item.sender_id===session.user.id?'#eeeeee':'#9298a3',fontSize:9,marginTop:5}}>{new Date(item.created_at).toLocaleTimeString()}</Text></View>}/>
 <View style={{flexDirection:'row',alignItems:'center',gap:8}}><TextInput value={chatDraft} onChangeText={setChatDraft} placeholder="Write a message…" style={[s.input,{flex:1,marginTop:0}]}/><TouchableOpacity onPress={sendMessage} style={[s.primary,{marginTop:0,paddingHorizontal:18}]}><Text style={s.primaryText}>Send</Text></TouchableOpacity></View>
 </View>:<ScrollView contentContainerStyle={{padding:16}}>
 <Text style={s.composerLabel}>Start a conversation</Text><View style={{flexDirection:'row',gap:8,alignItems:'center'}}><TextInput value={recipientUsername} onChangeText={setRecipientUsername} placeholder="Username(s), comma separated for groups" autoCapitalize="none" style={[s.input,{flex:1,marginTop:10}]}/><TouchableOpacity onPress={startChat} disabled={chatBusy||!recipientUsername.trim()} style={[s.primary,{marginTop:10,paddingHorizontal:16}]}><Text style={s.primaryText}>{chatBusy?'…':'Start'}</Text></TouchableOpacity></View>
 <Text style={[s.composerLabel,{marginTop:26,marginBottom:12}]}>Your conversations</Text>
 {conversations.length===0?<Text style={s.muted}>No conversations yet. Start one using a member username, or enter several for a group.</Text>:conversations.map(conv=><TouchableOpacity key={conv.id} onPress={()=>setActiveConversation(conv.id)} style={[s.post,{marginBottom:9,flexDirection:'row',alignItems:'center',gap:12}]}>{conv.participants?.[0]?.avatar_url?<Image source={{uri:conv.participants[0].avatar_url}} style={{width:46,height:46,borderRadius:23,backgroundColor:'#20242c'}}/>:<View style={{width:46,height:46,borderRadius:23,backgroundColor:'#20242c',alignItems:'center',justifyContent:'center'}}><Text style={{color:'#fff',fontWeight:'700'}}>{(conv.participants?.[0]?.display_name||conv.title||'F').slice(0,1).toUpperCase()}</Text></View>}<View style={{flex:1}}><Text style={s.postName}>{conv.title||(conv.kind==='group'?'Group conversation':conv.participants?.[0]?.display_name||'Direct conversation')}</Text>{conv.participants?.[0]?.username?<Text style={s.muted}>@{conv.participants[0].username}{conv.participants.length>1?' · +'+(conv.participants.length-1)+' more':''}</Text>:null}<Text style={s.muted}>{new Date(conv.updated_at).toLocaleString()}</Text></View></TouchableOpacity>)}
 </ScrollView>):tab==='Reels'?<FlatList data={posts.filter(p=>p.media_type==='video'&&!!p.media_url)} keyExtractor={p=>p.id} contentContainerStyle={{padding:14}} ListEmptyComponent={<View style={s.empty}><Text style={s.emptyTitle}>Reels are ready for creators</Text><Text style={s.muted}>Short videos shared by FaceApp members will appear here.</Text></View>} renderItem={({item})=><View style={[s.post,{padding:10}]}><VideoPost uri={item.media_url!}/><TouchableOpacity onPress={()=>item.profiles&&openMemberProfile({...item.profiles,id:item.author_id})}><Text style={s.postName}>{item.profiles?.display_name||item.profiles?.username||'FaceApp member'}</Text></TouchableOpacity><Text style={s.postBody}>{item.body}</Text></View>}/>:tab==='Home'?<><View style={s.composer}><Text style={s.composerLabel}>Share something with your people</Text><TextInput value={draft} onChangeText={setDraft} placeholder="What’s happening?" multiline style={s.composeInput}/>{pickedImage&&<View>{pickedImage.type==='video'?<Text style={s.muted}>Video selected: {pickedImage.fileName||'Ready to upload'}</Text>:<Image source={{uri:pickedImage.uri}} style={{width:'100%',height:180,borderRadius:12}}/>}<TouchableOpacity onPress={()=>setPickedImage(null)}><Text style={s.switch}>Remove attachment</Text></TouchableOpacity></View>}<View style={s.composeBottom}><View style={s.composeTools}><TouchableOpacity onPress={chooseImage} style={s.composeTool}><Text style={s.action}>＋ Photo</Text></TouchableOpacity><TouchableOpacity onPress={chooseVideo} style={s.composeTool}><Text style={s.action}>＋ Video</Text></TouchableOpacity></View><View style={s.composePublishRow}><Text style={[s.muted,{flex:1,marginRight:10}]}>Your post will appear in the feed</Text><TouchableOpacity onPress={publish} disabled={busy||(!draft.trim()&&!pickedImage)} style={[s.primary,s.postButton]}><Text style={s.primaryText}>{busy?'Posting…':'Post'}</Text></TouchableOpacity></View></View></View><FlatList data={posts} keyExtractor={p=>p.id} refreshing={refreshing} onRefresh={loadPosts} onEndReached={loadMorePosts} onEndReachedThreshold={0.55} ListFooterComponent={loadingMore?<ActivityIndicator color="#111" style={{padding:18}}/>:null} contentContainerStyle={{padding:16,paddingBottom:30}} ListEmptyComponent={<View style={s.empty}><Text style={s.emptyTitle}>Your feed starts here</Text><Text style={s.muted}>Posts from real FaceApp members will appear here.</Text></View>} renderItem={({item})=><View style={s.post}><View style={s.postHead}><TouchableOpacity onPress={()=>item.profiles&&openMemberProfile({...item.profiles,id:item.author_id})} style={{flexDirection:'row',alignItems:'center',gap:10}}><View style={s.avatar}><Text style={s.avatarText}>{(item.profiles?.display_name||item.profiles?.username||'F').slice(0,1).toUpperCase()}</Text></View><View><Text style={s.postName}>{item.profiles?.display_name||item.profiles?.username||'FaceApp member'}</Text><Text style={s.muted}>@{item.profiles?.username||'member'}</Text></View></TouchableOpacity><Text style={s.muted}>{new Date(item.created_at).toLocaleString()}</Text></View>{item.media_url&&<Image source={{uri:item.media_url}} style={{width:'100%',height:220,borderRadius:12,marginTop:12}} resizeMode="cover"/>}<Text style={s.postBody}>{item.body}</Text><View style={s.postActions}><TouchableOpacity onPress={()=>toggleLike(item.id)}><Text style={[s.action,likedPostIds.includes(item.id)&&{color:'#155EEF'}]}>{likedPostIds.includes(item.id)?'♥ Liked':'♡ Like'}</Text></TouchableOpacity><TouchableOpacity onPress={()=>openComments(item.id)}><Text style={s.action}>◯ Comment</Text></TouchableOpacity><TouchableOpacity onPress={()=>Alert.alert('Share','Post link sharing will be available after public web links are enabled.')}><Text style={s.action}>↗ Share</Text></TouchableOpacity></View>{commentPost===item.id&&<View style={{marginTop:12}}>{postComments.map(cm=><Text key={cm.id} style={[s.muted,{marginBottom:8}]}>{cm.body}</Text>)}<View style={{flexDirection:'row',gap:8}}><TextInput value={commentDraft} onChangeText={setCommentDraft} placeholder="Write a comment…" style={[s.input,{flex:1,marginTop:0}]}/><TouchableOpacity onPress={sendComment} style={[s.primary,{marginTop:0,paddingHorizontal:12}]}><Text style={s.primaryText}>Send</Text></TouchableOpacity></View></View>}</View>}/></>:<ScrollView contentContainerStyle={s.other}><Text style={s.emptyTitle}>{tab==='Friends'?'Find your people':tab==='Reels'?'Short videos':'Coming together'}</Text><Text style={s.muted}>{tab==='Messages'?'Your private and group conversations will live here.':tab==='Notifications'?'Updates about your account and connections will appear here.':tab==='Friends'?'Discover members and build your circle.':tab==='Reels'?'A space for short videos from the community.':'Your account, saved items and settings.'}</Text>{tab==='Menu'&&<View style={{width:'100%',marginTop:20}}><View style={s.profileCard}><View style={s.coverPhoto}>{myProfile?.cover_url?<Image source={{uri:myProfile.cover_url}} style={s.coverImage}/>:<Text style={s.coverPlaceholder}>FACEAPP COVER</Text>}</View><View style={s.profileAvatarWrap}>{myProfile?.avatar_url?<Image source={{uri:myProfile.avatar_url}} style={s.profileAvatar}/>:<View style={s.profileAvatarFallback}><Text style={s.profileAvatarInitial}>{(myProfile?.display_name||session.user.email||'F').slice(0,1).toUpperCase()}</Text></View>}</View><Text style={s.profileDisplayName}>{myProfile?.display_name||profileName||'Your profile'}</Text><Text style={s.muted}>@{myProfile?.username||profileUsername||'member'}</Text><View style={{flexDirection:'row',gap:8,marginTop:14}}><TouchableOpacity onPress={()=>changeProfilePhoto('avatar')} style={[s.primary,{flex:1,marginTop:0}]}><Text style={s.primaryText}>Change profile picture</Text></TouchableOpacity><TouchableOpacity onPress={()=>changeProfilePhoto('cover')} style={[s.secondary,{flex:1,marginTop:0}]}><Text style={s.secondaryText}>Change cover photo</Text></TouchableOpacity></View></View><Text style={[s.composerLabel,{marginTop:24}]}>Edit profile</Text><TextInput value={profileName} onChangeText={setProfileName} placeholder="Display name" style={s.input}/><TextInput value={profileUsername} onChangeText={setProfileUsername} placeholder="Username" autoCapitalize="none" style={s.input}/><TextInput value={profileBio} onChangeText={setProfileBio} placeholder="Write a short bio" multiline style={[s.input,{minHeight:84,textAlignVertical:'top'}]}/><TouchableOpacity onPress={saveProfileDetails} style={s.primary}><Text style={s.primaryText}>Save profile</Text></TouchableOpacity><Text style={[s.composerLabel,{marginTop:24}]}>Account</Text><Text style={[s.muted,{marginTop:8}]}>Your username: @{(session.user.email?.split('@')[0]||'member').toLowerCase().replace(/[^a-z0-9_]/g,'').slice(0,18)||'member'}_{session.user.id.slice(0,5)}</Text><Text style={[s.composerLabel,{marginTop:24}]}>Account verification</Text><Text style={[s.muted,{marginTop:8}]}>{isVerified?'Your account is verified.':verifyStatus==='pending'?'Your verification request is awaiting review.':verifyStatus==='rejected'?'Your last request was not approved. You may submit a new request.':'Request a verified badge for your authentic identity.'}</Text>{!isVerified&&verifyStatus!=='pending'&&<><TextInput value={verifyName} onChangeText={setVerifyName} placeholder="Full legal name" style={s.input}/><TextInput value={verifyReason} onChangeText={setVerifyReason} placeholder="Why should this account be verified?" multiline style={[s.input,{minHeight:90,textAlignVertical:'top'}]}/><TouchableOpacity style={s.primary} onPress={submitVerification}><Text style={s.primaryText}>Submit verification request</Text></TouchableOpacity></>}</View>}{tab==='Menu'&&<TouchableOpacity style={s.secondary} onPress={()=>supabase.auth.signOut()}><Text style={s.secondaryText}>Sign out</Text></TouchableOpacity>}</ScrollView>}
 </SafeAreaView>;
}
const s=StyleSheet.create({app:{flex:1,backgroundColor:'#f7f8fa'},center:{flex:1,alignItems:'center',justifyContent:'center',padding:28,backgroundColor:'#fff'},auth:{flex:1,backgroundColor:'#fff'},authInner:{flex:1,justifyContent:'center',paddingHorizontal:28},authContent:{flexGrow:1,justifyContent:'center',paddingVertical:34},authIntro:{fontSize:14,color:'#666',lineHeight:21,marginBottom:24},fieldLabel:{fontSize:13,fontWeight:'800',color:'#171717',marginTop:15,marginBottom:-5},helper:{fontSize:12,color:'#777',lineHeight:18,marginTop:8},forgotWrap:{alignSelf:'flex-end',marginTop:12},forgot:{fontSize:13,fontWeight:'700',color:'#155EEF'},logo:{fontSize:32,fontWeight:'900',letterSpacing:3,color:'#101114'},tagline:{color:'#111',fontSize:14,fontWeight:'700',marginTop:8,marginBottom:52},heading:{fontSize:25,fontWeight:'800',color:'#111318',marginBottom:8},muted:{fontSize:12,color:'#858b96',lineHeight:19},input:{borderWidth:1,borderColor:'#e4e7ec',borderRadius:14,padding:16,marginTop:14,fontSize:15,color:'#111'},primary:{backgroundColor:'#155EEF',borderRadius:14,padding:15,alignItems:'center',marginTop:18},primaryText:{color:'#fff',fontWeight:'800'},switch:{textAlign:'center',color:'#155EEF',fontWeight:'700',marginTop:22},header:{height:58,backgroundColor:'#080B12',paddingHorizontal:18,flexDirection:'row',alignItems:'center',justifyContent:'space-between',borderBottomWidth:1,borderBottomColor:'#202938'},logoSmall:{fontSize:19,fontWeight:'900',letterSpacing:2,color:'#FFFFFF'},headerActions:{flexDirection:'row',gap:18},headerIcon:{fontSize:25,color:'#155EEF'},pageTitle:{paddingHorizontal:18,paddingTop:20,paddingBottom:14},composer:{backgroundColor:'#fff',marginHorizontal:14,borderRadius:18,padding:15,borderWidth:1,borderColor:'#eceef2'},composerLabel:{fontSize:13,fontWeight:'800',color:'#17191e'},composeInput:{minHeight:64,fontSize:15,textAlignVertical:'top',paddingTop:12},composeBottom:{width:'100%',gap:14,marginTop:8},composeTools:{flexDirection:'row',alignItems:'center',gap:22,flexWrap:'wrap'},composeTool:{paddingVertical:8,paddingRight:8},composePublishRow:{width:'100%',flexDirection:'row',alignItems:'center',justifyContent:'space-between'},postButton:{marginTop:0,paddingHorizontal:20,paddingVertical:10},post:{backgroundColor:'#fff',padding:16,borderRadius:18,marginBottom:12,borderWidth:1,borderColor:'#eceef2'},postHead:{flexDirection:'row',alignItems:'center',gap:10},avatar:{width:38,height:38,borderRadius:20,backgroundColor:'#eeeeee',alignItems:'center',justifyContent:'center'},avatarText:{fontWeight:'900',color:'#111111'},postName:{fontSize:13,fontWeight:'800',color:'#15171b'},postBody:{fontSize:15,color:'#272a31',lineHeight:23,marginTop:16,marginBottom:14},postActions:{borderTopWidth:1,borderTopColor:'#f0f1f3',paddingTop:12,flexDirection:'row',justifyContent:'space-between'},action:{fontSize:12,color:'#737985',fontWeight:'700'},empty:{alignItems:'center',padding:38,backgroundColor:'#fff',borderRadius:18},emptyTitle:{fontSize:18,fontWeight:'800',color:'#17191e',marginBottom:8},topNav:{maxHeight:58,flexGrow:0,backgroundColor:'#080B12',borderBottomWidth:1,borderBottomColor:'#202938'},topNavContent:{paddingHorizontal:12,alignItems:'center',gap:7},topNavItem:{minWidth:62,paddingHorizontal:10,paddingVertical:7,borderRadius:12,borderWidth:1,borderColor:'transparent',alignItems:'center',justifyContent:'center',gap:3},topNavItemActive:{backgroundColor:'#155EEF',borderColor:'#4B83FF'},topNavIcon:{fontSize:18,lineHeight:20,fontWeight:'800',color:'#B8C2D3'},topNavText:{fontSize:10,fontWeight:'800',color:'#B8C2D3'},topNavTextActive:{color:'#FFFFFF'},other:{padding:24,alignItems:'center',marginTop:30},secondary:{borderWidth:1,borderColor:'#d9dde5',borderRadius:12,padding:14,marginTop:28,width:'100%',alignItems:'center'},secondaryText:{color:'#111',fontWeight:'800'},profileCard:{backgroundColor:'#fff',borderRadius:18,padding:14,borderWidth:1,borderColor:'#e5e7eb'},coverPhoto:{height:142,borderRadius:13,overflow:'hidden',backgroundColor:'#111827',alignItems:'center',justifyContent:'center'},coverImage:{width:'100%',height:'100%',position:'absolute'},coverPlaceholder:{color:'#dbeafe',fontSize:13,fontWeight:'900',letterSpacing:3},profileAvatarWrap:{marginTop:-36,marginLeft:12,width:76,height:76,borderRadius:40,borderWidth:4,borderColor:'#fff',overflow:'hidden',backgroundColor:'#155EEF'},profileAvatar:{width:'100%',height:'100%'},profileAvatarFallback:{flex:1,alignItems:'center',justifyContent:'center'},profileAvatarInitial:{fontSize:28,color:'#fff',fontWeight:'900'},profileDisplayName:{fontSize:19,fontWeight:'900',color:'#111827',marginTop:8}});