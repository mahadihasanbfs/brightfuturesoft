import JoditEditor from 'jodit-react';
import React, { useContext, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Modal, confirm } from '../../pages/Eployee/Invoice/ui';
import { ArrowLeft, Image as ImageIcon, ImagePlus, Loader2, PenLine, Save, Send } from 'lucide-react';
import './AdminBlogForm.css';
import Swal from 'sweetalert2';
import uploadImage from '../../Hook/ImageUpload';
import { base_url } from '../../layout/Title';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AuthContext } from '../../context/UseContext/AuthProvider';

const dataUriToFile = async (src, i) => {
      const blob = await (await fetch(src)).blob();
      const ext = (blob.type.split('/')[1] || 'png').split('+')[0];
      return new File([blob], `blog-image-${Date.now()}-${i}.${ext}`, { type: blob.type });
};

const replaceInlineImages = async (html) => {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const imgs = [...doc.querySelectorAll('img[src^="data:image"]')];
      if (!imgs.length) return html;

      const uploaded = new Map(); // same image pasted twice is uploaded once
      for (const [i, img] of imgs.entries()) {
            const src = img.getAttribute('src');
            if (!uploaded.has(src)) {
                  const url = await uploadImage(await dataUriToFile(src, i));
                  if (!url) throw new Error('Image upload failed, post was not published.');
                  uploaded.set(src, url);
            }
            img.setAttribute('src', uploaded.get(src));
      }
      return doc.body.innerHTML;
};

// Kept outside the component: a new object on each render rebuilds the editor and loses what was typed.
const EDITOR_CONFIG = {
      height: 440,
      minHeight: 320,
      toolbarSticky: false,
      toolbarAdaptive: false,
      placeholder: 'Write your story…',
      uploader: { insertImageAsBase64URI: true },
      showCharsCounter: false,
      showWordsCounter: false,
      showXPathInStatusbar: false,
      buttons: ['paragraph', 'bold', 'italic', 'underline', 'brush', '|', 'ul', 'ol', 'align', '|', 'link', 'image', 'table', '|', 'undo', 'redo'],
};

// With onClose it is a popup over the blog list; without it, a page (direct links).
const AdminBlogForm = ({ url: popupUrl, onClose }) => {
      const { user } = useContext(AuthContext);

      const [previewUrl, setPreviewUrl] = useState(null);
      const [fileName, setFileName] = useState('');
      const [title, setTitle] = useState(null); // null until typed, so the saved title shows
      const [loading, setLoading] = useState(false)

      // Edit mode: /dashboard/blog-management/edit/:url
      const params = useParams();
      const editUrl = onClose ? popupUrl : params.url;
      const [tab, setTab] = useState('write'); // phones show one part at a time
      const dirty = useRef(false);
      const queryClient = useQueryClient();
      const isEdit = Boolean(editUrl);
      const [blog, setBlog] = useState(null);
      const [loadingBlog, setLoadingBlog] = useState(isEdit);

      useEffect(() => {
            if (!isEdit) return;
            fetch(`${base_url}/blog/get-blog-by-id?blog_id=${encodeURIComponent(editUrl)}`)
                  .then(res => res.json())
                  .then(data => {
                        if (data.success) {
                              setBlog(data.data);
                              setPreviewUrl(data.data.img || null);
                        } else {
                              Swal.fire('Blog not found', data.message || '', 'error');
                        }
                  })
                  .catch(err => Swal.fire('Failed to load blog', err.message, 'error'))
                  .finally(() => setLoadingBlog(false));
      }, [editUrl, isEdit]);

      const handleFileChange = (event) => {
            const file = event.target.files[0];

            if (file) {
                  const reader = new FileReader();
                  reader.onloadend = () => {
                        setPreviewUrl(reader.result);
                  };
                  reader.readAsDataURL(file);
                  setFileName(file.name);
            }
      };

      const navigate = useNavigate()
      const leave = () => (onClose ? onClose() : navigate('/dashboard/blog-management'));
      const close = async () => (!dirty.current || await confirm('Your changes are not saved.', 'Discard')) && leave();

      const dataSubmit = async (event) => {
            setLoading(true)
            event.preventDefault()
            const form = event.target
            const title = form.title.value
            const image = form.photo.files[0]
            const meta_tag = title
            let message = form.message.value
            let photo = '';
            if (!isEdit && !image) {
                  setLoading(false)
                  setTab('cover')
                  Swal.fire('Add a cover picture', 'A new blog needs one before it can be published.', 'info')
                  return
            }
            if (image) {
                  photo = await uploadImage(image);
                  if (!photo) {
                        setLoading(false)
                        return
                  }
            }
            // The editor embeds pasted/dropped images as base64, which bloats the post. Upload each one
            // through the single-file endpoint and swap the data URI for the hosted URL.
            try {
                  message = await replaceInlineImages(message);
            } catch (err) {
                  setLoading(false)
                  Swal.fire('Failed to upload an image in the post', err.message, 'error')
                  return
            }
            const formatTitleToURL = (title) => {
                  return title
                        ?.toLowerCase()
                        .replace(/\s+/g, '_')
            };

            const stripHtmlTags = (html) => {
                  // Create a new DOM parser
                  const doc = new DOMParser().parseFromString(html, 'text/html');

                  // Remove unwanted elements (style, title, etc.)
                  const unwantedTags = ['style', 'title'];
                  unwantedTags.forEach(tag => {
                        const elements = doc.getElementsByTagName(tag);
                        while (elements.length) {
                              elements[0].parentNode.removeChild(elements[0]);
                        }
                  });

                  // Get plain text from the document body
                  return doc.body.textContent || '';
            };

            const plainTextMessage = stripHtmlTags(message);

            // Edit keeps the original url (existing links stay valid), publisher, date and image unless a new one was picked.
            const payload = isEdit ? {
                  title,
                  message,
                  meta_tag,
                  meta_description: plainTextMessage,
                  img: photo || blog.img,
            } : {
                  title,
                  message,
                  meta_tag,
                  meta_description: plainTextMessage,
                  img: photo,
                  url: formatTitleToURL(title),
                  publisher: user,
                  date: new Date().toDateString()
            }

            fetch(isEdit ? `${base_url}/blog/update-blog?blog_id=${blog._id}` : `${base_url}/blog/add-blog`, {
                  method: isEdit ? 'PUT' : 'POST',
                  headers: {
                        'content-type': 'application/json',
                        'author': 'bright_future_soft'
                  },
                  body: JSON.stringify(payload)
            })
                  .then(res => res.json())
                  .then(data => {
                        setLoading(false)
                        if (data.success) {
                              Swal.fire(isEdit ? 'Blog Updated Successfully' : 'Blog Published Successfully', ' ', 'success')
                              queryClient.invalidateQueries({ queryKey: ['blog_data'] })
                              leave()
                        } else {
                              Swal.fire(isEdit ? 'Failed to update blog' : 'Failed to publish blog', data.message || '', 'error')
                        }
                  })
                  .catch(err => {
                        setLoading(false)
                        Swal.fire(isEdit ? 'Failed to update blog' : 'Failed to publish blog', err.message, 'error')
                  })


      }


      const shownTitle = title ?? blog?.title ?? '';

      const content = (
            <div className='bf'>
                  {loadingBlog ? <p className='bf-state'><Loader2 size={22} className='animate-spin' /> Loading blog…</p>
                        : (isEdit && !blog) ? <p className='bf-state'>This blog was not found.</p>
                        : <form onSubmit={dataSubmit} onInput={() => { dirty.current = true; }}>
                              {!onClose && <header className='bf-top'>
                                    <Link to='/dashboard/blog-management' className='bf-back' aria-label='Back to blogs'><ArrowLeft size={20} /></Link>
                                    <h1>{isEdit ? 'Edit blog' : 'New blog'}</h1>
                              </header>}

                              <div className='bf-tabs' role='group' aria-label='Part of the blog'>
                                    <button type='button' aria-pressed={tab === 'write'} onClick={() => setTab('write')}><PenLine size={16} /> Write</button>
                                    <button type='button' aria-pressed={tab === 'cover'} onClick={() => setTab('cover')}><ImageIcon size={16} /> Cover</button>
                              </div>

                              <div className='bf-grid' data-tab={tab}>
                                    <section className='bf-main'>
                                          <label className='bf-title'>
                                                <span>Title <em>{shownTitle.length} characters</em></span>
                                                <textarea required rows={2} id='title' name='title' placeholder='Give your blog a clear title' defaultValue={blog?.title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.preventDefault()} />
                                          </label>
                                          <div className='bf-editor'>
                                                <JoditEditor value={blog?.message || ''} config={EDITOR_CONFIG} name='message' id='message' />
                                          </div>
                                    </section>

                                    <aside className='bf-side'>
                                          <h2>Cover picture</h2>
                                          <label className={`bf-cover ${previewUrl ? 'bf-has' : ''}`}>
                                                {previewUrl ? <img src={previewUrl} alt='Cover preview' /> : <><ImagePlus size={30} /><strong>Add a picture</strong><small>Click or drop it here</small></>}
                                                {previewUrl && <span><ImagePlus size={16} /> Change picture</span>}
                                                <input type='file' accept='image/*' name='photo' onChange={handleFileChange} aria-label='Cover picture' />
                                          </label>
                                          <p className='bf-hint'>{fileName || 'Wide pictures (16:9) look best.'}</p>
                                          <h2>Card preview</h2>
                                          <article className='bf-preview'>
                                                {previewUrl ? <img src={previewUrl} alt='' /> : <div><ImageIcon size={26} /></div>}
                                                <strong>{shownTitle || 'Your title appears here'}</strong>
                                                <small>{blog?.date || new Date().toDateString()}</small>
                                          </article>
                                    </aside>
                              </div>

                              <footer className='bf-bar'>
                                    <p>{isEdit ? `Published ${blog.date || ''} · the link stays the same` : 'Not published yet'}</p>
                                    <button type='button' className='bf-btn bf-plain' onClick={close}>Cancel</button>
                                    <button type='submit' className='bf-btn bf-primary' disabled={loading}>
                                          {loading ? <Loader2 size={17} className='animate-spin' /> : isEdit ? <Save size={17} /> : <Send size={17} />}
                                          {loading ? 'Saving…' : isEdit ? 'Update' : 'Publish'}
                                    </button>
                              </footer>
                        </form>}
            </div>
      );

      return onClose ? <Modal title={isEdit ? 'Edit blog' : 'New blog'} onClose={close} className='bf-modal'>{content}</Modal> : content;
};

export default AdminBlogForm;
