// farmers-web/app/new/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

export default function NewItem() {
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [msg, setMsg] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  // Check if a user is already signed in
  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id ?? null);
    })();
  }, []);

  // GitHub sign-in
  async function signInWithGitHub() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'github',
    options: { redirectTo: 'http://localhost:3000/new' }
  });
  if (error) setMsg(error.message);
}


  // Sign-out
  async function signOut() {
    await supabase.auth.signOut();
    setUserId(null);
  }

  // Add a new item to the database
  async function addItem() {
    if (!userId) {
      setMsg('❌ You must sign in first.');
      return;
    }
    if (!title.trim()) {
      setMsg('❌ Title is required.');
      return;
    }
    setMsg('Saving…');
    const { error } = await supabase.from('items').insert({
      owner: userId,
      title: title.trim(),
      description: desc.trim() || null,
    });
    setMsg(error ? `❌ Error: ${error.message}` : '✅ Saved!');
    if (!error) {
      setTitle('');
      setDesc('');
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

      <button onClick={addItem}>Save</button>
      <p>{msg}</p>
    </main>
  );
}
