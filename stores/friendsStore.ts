import { create } from 'zustand';
import { Friend, FriendFlight } from '@/types';
import { supabase } from '@/lib/supabase';

interface FriendsStore {
  friends: Friend[];
  friendFlights: FriendFlight[];
  isLoading: boolean;
  error: string | null;

  loadFriends: () => Promise<void>;
  loadFriendFlights: () => Promise<void>;
  removeFriend: (friendId: string) => Promise<void>;
  generateInviteLink: () => Promise<string>;
  acceptInvite: (token: string) => Promise<void>;
}

export const useFriendsStore = create<FriendsStore>((set, get) => ({
  friends: [],
  friendFlights: [],
  isLoading: false,
  error: null,

  loadFriends: async () => {
    set({ isLoading: true });
    try {
      const { data, error } = await supabase
        .from('friends')
        .select('*')
        .order('display_name');

      if (error) throw error;
      set({ friends: (data ?? []) as Friend[], isLoading: false });
    } catch (error) {
      set({ error: String(error), isLoading: false });
    }
  },

  loadFriendFlights: async () => {
    try {
      const { data, error } = await supabase
        .from('friend_flights_view')
        .select('*')
        .order('scheduled_departure');

      if (error) throw error;
      set({ friendFlights: (data ?? []) as FriendFlight[] });
    } catch (error) {
      set({ error: String(error) });
    }
  },

  removeFriend: async (friendId) => {
    const { error } = await supabase
      .from('friends')
      .delete()
      .eq('friend_id', friendId);

    if (!error) {
      set((state) => ({
        friends: state.friends.filter((f) => f.friend_id !== friendId),
      }));
    }
  },

  generateInviteLink: async () => {
    const { data, error } = await supabase.functions.invoke('generate-invite', {});
    if (error) throw error;
    return (data as { url: string }).url;
  },

  acceptInvite: async (token) => {
    const { error } = await supabase.functions.invoke('accept-invite', {
      body: { token },
    });
    if (error) throw error;
    await get().loadFriends();
  },
}));
