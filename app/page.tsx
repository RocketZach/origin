// farmers-web/app/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

type ItemRow = {
  id: string;
  title: string;
  description: string | null;
  item_images: { url: string }[] | null;
};

export default function Home() {
  const [items, setItems] = useState<ItemRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const { data, error } = await supabase
        .from('items')
        .select('id, title, description, item_images(url)')
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && data) setItems(data as ItemRow[]);
      setLoading(false);
    })();
  }, []);

  return (
    <main style={{ padding: 16, maxWidth: 900, margin: '0 auto' }}>
      <h1>Local Farm Exchange</h1>
      <p style={{ marginBottom: 12 }}>
        <a href="/items" style={{ marginRight: 12 }}>Browse items</a>
        <a href="/new">Create a listing</a>
      </p>

      {loading ? (
        <p>Loading…</p>
      ) : (
        <ul style={{ listStyle: 'none', padding: 0 }}>
          {items.map((it) => {
            const img = it.item_images?.[0]?.url;
            return (
              <li
                key={it.id}
                style={{
                  border: '1px solid #ddd',
                  padding: 12,
                  marginBottom: 12,
                  display: 'flex',
                  gap: 12
                }}
              >
                {img ? (
                  <img
                    src={img}
                    alt={it.title}
                    style={{ width: 120, height: 90, objectFit: 'cover', borderRadius: 8 }}
                  />
                ) : (
                  <div
                    style={{
                      width: 120,
                      height: 90,
                      background: '#eee',
                      borderRadius: 8,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <span style={{ color: '#888' }}>No image</span>
                  </div>
                )}
                <div>
                  <strong style={{ display: 'block', marginBottom: 4 }}>{it.title}</strong>
                  <div style={{ color: '#555' }}>{it.description}</div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
