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

  if (loading) {
    return (
      <main style={{ padding: 16, maxWidth: 1100, margin: '0 auto' }}>
        <h1 style={{ marginBottom: 12 }}>Browse Items</h1>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
          gap: 12
        }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{
              border: '1px solid #eee',
              borderRadius: 10,
              overflow: 'hidden'
            }}>
              <div style={{ height: 160, background: '#f3f3f3' }} />
              <div style={{ padding: 12 }}>
                <div style={{ height: 18, background: '#f3f3f3', borderRadius: 6, marginBottom: 8 }} />
                <div style={{ height: 36, background: '#f6f6f6', borderRadius: 6 }} />
              </div>
            </div>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main style={{ padding: 16, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <h1 style={{ margin: 0, fontSize: 28 }}>Browse Items</h1>
        <a href="/new" style={{
          marginLeft: 'auto',
          padding: '8px 12px',
          borderRadius: 10,
          textDecoration: 'none',
          border: '1px solid #ddd'
        }}>+ New Listing</a>
      </div>

      {rows.length === 0 ? (
        <div style={{
          background: '#fffceb',
          border: '1px solid #f2e3a0',
          borderRadius: 10,
          padding: 16
        }}>
          No items yet. <a href="/new">Create your first listing</a> 🎉
        </div>
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: 14
          }}
        >
          {rows.map((it) => {
            const imgs = it.item_images ?? [];
            const first = imgs[0]?.url;
            const count = imgs.length;

            return (
              <a
                key={it.id}
                href={`/items/${it.id}`}
                style={{
                  border: '1px solid #e9e9e9',
                  borderRadius: 12,
                  textDecoration: 'none',
                  color: 'inherit',
                  overflow: 'hidden',
                  background: '#fff',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                  transition: 'transform 120ms ease, box-shadow 120ms ease',
                  display: 'flex',
                  flexDirection: 'column'
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-2px)';
                  (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)';
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLAnchorElement).style.transform = 'none';
                  (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 1px 2px rgba(0,0,0,0.03)';
                }}
              >
                {/* image area */}
                <div style={{ position: 'relative', height: 170, background: '#f3f3f3' }}>
                  {first ? (
                    <img
                      src={first}
                      alt={it.title}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                    />
                  ) : (
                    <div style={{
                      width: '100%',
                      height: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#999',
                      fontSize: 14
                    }}>
                      No image
                    </div>
                  )}

                  {/* image count badge */}
                  {count > 1 && (
                    <div style={{
                      position: 'absolute',
                      right: 8,
                      bottom: 8,
                      background: 'rgba(0,0,0,0.7)',
                      color: '#fff',
                      padding: '2px 8px',
                      borderRadius: 999,
                      fontSize: 12,
                      letterSpacing: 0.3
                    }}>
                      {count} photos
                    </div>
                  )}
                </div>

                {/* text area */}
                <div style={{ padding: 12 }}>
                  <div style={{
                    fontWeight: 700,
                    marginBottom: 6,
                    lineHeight: 1.2,
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical'
                  }}>
                    {it.title}
                  </div>

                  {it.description && (
                    <div style={{
                      color: '#555',
                      fontSize: 14,
                      height: 38,
                      overflow: 'hidden',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical'
                    }}>
                      {it.description}
                    </div>
                  )}

                  <div style={{
                    color: '#777',
                    fontSize: 12,
                    marginTop: 10,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}>
                    <span>by {it.owner?.display_name || 'Anonymous'}</span>
                    <span title={new Date(it.created_at).toLocaleString()}>{timeAgo(it.created_at)}</span>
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

function timeAgo(iso: string) {
  const d = new Date(iso).getTime();
  const now = Date.now();
  const s = Math.max(1, Math.floor((now - d) / 1000));
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  const years = Math.floor(months / 12);
  return `${years}y ago`;
}
