import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Check, ExternalLink, Eye, EyeOff, ImagePlus, LogOut, Plus, RotateCcw, Save, Trash2, Upload,
} from "lucide-react";
import logoUrl from "../assets/meetacrocheter.svg";
import { defaultSiteContent, mergeSiteContent, type SiteContent } from "../data/siteContent";

type SectionTab = "hero" | "community" | "initiatives" | "photos" | "about";

const tabs: { id: SectionTab; label: string }[] = [
  { id: "hero", label: "Hero & Links" },
  { id: "community", label: "Community" },
  { id: "initiatives", label: "Initiatives" },
  { id: "photos", label: "Photos" },
  { id: "about", label: "About & Footer" },
];

async function compressImage(file: File): Promise<Blob> {
  if (file.size <= 300 * 1024 && (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp")) {
    return file;
  }
  const maxDim = 1200;
  try {
    if ("createImageBitmap" in window) {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bitmap.width * scale);
      canvas.height = Math.round(bitmap.height * scale);
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.78));
        if (blob) return blob;
      } else {
        bitmap.close();
      }
    }
  } catch {
    // Fall back to HTMLImageElement below
  }

  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    const timer = window.setTimeout(() => {
      URL.revokeObjectURL(url);
      resolve(file);
    }, 8000);
    img.onload = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => resolve(blob || file), "image/jpeg", 0.78);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export function AdminPage() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [content, setContent] = useState<SiteContent>(defaultSiteContent);
  const [activeTab, setActiveTab] = useState<SectionTab>("hero");
  const [saving, setSaving] = useState(false);
  const [uploadingKey, setUploadingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 3500);
  }

  useEffect(() => {
    let active = true;
    async function init() {
      try {
        const [authRes, contentRes] = await Promise.all([
          fetch("/api/auth/me"),
          fetch("/api/content"),
        ]);
        if (!active) return;
        const authData = (await authRes.json()) as { authenticated?: boolean };
        setAuthenticated(!!authData.authenticated);
        const contentData = (await contentRes.json()) as { content?: Partial<SiteContent> | null };
        if (contentData.content) {
          setContent(mergeSiteContent(contentData.content));
        }
      } catch {
        // Offline or local dev fallback
      } finally {
        if (active) setAuthChecked(true);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setLoginError(data.error || "Sign in failed.");
      } else {
        setAuthenticated(true);
        setPassword("");
      }
    } catch {
      setLoginError("Network error. Please try again.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" }).catch(() => null);
    setAuthenticated(false);
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      if (res.status === 401) {
        setAuthenticated(false);
        showToast("err", "Session expired. Please sign in again.");
        return;
      }
      if (!res.ok) throw new Error("Save failed");
      showToast("ok", "Published! Changes are live on meetacrocheter.com.");
    } catch {
      showToast("err", "Could not save changes. Check your connection.");
    } finally {
      setSaving(false);
    }
  }

  async function uploadImage(key: string, e: ChangeEvent<HTMLInputElement>, onUrl: (url: string) => void) {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingKey(key);
    try {
      // Snapshot file bytes immediately before clearing input.value (clearing early revokes mobile content:// handles).
      const rawBuffer = await file.arrayBuffer();
      const stableFile = new File([rawBuffer], file.name, { type: file.type || "image/jpeg" });
      const compressed = await compressImage(stableFile);
      if (compressed.size > 4.5 * 1024 * 1024) {
        const mb = (compressed.size / (1024 * 1024)).toFixed(1);
        throw new Error(`Photo is ${mb} MB (${file.type || "unknown"}). Please use a smaller JPG/PNG.`);
      }
      const contentType = compressed.type && compressed.type.startsWith("image/") ? compressed.type : "image/jpeg";
      const dataBase64 = await blobToBase64(compressed);
      const doUpload = () =>
        fetch("/api/upload", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contentType, data: dataBase64 }),
        });
      let res: Response;
      try {
        res = await doUpload();
      } catch {
        res = await doUpload();
      }
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || `Upload failed (${res.status})`);
      }
      onUrl(data.url);
      showToast("ok", "Photo uploaded! Tap Save & Publish to make it live.");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      const kb = Math.round(file.size / 1024);
      showToast("err", `${msg} (${kb} KB)`);
    } finally {
      input.value = "";
      setUploadingKey(null);
    }
  }

  return (
    <div className="mac-admin">
      <style>{adminStyles}</style>

      {!authChecked ? (
        <div className="mac-admin-center">
          <p className="mac-muted">Loading editor…</p>
        </div>
      ) : !authenticated ? (
        <div className="mac-admin-center">
          <form className="mac-login-card" onSubmit={handleLogin}>
            <img src={logoUrl} alt="Meet a Crocheter" className="mac-login-logo" />
            <h1>Site Editor</h1>
            <p className="mac-muted">Sign in to edit text and upload photos from your phone.</p>
            <div className="mac-password-wrap">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="mac-icon-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {loginError && <p className="mac-error">{loginError}</p>}
            <button type="submit" className="mac-btn-primary" disabled={loggingIn}>
              {loggingIn ? "Signing in…" : "Sign In"}
            </button>
            <a href="/" className="mac-back-link">← Back to meetacrocheter.com</a>
          </form>
        </div>
      ) : (
        <>
          <header className="mac-admin-header">
            <div className="mac-admin-header-top">
              <a href="/" className="mac-brand">
                <img src={logoUrl} alt="Meet a Crocheter" />
                <span>Editor</span>
              </a>
              <div className="mac-header-btns">
                <a href="/" target="_blank" rel="noopener noreferrer" className="mac-btn-ghost">
                  <ExternalLink size={16} /> View Site
                </a>
                <button type="button" className="mac-btn-ghost" onClick={handleLogout} title="Sign out">
                  <LogOut size={16} />
                </button>
              </div>
            </div>
            <nav className="mac-tabs" aria-label="Editor sections">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  className={activeTab === tab.id ? "active" : ""}
                  onClick={() => setActiveTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </header>

          <main className="mac-admin-main">
            {activeTab === "hero" && (
              <div className="mac-stack">
                <section className="mac-card">
                  <h2>Global Settings</h2>
                  <Field label="Verified Member Count (number)">
                    <input
                      type="number"
                      value={content.memberCount}
                      onChange={(e) => setContent({ ...content, memberCount: Number(e.target.value) || 0 })}
                    />
                  </Field>
                  <Field label="Community Link (Facebook Group URL)">
                    <input
                      type="url"
                      value={content.communityUrl}
                      onChange={(e) => setContent({ ...content, communityUrl: e.target.value })}
                    />
                  </Field>
                  <Field label="Contact Email">
                    <input
                      type="email"
                      value={content.contactEmail}
                      onChange={(e) => setContent({ ...content, contactEmail: e.target.value })}
                    />
                  </Field>
                </section>

                <section className="mac-card">
                  <h2>Hero Section</h2>
                  <Field label="Headline (Line 1)">
                    <input
                      type="text"
                      value={content.hero.titleLine1}
                      onChange={(e) => setContent({ ...content, hero: { ...content.hero, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Headline Accent (Line 2)">
                    <input
                      type="text"
                      value={content.hero.titleAccent}
                      onChange={(e) => setContent({ ...content, hero: { ...content.hero, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Intro Paragraph">
                    <textarea
                      rows={3}
                      value={content.hero.description}
                      onChange={(e) => setContent({ ...content, hero: { ...content.hero, description: e.target.value } })}
                    />
                  </Field>
                  <Field label="Button Label">
                    <input
                      type="text"
                      value={content.hero.ctaLabel}
                      onChange={(e) => setContent({ ...content, hero: { ...content.hero, ctaLabel: e.target.value } })}
                    />
                  </Field>
                  <Field label="Counter Sub-label">
                    <input
                      type="text"
                      value={content.hero.counterLabel}
                      onChange={(e) => setContent({ ...content, hero: { ...content.hero, counterLabel: e.target.value } })}
                    />
                  </Field>
                  <Field label="Bottom Left Note">
                    <input
                      type="text"
                      value={content.hero.footNote}
                      onChange={(e) => setContent({ ...content, hero: { ...content.hero, footNote: e.target.value } })}
                    />
                  </Field>
                </section>
              </div>
            )}

            {activeTab === "community" && (
              <div className="mac-stack">
                <section className="mac-card">
                  <h2>Community Introduction</h2>
                  <Field label="Headline (Line 1)">
                    <input
                      type="text"
                      value={content.community.titleLine1}
                      onChange={(e) => setContent({ ...content, community: { ...content.community, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Headline Accent (Line 2)">
                    <input
                      type="text"
                      value={content.community.titleAccent}
                      onChange={(e) => setContent({ ...content, community: { ...content.community, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Paragraph 1">
                    <textarea
                      rows={3}
                      value={content.community.paragraph1}
                      onChange={(e) => setContent({ ...content, community: { ...content.community, paragraph1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Paragraph 2">
                    <textarea
                      rows={3}
                      value={content.community.paragraph2}
                      onChange={(e) => setContent({ ...content, community: { ...content.community, paragraph2: e.target.value } })}
                    />
                  </Field>
                  <Field label="Button Label">
                    <input
                      type="text"
                      value={content.community.ctaLabel}
                      onChange={(e) => setContent({ ...content, community: { ...content.community, ctaLabel: e.target.value } })}
                    />
                  </Field>
                </section>

                <section className="mac-card">
                  <h2>Community Activities</h2>
                  {content.community.activities.map((act, idx) => (
                    <div className="mac-subcard" key={idx}>
                      <strong>Activity {idx + 1}</strong>
                      <Field label="Title">
                        <input
                          type="text"
                          value={act.title}
                          onChange={(e) => {
                            const next = [...content.community.activities];
                            next[idx] = { ...act, title: e.target.value };
                            setContent({ ...content, community: { ...content.community, activities: next } });
                          }}
                        />
                      </Field>
                      <Field label="Description">
                        <textarea
                          rows={2}
                          value={act.description}
                          onChange={(e) => {
                            const next = [...content.community.activities];
                            next[idx] = { ...act, description: e.target.value };
                            setContent({ ...content, community: { ...content.community, activities: next } });
                          }}
                        />
                      </Field>
                    </div>
                  ))}
                </section>
              </div>
            )}

            {activeTab === "initiatives" && (
              <div className="mac-stack">
                <section className="mac-card">
                  <h2>Initiatives Header</h2>
                  <Field label="Headline (Line 1)">
                    <input
                      type="text"
                      value={content.initiatives.titleLine1}
                      onChange={(e) => setContent({ ...content, initiatives: { ...content.initiatives, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Headline Accent (Line 2)">
                    <input
                      type="text"
                      value={content.initiatives.titleAccent}
                      onChange={(e) => setContent({ ...content, initiatives: { ...content.initiatives, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Intro Copy">
                    <textarea
                      rows={2}
                      value={content.initiatives.description}
                      onChange={(e) => setContent({ ...content, initiatives: { ...content.initiatives, description: e.target.value } })}
                    />
                  </Field>
                </section>

                {content.initiatives.items.map((item, idx) => (
                  <section className="mac-card" key={item.id}>
                    <h2>{item.title}</h2>
                    <div className="mac-photo-row">
                      {item.isMap ? (
                        <div className="mac-thumb" style={{ display: "grid", placeItems: "center", fontSize: "0.7rem", fontWeight: 700, color: "#432464", textAlign: "center", padding: 4 }}>
                          Map Graphic
                        </div>
                      ) : (
                        <img src={item.imageUrl} alt={item.title} className="mac-thumb" />
                      )}
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <label className="mac-upload-btn">
                          <Upload size={16} />
                          {uploadingKey === `init-${item.id}` ? "Uploading…" : "Change Photo"}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={!!uploadingKey}
                            onChange={(e) =>
                              uploadImage(`init-${item.id}`, e, (url) => {
                                const next = [...content.initiatives.items];
                                next[idx] = { ...item, imageUrl: url, isMap: false };
                                setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                              })
                            }
                          />
                        </label>
                        {item.id === "crochet-map" && !item.isMap && (
                          <button
                            type="button"
                            className="mac-btn-ghost"
                            onClick={() => {
                              const next = [...content.initiatives.items];
                              next[idx] = { ...item, isMap: true };
                              setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                            }}
                          >
                            Use Map Graphic
                          </button>
                        )}
                      </div>
                    </div>
                    <Field label="Title">
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => {
                          const next = [...content.initiatives.items];
                          next[idx] = { ...item, title: e.target.value };
                          setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                        }}
                      />
                    </Field>
                    <Field label="Tagline">
                      <input
                        type="text"
                        value={item.tagline}
                        onChange={(e) => {
                          const next = [...content.initiatives.items];
                          next[idx] = { ...item, tagline: e.target.value };
                          setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                        }}
                      />
                    </Field>
                    <Field label="Card Summary">
                      <textarea
                        rows={2}
                        value={item.summary}
                        onChange={(e) => {
                          const next = [...content.initiatives.items];
                          next[idx] = { ...item, summary: e.target.value };
                          setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                        }}
                      />
                    </Field>
                    <Field label="Modal: About this Initiative">
                      <textarea
                        rows={2}
                        value={item.about}
                        onChange={(e) => {
                          const next = [...content.initiatives.items];
                          next[idx] = { ...item, about: e.target.value };
                          setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                        }}
                      />
                    </Field>
                    <Field label="Modal: What We Are Doing">
                      <textarea
                        rows={2}
                        value={item.doing}
                        onChange={(e) => {
                          const next = [...content.initiatives.items];
                          next[idx] = { ...item, doing: e.target.value };
                          setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                        }}
                      />
                    </Field>
                    <Field label="Modal: How to Take Part">
                      <textarea
                        rows={2}
                        value={item.participate}
                        onChange={(e) => {
                          const next = [...content.initiatives.items];
                          next[idx] = { ...item, participate: e.target.value };
                          setContent({ ...content, initiatives: { ...content.initiatives, items: next } });
                        }}
                      />
                    </Field>
                  </section>
                ))}
              </div>
            )}

            {activeTab === "photos" && (
              <div className="mac-stack">
                <section className="mac-card">
                  <h2>Showcase Header</h2>
                  <Field label="Headline (Line 1)">
                    <input
                      type="text"
                      value={content.showcase.titleLine1}
                      onChange={(e) => setContent({ ...content, showcase: { ...content.showcase, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Headline Accent (Line 2)">
                    <input
                      type="text"
                      value={content.showcase.titleAccent}
                      onChange={(e) => setContent({ ...content, showcase: { ...content.showcase, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Description">
                    <textarea
                      rows={2}
                      value={content.showcase.description}
                      onChange={(e) => setContent({ ...content, showcase: { ...content.showcase, description: e.target.value } })}
                    />
                  </Field>
                </section>

                <section className="mac-card">
                  <div className="mac-row-between">
                    <h2>Hero 3D Collage ({content.heroPhotos.length})</h2>
                    <label className="mac-upload-btn">
                      <Plus size={16} />
                      {uploadingKey === "hero-add" ? "Uploading…" : "Add Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={!!uploadingKey}
                        onChange={(e) =>
                          uploadImage("hero-add", e, (url) => {
                            setContent({ ...content, heroPhotos: [...content.heroPhotos, url] });
                          })
                        }
                      />
                    </label>
                  </div>
                  <p className="mac-muted" style={{ marginBottom: 12 }}>
                    These photos appear in the tilted 3D collage at the top of the page.
                  </p>
                  <div className="mac-grid-thumbs">
                    {content.heroPhotos.map((src, idx) => (
                      <div className="mac-subcard" key={idx} style={{ marginBottom: 0 }}>
                        <div className="mac-photo-row" style={{ marginBottom: 0 }}>
                          <img src={src} alt={`Hero ${idx + 1}`} className="mac-thumb" />
                          <div style={{ flex: 1, display: "grid", gap: 8 }}>
                            <strong>Hero #{idx + 1}</strong>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              <label className="mac-upload-btn">
                                <ImagePlus size={15} />
                                {uploadingKey === `hero-${idx}` ? "Uploading…" : "Replace"}
                                <input
                                  type="file"
                                  accept="image/*"
                                  hidden
                                  disabled={!!uploadingKey}
                                  onChange={(e) =>
                                    uploadImage(`hero-${idx}`, e, (url) => {
                                      const next = [...content.heroPhotos];
                                      next[idx] = url;
                                      setContent({ ...content, heroPhotos: next });
                                    })
                                  }
                                />
                              </label>
                              {content.heroPhotos.length > 1 && (
                                <button
                                  type="button"
                                  className="mac-btn-ghost"
                                  onClick={() => {
                                    const next = content.heroPhotos.filter((_, i) => i !== idx);
                                    setContent({ ...content, heroPhotos: next });
                                  }}
                                  aria-label={`Remove Hero photo ${idx + 1}`}
                                >
                                  <Trash2 size={15} />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="mac-card">
                  <div className="mac-row-between">
                    <h2>Showcase Gallery ({content.showcasePhotos.length})</h2>
                    <label className="mac-upload-btn">
                      <Plus size={16} />
                      {uploadingKey === "showcase-add" ? "Uploading…" : "Add Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        hidden
                        disabled={!!uploadingKey}
                        onChange={(e) =>
                          uploadImage("showcase-add", e, (url) => {
                            const nextId = Math.max(0, ...content.showcasePhotos.map((p) => p.id)) + 1;
                            setContent({
                              ...content,
                              showcasePhotos: [
                                ...content.showcasePhotos,
                                {
                                  id: nextId,
                                  title: "Community Hangout",
                                  category: "People",
                                  description: "Meet a Crocheter community moment",
                                  src: url,
                                },
                              ],
                            });
                          })
                        }
                      />
                    </label>
                  </div>
                  <p className="mac-muted" style={{ marginBottom: 14 }}>
                    These appear in the two scrolling Showcase rows. Tap <strong>Replace</strong> or <strong>Add Photo</strong>, then <strong>Save &amp; Publish</strong>.
                  </p>
                  {content.showcasePhotos.map((photo, idx) => (
                    <div className="mac-subcard" key={photo.id}>
                      <div className="mac-photo-row">
                        <img src={photo.src} alt={photo.title} className="mac-thumb" />
                        <div style={{ flex: 1 }}>
                          <strong>Showcase #{idx + 1}</strong>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
                            <label className="mac-upload-btn">
                              <ImagePlus size={16} />
                              {uploadingKey === `showcase-${photo.id}` ? "Uploading…" : "Replace"}
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                disabled={!!uploadingKey}
                                onChange={(e) =>
                                  uploadImage(`showcase-${photo.id}`, e, (url) => {
                                    const next = [...content.showcasePhotos];
                                    next[idx] = { ...photo, src: url };
                                    setContent({ ...content, showcasePhotos: next });
                                  })
                                }
                              />
                            </label>
                            {content.showcasePhotos.length > 1 && (
                              <button
                                type="button"
                                className="mac-btn-ghost"
                                onClick={() => {
                                  const next = content.showcasePhotos.filter((_, i) => i !== idx);
                                  setContent({ ...content, showcasePhotos: next });
                                }}
                                aria-label={`Remove Showcase photo ${idx + 1}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                      <Field label="Title">
                        <input
                          type="text"
                          value={photo.title}
                          onChange={(e) => {
                            const next = [...content.showcasePhotos];
                            next[idx] = { ...photo, title: e.target.value };
                            setContent({ ...content, showcasePhotos: next });
                          }}
                        />
                      </Field>
                      <Field label="Caption / Description">
                        <textarea
                          rows={2}
                          value={photo.description}
                          onChange={(e) => {
                            const next = [...content.showcasePhotos];
                            next[idx] = { ...photo, description: e.target.value };
                            setContent({ ...content, showcasePhotos: next });
                          }}
                        />
                      </Field>
                    </div>
                  ))}
                </section>

                <section className="mac-card">
                  <h2>Featured &amp; Milestone Photos</h2>
                  <div className="mac-subcard">
                    <div className="mac-photo-row">
                      <img src={content.featuredPhoto.src} alt={content.featuredPhoto.title} className="mac-thumb" />
                      <div style={{ flex: 1 }}>
                        <strong>Main Featured Photo (&ldquo;Creating more opportunities around crochet&rdquo;)</strong>
                        <label className="mac-upload-btn" style={{ marginTop: 8 }}>
                          <ImagePlus size={16} />
                          {uploadingKey === "featured-main" ? "Uploading…" : "Replace"}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={!!uploadingKey}
                            onChange={(e) =>
                              uploadImage("featured-main", e, (url) => {
                                setContent({ ...content, featuredPhoto: { ...content.featuredPhoto, src: url } });
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                    <Field label="Title">
                      <input
                        type="text"
                        value={content.featuredPhoto.title}
                        onChange={(e) => setContent({ ...content, featuredPhoto: { ...content.featuredPhoto, title: e.target.value } })}
                      />
                    </Field>
                    <Field label="Description">
                      <textarea
                        rows={2}
                        value={content.featuredPhoto.description}
                        onChange={(e) => setContent({ ...content, featuredPhoto: { ...content.featuredPhoto, description: e.target.value } })}
                      />
                    </Field>
                  </div>

                  <div className="mac-subcard">
                    <div className="mac-photo-row">
                      <img src={content.milestonePhoto.src} alt={content.milestonePhoto.title} className="mac-thumb" />
                      <div style={{ flex: 1 }}>
                        <strong>Milestone Card Photo (&ldquo;{content.about.milestoneLabel}&rdquo;)</strong>
                        <label className="mac-upload-btn" style={{ marginTop: 8 }}>
                          <ImagePlus size={16} />
                          {uploadingKey === "featured-milestone" ? "Uploading…" : "Replace"}
                          <input
                            type="file"
                            accept="image/*"
                            hidden
                            disabled={!!uploadingKey}
                            onChange={(e) =>
                              uploadImage("featured-milestone", e, (url) => {
                                setContent({ ...content, milestonePhoto: { ...content.milestonePhoto, src: url } });
                              })
                            }
                          />
                        </label>
                      </div>
                    </div>
                    <Field label="Title">
                      <input
                        type="text"
                        value={content.milestonePhoto.title}
                        onChange={(e) => setContent({ ...content, milestonePhoto: { ...content.milestonePhoto, title: e.target.value } })}
                      />
                    </Field>
                    <Field label="Description">
                      <textarea
                        rows={2}
                        value={content.milestonePhoto.description}
                        onChange={(e) => setContent({ ...content, milestonePhoto: { ...content.milestonePhoto, description: e.target.value } })}
                      />
                    </Field>
                  </div>
                </section>

                <section className="mac-card">
                  <h2>People Behind the Community (4 Portraits)</h2>
                  <div className="mac-grid-thumbs">
                    {content.makerPhotos.map((src, idx) => (
                      <div className="mac-subcard" key={idx} style={{ marginBottom: 0 }}>
                        <div className="mac-photo-row" style={{ marginBottom: 0 }}>
                          <img src={src} alt={`Maker portrait ${idx + 1}`} className="mac-thumb" />
                          <div style={{ flex: 1 }}>
                            <strong>Portrait #{idx + 1}</strong>
                            <label className="mac-upload-btn" style={{ marginTop: 8 }}>
                              <ImagePlus size={15} />
                              {uploadingKey === `maker-${idx}` ? "Uploading…" : "Replace"}
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                disabled={!!uploadingKey}
                                onChange={(e) =>
                                  uploadImage(`maker-${idx}`, e, (url) => {
                                    const next = [...content.makerPhotos];
                                    next[idx] = url;
                                    setContent({ ...content, makerPhotos: next });
                                  })
                                }
                              />
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            )}

            {activeTab === "about" && (
              <div className="mac-stack">
                <section className="mac-card">
                  <h2>About &amp; Global Community</h2>
                  <Field label="Headline (Line 1)">
                    <input
                      type="text"
                      value={content.about.titleLine1}
                      onChange={(e) => setContent({ ...content, about: { ...content.about, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Headline Accent (Line 2)">
                    <input
                      type="text"
                      value={content.about.titleAccent}
                      onChange={(e) => setContent({ ...content, about: { ...content.about, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Paragraph 1">
                    <textarea
                      rows={3}
                      value={content.about.paragraph1}
                      onChange={(e) => setContent({ ...content, about: { ...content.about, paragraph1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Paragraph 2 Lead">
                    <input
                      type="text"
                      value={content.about.paragraph2Lead}
                      onChange={(e) => setContent({ ...content, about: { ...content.about, paragraph2Lead: e.target.value } })}
                    />
                  </Field>
                  <Field label="Paragraph 2 Body">
                    <textarea
                      rows={2}
                      value={content.about.paragraph2Body}
                      onChange={(e) => setContent({ ...content, about: { ...content.about, paragraph2Body: e.target.value } })}
                    />
                  </Field>
                  <Field label="Milestone Badge Text">
                    <input
                      type="text"
                      value={content.about.milestoneLabel}
                      onChange={(e) => setContent({ ...content, about: { ...content.about, milestoneLabel: e.target.value } })}
                    />
                  </Field>
                </section>

                <section className="mac-card">
                  <h2>People Behind the Community</h2>
                  <Field label="Headline (Line 1)">
                    <input
                      type="text"
                      value={content.people.titleLine1}
                      onChange={(e) => setContent({ ...content, people: { ...content.people, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Headline Accent (Line 2)">
                    <input
                      type="text"
                      value={content.people.titleAccent}
                      onChange={(e) => setContent({ ...content, people: { ...content.people, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Subtext">
                    <textarea
                      rows={2}
                      value={content.people.description}
                      onChange={(e) => setContent({ ...content, people: { ...content.people, description: e.target.value } })}
                    />
                  </Field>
                </section>

                <section className="mac-card">
                  <h2>Final CTA &amp; Footer</h2>
                  <Field label="Final CTA Headline (Line 1)">
                    <input
                      type="text"
                      value={content.finalCta.titleLine1}
                      onChange={(e) => setContent({ ...content, finalCta: { ...content.finalCta, titleLine1: e.target.value } })}
                    />
                  </Field>
                  <Field label="Final CTA Accent">
                    <input
                      type="text"
                      value={content.finalCta.titleAccent}
                      onChange={(e) => setContent({ ...content, finalCta: { ...content.finalCta, titleAccent: e.target.value } })}
                    />
                  </Field>
                  <Field label="Final CTA Description">
                    <textarea
                      rows={2}
                      value={content.finalCta.description}
                      onChange={(e) => setContent({ ...content, finalCta: { ...content.finalCta, description: e.target.value } })}
                    />
                  </Field>
                  <Field label="Final CTA Button">
                    <input
                      type="text"
                      value={content.finalCta.ctaLabel}
                      onChange={(e) => setContent({ ...content, finalCta: { ...content.finalCta, ctaLabel: e.target.value } })}
                    />
                  </Field>
                  <Field label="Footer Tagline">
                    <input
                      type="text"
                      value={content.footer.tagline}
                      onChange={(e) => setContent({ ...content, footer: { ...content.footer, tagline: e.target.value } })}
                    />
                  </Field>
                </section>
              </div>
            )}
          </main>

          {toast && (
            <div className={`mac-toast ${toast.type}`} role="status">
              {toast.type === "ok" && <Check size={16} />}
              <span>{toast.text}</span>
            </div>
          )}

          <footer className="mac-save-bar">
            <button
              type="button"
              className="mac-btn-ghost"
              onClick={() => {
                if (window.confirm("Reset all fields to the original defaults? Tap Save & Publish afterward to apply.")) {
                  setContent(defaultSiteContent);
                }
              }}
            >
              <RotateCcw size={16} /> Reset
            </button>
            <button type="button" className="mac-btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={16} /> {saving ? "Publishing…" : "Save & Publish"}
            </button>
          </footer>
        </>
      )}
    </div>
  );
}

async function blobToBase64(blob: Blob): Promise<string> {
  const buf = await blob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="mac-field">
      <span>{label}</span>
      {children}
    </label>
  );
}

const adminStyles = `
.mac-admin {
  min-height: 100dvh;
  background: #f3eff8;
  color: #1e0509;
  font-family: "Manrope Variable", system-ui, sans-serif;
  padding-bottom: 84px;
}
.mac-admin * { box-sizing: border-box; }
.mac-admin-center {
  min-height: 100dvh;
  display: grid;
  place-items: center;
  padding: 20px;
}
.mac-login-card {
  width: 100%;
  max-width: 400px;
  background: #fdfcfe;
  border: 1px solid #e4dff0;
  border-radius: 20px;
  padding: 28px 24px;
  box-shadow: 0 20px 60px rgb(67 36 100 / 0.08);
  display: grid;
  gap: 14px;
  text-align: center;
}
.mac-login-logo { height: 48px; margin: 0 auto; }
.mac-login-card h1 { margin: 0; font-size: 1.4rem; font-weight: 800; }
.mac-muted { margin: 0; font-size: 0.85rem; color: #564747; line-height: 1.5; }
.mac-error { margin: 0; font-size: 0.82rem; color: #b91c1c; font-weight: 600; }
.mac-password-wrap {
  position: relative;
  display: flex;
  align-items: center;
}
.mac-password-wrap input {
  width: 100%;
  min-height: 48px;
  padding: 12px 46px 12px 14px;
  border: 1px solid #d5cde6;
  border-radius: 12px;
  font-size: 1rem;
  background: #fff;
}
.mac-icon-btn {
  position: absolute;
  right: 6px;
  width: 38px;
  height: 38px;
  border: 0;
  background: transparent;
  color: #564747;
  display: grid;
  place-items: center;
  cursor: pointer;
}
.mac-back-link { font-size: 0.82rem; color: #432464; font-weight: 700; text-decoration: none; margin-top: 4px; }
.mac-admin-header {
  position: sticky;
  top: 0;
  z-index: 20;
  background: #fdfcfe;
  border-bottom: 1px solid #e4dff0;
}
.mac-admin-header-top {
  max-width: 760px;
  margin: 0 auto;
  padding: 12px 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.mac-brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-decoration: none;
  color: #1e0509;
  font-weight: 800;
  font-size: 0.92rem;
}
.mac-brand img { height: 36px; width: auto; }
.mac-header-btns { display: flex; gap: 8px; }
.mac-tabs {
  max-width: 760px;
  margin: 0 auto;
  padding: 0 12px 10px;
  display: flex;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
}
.mac-tabs::-webkit-scrollbar { display: none; }
.mac-tabs button {
  flex: none;
  border: 1px solid #e4dff0;
  background: #f4f1fa;
  color: #564747;
  padding: 8px 14px;
  border-radius: 99px;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}
.mac-tabs button.active {
  background: #432464;
  border-color: #432464;
  color: #fff;
}
.mac-admin-main {
  max-width: 760px;
  margin: 0 auto;
  padding: 16px;
}
.mac-stack { display: grid; gap: 16px; }
.mac-card {
  background: #fdfcfe;
  border: 1px solid #e4dff0;
  border-radius: 16px;
  padding: 18px;
}
.mac-card h2 {
  margin: 0 0 14px;
  font-size: 1.08rem;
  font-weight: 800;
  color: #432464;
}
.mac-subcard {
  border: 1px solid #e4dff0;
  background: #f9f7fc;
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 12px;
}
.mac-subcard:last-child { margin-bottom: 0; }
.mac-field {
  display: grid;
  gap: 6px;
  margin-bottom: 12px;
}
.mac-field:last-child { margin-bottom: 0; }
.mac-field span {
  font-size: 0.76rem;
  font-weight: 700;
  color: #564747;
}
.mac-field input, .mac-field textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #d5cde6;
  border-radius: 10px;
  font-family: inherit;
  font-size: 0.95rem;
  background: #fff;
  color: #1e0509;
  resize: vertical;
}
.mac-field input:focus, .mac-field textarea:focus {
  outline: 2px solid #554986;
  outline-offset: 1px;
}
.mac-row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}
.mac-row-between h2 { margin-bottom: 0; }
.mac-grid-thumbs {
  display: grid;
  gap: 10px;
}
.mac-photo-row {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 12px;
}
.mac-thumb {
  width: 76px;
  height: 76px;
  border-radius: 10px;
  object-fit: cover;
  background: #e4dff0;
  flex: none;
}
.mac-upload-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  border-radius: 10px;
  background: #f4f1fa;
  border: 1px solid #d5cde6;
  color: #432464;
  font-size: 0.82rem;
  font-weight: 700;
  cursor: pointer;
}
.mac-btn-primary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 46px;
  padding: 10px 20px;
  border: 0;
  border-radius: 99px;
  background: #432464;
  color: #fff;
  font-size: 0.88rem;
  font-weight: 700;
  cursor: pointer;
}
.mac-btn-primary:disabled { opacity: 0.6; cursor: default; }
.mac-btn-ghost {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-height: 40px;
  padding: 8px 14px;
  border: 1px solid #e4dff0;
  border-radius: 99px;
  background: #fff;
  color: #1e0509;
  font-size: 0.8rem;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}
.mac-save-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 30;
  background: #fdfcfe;
  border-top: 1px solid #e4dff0;
  padding: 12px 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  max-width: 760px;
  margin: 0 auto;
}
.mac-toast {
  position: fixed;
  bottom: 78px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  border-radius: 99px;
  font-size: 0.82rem;
  font-weight: 700;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.16);
  max-width: calc(100% - 32px);
}
.mac-toast.ok { background: #1e0509; color: #fff; }
.mac-toast.err { background: #b91c1c; color: #fff; }
`;
