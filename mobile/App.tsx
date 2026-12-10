import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, RefreshControl, SafeAreaView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';
import { createClient, Session } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://fmwkjiuvablbsyxvawgz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_EgA3UtYBLXbkNC-ifOMNHQ_q7Xuw9Mu';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

type Profile = { id: string; username: string | null; display_name: string; avatar_url: string | null; is_verified: boolean };
type Post = { id: string; body: string; media_url: string | null; media_type: string | null; media_urls?: string[]; audience: string; created_at: string; author: Profile };

const tabs = ['Home', 'Friends', 'Reels', 'Notifications', 'Menu'] as const;
type Tab = typeof tabs[number] | 'Messages';

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileSetup, setProfileSetup] = useState(false);
  const [tab, setTab] = useState<Tab>('Home');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const loadProfile = useCallback(async (userId: string, userEmail?: string, metadata?: Record<string, any>) => {
    const { data, error: profileError } = await supabase.from('profiles').select('id,username,display_name,avatar_url,is_verified').eq('id', userId).maybeSingle();
    if (profileError) throw profileError;
    if (data) { setProfile(data as Profile); setFullName(data.display_name || ''); setUsername(data.username || ''); setProfileSetup(!data.username); return; }
    const displayName = String(metadata?.display_name || metadata?.full_name || metadata?.name || userEmail?.split('@')[0] || 'New member').trim();
    const base = (displayName.toLowerCase().normalize('NFKD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 18) || 'member');
    const proposed = String(metadata?.username || (base + '_' + userId.slice(0, 4))).toLowerCase();
    const { data: inserted, error: insertError } = await supabase.from('profiles').insert({ id: userId, display_name: displayName, username: proposed }).select('id,username,display_name,avatar_url,is_verified').single();
    if (insertError) throw insertError;
    setProfile(inserted as Profile);
    setProfileSetup(!inserted.username);
  }, []);

  const loadFeed = useCallback(async () => {
    const { data, error: feedError } = await supabase.from('posts')
      .select('id,body,media_url,media_type,media_urls,audience,created_at,author:profiles!posts_author_id_fkey(id,username,display_name,avatar_url,is_verified)')
      .order('created_at', { ascending: false }).limit(40);
    if (feedError) throw feedError;
    setPosts((data || []) as unknown as Post[]);
  }, []);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) setError(sessionError.message);
      setSession(data.session);
      if (data.session) {
        try { await loadProfile(data.session.user.id, data.session.user.email, data.session.user.user_metadata); }
        catch (e) { setError(e instanceof Error ? e.message : 'Could not load your profile.'); }
      }
      setReady(true);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) { setProfile(null); setProfileSetup(false); setPosts([]); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [loadProfile]);

  useEffect(() => {
    if (session && profile && !profileSetup && tab === 'Home') loadFeed().catch(e => setError(e instanceof Error ? e.message : 'Could not load posts.'));
  }, [session, profile, profileSetup, tab, loadFeed]);

  const authenticate = async () => {
    setBusy(true); setError('');
    try {
      if (!email.trim() || !password) throw new Error('Enter your email and password.');
      if (creating) {
        if (fullName.trim().length < 2) throw new Error('Enter your full name.');
        if (!/^[a-z0-9_]{3,24}$/.test(username.trim().replace(/^@/, '').toLowerCase())) throw new Error('Username must be 3–24 letters, numbers or underscores.');
        const result = await supabase.auth.signUp({ email: email.trim(), password, options: { data: { display_name: fullName.trim(), username: username.trim().replace(/^@/, '').toLowerCase() } } });
        if (result.error) throw result.error;
        if (result.data.session) await loadProfile(result.data.user.id, result.data.user.email, result.data.user.user_metadata);
        else setError('Account created. Check your email to confirm your address, then sign in.');
      } else {
        const result = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) throw result.error;
        await loadProfile(result.data.user.id, result.data.user.email, result.data.user.user_metadata);
      }
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to continue right now.'); }
    finally { setBusy(false); }
  };

  const saveProfile = async () => {
    if (!session) return;
    const cleanName = fullName.trim();
    const cleanUsername = username.trim().replace(/^@/, '').toLowerCase();
    if (cleanName.length < 2) { setError('Enter your name.'); return; }
    if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) { setError('Username must be 3–24 letters, numbers or underscores.'); return; }
    setBusy(true); setError('');
    try {
      const { data, error: updateError } = await supabase.from('profiles').update({ display_name: cleanName, username: cleanUsername }).eq('id', session.user.id).select('id,username,display_name,avatar_url,is_verified').single();
      if (updateError) throw updateError;
      const authUpdate = await supabase.auth.updateUser({ data: { display_name: cleanName, username: cleanUsername, faceapp_profile_setup_complete: true } });
      if (authUpdate.error) throw authUpdate.error;
      setProfile(data as Profile); setProfileSetup(false);
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not save your profile.'); }
    finally { setBusy(false); }
  };

  const refresh = async () => {
    setRefreshing(true); setError('');
    try { await loadFeed(); } catch (e) { setError(e instanceof Error ? e.message : 'Could not refresh posts.'); }
    finally { setRefreshing(false); }
  };

  const publish = async () => {
    if (!session || !draft.trim()) return;
    setBusy(true); setError('');
    try {
      const { error: postError } = await supabase.from('posts').insert({ author_id: session.user.id, body: draft.trim(), audience: 'public' });
      if (postError) throw postError;
      setDraft('');
      await loadFeed();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not publish your post.'); }
    finally { setBusy(false); }
  };

  if (!ready) return <View style={styles.center}><ActivityIndicator size="large" color="#1877F2" /></View>;

  if (!session) return (
    <SafeAreaView style={styles.safe}><StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <KeyboardAvoidingView style={styles.form} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.brand}>FACEAPP</Text>
        <Text style={styles.heading}>{creating ? 'Create your account' : 'Sign in'}</Text>
        <Text style={styles.muted}>{creating ? 'Join FaceApp' : 'Sign in to your FaceApp account'}</Text>
        {creating && <>
          <TextInput value={fullName} onChangeText={setFullName} placeholder="Full name" placeholderTextColor="#8A8A8A" style={styles.input} />
          <TextInput value={username} onChangeText={setUsername} placeholder="Choose a username" placeholderTextColor="#8A8A8A" autoCapitalize="none" style={styles.input} />
        </>}
        <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor="#8A8A8A" autoCapitalize="none" keyboardType="email-address" style={styles.input} />
        <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#8A8A8A" secureTextEntry style={styles.input} />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <TouchableOpacity disabled={busy} style={styles.primary} onPress={authenticate}>{busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>{creating ? 'Create account' : 'Sign in'}</Text>}</TouchableOpacity>
        <TouchableOpacity style={styles.secondary} onPress={() => { setCreating(!creating); setError(''); }}><Text style={styles.secondaryText}>{creating ? 'I already have an account' : 'Create account'}</Text></TouchableOpacity>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );

  if (profileSetup || !profile) return (
    <SafeAreaView style={styles.safe}><StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.form}><Text style={styles.brand}>FACEAPP</Text><Text style={styles.heading}>Complete your profile</Text>
        <TextInput value={fullName || profile?.display_name || ''} onChangeText={setFullName} placeholder="Your name" placeholderTextColor="#8A8A8A" style={styles.input} />
        <TextInput value={username || profile?.username || ''} onChangeText={setUsername} placeholder="Choose a username" placeholderTextColor="#8A8A8A" autoCapitalize="none" style={styles.input} />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <TouchableOpacity style={styles.primary} disabled={busy} onPress={saveProfile}>{busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Continue</Text>}</TouchableOpacity>
      </View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe}><StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      <View style={styles.header}>
        <TouchableOpacity onPress={() => setTab('Home')}><Text style={styles.brandSmall}>FACEAPP</Text></TouchableOpacity>
        <TouchableOpacity onPress={() => setTab('Messages')}><Text style={styles.headerAction}>Messages</Text></TouchableOpacity>
      </View>
      {tab === 'Home' ? <FlatList
        data={posts} keyExtractor={item => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor="#1877F2" />}
        ListHeaderComponent={<View style={styles.composer}>
          <Text style={styles.sectionTitle}>Home</Text>
          <TextInput value={draft} onChangeText={setDraft} placeholder="What's on your mind?" placeholderTextColor="#8A8A8A" multiline style={styles.composerInput} />
          <TouchableOpacity disabled={busy || !draft.trim()} style={[styles.primary, styles.publish]} onPress={publish}>{busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Post</Text>}</TouchableOpacity>
          {!!error && <Text style={styles.error}>{error}</Text>}
        </View>}
        ListEmptyComponent={<Text style={styles.empty}>No posts to show yet.</Text>}
        renderItem={({ item }) => <View style={styles.post}>
          <Text style={styles.postName}>{item.author?.display_name || 'FaceApp member'} {item.author?.is_verified ? '✓' : ''}</Text>
          {!!item.author?.username && <Text style={styles.username}>@{item.author.username}</Text>}
          {!!item.body && <Text style={styles.postBody}>{item.body}</Text>}
          <Text style={styles.postMeta}>{new Date(item.created_at).toLocaleString()}</Text>
        </View>}
      /> : <View style={styles.placeholder}>
        <Text style={styles.sectionTitle}>{tab}</Text>
        <Text style={styles.muted}>{tab === 'Messages' ? 'Native messaging is the next module being built.' : tab === 'Menu' ? 'Your account and app controls.' : 'This native section is not connected yet.'}</Text>
      </View>}
      <View style={styles.nav}>{[...tabs, 'Messages' as const].map(item => <TouchableOpacity key={item} onPress={() => setTab(item as Tab)} style={styles.navItem}><Text style={[styles.navText, tab === item && styles.navActive]}>{item === 'Messages' ? 'DMs' : item}</Text></TouchableOpacity>)}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF' },
  form: { flex: 1, justifyContent: 'center', paddingHorizontal: 26, backgroundColor: '#FFFFFF' },
  brand: { color: '#111111', fontSize: 31, fontWeight: '900', letterSpacing: -1, marginBottom: 28 },
  brandSmall: { color: '#111111', fontSize: 22, fontWeight: '900', letterSpacing: -0.7 },
  heading: { color: '#111111', fontSize: 25, fontWeight: '800', marginBottom: 8 },
  sectionTitle: { color: '#111111', fontSize: 23, fontWeight: '800', marginBottom: 14 },
  muted: { color: '#777777', fontSize: 14, marginBottom: 22, lineHeight: 20 },
  input: { minHeight: 52, borderWidth: 1, borderColor: '#E3E6EB', borderRadius: 13, paddingHorizontal: 15, marginBottom: 13, color: '#111111', fontSize: 16 },
  primary: { minHeight: 50, borderRadius: 13, backgroundColor: '#1877F2', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18 },
  primaryText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  secondary: { minHeight: 49, borderRadius: 13, borderWidth: 1, borderColor: '#DDE2E8', alignItems: 'center', justifyContent: 'center', marginTop: 12 },
  secondaryText: { color: '#111111', fontSize: 15, fontWeight: '700' },
  error: { color: '#C62828', marginTop: 10, marginBottom: 10, fontSize: 13 },
  header: { height: 58, paddingHorizontal: 18, borderBottomWidth: 1, borderBottomColor: '#ECEFF3', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerAction: { color: '#1877F2', fontWeight: '700', fontSize: 15 },
  composer: { padding: 16, borderBottomWidth: 1, borderBottomColor: '#ECEFF3' },
  composerInput: { minHeight: 84, borderWidth: 1, borderColor: '#E3E6EB', borderRadius: 14, padding: 13, textAlignVertical: 'top', fontSize: 15, color: '#111111' },
  publish: { marginTop: 10 },
  post: { padding: 17, borderBottomWidth: 1, borderBottomColor: '#ECEFF3' },
  postName: { color: '#111111', fontSize: 16, fontWeight: '800' },
  username: { color: '#777777', fontSize: 12, marginTop: 2 },
  postBody: { color: '#20242A', fontSize: 16, lineHeight: 23, marginTop: 12 },
  postMeta: { color: '#9299A3', fontSize: 11, marginTop: 12 },
  empty: { textAlign: 'center', color: '#777777', padding: 28 },
  placeholder: { flex: 1, padding: 20, justifyContent: 'center' },
  nav: { minHeight: 62, borderTopWidth: 1, borderTopColor: '#E7EAF0', flexDirection: 'row', justifyContent: 'space-around', alignItems: 'center', paddingHorizontal: 4 },
  navItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  navText: { fontSize: 10, color: '#707782', fontWeight: '600' },
  navActive: { color: '#1877F2', fontWeight: '900' },
});
