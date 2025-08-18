// farmers-web/app/items/[id]/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

type Item = {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  owner: { id: string; display_name: string | null } | null;
  item_images: { url: string }[] | null;
};

export default function ItemDetail({ params }: { params: { id: string } }) {
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('items')
        .select(`
          id, title, description, created_at,
          owner:profiles ( id, display_name ),
          item_images ( url )
        `)
        .eq('id', params.id)
        .single();

      if (!error) setItem(data as Item);
      setLoading(false);
    })();
  }, [params.id]);

  if (loading) return <main style={{ padding: 16 }}>Loading…</main>;
  if (!item) return <main style={{ padding: 16 }}>Not found.</main>;

  return (
    <main style={{ padding: 16, maxWidth: 900, margin: '0 auto' }}>
      <Link href="/items" style={{ display: 'inline-block', marginBottom: 12 }}>&larr; Back to items</Link>
      <h1 style={{ marginBottom: 8 }}>{item.title}</h1>
      <div style={{ color: '#777', marginBottom: 16 }}>
        by {item.owner?.display_name || 'Anonymous'}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
        {(item.item_images?.length ? item.item_images : [{ url: '' }]).map((img, idx) => (
          img.url ? (
            <img key={idx} src={img.url} alt={item.title} style={{ width: 300, height: 200, objectFit: 'cover', borderRadius: 8 }} />
          ) : (
            <div key={idx} style={{ width: 300, height: 200, background: '#eee', borderRadius: 8, display:'flex', alignItems:'center', justifyContent:'center' }}>
              <span style={{ color:'#888' }}>No image</span>
            </div>
          )
        ))}
      </div>

      <p style={{ fontSize: 16, lineHeight: 1.5 }}>{item.description}</p>
    </main>
  );
}
