import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useResource } from '../hooks/useResource';
import { getLinks } from '../services/linksService';

const LinksContext = createContext(null);

function generateSlug() {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let slug = '';
  for (let i = 0; i < 6; i += 1) {
    slug += chars[Math.floor(Math.random() * chars.length)];
  }
  return slug;
}

export function LinksProvider({ children }) {
  const resource = useResource(getLinks);
  // null = not loaded yet
  const [loadedLinks, setLinks] = useState(null);
  useEffect(() => {
    if (resource.data) setLinks(resource.data);
  }, [resource.data]);
  const links = useMemo(() => loadedLinks ?? [], [loadedLinks]);
  let status = resource.status;
  if (loadedLinks) status = loadedLinks.length ? 'ready' : 'empty';
  else if (status === 'ready' || status === 'empty') status = 'loading';
  const reload = resource.retry;
  const [toast, setToast] = useState({ visible: false, message: '' });
  const [copiedId, setCopiedId] = useState(null);
  const toastTimerRef = useRef(null);
  const copiedTimerRef = useRef(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [qrTarget, setQrTarget] = useState(null);

  const showToast = useCallback((message = 'Link copied to clipboard') => {
    setToast({ visible: true, message });
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToast({ visible: false, message: '' });
    }, 2400);
  }, []);

  const copyText = useCallback(
    (text, id = null) => {
      if (navigator.clipboard && text) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      if (id) {
        setCopiedId(id);
        clearTimeout(copiedTimerRef.current);
        copiedTimerRef.current = setTimeout(() => setCopiedId(null), 2000);
      }
      showToast('Link copied to clipboard');
    },
    [showToast]
  );

  const addLink = useCallback(
    ({ destination, customSlug, expiresAt, maxClicks }) => {
      const slug = (customSlug && customSlug.trim()) || generateSlug();
      const conflict = links.some((l) => l.slug.toLowerCase() === slug.toLowerCase());
      if (conflict) {
        return { error: 'conflict', slug };
      }

      const now = new Date();
      const createdAt = now.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      const newLink = {
        id: slug,
        slug,
        shortUrl: `lp.sh/${slug}`,
        destination: destination.trim(),
        status: 'active',
        createdAt,
        expiresAt: expiresAt ? expiresAt.trim() : null,
        maxClicks: maxClicks ? Number(maxClicks) : null,
        clicks: 0,
        clicksToday: 0,
        clicksTodayDelta: 'No clicks yet',
        lastClickRelative: '--',
        lastClickFull: 'No clicks yet',
        topCountry: '--',
        topCountryPct: 'No clicks yet',
      };

      setLinks((prev) => [newLink, ...prev]);
      return { link: newLink };
    },
    [links]
  );

  const updateLink = useCallback((id, updates) => {
    setLinks((prev) =>
      prev.map((link) => {
        if (link.id !== id) return link;
        const maxClicks = updates.maxClicks ? Number(updates.maxClicks) : null;
        let status = link.status;
        if (maxClicks && link.clicks >= maxClicks) {
          status = 'limit_reached';
        } else if (link.status === 'limit_reached' && (!maxClicks || link.clicks < maxClicks)) {
          status = 'active';
        }
        return {
          ...link,
          destination: updates.destination ?? link.destination,
          expiresAt: updates.expiresAt !== undefined ? updates.expiresAt || null : link.expiresAt,
          maxClicks,
          status,
        };
      })
    );
    showToast('Link updated successfully');
  }, [showToast]);

  const removeLink = useCallback(
    (id) => {
      setLinks((prev) => prev.filter((link) => link.id !== id));
      showToast('Link deleted');
    },
    [showToast]
  );

  const counts = useMemo(() => {
    const active = links.filter((l) => l.status === 'active').length;
    const limitReached = links.filter((l) => l.status === 'limit_reached').length;
    const expired = links.filter((l) => l.status === 'expired').length;
    const totalClicks = links.reduce((sum, l) => sum + l.clicks, 0);
    return {
      total: links.length,
      active,
      limitReached,
      expired,
      expiredCombined: limitReached + expired,
      totalClicks,
    };
  }, [links]);

  const value = useMemo(
    () => ({
      links,
      status,
      reload,
      counts,
      toast,
      copiedId,
      showToast,
      copyText,
      addLink,
      updateLink,
      removeLink,
      createOpen,
      openCreateModal: () => loadedLinks && setCreateOpen(true),
      closeCreateModal: () => setCreateOpen(false),
      editTarget,
      openEditModal: (link) => setEditTarget(link),
      closeEditModal: () => setEditTarget(null),
      deleteTarget,
      openDeleteModal: (link) => setDeleteTarget(link),
      closeDeleteModal: () => setDeleteTarget(null),
      qrTarget,
      openQrModal: (link) => setQrTarget(link),
      closeQrModal: () => setQrTarget(null),
    }),
    [
      loadedLinks,
      links,
      status,
      reload,
      counts,
      toast,
      copiedId,
      showToast,
      copyText,
      addLink,
      updateLink,
      removeLink,
      createOpen,
      editTarget,
      deleteTarget,
      qrTarget,
    ]
  );

  return <LinksContext.Provider value={value}>{children}</LinksContext.Provider>;
}

export function useLinks() {
  const ctx = useContext(LinksContext);
  if (!ctx) throw new Error('useLinks must be used inside LinksProvider');
  return ctx;
}
