import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
    }

    const { token } = await req.json();
    if (!token) {
      return new Response(JSON.stringify({ error: 'Token required' }), { status: 400 });
    }

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    const { data: { user } } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (!user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), { status: 401 });
    }

    // Look up invitation
    const { data: invitation, error: invErr } = await supabase
      .from('friend_invitations')
      .select('*, profiles!inviter_id(*)')
      .eq('token', token)
      .is('accepted_at', null)
      .gte('expires_at', new Date().toISOString())
      .single();

    if (invErr || !invitation) {
      return new Response(
        JSON.stringify({ error: 'Invalid or expired invitation' }),
        { status: 400 }
      );
    }

    if (invitation.inviter_id === user.id) {
      return new Response(
        JSON.stringify({ error: 'Cannot accept your own invitation' }),
        { status: 400 }
      );
    }

    // Create bidirectional friendship
    await supabase.from('friends').upsert([
      {
        user_id: user.id,
        friend_id: invitation.inviter_id,
        display_name: invitation.profiles.display_name,
        share_mode: 'all',
      },
      {
        user_id: invitation.inviter_id,
        friend_id: user.id,
        display_name: (await supabase.from('profiles').select('display_name').eq('id', user.id).single()).data?.display_name ?? 'Friend',
        share_mode: 'all',
      },
    ]);

    // Mark invitation as accepted
    await supabase
      .from('friend_invitations')
      .update({ accepted_at: new Date().toISOString() })
      .eq('id', invitation.id);

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: String(error) }), { status: 500 });
  }
});
