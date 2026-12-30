import React, { useEffect, useState } from 'react';';
import { supabase, configReady } from './supabase';

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadProfile() {
      if (!session?.user) { setProfile(null); return; }
      const { data, error } = await supabase
        .from('profiles')
        .select('role, verification_status')
        .eq('id', session.user.id)
        .maybeSingle();
      if (error) {
        setMessage('You are signed in, but your profile could not be loaded. Please contact the administrator.');
        return;
      }
      setProfile(data);
    }
    loadProfile();
  }, [session]);

  async function submit(event) {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: fullName.trim() } }
        });
        if (error) throw error;
        setMessage(data.session
          ? 'Your account has been created. You can now sign in.'
          : 'Registration received. Check your email for a confirmation link, then sign in.');
        setMode('login');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });
        if (error) throw error;
        setMessage('Signed in successfully.');
      }
    } catch (error) {
      setMessage(error.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    await supabase.auth.signOut();
    setMessage('You have signed out.');
  }

  if (!configReady) {
    return <main className="screen"><section className="panel">
      <Brand />
      <h2>Website setup required</h2>
      <p>The Supabase connection details have not been added yet. Add your Project URL and Publishable Key to the environment settings before publishing.</p>
    </section></main>;
  }

  if (session) {
    return <main className="screen"><section className="panel dashboard">
      <Brand />
      <span className="tag">ACCOUNT</span>
      <h2>Welcome to Imosko</h2>
      <p className="muted">{session.user.email}</p>
      <div className="info">
        <strong>Account status</strong>
        <span>{profile?.verification_status || 'Pending profile check'}</span>
      </div>
      <div className="info">
        <strong>Account type</strong>
        <span>{profile?.role || 'Customer'}</span>
      </div>
      <p className="notice">Your account is connected. Rental requests, payments and location-sharing features will be added after the database permissions and customer workflow are tested.</p>
      {message && <p className="message">{message}</p>}
      <button className="secondary full" onClick={signOut}>Sign out</button>
    </section></main>;
  }

  return <main className="screen"><section className="panel">
    <Brand />
    <h2>{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
    <p className="muted">{mode === 'login' ? 'Sign in to manage your power bank rental.' : 'Register to use Imosko Power Bank Rental.'}</p>
    <form onSubmit={submit}>
      {mode === 'signup' && <label>Full name
        <input value={fullName} onChange={e => setFullName(e.target.value)} required autoComplete="name" placeholder="Enter your full name" />
      </label>}
      <label>Email address
        <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="you@example.com" />
      </label>
      <label>Password
        <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength="6" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="At least 6 characters" />
      </label>
      <button className="primary full" disabled={busy}>{busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : 'Create account'}</button>
    </form>
    {message && <p className="message">{message}</p>}
    <p className="switch">{mode === 'login' ? "Don't have an account?" : 'Already registered?'} <button className="link" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></p>
    <p className="footnote">By creating an account, you agree to follow the rental terms shown before any rental is confirmed.</p>
  </section></main>;
}

function Brand() {
  return <div className="brand">
    <div className="brand-mark">I</div>
    <div><h1>IMOSKO</h1><span>POWER BANK RENTAL</span></div>
  </div>;
}
