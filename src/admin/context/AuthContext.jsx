import React, { createContext, useCallback, useEffect, useState } from 'react';
import { supabase } from '../services/supabase';
import { setRememberMePreference, sharedAuthStorage } from '../../services/sharedAuthStorage';
import { getAuthCallbackUrl, getResetPasswordUrl } from '../../utils/platformUrls';

export const AuthContext = createContext({
  session: null,
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
  isStudent: false,
  isAccountActive: true,
  signIn: async () => {},
  signUp: async () => {},
  signInWithGoogle: async () => {},
  signOut: async () => {},
  resetPassword: async () => {},
  updatePassword: async () => {},
  resendVerificationEmail: async () => {},
  refreshProfile: async () => {},
});

const AUTH_CHANNEL = 'ld-auth-sync';

function broadcastAuthEvent(type) {
  try {
    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(AUTH_CHANNEL);
      ch.postMessage({ type, at: Date.now() });
      ch.close();
    }
  } catch {
    // Ignore BroadcastChannel unavailability
  }
}

export const AuthProvider = ({ children }) => {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchProfileForUser = useCallback(async (authUser) => {
    if (!authUser?.id) {
      setProfile(null);
      return null;
    }

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      console.error('Supabase Profile Fetch Error:', error);
      setProfile(null);
      return null;
    }

    if (data) {
      setProfile(data);
      return data;
    }

    // Fallback: create student profile if DB trigger hasn't run yet
    const fallbackName =
      authUser.user_metadata?.full_name ||
      authUser.user_metadata?.name ||
      (authUser.email ? authUser.email.split('@')[0] : 'Learner');

    const { data: inserted, error: insertError } = await supabase
      .from('profiles')
      .insert([
        {
          id: authUser.id,
          full_name: fallbackName,
          email: authUser.email || '',
          phone: authUser.user_metadata?.phone || null,
          avatar_url:
            authUser.user_metadata?.avatar_url || authUser.user_metadata?.picture || null,
          role: 'student',
          auth_provider: authUser.app_metadata?.provider || 'email',
          email_verified: Boolean(authUser.email_confirmed_at),
        },
      ])
      .select('*')
      .maybeSingle();

    if (insertError) {
      console.warn('Profile fallback insert skipped:', insertError.message);
      setProfile(null);
      return null;
    }

    setProfile(inserted || null);
    return inserted || null;
  }, []);

  const syncSession = useCallback(async () => {
    try {
      const {
        data: { session: currentSession },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      // Cross-subdomain cookie sync: if another subdomain updated or cleared the shared cookie,
      // reconcile Supabase in-memory session with sharedAuthStorage.
      let resolvedSession = currentSession || null;
      const rawStored = sharedAuthStorage.getItem('ld-auth-session');
      if (!rawStored && resolvedSession) {
        // Shared cookie was cleared on another subdomain (e.g. logout)
        await supabase.auth.signOut({ scope: 'local' });
        resolvedSession = null;
      } else if (rawStored && !resolvedSession) {
        try {
          const parsed = JSON.parse(rawStored);
          if (parsed?.access_token && parsed?.refresh_token) {
            const { data: restored } = await supabase.auth.setSession({
              access_token: parsed.access_token,
              refresh_token: parsed.refresh_token,
            });
            if (restored?.session) {
              resolvedSession = restored.session;
            }
          }
        } catch {
          // Ignore malformed storage JSON
        }
      }

      setSession(resolvedSession);
      setUser(resolvedSession?.user || null);

      if (resolvedSession?.user) {
        await fetchProfileForUser(resolvedSession.user);
      } else {
        setProfile(null);
      }
    } catch (error) {
      console.error('Error syncing session:', error);
    } finally {
      setLoading(false);
    }
  }, [fetchProfileForUser]);

  useEffect(() => {
    let mounted = true;

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession || null);
      setUser(nextSession?.user || null);

      if (nextSession?.user) {
        await fetchProfileForUser(nextSession.user);
      } else {
        setProfile(null);
      }
      setLoading(false);

      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        broadcastAuthEvent(event);
      }
    });

    // Cross-tab & cross-subdomain focus synchronization
    let channel = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(AUTH_CHANNEL);
        channel.onmessage = () => {
          if (mounted) syncSession();
        };
      }
    } catch {
      // Ignore
    }

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible' && mounted) {
        syncSession();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (channel) channel.close();
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [syncSession, fetchProfileForUser]);

  const signIn = async (email, password, rememberMe = true) => {
    setRememberMePreference(rememberMe);
    return supabase.auth.signInWithPassword({ email: email.trim(), password });
  };

  const signUp = async ({ fullName, email, phone, password }) => {
    return supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: getAuthCallbackUrl(),
        data: {
          full_name: fullName.trim(),
          phone: phone ? phone.trim() : null,
        },
      },
    });
  };

  const signInWithGoogle = async (nextPath = '/dashboard') => {
    setRememberMePreference(true);
    const callbackUrl = new URL(getAuthCallbackUrl());
    if (nextPath) {
      callbackUrl.searchParams.set('next', nextPath);
    }
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callbackUrl.toString(),
        queryParams: {
          access_type: 'offline',
          prompt: 'select_account',
        },
      },
    });
  };

  const signOut = async () => {
    const res = await supabase.auth.signOut({ scope: 'global' });
    setSession(null);
    setUser(null);
    setProfile(null);
    broadcastAuthEvent('SIGNED_OUT');
    return res;
  };

  const resetPassword = async (email, options) => {
    return supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: getResetPasswordUrl(),
      ...(options || {}),
    });
  };

  const updatePassword = async (password) => {
    return supabase.auth.updateUser({ password });
  };

  const resendVerificationEmail = async (email) => {
    return supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: {
        emailRedirectTo: getAuthCallbackUrl(),
      },
    });
  };

  const refreshProfile = async () => {
    if (!user) return null;
    return fetchProfileForUser(user);
  };

  const isAdmin = profile?.role === 'admin';
  const isStudent = Boolean(session && profile && profile.role !== 'admin');
  const isAccountActive = profile ? profile.status !== 'inactive' : true;

  const value = {
    session,
    user,
    profile,
    loading,
    isAdmin,
    isStudent,
    isAccountActive,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
    resetPassword,
    updatePassword,
    resendVerificationEmail,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
