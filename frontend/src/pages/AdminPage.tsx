import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileUp, LoaderCircle, LogOut, Plus, Save, Trash2 } from 'lucide-react';
import { adminApi, initializeCsrf, portfolioApi } from '../services/api';
import type {
  Certification,
  ContactMessage,
  Education,
  Experience,
  PortfolioContent,
  PortfolioSettings,
  Project,
  Skill,
} from '../types';

type Collection = 'projects' | 'skills' | 'education' | 'experience' | 'certifications';
type ManagedRecord = Project | Skill | Education | Experience | Certification;
type FieldKind = 'text' | 'textarea' | 'number' | 'checkbox' | 'list';
interface FieldDefinition {
  key: string;
  label: string;
  kind?: FieldKind;
  required?: boolean;
}

const collectionLabels: Record<Collection, string> = {
  projects: 'Projects',
  skills: 'Skills',
  education: 'Education',
  experience: 'Experience',
  certifications: 'Certifications',
};

const collectionFields: Record<Collection, FieldDefinition[]> = {
  projects: [
    { key: 'title', label: 'Title', required: true },
    { key: 'summary', label: 'Short summary', kind: 'textarea', required: true },
    { key: 'description', label: 'Description', kind: 'textarea', required: true },
    { key: 'techStack', label: 'Technologies (comma separated)', kind: 'list' },
    { key: 'projectUrl', label: 'Live project URL' },
    { key: 'repositoryUrl', label: 'Repository URL' },
    { key: 'repositoryPrivate', label: 'Private repository', kind: 'checkbox' },
    { key: 'featured', label: 'Featured project', kind: 'checkbox' },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
  ],
  skills: [
    { key: 'name', label: 'Skill name', required: true },
    { key: 'category', label: 'Category', required: true },
    { key: 'displayOrder', label: 'Display order', kind: 'number' },
  ],
  education: [
    { key: 'institution', label: 'Institution', required: true },
    { key: 'degree', label: 'Degree or program', required: true },
    { key: 'location', label: 'Location', required: true },
    { key: 'startDate', label: 'Start date', required: true },
    { key: 'endDate', label: 'End date' },
    { key: 'status', label: 'Status', required: true },
    { key: 'description', label: 'Description', kind: 'textarea' },
  ],
  experience: [
    { key: 'company', label: 'Organization', required: true },
    { key: 'role', label: 'Role', required: true },
    { key: 'location', label: 'Location', required: true },
    { key: 'startDate', label: 'Start date', required: true },
    { key: 'endDate', label: 'End date' },
    { key: 'description', label: 'Description', kind: 'textarea', required: true },
  ],
  certifications: [
    { key: 'name', label: 'Credential name', required: true },
    { key: 'issuer', label: 'Issuer' },
    { key: 'issuedAt', label: 'Date issued' },
    { key: 'credentialUrl', label: 'Credential URL' },
  ],
};

const emptyRecords: Record<Collection, Record<string, unknown>> = {
  projects: { title: '', summary: '', description: '', techStack: [], projectUrl: '', repositoryUrl: '', repositoryPrivate: false, imagePath: '', featured: false, displayOrder: 0 },
  skills: { name: '', category: '', displayOrder: 0 },
  education: { institution: '', degree: '', location: '', startDate: '', endDate: '', status: 'In progress', description: '' },
  experience: { company: '', role: '', location: '', startDate: '', endDate: '', description: '' },
  certifications: { name: '', issuer: '', issuedAt: '', credentialUrl: '' },
};

const emptySettings: PortfolioSettings = {
  id: '',
  fullName: '',
  headline: '',
  location: '',
  bio: '',
  email: '',
  phone: '',
  githubUrl: '',
  linkedinUrl: '',
  languages: [],
  interests: [],
  coursework: [],
  resumePath: null,
};

function getCollectionItems(content: PortfolioContent | null, kind: Collection): ManagedRecord[] {
  return content ? content[kind] as ManagedRecord[] : [];
}

function recordTitle(item: ManagedRecord): string {
  if ('title' in item) return item.title;
  if ('degree' in item) return item.degree;
  if ('role' in item) return item.role;
  return item.name;
}

function recordSubtitle(item: ManagedRecord): string {
  if ('summary' in item) return item.summary;
  if ('category' in item) return item.category;
  if ('institution' in item) return item.institution;
  if ('company' in item) return item.company;
  return item.issuer;
}

export function AdminPage() {
  const [userEmail, setUserEmail] = useState('');
  const [authLoading, setAuthLoading] = useState(true);
  const [content, setContent] = useState<PortfolioContent | null>(null);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [activeTab, setActiveTab] = useState<Collection | 'settings' | 'messages'>('projects');
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [settings, setSettings] = useState<PortfolioSettings>(emptySettings);
  const [loginError, setLoginError] = useState('');
  const [pageError, setPageError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadAdminData() {
    const [portfolio, inbox] = await Promise.all([portfolioApi.get(), adminApi.messages()]);
    setContent(portfolio);
    setSettings(portfolio.settings);
    setMessages(inbox);
  }

  useEffect(() => {
    let active = true;
    initializeCsrf().then(() => adminApi.me()).then(async (user) => {
      if (!active) return;
      setUserEmail(user.email);
      await loadAdminData();
    }).catch((error: unknown) => {
      if (active && !(typeof error === 'object' && error !== null && 'status' in error && error.status === 401)) {
        setPageError(error instanceof Error ? error.message : 'Could not connect to the administration API.');
      }
    }).finally(() => { if (active) setAuthLoading(false); });
    return () => { active = false; };
  }, []);

  const activeItems = useMemo(
    () => activeTab === 'settings' || activeTab === 'messages' ? [] : getCollectionItems(content, activeTab),
    [activeTab, content],
  );

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setLoginError('');
    try {
      await adminApi.login(String(form.get('email')), String(form.get('password')));
      await initializeCsrf();
      const user = await adminApi.me();
      setUserEmail(user.email);
      await loadAdminData();
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Sign in failed.');
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await adminApi.logout();
      setUserEmail('');
      setContent(null);
      setMessages([]);
      setNotice('You have been signed out.');
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not sign out.');
    }
  }

  async function handleSaveRecord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (activeTab === 'settings' || activeTab === 'messages') return;
    const form = new FormData(event.currentTarget);
    const payload: Record<string, unknown> = {};
    for (const field of collectionFields[activeTab]) {
      const value = form.get(field.key);
      if (field.kind === 'checkbox') payload[field.key] = value === 'on';
      else if (field.kind === 'number') payload[field.key] = Number(value || 0);
      else if (field.kind === 'list') payload[field.key] = String(value ?? '').split(',').map((item) => item.trim()).filter(Boolean);
      else payload[field.key] = String(value ?? '').trim();
    }
    if (activeTab === 'projects') payload.imagePath = typeof editing?.imagePath === 'string' ? editing.imagePath : null;
    setBusy(true);
    setPageError('');
    setNotice('');
    try {
      await adminApi.save(activeTab, typeof editing?.id === 'string' ? editing.id : null, payload);
      setEditing(null);
      await loadAdminData();
      setNotice(`${collectionLabels[activeTab]} saved.`);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not save this item.');
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteRecord(kind: Collection, id: string) {
    if (!window.confirm('Delete this item? This cannot be undone.')) return;
    setBusy(true);
    try {
      await adminApi.remove(kind, id);
      await loadAdminData();
      setNotice('Item deleted.');
      if (editing?.id === id) setEditing(null);
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not delete this item.');
    } finally {
      setBusy(false);
    }
  }

  async function handleSaveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const updated: Partial<PortfolioSettings> = {
      fullName: String(form.get('fullName') ?? '').trim(),
      headline: String(form.get('headline') ?? '').trim(),
      location: String(form.get('location') ?? '').trim(),
      bio: String(form.get('bio') ?? '').trim(),
      email: String(form.get('email') ?? '').trim(),
      phone: String(form.get('phone') ?? '').trim(),
      githubUrl: String(form.get('githubUrl') ?? '').trim(),
      linkedinUrl: String(form.get('linkedinUrl') ?? '').trim(),
      languages: String(form.get('languages') ?? '').split(',').map((item) => item.trim()).filter(Boolean),
      interests: String(form.get('interests') ?? '').split(',').map((item) => item.trim()).filter(Boolean),
      coursework: String(form.get('coursework') ?? '').split(',').map((item) => item.trim()).filter(Boolean),
    };
    setBusy(true);
    try {
      const saved = await adminApi.updateSettings(updated);
      setSettings(saved);
      await loadAdminData();
      setNotice('Portfolio profile saved.');
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not save profile settings.');
    } finally {
      setBusy(false);
    }
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>, kind: 'resume' | 'project-image') {
    const file = event.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setPageError('');
    try {
      const result = await adminApi.upload(file, kind);
      if (kind === 'resume') {
        setSettings((current) => ({ ...current, resumePath: result.path }));
        await loadAdminData();
        setNotice('Résumé uploaded and published.');
      } else {
        setEditing((current) => ({ ...(current ?? emptyRecords.projects), imagePath: result.path }));
        setNotice('Image uploaded. Save the project to publish it.');
      }
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Upload failed.');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  async function handleDeleteMessage(id: string) {
    if (!window.confirm('Delete this contact message?')) return;
    setBusy(true);
    try {
      await adminApi.deleteMessage(id);
      setMessages((items) => items.filter((message) => message.id !== id));
      setNotice('Message deleted.');
    } catch (error) {
      setPageError(error instanceof Error ? error.message : 'Could not delete message.');
    } finally {
      setBusy(false);
    }
  }

  if (authLoading) return <main className="admin-loading"><LoaderCircle className="spin" /> Checking administrator session…</main>;
  if (!userEmail) {
    return (
      <main className="admin-login-page">
        <div className="admin-login-card">
          <Link className="admin-back-link" to="/"><ArrowLeft size={16} /> Back to portfolio</Link>
          <span className="eyebrow">Portfolio administration</span>
          <h1>Administrator sign in</h1>
          <p>Use the administrator account configured on the backend.</p>
          {pageError && <p className="form-feedback error" role="alert">{pageError}</p>}
          <form onSubmit={handleLogin} className="admin-form">
            <label>Email address<input name="email" type="email" autoComplete="username" required /></label>
            <label>Password<input name="password" type="password" autoComplete="current-password" required /></label>
            {loginError && <p className="form-feedback error" role="alert">{loginError}</p>}
            <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowLeft className="login-arrow" size={16} /></button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page">
      <header className="admin-topbar"><Link className="brand" to="/"><span className="brand-mark">A</span><span>Portfolio admin</span></Link><div><span>{userEmail}</span><button className="button button-quiet" onClick={handleLogout}><LogOut size={16} /> Sign out</button></div></header>
      <div className="admin-layout">
        <aside className="admin-sidebar">
          <p className="eyebrow">Manage content</p>
          {(Object.keys(collectionLabels) as Collection[]).map((kind) => <button key={kind} className={activeTab === kind ? 'active' : ''} onClick={() => { setActiveTab(kind); setEditing(null); }}>{collectionLabels[kind]}</button>)}
          <button className={activeTab === 'settings' ? 'active' : ''} onClick={() => { setActiveTab('settings'); setEditing(null); }}>Profile settings</button>
          <button className={activeTab === 'messages' ? 'active' : ''} onClick={() => { setActiveTab('messages'); setEditing(null); }}>Contact messages <span>{messages.length}</span></button>
        </aside>
        <section className="admin-content">
          <div className="admin-heading"><div><span className="eyebrow">Portfolio content</span><h1>{activeTab === 'settings' ? 'Profile settings' : activeTab === 'messages' ? 'Contact messages' : collectionLabels[activeTab]}</h1></div>{activeTab !== 'settings' && activeTab !== 'messages' && <button className="button button-primary" onClick={() => setEditing({ ...emptyRecords[activeTab] })}><Plus size={17} /> Add new</button>}</div>
          {pageError && <p className="form-feedback error" role="alert">{pageError}</p>}
          {notice && <p className="form-feedback success" role="status">{notice}</p>}

          {activeTab === 'settings' && (
            <div className="admin-panel">
              <form className="admin-form admin-settings-form" onSubmit={handleSaveSettings}>
                <label>Full name<input name="fullName" defaultValue={settings.fullName} required /></label>
                <label>Professional headline<input name="headline" defaultValue={settings.headline} required /></label>
                <label>Location<input name="location" defaultValue={settings.location} required /></label>
                <label>Contact email<input name="email" type="email" defaultValue={settings.email} required /></label>
                <label>Phone<input name="phone" defaultValue={settings.phone} /></label>
                <label>GitHub URL<input name="githubUrl" type="url" defaultValue={settings.githubUrl} required /></label>
                <label>LinkedIn URL<input name="linkedinUrl" type="url" defaultValue={settings.linkedinUrl} required /></label>
                <label>Languages<input name="languages" defaultValue={settings.languages.join(', ')} /></label>
                <label>Interests<input name="interests" defaultValue={settings.interests.join(', ')} /></label>
                <label className="field-wide">Coursework<input name="coursework" defaultValue={settings.coursework.join(', ')} /></label>
                <label className="field-wide">Bio<textarea name="bio" rows={5} defaultValue={settings.bio} required /></label>
                <div className="field-wide upload-control"><div><strong>Résumé file</strong><small>{settings.resumePath || 'No uploaded résumé'}</small></div><label className="button button-quiet"><FileUp size={16} /> Upload PDF<input type="file" accept="application/pdf,.pdf" onChange={(event) => handleUpload(event, 'resume')} /></label></div>
                <button className="button button-primary field-wide" type="submit" disabled={busy}><Save size={16} /> Save profile</button>
              </form>
            </div>
          )}

          {activeTab === 'messages' && (
            <div className="message-list">
              {messages.length === 0 && <div className="empty-admin-state">No contact messages yet.</div>}
              {messages.map((message) => <article className="message-card" key={message.id}><div className="message-meta"><div><h3>{message.subject}</h3><span>{message.name} · <a href={`mailto:${message.email}`}>{message.email}</a></span></div><time>{new Date(message.createdAt).toLocaleString()}</time></div><p>{message.message}</p><button className="text-danger" disabled={busy} onClick={() => handleDeleteMessage(message.id)}><Trash2 size={15} /> Delete message</button></article>)}
            </div>
          )}

          {activeTab !== 'settings' && activeTab !== 'messages' && (
            <div className="admin-manage-grid">
              <div className="admin-record-list">
                {activeItems.length === 0 && <div className="empty-admin-state">No {collectionLabels[activeTab].toLowerCase()} have been added.</div>}
                {activeItems.map((item) => <article className={`admin-record ${editing?.id === item.id ? 'selected' : ''}`} key={item.id}><button className="record-select" onClick={() => setEditing({ ...item })}><strong>{recordTitle(item)}</strong><span>{recordSubtitle(item)}</span></button><button className="icon-button danger-icon" aria-label="Delete item" disabled={busy} onClick={() => handleDeleteRecord(activeTab, item.id)}><Trash2 size={16} /></button></article>)}
              </div>
              {editing && (
                <form className="admin-form admin-editor" onSubmit={handleSaveRecord}>
                  <h2>{typeof editing.id === 'string' ? 'Edit item' : 'New item'}</h2>
                  {collectionFields[activeTab].map((field) => {
                    const fieldValue = editing[field.key];
                    return <label key={field.key} className={field.kind === 'textarea' ? 'field-wide' : ''}>{field.label}
                      {field.kind === 'checkbox'
                        ? <input name={field.key} type="checkbox" defaultChecked={Boolean(fieldValue)} />
                        : field.kind === 'textarea' || field.kind === 'list'
                          ? <textarea name={field.key} rows={field.kind === 'list' ? 2 : 4} required={field.required} defaultValue={field.kind === 'list' && Array.isArray(fieldValue) ? fieldValue.join(', ') : String(fieldValue ?? '')} />
                          : <input name={field.key} type={field.kind === 'number' ? 'number' : 'text'} required={field.required} defaultValue={String(fieldValue ?? '')} />}
                    </label>;
                  })}
                  {activeTab === 'projects' && <div className="field-wide upload-control"><div><strong>Project image</strong><small>{String(editing.imagePath || 'No image uploaded')}</small></div><label className="button button-quiet"><FileUp size={16} /> Upload image<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => handleUpload(event, 'project-image')} /></label></div>}
                  <div className="editor-actions field-wide"><button className="button button-quiet" type="button" onClick={() => setEditing(null)}>Cancel</button><button className="button button-primary" type="submit" disabled={busy}><Save size={16} /> Save</button></div>
                </form>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
