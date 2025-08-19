// farmers-web/app/items/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type Row = {
  id: string;
  title: string;
  description: string | null;
  created_at: string;
  owner: { id: string; display_name: string | null } | null; // items.owner -> profiles.id
  item_images: { url: string }[] | null;
};

export default function ItemsPage() {
  const [rows, setRows] = useState<Row[]>([]);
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
        .order('created_at', { ascending: false })
        .limit(100);

      if (!error && data) setRows(data as Row[]);
      setLoading(false);
    })();
  }, []);

  return (
    <main style={{ padding: 16, maxWidth: 1000, margin: '0 auto' }}>
      <h1 style={{ marginBottom: 12 }}>Browse Items</h1>
      <p style={{ marginBottom: 12 }}>
        <a href="/" style={{ marginRight: 12 }}>Home</a>
        <a href="/new">Create a listing</a>
      </p>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 12
          }}
        >
          {rows.map((it) => {
            const img = it.item_images?.[0]?.url;
            return (
              <a
                key={it.id}
                href={`/items/${it.id}`}
                style={{
                  border: '1px solid #ddd',
                  borderRadius: 8,
                  textDecoration: 'none',
                  color: 'inherit',
                  overflow: 'hidden'
                }}
              >
                <div
                  style={{
                    height: 160,
                    background: '#eee',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  {img ? (
                    <img
                      src={img}
                      alt={it.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    <span style={{ color: '#888' }}>No image</span>
                  )}
                </div>
                <div style={{ padding: 12 }}>
                  <div style={{ fontWeight: 600, marginBottom: 6 }}>{it.title}</div>
                  <div style={{ color: '#555', fontSize: 14, height: 36, overflow: 'hidden' }}>
                    {it.description}
                  </div>
                  <div style={{ color: '#777', fontSize: 12, marginTop: 8 }}>
                    by {it.owner?.display_name || 'Anonymous'}
                  </div>
                </div>
              </a>
            );
          })}
        </div>
      )}
    </main>
  );
}
