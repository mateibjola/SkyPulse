import { create } from 'zustand';
import { UserProfile, SubscriptionTier } from '@/types';
import { supabase } from '@/lib/supabase';
import type { Session } from '@supabase/supabase-js';

interface UserStore {
  session: Session | null;
  profile: UserProfile | null;
  subscription: SubscriptionTier;
  isLoading: boolean;
  error: string | null;

  // Actions
  setSession: (session: Session | null) => void;
  loadProfile: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;

  // Computed
  isAuthenticated: () => boolean;
  isPro: () => boolean;
}

const DEFAULT_SUBSCRIPTION: SubscriptionTier = {
  tier: 'free',
  expires_at: null,
  is_lifetime: false,
};

export const useUserStore = create<UserStore>((set, get) => ({
  session: null,
  profile: null,
  subscription: DEFAULT_SUBSCRIPTION,
  isLoading: false,
  error: null,

  setSession: (session) => set({ session }),

  loadProfile: async () => {
    const { session } = get();
    if (!session) return;

    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

      if (error) throw error;
      set({ profile: data as UserProfile, isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  updateProfile: async (updates) => {
    const { session } = get();
    if (!session) return;

    const { error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', session.user.id);

    if (!error) {
      set((state) => ({
        profile: state.profile ? { ...state.profile, ...updates } : null,
      }));
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null, subscription: DEFAULT_SUBSCRIPTION });
  },

  deleteAccount: async () => {
    const { session } = get();
    if (!session) return;
    // Call Supabase Edge Function to handle full deletion
    await supabase.functions.invoke('delete-account', {
      body: { user_id: session.user.id },
    });
    await get().signOut();
  },

  isAuthenticated: () => !!get().session,
  isPro: () => get().subscription.tier === 'pro' || get().subscription.is_lifetime,
}));
