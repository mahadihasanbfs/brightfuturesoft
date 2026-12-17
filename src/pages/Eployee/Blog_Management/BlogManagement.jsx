import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowDownUp, ExternalLink, FileText, PenLine, Plus, Search, Trash2 } from 'lucide-react';
import { base_url } from '../../../layout/Title';
import { confirm, toastError } from '../Invoice/ui';
import AdminBlogForm from '../../../component/Blog/AdminBlogForm';
import '../Sales/fields.css';
import './BlogManagement.css';

const request = async (path, method = 'GET', body) => {
      const res = await fetch(`${base_url}/blog/${path}`, { method, headers: { 'content-type': 'application/json', author: 'bright_future_soft' }, body: body && JSON.stringify(body) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.success === false) throw new Error(json.message || 'Request failed');
      return json.data;
};

const time = (blog) => Date.parse(blog.date) || 0;
const day = (blog) => (time(blog) ? new Date(time(blog)).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : blog.date || '');
const author = (blog) => blog.publisher?.name || (typeof blog.publisher === 'string' ? blog.publisher : '');
const minutes = (blog) => Math.max(1, Math.round((blog.meta_description || '').split(/\s+/).length / 200));

const Cover = ({ blog }) => (blog.img ? <img src={blog.img} alt="" loading="lazy" /> : <span className="bm-noimg"><FileText size={28} /></span>);

const BlogManagement = () => {
      const [editing, setEditing] = useState(null); // {} for a new blog, { url } to edit one
      const [q, setQ] = useState('');
      const [newest, setNewest] = useState(true);
      const { data: blogs = [], isPending, error, refetch } = useQuery({ queryKey: ['blog_data'], queryFn: async () => (await request('get-blog')) || [] });

      const remove = async (blog) => {
            if (!(await confirm(`“${blog.title}” will be removed permanently.`, 'Delete'))) return;
            try {
                  await request(`delete-blog?blog_id=${blog._id}`, 'DELETE');
                  refetch();
            } catch (err) { toastError(err); }
      };

      // Only one post can be featured: switching one on switches the others off.
      const [saving, setSaving] = useState(false);
      const feature = async (blog, on) => {
            setSaving(true);
            try {
                  const off = blogs.filter((b) => b.featured && b._id !== blog._id);
                  await Promise.all(off.map((b) => request(`update-blog?blog_id=${b._id}`, 'PUT', { featured: false })));
                  await request(`update-blog?blog_id=${blog._id}`, 'PUT', { featured: on });
            } catch (err) { toastError(err); }
            await refetch();
            setSaving(false);
      };

      const needle = q.trim().toLowerCase();
      const shown = blogs
            .filter((b) => !needle || `${b.title} ${b.meta_description} ${author(b)}`.toLowerCase().includes(needle))
            .sort((a, b) => (newest ? time(b) - time(a) : time(a) - time(b)));
      const thisYear = blogs.filter((b) => time(b) && new Date(time(b)).getFullYear() === new Date().getFullYear()).length;

      const actions = (blog) => (
            <div className="bm-actions">
                  <label className="bm-feature" title="Show as the Featured Article on the website">
                        <input type="checkbox" role="switch" className="sf-switch" checked={Boolean(blog.featured)} disabled={saving} onChange={(e) => feature(blog, e.target.checked)} />
                        Featured
                  </label>
                  <button type="button" className="bm-edit" onClick={() => setEditing({ url: blog.url })}><PenLine size={16} /> Edit</button>
                  <a className="bm-icon" href={`/blog/${blog.url}`} target="_blank" rel="noreferrer" aria-label="View on website" title="View on website"><ExternalLink size={18} /></a>
                  <button type="button" className="bm-icon bm-bad" onClick={() => remove(blog)} aria-label="Delete blog" title="Delete"><Trash2 size={18} /></button>
            </div>
      );
      const meta = (blog) => <p className="bm-meta">{[day(blog), author(blog), `${minutes(blog)} min read`].filter(Boolean).join(' · ')}</p>;

      // The featured post (or else the newest) is shown large, unless someone is searching or reading oldest first.
      const lead = !needle && newest ? shown.find((b) => b.featured) || shown[0] : null;
      const rest = lead ? shown.filter((b) => b !== lead) : shown;

      return (
            <div className="bm">
                  <header className="bm-head">
                        <div>
                              <h1>Blogs</h1>
                              <p>{blogs.length} published{thisYear > 0 && ` · ${thisYear} this year`}</p>
                        </div>
                        <button type="button" className="bm-new" onClick={() => setEditing({})}><Plus size={20} /> New blog</button>
                  </header>

                  <div className="bm-tools">
                        <label className="bm-search">
                              <Search size={19} aria-hidden="true" />
                              <input type="search" aria-label="Search blogs" placeholder="Search title, text or writer" value={q} onChange={(e) => setQ(e.target.value)} />
                        </label>
                        <button type="button" className="bm-sort" onClick={() => setNewest((v) => !v)}><ArrowDownUp size={16} /> {newest ? 'Newest first' : 'Oldest first'}</button>
                  </div>

                  {error ? <p className="bm-empty">{error.message}</p> : isPending ? <p className="bm-empty">Loading…</p> : shown.length === 0 ? (
                        <p className="bm-empty"><FileText size={36} />{blogs.length ? 'No blog matches.' : 'No blogs yet. Write the first one.'}</p>
                  ) : (
                        <>
                              {lead && (
                                    <article className="bm-lead">
                                          <button type="button" className="bm-cover" onClick={() => setEditing({ url: lead.url })} aria-label={`Edit ${lead.title}`}><Cover blog={lead} /></button>
                                          <div>
                                                <span className="bm-tag">{lead.featured ? 'Featured on website' : 'Latest'}</span>
                                                <h2>{lead.title}</h2>
                                                <p className="bm-text">{lead.meta_description}</p>
                                                {meta(lead)}
                                                {actions(lead)}
                                          </div>
                                    </article>
                              )}
                              <div className="bm-grid">
                                    {rest.map((blog) => (
                                          <article key={blog._id} className="bm-card">
                                                <button type="button" className="bm-cover" onClick={() => setEditing({ url: blog.url })} aria-label={`Edit ${blog.title}`}><Cover blog={blog} /></button>
                                                <div>
                                                      <h2>{blog.title}</h2>
                                                      <p className="bm-text">{blog.meta_description}</p>
                                                      {meta(blog)}
                                                      {actions(blog)}
                                                </div>
                                          </article>
                                    ))}
                              </div>
                        </>
                  )}

                  {editing && <AdminBlogForm key={editing.url || 'new'} url={editing.url} onClose={() => setEditing(null)} />}
            </div>
      );
};

export default BlogManagement;
