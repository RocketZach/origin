// farmers-web/app/new/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function NewItem() {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const CATEGORIES = ['Vegetables','Fruit','Eggs','Dairy','Meat','Honey','Flowers','Plants','Baked Goods','General'];
  const [category, setCategory] = useState('General');


  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id ?? null);
    })();
  }, []);

  function onPickFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    setFiles(list);
    setPreviews(list.map((f) => URL.createObjectURL(f)));
  }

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

  // Ensure a profiles row exists so items.owner FK passes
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
      setBusy(true);
      setMsg('Saving…');

      await ensureProfile(userId);

      // 1) create the item
const { data: inserted, error: insertErr } = await supabase
  .from('items')
  .insert({
    owner: userId,
    title: title.trim(),
    description: desc.trim() || null,
    category: category || null   // 👈 add this line
  })
  .select('id')
  .single();

if (insertErr || !inserted) {
  setMsg(`❌ Error creating item: ${insertErr?.message ?? 'unknown'}`);
  return;
}


      // 2) upload each selected file (if any)
      if (files.length) {
        const bucket = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || 'item-images';

        for (const f of files) {
          const ext = f.name.includes('.') ? f.name.split('.').pop() : 'jpg';
          const path = `${userId}/${inserted.id}/${Date.now()}-${Math.random()
            .toString(36)
            .slice(2)}.${ext}`;

          const { error: upErr } = await supabase.storage
            .from(bucket)
            .upload(path, f, { cacheControl: '3600', upsert: false });

          if (upErr) {
            console.warn('Upload failed for', f.name, upErr.message);
            setMsg(`⚠️ Item saved, but one image failed: ${upErr.message}`);
            continue; // try remaining files
          }

          const { data: pub } = supabase.storage.from(bucket).getPublicUrl(path);
          const publicUrl = pub?.publicUrl;

          if (publicUrl) {
            const { error: imgErr } = await supabase
              .from('item_images')
              .insert({ item_id: inserted.id, url: publicUrl });

            if (imgErr) {
              console.warn('DB link failed for', f.name, imgErr.message);
              setMsg(`⚠️ Image uploaded, but DB link failed: ${imgErr.message}`);
            }
          }
        }
      }

      setMsg('✅ Saved!');
      setTitle('');
      setDesc('');
      setFiles([]);
      setPreviews([]);
    } catch (e: any) {
      setMsg('❌ Exception: ' + (e?.message || 'unknown'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ padding: 16, maxWidth: 720, margin: '0 auto' }}>
      <h1>New Listing</h1>

      <div style={{ margin: '12px 0' }}>
        {userId ? (
          <button disabled={busy} onClick={signOut}>Sign out</button>
        ) : (
          <button onClick={signInWithGitHub}>Sign in with GitHub</button>
        )}
      </div>

      <input
        placeholder="Title"
        value={title}
        onChange={e => setTitle(e.target.value)}
        style={{ display: 'block', width: '100%', marginBottom: 8 }}
        disabled={busy}
      />

      <textarea
        placeholder="Description"
        value={desc}
        onChange={e => setDesc(e.target.value)}
        style={{ display: 'block', width: '100%', marginBottom: 8 }}
        disabled={busy}
      />
      
      <label style={{ display:'block', marginBottom: 6 }}>Category</label>
<select
  value={category}
  onChange={(e) => setCategory(e.target.value)}
  style={{ display:'block', width:'100%', marginBottom: 12, padding: 8, borderRadius: 8, border: '1px solid #e5e7eb' }}
  disabled={busy}
>
  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
</select>
  

      <input
        type="file"
        accept="image/*"
        multiple
        onChange={onPickFiles}
        style={{ display: 'block', marginBottom: 8 }}
        disabled={busy}
      />

      {previews.length > 0 && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 8 }}>
          {previews.map((src, i) => (
            <img key={i} src={src} alt={`preview-${i}`} style={{ width: 100, height: 75, objectFit: 'cover', borderRadius: 6 }} />
          ))}
        </div>
      )}

      <button onClick={addItem} disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
      <p>{msg}</p>
    </main>
  );
}
