import React, { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, SafeAreaView, StatusBar, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import 'react-native-url-polyfill/auto';
import { createClient, Session } from '@supabase/supabase-js';

// Native client foundation. No WebView, Chrome tab, or browser toolbar.
const SUPABASE_URL = 'https://fmwkjiuvablbsyxvawgz.supabase.co';
const SUPABASE_KEY = 'sb_publishable_EgA3UtYBLXbkNC-ifOMNHQ_q7Xuw9Mu';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
});

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setReady(true); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  const authenticate = async (mode: 'signin' | 'signup') => {
    setBusy(true); setError('');
    try {
      const result = mode === 'signin'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password })
        : await supabase.auth.signUp({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (mode === 'signup' && !result.data.session) setError('Check your email to confirm your account.');
    } catch (e) { setError(e instanceof Error ? e.message : 'Unable to sign in right now.'); }
    finally { setBusy(false); }
  };

  if (!ready) return <View style={styles.center}><ActivityIndicator size="large" color="#1877F2" /></View>;

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />
      {session ? (
        <View style={styles.center}>
          <Text style={styles.brand}>FACEAPP</Text>
          <Text style={styles.heading}>You're signed in</Text>
          <Text style={styles.muted}>{session.user.email}</Text>
          <Text style={styles.note}>Native app foundation is connected to your FaceApp account. Native Home, Stories, Reels, Friends and Messages are the next migration modules.</Text>
          <TouchableOpacity style={styles.secondary} onPress={() => supabase.auth.signOut()}><Text style={styles.secondaryText}>Sign out</Text></TouchableOpacity>
        </View>
      ) : (
        <KeyboardAvoidingView style={styles.form} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Text style={styles.brand}>FACEAPP</Text>
          <Text style={styles.heading}>Welcome back</Text>
          <Text style={styles.muted}>Sign in to your FaceApp account</Text>
          <TextInput value={email} onChangeText={setEmail} placeholder="Email" placeholderTextColor="#8A8A8A" autoCapitalize="none" keyboardType="email-address" style={styles.input} />
          <TextInput value={password} onChangeText={setPassword} placeholder="Password" placeholderTextColor="#8A8A8A" secureTextEntry style={styles.input} />
          {!!error && <Text style={styles.error}>{error}</Text>}
          <TouchableOpacity disabled={busy || !email.trim() || !password} style={styles.primary} onPress={() => authenticate('signin')}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryText}>Sign in</Text>}
          </TouchableOpacity>
          <TouchableOpacity disabled={busy || !email.trim() || !password} style={styles.secondary} onPress={() => authenticate('signup')}>
            <Text style={styles.secondaryText}>Create account</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FFFFFF' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: '#FFFFFF' },
  form: { flex: 1, justifyContent: 'center', paddingHorizontal: 28, backgroundColor: '#FFFFFF' },
  brand: { color: '#111111', fontSize: 30, fontWeight: '900', letterSpacing: -1, marginBottom: 28 },
  heading: { color: '#111111', fontSize: 25, fontWeight: '800', marginBottom: 8 },
  muted: { color: '#777777', fontSize: 14, marginBottom: 24 },
  input: { height: 54, borderWidth: 1, borderColor: '#E3E6EB', borderRadius: 13, paddingHorizontal: 16, marginBottom: 13, color: '#111111', fontSize: 16 },
  primary: { height: 52, borderRadius: 13, backgroundColor: '#1877F2', alignItems: 'center', justifyContent: 'center', marginTop: 8 },
  primaryText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  secondary: { height: 50, borderRadius: 13, borderWidth: 1, borderColor: '#DDE2E8', alignItems: 'center', justifyContent: 'center', marginTop: 12, paddingHorizontal: 18 },
  secondaryText: { color: '#111111', fontSize: 15, fontWeight: '700' },
  error: { color: '#C62828', marginBottom: 8, fontSize: 13 },
  note: { color: '#666666', textAlign: 'center', lineHeight: 21, marginTop: 14 },
});
