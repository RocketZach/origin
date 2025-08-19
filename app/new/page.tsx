// farmers-web/app/new/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function NewItem() {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id ?? null);
    })();
  }, []);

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

  // Ensure a profiles row exists (FK items.owner -> profiles.id)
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

  async function addItem() {
    try {
      if (!userId) return setMsg('❌ You must sign in first.');
      if (!title.trim()) return setMsg('❌ Title is required.');
      setMsg('Saving…');

      await ensureProfile(userId);

      // 1) Create the item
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

      // 2) If a file is chosen, upload it
      if (file) {
        const bucket = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || 'item-images';
        const ext = file.name.includes('.') ? file.name.split('.').pop() : 'jpg';
        const path = `${userId}/${inserted.id}/${Date.now()}.${ext}`;


        console.log('DBG uid=', userId, 'path=', path, 'bucket=', bucket);

        const { error: upErr } = await supabase.storage
          .from(bucket)
          .upload(path, file, {
            cacheControl: '3600',
            upsert: false
          });

        if (upErr) {
          setMsg(`⚠️ Item saved, but image upload failed: ${upErr.message}`);
          return;
        }

        // 3) Get a public URL and record it in item_images
        const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
        const publicUrl = pub?.publicUrl;

        if (publicUrl) {
          const { error: imgErr } = await supabase
            .from('item_images')
            .insert({ item_id: inserted.id, url: publicUrl });
          if (imgErr) {
            setMsg(`⚠️ Item saved, image uploaded, but DB link failed: ${imgErr.message}`);
            return;
          }
        }
      }

      setMsg('✅ Saved!');
      setTitle(''); setDesc(''); setFile(null);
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
        type="file"
        accept="image/*"
        onChange={e => setFile(e.target.files?.[0] ?? null)}
        style={{ display: 'block', marginBottom: 8 }}
      />

      <button onClick={addItem}>Save</button>
      <p>{msg}</p>
    </main>
  );
}

