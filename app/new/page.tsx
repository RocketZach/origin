// farmers-web/app/new/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function NewItem() {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [msg, setMsg] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  // Load current user (if signed in)
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id ?? null);
    })();
  }, []);

  // Auth
  async function signInWithGitHub() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'github',
      options: { redirectTo: 'http://localhost:3000/new' }
    });
    if (error) setMsg(error.message);
  }

  async function signOut() {
    await supabase.auth.signOut();
    setUserId(null);
  }

  // Ensure a profiles row exists for FK (items.owner -> profiles.id)
  async function ensureProfile(uid: string) {
    const { data } = await supabase.auth.getUser();
    const display =
      (data?.user?.user_metadata as any)?.user_name ??
      data?.user?.email ??
      'User';
    await supabase
      .from('profiles')
      .upsert({ id: uid, display_name: display }, { onConflict: 'id' });
  }

  // Create the item, then (optionally) link an image URL
  async function addItem() {
    try {
      if (!userId) return setMsg('❌ You must sign in first.');
      if (!title.trim()) return setMsg('❌ Title is required.');

      setMsg('Saving…');

      // make sure profiles row exists so FK passes
      await ensureProfile(userId);

      const { data: inserted, error: insertErr } = await supabase
        .from('items')
        .insert({
          owner: userId,
          title: title.trim(),
          description: desc.trim() || null,
        })
        .select('id')
        .single();

      if (insertErr || !inserted) {
        setMsg(`❌ Error creating item: ${insertErr?.message ?? 'unknown'}`);
        return;
      }

      const url = imageUrl.trim();
      if (url) {
        const { error: imgErr } = await supabase
          .from('item_images')
          .insert({ item_id: inserted.id, url });
        if (imgErr) {
          setMsg(`⚠️ Item saved, but image URL failed: ${imgErr.message}`);
          return;
        }
      }

      setMsg('✅ Saved!');
      setTitle('');
      setDesc('');
      setImageUrl('');
    } catch (e: any) {
      setMsg('❌ Exception: ' + (e?.message || 'unknown'));
    }
  }

  return (
    <main style={{ padding: 16, maxWidth: 720, margin: '0 auto' }}>
      <h1>New Listing</h1>

      <div style={{ margin: '12px 0' }}>
        {userId ? (
          <button onClick={signOut}>Sign out</button>
        ) : (
          <button onClick={signInWithGitHub}>Sign in with GitHub</button>
        )}
      </div>

      <input
        placeholder="Title"
        value={title}
        onChange={e => setTitle(e.target.value)}
        style={{ display: 'block', width: '100%', marginBottom: 8 }}
      />

      <textarea
        placeholder="Description"
        value={desc}
        onChange={e => setDesc(e.target.value)}
        style={{ display: 'block', width: '100%', marginBottom: 8 }}
      />

      <input
        placeholder="Image URL (optional)"
        value={imageUrl}
        onChange={e => setImageUrl(e.target.value)}
        style={{ display: 'block', width: '100%', marginBottom: 8 }}
      />

      <button onClick={addItem}>Save</button>
      <p>{msg}</p>
    </main>
  );
}
