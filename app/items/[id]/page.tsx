// farmers-web/app/items/[id]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';

type Item = {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  owner: { id: string; display_name: string | null } | null; // items.owner -> profiles.id
  item_images: { url: string }[] | null;
};

export default function ItemDetail() {
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (!id) return;
    (async () => {
      setLoading(true);
      setMsg('');
      const { data, error } = await supabase
        .from('items')
        .select(`
          id, title, description, created_at,
          owner:profiles ( id, display_name ),
          item_images ( url )
        `)
        .eq('id', id as string)
        .single();

      if (error) setMsg(error.message);
      setItem((data as Item) ?? null);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <main style={{ padding: 16 }}>Loading…</main>;
  if (!item) return <main style={{ padding: 16 }}>Not found.</main>;

  const images = item.item_images ?? [];

  return (
    <main style={{ padding: 16, maxWidth: 960, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <Link href="/items">&larr; Back to items</Link>
        <span style={{ color: '#777' }}>/</span>
        <Link href="/">Home</Link>
      </div>

      <h1 style={{ marginBottom: 4 }}>{item.title}</h1>
      <div style={{ color: '#777', marginBottom: 16 }}>
        by {item.owner?.display_name || 'Anonymous'}
      </div>

      {images.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 12,
            marginBottom: 16
          }}
        >
          {images.map((img, i) => (
            <img
              key={i}
              src={img.url}
