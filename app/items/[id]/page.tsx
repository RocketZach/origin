// farmers-web/app/items/[id]/page.tsx
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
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
  const router = useRouter();
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [userId, setUserId] = useState<string | null>(null);

  // edit state
  const [editing, setEditing] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getUser();
      setUserId(data?.user?.id ?? null);
    })();
  }, []);

  async function load() {
    if (!id) return;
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
    const asItem = (data as Item) ?? null;
    setItem(asItem);
    setActiveIdx(0);
    if (asItem) {
      setTitleDraft(asItem.title);
      setDescDraft(asItem.description ?? '');
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const images = useMemo(() => item?.item_images ?? [], [item]);
  const hero = images[activeIdx]?.url || '';
  const isOwner = !!userId && item?.owner?.id === userId;

  // keyboard nav for gallery
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!images.length) return;
      if (e.key === 'ArrowRight') setActiveIdx((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setActiveIdx((i) => (i - 1 + images.length) % images.length);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [images.length]);

  // Convert a public URL back into its Storage path within the bucket
  function toStoragePath(publicUrl: string) {
    // public URL looks like: https://<proj>.supabase.co/storage/v1/object/public/item-images/<UID>/<itemId>/filename.jpg
    const marker = '/storage/v1/object/public/item-images/';
    const idx = publicUrl.indexOf(marker);
    if (idx === -1) return null;
    return publicUrl.slice(idx + marker.length); // <UID>/<itemId>/filename.jpg
  }

  async function deletePhoto(url: string) {
    if (!isOwner) return;
    const bucket = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || 'item-images';
    const path = toStoragePath(url);
    try {
      setMsg('Deleting photo…');
      // best-effort: remove storage object first
      if (path) {
        const { error: remErr } = await supabase.storage.from(bucket).remove([path]);
        if (remErr) {
          // Not fatal; we’ll still remove DB row
          console.warn('Storage remove failed:', remErr.message);
        }
      }
      // remove DB row
      const { error: dbErr } = await supabase
        .from('item_images')
        .delete()
        .eq('item_id', item!.id)
        .eq('url', url);
      if (dbErr) throw dbErr;

      setMsg('✅ Photo deleted');
      await load();
    } catch (e: any) {
      setMsg('❌ Delete failed: ' + (e?.message || 'unknown'));
    }
  }

  async function deleteItem() {
    if (!isOwner || !item) return;
    const ok = window.confirm('Delete this listing and all its photos? This cannot be undone.');
    if (!ok) return;

    const bucket = process.env.NEXT_PUBLIC_SUPABASE_BUCKET || 'item-images';
    try {
      setMsg('Deleting listing…');

      // 1) Remove all files in this item’s folder: /<uid>/<itemId>/*
      // We use list to build paths, then remove.
      const folder = `${userId}/${item.id}`;
      const { data: objs, error: listErr } = await supabase.storage
        .from(bucket)
        .list(folder, { limit: 1000, offset: 0, sortBy: { column: 'name', order: 'asc' } });
      if (!listErr && objs && objs.length) {
        const paths = objs.map((o) => `${folder}/${o.name}`);
        await supabase.storage.from(bucket).remove(paths);
      }

      // 2) Delete the item row (FK cascade removes item_images)
      const { error: delErr } = await supabase.from('items').delete().eq('id', item.id);
      if (delErr) throw delErr;

      setMsg('✅ Listing deleted');
      router.push('/items');
    } catch (e: any) {
      setMsg('❌ Delete failed: ' + (e?.message || 'unknown'));
    }
  }

  async function saveEdits() {
    if (!isOwner || !item) return;
    try {
      setMsg('Saving changes…');
      const { error } = await supabase
        .from('items')
        .update({
          title: titleDraft.trim() || item.title,
          description: descDraft.trim() || null,
        })
        .eq('id', item.id);
      if (error) throw error;

      setMsg('✅ Saved changes');
      setEditing(false);
      await load();
    } catch (e: any) {
      setMsg('❌ Update failed: ' + (e?.message || 'unknown'));
    }
  }

  if (loading) return <SkeletonPage />;
  if (!item) return <main style={{ padding: 16 }}>Not found.</main>;

  return (
    <main style={{ padding: 16, maxWidth: 1100, margin: '0 auto' }}>
      {/* header row: breadcrumb + owner controls */}
      {/* header row: breadcrumb + owner controls */}
<div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
  <Link href="/items" style={{ textDecoration: 'none' }}>&larr; Back</Link>
  <span style={{ color: '#aaa' }}>/</span>
  <Link href="/" style={{ textDecoration: 'none' }}>Home</Link>
  <div style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
    {isOwner && (
      <>
        {!editing ? (
          <button onClick={() => setEditing(true)} style={btnStyle()}>Edit</button>
        ) : (
          <>
            <button onClick={saveEdits} style={btnStylePrimary()}>Save</button>
            <button
              onClick={() => {
                setEditing(false);
                setTitleDraft(item.title);
                setDescDraft(item.description ?? '');
              }}
              style={btnStyle()}
            >
              Cancel
            </button>
          </>
        )}
        <button onClick={deleteItem} style={btnStyleDanger()}>Delete listing</button>
      </>
    )}
  </div>
</div>


      {/* title + owner (editable) */}
      {!editing ? (
        <>
          <h1 style={{ margin: '4px 0 6px', fontSize: 28, lineHeight: 1.1 }}>{item.title}</h1>
          <div style={{ color: '#666', marginBottom: 16 }}>
            by <strong>{item.owner?.display_name || 'Anonymous'}</strong>
          </div>
        </>
      ) : (
        <div style={{ marginBottom: 12 }}>
          <input
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            style={{ width: '100%', padding: 8, fontSize: 18, marginBottom: 8 }}
          />
          <textarea
            value={descDraft}
            onChange={(e) => setDescDraft(e.target.value)}
            style={{ width: '100%', padding: 8, minHeight: 100 }}
          />
        </div>
      )}

      {/* hero + thumbs */}
      <Gallery
        images={images.map(i => i.url)}
        activeIdx={activeIdx}
        setActiveIdx={setActiveIdx}
      />

      {/* description */}
      {!editing && item.description && (
        <section
          style={{
            marginTop: 18,
            background: '#fff',
            border: '1px solid #eee',
            borderRadius: 12,
            padding: 16,
            lineHeight: 1.6,
            color: '#333'
          }}
        >
          {item.description}
        </section>
      )}

      {/* owner-only photo delete controls */}
      {isOwner && images.length > 0 && (
        <section style={{ marginTop: 18 }}>
          <h3 style={{ marginBottom: 8 }}>Manage photos</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {images.map((im, i) => (
              <div key={i} style={{ position: 'relative' }}>
                <img
                  src={im.url}
                  alt={`photo-${i}`}
                  style={{ width: 160, height: 110, objectFit: 'cover', borderRadius: 8, display: 'block' }}
                />
                <button
                  onClick={() => deletePhoto(im.url)}
                  style={{
                    position: 'absolute',
                    top: 6,
                    right: 6,
                    background: 'rgba(0,0,0,0.75)',
                    color: '#fff',
                    border: 'none',
                    borderRadius: 999,
                    padding: '4px 8px',
                    cursor: 'pointer',
                    fontSize: 12
                  }}
                  aria-label="Delete photo"
                  title="Delete photo"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {msg && <p style={{ marginTop: 12, color: '#a00' }}>{msg}</p>}
    </main>
  );
}

/** Simple image gallery component */
function Gallery({
  images,
  activeIdx,
  setActiveIdx,
}: {
  images: string[];
  activeIdx: number;
  setActiveIdx: (n: number) => void;
}) {
  const hero = images[activeIdx] || '';

  return (
    <>
      <div
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '16 / 9',
          background: '#f3f3f3',
          borderRadius: 12,
          overflow: 'hidden',
        }}
      >
        {hero ? (
          <img
            key={hero}
            src={hero}
            alt=""
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
          />
        ) : (
          <div style={{
            width: '100%', height: '100%',
            display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999'
          }}>No images</div>
        )}
        {images.length > 1 && (
          <>
            <button onClick={() => setActiveIdx((i) => (i - 1 + images.length) % images.length)} aria-label="Previous" style={navBtnStyle('left')}>◀</button>
            <button onClick={() => setActiveIdx((i) => (i + 1) % images.length)} aria-label="Next" style={navBtnStyle('right')}>▶</button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div style={{ display: 'flex', gap: 8, marginTop: 10, overflowX: 'auto', paddingBottom: 4 }}>
          {images.map((src, i) => (
            <button
              key={i}
              onClick={() => setActiveIdx(i)}
              style={{
                border: i === activeIdx ? '2px solid #000' : '2px solid transparent',
                borderRadius: 10,
                padding: 0,
                background: 'none',
                cursor: 'pointer',
                flex: '0 0 auto',
              }}
              aria-label={`Show image ${i + 1}`}
            >
              <img src={src} alt={`thumb-${i}`} style={{ width: 120, height: 80, objectFit: 'cover', borderRadius: 8, display: 'block' }} />
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Buttons + skeleton + utils */
function btnStyle(): React.CSSProperties {
  return { padding: '8px 10px', borderRadius: 10, border: '1px solid #ddd', background: '#fff', cursor: 'pointer' };
}
function btnStylePrimary(): React.CSSProperties {
  return { padding: '8px 10px', borderRadius: 10, border: '1px solid #0a7', background: '#0a7', color: '#fff', cursor: 'pointer' };
}
function btnStyleDanger(): React.CSSProperties {
  return { padding: '8px 10px', borderRadius: 10, border: '1px solid #d33', background: '#fff5f5', color: '#a00', cursor: 'pointer' };
}
function navBtnStyle(side: 'left' | 'right'): React.CSSProperties {
  return {
    position: 'absolute',
    top: '50%',
    [side]: 8,
    transform: 'translateY(-50%)',
    background: 'rgba(255,255,255,0.85)',
    border: '1px solid #ddd',
    borderRadius: 999,
    padding: '4px 10px',
    cursor: 'pointer',
    fontSize: 14,
    lineHeight: 1,
  };
}
function SkeletonPage() {
  return (
    <main style={{ padding: 16, maxWidth: 1100, margin: '0 auto' }}>
      <div style={{ height: 14, width: 180, background: '#f1f1f1', borderRadius: 8, marginBottom: 12 }} />
      <div style={{ height: 32, width: '60%', background: '#f1f1f1', borderRadius: 8, marginBottom: 8 }} />
      <div style={{ height: 16, width: 220, background: '#f1f1f1', borderRadius: 8, marginBottom: 16 }} />
      <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#f3f3f3', borderRadius: 12 }} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} style={{ width: 120, height: 80, background: '#f1f1f1', borderRadius: 8 }} />
        ))}
      </div>
      <div style={{ height: 120, marginTop: 18, background: '#f9f9f9', border: '1px solid #eee', borderRadius: 12 }} />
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
