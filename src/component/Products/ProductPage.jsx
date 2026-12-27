import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
      HiArrowSmallRight, HiCheck, HiXMark,
      HiOutlineAcademicCap, HiOutlineArrowTrendingUp, HiOutlineBanknotes, HiOutlineBell, HiOutlineCalendarDays,
      HiOutlineChartBar, HiOutlineChatBubbleLeftRight, HiOutlineCheckCircle, HiOutlineClipboardDocumentCheck,
      HiOutlineDocumentText, HiOutlineExclamationTriangle, HiOutlineLightBulb, HiOutlineMagnifyingGlass,
      HiOutlineShieldCheck, HiOutlineShoppingBag, HiOutlineSparkles, HiOutlineBuildingOffice2, HiOutlineHome, HiOutlineChevronDown, HiOutlineChevronRight, HiOutlineMegaphone, HiOutlineBars3, HiOutlineSquares2X2, HiOutlineUsers, HiOutlineWrenchScrewdriver,
} from 'react-icons/hi2';
import { productBySlug, products } from './productsData';
import { PharmacyShot, BusinessShot, RestaurantShot, LearningShot } from './ProductShots';
import NotFound from '../NotFound/NotFound';

const SITE = 'https://www.brightfuturesoft.com';
const NAV = [['overview', 'Overview'], ['modules', 'Modules'], ['audience', 'Who it is for'], ['how', 'How it works'], ['faq', 'FAQ']];
const NAV_ICONS = [HiOutlineSquares2X2, HiOutlineShoppingBag, HiOutlineUsers, HiOutlineClipboardDocumentCheck, HiOutlineDocumentText, HiOutlineBanknotes, HiOutlineChartBar];
const TRUST = [
      [HiOutlineCalendarDays, 'Free live demo', 'See it working before you decide'],
      [HiOutlineWrenchScrewdriver, 'Set up for you', 'Configured around your business'],
      [HiOutlineAcademicCap, 'Training included', 'Your team learns by role'],
      [HiOutlineShieldCheck, 'Ongoing support', 'A real team to call on'],
];

// Sets one <meta>/<link> tag and returns a function that restores the previous value.
function setTag(selector, create, value, attr = 'content') {
      let el = document.head.querySelector(selector);
      const existed = Boolean(el);
      const previous = el?.getAttribute(attr);
      if (!el) { el = create(); document.head.appendChild(el); }
      el.setAttribute(attr, value);
      return () => { if (!existed) el.remove(); else if (previous !== null) el.setAttribute(attr, previous); };
}
const meta = (name, value) => setTag(`meta[name="${name}"]`, () => Object.assign(document.createElement('meta'), { name }), value);
const prop = (property, value) => setTag(`meta[property="${property}"]`, () => { const m = document.createElement('meta'); m.setAttribute('property', property); return m; }, value);

// The big "inside the product" dashboard. Drawn at a fixed design size and scaled to fit, so it stays crisp and identical everywhere.
const DESIGN_W = 1240;
const DESIGN_H = 890;
const Scaled = ({ children, h = DESIGN_H }) => {
      const box = useRef(null);
      const [scale, setScale] = useState(1);
      useLayoutEffect(() => {
            const fit = () => box.current && setScale(box.current.clientWidth / DESIGN_W);
            fit();
            const ro = new ResizeObserver(fit);
            ro.observe(box.current);
            return () => ro.disconnect();
      }, []);
      return (
            <div ref={box} className="pd-scale" style={{ height: h * scale }}>
                  <div style={{ width: DESIGN_W, height: h, transform: `scale(${scale})`, transformOrigin: 'top left' }}>{children}</div>
            </div>
      );
};

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

const AppShot = ({ shot }) => {
      const today = new Date();
      let n = 0;
      const max = Math.max(...shot.a, ...shot.b);
      const x = (i) => 40 + i * (520 / (shot.months.length - 1));
      const y = (v) => 150 - (v / max) * 120;
      return (
            <div className="as" role="img" aria-label={`Sample ${shot.app} dashboard`}>
                  <aside className="as-side">
                        <div className="as-brand"><b>{shot.app.charAt(0)}</b><div><strong>{shot.app}</strong><span>{shot.panel}</span></div><HiOutlineBars3 aria-hidden="true" /></div>
                        <div className="as-find"><HiOutlineMagnifyingGlass aria-hidden="true" />Search menu</div>
                        <div className="as-dash"><HiOutlineHome aria-hidden="true" />Dashboard</div>
                        {shot.nav.map(([group, items]) => (
                              <div key={group} className="as-group">
                                    <div className="as-gh">{group}<HiOutlineChevronDown aria-hidden="true" /></div>
                                    {items.map((it) => { const Icon = NAV_ICONS[n++ % NAV_ICONS.length]; return <div key={it} className="as-item"><Icon aria-hidden="true" />{it}<HiOutlineChevronDown className="c" aria-hidden="true" /></div>; })}
                              </div>
                        ))}
                        <div className="as-user"><b>A</b><div><strong>ADMIN {shot.app.toUpperCase()}</strong><span>Admin</span></div></div>
                  </aside>
                  <div className="as-main">
                        <div className="as-top">
                              <HiOutlineHome aria-hidden="true" /><HiOutlineChevronRight className="sep" aria-hidden="true" /><strong>Admin</strong>
                              <div className="as-search"><HiOutlineMagnifyingGlass aria-hidden="true" />Search pages and settings<kbd>⌘K</kbd></div>
                              <div className="as-branch"><HiOutlineBuildingOffice2 aria-hidden="true" />{shot.branch}<HiOutlineChevronDown aria-hidden="true" /></div>
                              <span className="as-date">{today.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</span>
                              <b className="as-av">A</b>
                        </div>
                        <div className="as-body">
                              <div className="as-hello"><h3>{greeting()}, ADMIN</h3><span className="as-chip"><i />{shot.branch}</span></div>
                              <p className="as-sub">{today.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
                              <div className="as-kpis">{shot.kpis.map(([l, v, d]) => <div key={l}><small>{l}</small><b>{v}</b><span>{d}</span></div>)}</div>
                              <div className="as-cols">
                                    <div className="as-left">
                                          <div className="as-card"><h4>Needs attention</h4>
                                                {shot.attn.map(([c, t, k]) => <div key={t} className="as-row"><i style={{ background: c }} />{t}<b>{k}</b><HiOutlineChevronRight aria-hidden="true" /></div>)}
                                          </div>
                                          <div className="as-card"><h4>{shot.barsTitle}<em>Open</em></h4>
                                                <div className="as-bars">{shot.bars.map(([l, v, pct]) => <div key={l}><span>{l}<b>{v}</b></span><u><i style={{ width: `${pct}%` }} /></u></div>)}</div>
                                          </div>
                                          <div className="as-card"><h4>{shot.chartTitle}<em>Accounting</em></h4>
                                                <svg viewBox="0 0 600 190" className="as-chart" preserveAspectRatio="none" aria-hidden="true">
                                                      {[30, 70, 110, 150].map((g) => <line key={g} x1="0" x2="600" y1={g} y2={g} stroke="#eef1f6" />)}
                                                      {shot.months.map((m, i) => (
                                                            <g key={m}>
                                                                  <rect x={x(i) - 17} y={y(shot.a[i])} width="15" height={150 - y(shot.a[i])} style={{ fill: "var(--pd-a)" }} rx="3" />
                                                                  <rect x={x(i) + 2} y={y(shot.b[i])} width="15" height={150 - y(shot.b[i])} style={{ fill: "var(--pd-at)" }} rx="3" />
                                                                  <text x={x(i)} y="174" textAnchor="middle" fontSize="12" fill="#7b8798">{m}</text>
                                                            </g>
                                                      ))}
                                                </svg>
                                                <div className="as-legend"><span><i style={{ background: 'var(--pd-a)' }} />{shot.legend[0]}</span><span><i style={{ background: 'var(--pd-at)' }} />{shot.legend[1]}</span></div>
                                          </div>
                                    </div>
                                    <div className="as-right">
                                          {shot.side.map(([t, link, items]) => (
                                                <div key={t} className="as-card"><h4>{t}{link && <em>{link}</em>}</h4>
                                                      {items.map(([a, b]) => <div key={a} className="as-note"><HiOutlineMegaphone aria-hidden="true" /><div><strong>{a}</strong><span>{b}</span></div></div>)}
                                                </div>
                                          ))}
                                    </div>
                              </div>
                        </div>
                        <span className="as-ai"><HiOutlineSparkles aria-hidden="true" />Ask AI</span>
                  </div>
            </div>
      );
};

const Band = ({ id, tint, label, children, className = '' }) => (
      <section id={id} className={`pd-band ${tint ? 'pd-tint' : ''} ${className}`} aria-labelledby={label}>
            <div className="pd-wrap">{children}</div>
      </section>
);

const Head = ({ eyebrow, id, children, sub }) => (
      <div className="pd-head">
            <span className="site-eyebrow">{eyebrow}</span>
            <h2 id={id} className="pd-h2">{children}</h2>
            {sub && <p className="pd-sub">{sub}</p>}
      </div>
);

const ProductPage = () => {
      const { slug } = useParams();
      const product = productBySlug(slug);
      const [showBar, setShowBar] = useState(false);
      const [active, setActive] = useState(0);

      useEffect(() => setActive(0), [slug]);

      useEffect(() => {
            const onScroll = () => setShowBar(window.scrollY > 560);
            onScroll();
            window.addEventListener('scroll', onScroll, { passive: true });
            return () => window.removeEventListener('scroll', onScroll);
      }, []);

      useEffect(() => {
            window.scrollTo(0, 0);
            if (!product) return undefined;
            const url = `${SITE}/products/${product.slug}`;
            const oldTitle = document.title;
            document.title = product.seoTitle;
            const undo = [
                  meta('description', product.metaDescription),
                  meta('keywords', product.keywords.join(', ')),
                  meta('robots', 'index, follow, max-image-preview:large'),
                  setTag('link[rel="canonical"]', () => Object.assign(document.createElement('link'), { rel: 'canonical' }), url, 'href'),
                  prop('og:type', 'website'),
                  prop('og:title', product.seoTitle),
                  prop('og:description', product.metaDescription),
                  prop('og:url', url),
                  meta('twitter:title', product.seoTitle),
                  meta('twitter:description', product.metaDescription),
            ];
            const graph = [
                  {
                        '@type': 'SoftwareApplication',
                        '@id': `${url}#software`,
                        name: product.name,
                        applicationCategory: 'BusinessApplication',
                        applicationSubCategory: product.category,
                        operatingSystem: 'Web, Android, iOS',
                        description: product.summary,
                        url,
                        featureList: product.modules.map((m) => m.title),
                        publisher: { '@type': 'Organization', name: 'Bright Future Soft', url: SITE, logo: `${SITE}/logo.png` },
                  },
                  { '@type': 'FAQPage', mainEntity: product.faqs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
                  {
                        '@type': 'BreadcrumbList',
                        itemListElement: [
                              { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
                              { '@type': 'ListItem', position: 2, name: 'ERP Solutions', item: `${SITE}/products/${products[0].slug}` },
                              { '@type': 'ListItem', position: 3, name: product.name, item: url },
                        ],
                  },
            ];
            const ld = document.createElement('script');
            ld.type = 'application/ld+json';
            ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph });
            document.head.appendChild(ld);
            return () => { document.title = oldTitle; undo.forEach((fn) => fn()); ld.remove(); };
      }, [product]);

      if (!product) return <NotFound />;
      const others = products.filter((p) => p.slug !== product.slug);

      const demo = '/book?type=demo';
      const th = product.theme;
      const vars = { '--pd-a': th.a, '--pd-ad': th.ad, '--pd-a2': th.a2, '--pd-at': th.tint };
      const Shot = { 'medi-manager': [PharmacyShot, 780], 'orybiz-erp': [BusinessShot, 900], reopos: [RestaurantShot, 560], 'bright-lms': [LearningShot, 640] }[product.slug];
      const screen = Shot ? <Scaled h={Shot[1]}>{(() => { const C = Shot[0]; return <C />; })()}</Scaled> : <Scaled><AppShot shot={product.shot} /></Scaled>;
      const heroShot = null; const _unused = <div className={`pd-hero-shot pd-hero-shot-${th.hero}`}><div className="pd-frame pd-frame-hero"><div className="pd-frame-bar"><i /><i /><i /><span>app.{product.slug.replace(/-/g, '')}.com / dashboard</span></div><Scaled><AppShot shot={product.shot} /></Scaled></div><span className="pd-sample">Sample view</span></div>;

      const ACCENT = { 'edu-manager': 'school, college or university', 'medi-manager': 'expiry and margin', 'orybiz-erp': 'every kind of business', reopos: 'floor, kitchen and books', 'bright-lms': 'teaches, tracks and certifies' }[product.slug];
      const at = ACCENT ? product.tagline.indexOf(ACCENT) : -1;
      const headline = at < 0 ? product.tagline : (
            <>
                  {product.tagline.slice(0, at)}
                  <span className="pd-accent">{ACCENT}
                        <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true"><path d="M2 12 C60 4 120 15 180 8 S270 6 298 10" fill="none" strokeWidth="5" strokeLinecap="round" /></svg>
                  </span>
                  {product.tagline.slice(at + ACCENT.length)}
            </>
      );

      const copy = (
            <div className="pd-hero-copy">
                  
                  <h1 id="product-title" className="pd-h1">
                        <span className="pd-h1-name">{product.name}</span>
                        {headline}
                  </h1>
                  <p className="pd-lede">{product.summary}</p>
                  <div className="pd-actions">
                        <Link to={demo} className="hero-primary-btn">Book a free demo <HiArrowSmallRight className="text-lg" aria-hidden="true" /></Link>
                        {product.liveUrl
                              ? <a href={product.liveUrl} target="_blank" rel="noopener noreferrer" className="hero-secondary-btn">Visit website <span aria-hidden="true">↗</span></a>
                              : <Link to="/book?type=consultation" className="hero-secondary-btn">Free consultation</Link>}
                  </div>
            </div>
      );

      /* ---------- Module layouts: each product shows its modules differently ---------- */
      const modules = (() => {
            if (th.modules === 'explorer') return (
                  <div className="pd-explorer">
                        <div className="pd-tabs" role="tablist" aria-label={`${product.name} modules`} aria-orientation="vertical">
                              {product.modules.map((m, i) => (
                                    <button key={m.title} id={`tab-${i}`} role="tab" type="button" aria-selected={active === i} aria-controls={`panel-${i}`} className={active === i ? 'on' : ''} onClick={() => setActive(i)}>
                                          <span>{String(i + 1).padStart(2, '0')}</span>{m.title}
                                    </button>
                              ))}
                        </div>
                        <div className="pd-panels">
                              {product.modules.map((m, i) => (
                                    <div key={m.title} id={`panel-${i}`} role="tabpanel" aria-labelledby={`tab-${i}`} hidden={active !== i} className="pd-panel">
                                          <span className="pd-panel-num">{String(i + 1).padStart(2, '0')} / {String(product.modules.length).padStart(2, '0')}</span>
                                          <h3>{m.title}</h3>
                                          <p>{m.text}</p>
                                          <ul>{m.points.map((pt) => <li key={pt}><HiCheck aria-hidden="true" />{pt}</li>)}</ul>
                                          <div className="pd-panel-foot">
                                                <Link to={demo} className="pd-link">See this in a demo <HiArrowSmallRight aria-hidden="true" /></Link>
                                                <div className="pd-panel-nav">
                                                      <button type="button" onClick={() => setActive((i + product.modules.length - 1) % product.modules.length)} aria-label="Previous module">←</button>
                                                      <button type="button" onClick={() => setActive((i + 1) % product.modules.length)} aria-label="Next module">→</button>
                                                </div>
                                          </div>
                                    </div>
                              ))}
                        </div>
                  </div>
            );
            if (th.modules === 'rows') return (
                  <ol className="pd-rows">
                        {product.modules.map((m, i) => (
                              <li key={m.title}>
                                    <span className="pd-rows-n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                                    <div className="pd-rows-t"><h3>{m.title}</h3><p>{m.text}</p></div>
                                    <ul>{m.points.map((pt) => <li key={pt}><HiCheck aria-hidden="true" />{pt}</li>)}</ul>
                              </li>
                        ))}
                  </ol>
            );
            return (
                  <ul className={`pd-grid ${th.modules === 'bento' ? 'pd-grid-bento' : ''}`}>
                        {product.modules.map((m, i) => {
                              const Icon = NAV_ICONS[i % NAV_ICONS.length];
                              return (
                                    <li key={m.title} className="pd-card">
                                          <span className="pd-card-ico"><Icon aria-hidden="true" /></span>
                                          <span className="pd-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                                          <h3>{m.title}</h3>
                                          <p>{m.text}</p>
                                          <ul>{m.points.map((pt) => <li key={pt}><HiCheck aria-hidden="true" />{pt}</li>)}</ul>
                                    </li>
                              );
                        })}
                  </ul>
            );
      })();

      const S = {
            tour: (
                  <Band key="tour" tint label="pd-tour" className="pd-tour-band">
                        <Head eyebrow="Inside the product" id="pd-tour" sub="This is the kind of control panel your team works in every day. Sample data shown.">A look inside <span>{product.name}</span></Head>
                        <div className="pd-frame">
                              <div className="pd-frame-bar"><i /><i /><i /><span>app.{product.slug.replace(/-/g, '')}.com / dashboard</span></div>
                              {screen}
                        </div>
                  </Band>
            ),
            overview: (
                  <Band key="overview" id="overview" label="pd-overview">
                        <div className="pd-split">
                              <div className="pd-sticky">
                                    <Head eyebrow="Overview" id="pd-overview">What is <span>{product.name}</span>?</Head>
                                    <dl className="pd-glance">
                                          <div><dt>Type</dt><dd>{product.erpLabel}</dd></div>
                                          <div><dt>Modules</dt><dd>{product.modules.length} connected modules</dd></div>
                                          <div><dt>Views</dt><dd>{product.roles.length} role-based dashboards</dd></div>
                                          <div><dt>Setup</dt><dd>Configured with you, with training</dd></div>
                                    </dl>
                              </div>
                              <div className="pd-prose">{product.overview.map((t) => <p key={t.slice(0, 24)}>{t}</p>)}</div>
                        </div>
                  </Band>
            ),
            difference: (
                  <Band key="difference" tint label="pd-before">
                        <Head eyebrow="The difference" id="pd-before">Before and after <span>{product.name}</span></Head>
                        <div className="pd-compare">
                              <div className="pd-col pd-col-old"><h3>Without an ERP</h3><ul>{product.before.map(([a]) => <li key={a}><HiXMark aria-hidden="true" />{a}</li>)}</ul></div>
                              <div className="pd-col pd-col-new"><h3>With {product.name}</h3><ul>{product.before.map(([, b]) => <li key={b}><HiCheck aria-hidden="true" />{b}</li>)}</ul></div>
                        </div>
                  </Band>
            ),
            modules: (
                  <Band key="modules" id="modules" label="pd-modules">
                        <Head eyebrow={`${product.modules.length} modules and features`} id="pd-modules" sub="Use every module, or start with the ones you need today and switch on the rest as you grow.">
                              Everything {product.name} <span>does for you</span>
                        </Head>
                        {modules}
                  </Band>
            ),
            book: (
                  <Band key="book" tint label="pd-book-title" className="pd-book-band">
                        <div className="pd-book">
                              <div className="pd-book-copy">
                                    <span className="site-eyebrow">Book in two minutes</span>
                                    <h2 id="pd-book-title" className="pd-h2">See {product.name} <span>running for your business</span></h2>
                                    <p>Pick a time that suits you. Our team will walk you through the system, answer your questions and tell you honestly whether it fits.</p>
                                    <div className="pd-actions">
                                          <Link to={demo} className="hero-primary-btn">Book a free demo <HiArrowSmallRight className="text-lg" aria-hidden="true" /></Link>
                                          <Link to="/contacts" className="hero-secondary-btn">Send a message</Link>
                                    </div>
                              </div>
                              <ul className="pd-book-opts">
                                    <li><Link to="/book?type=demo"><HiOutlineCalendarDays aria-hidden="true" /><strong>Live demo</strong><span>See the product working, step by step.</span><HiArrowSmallRight className="go" aria-hidden="true" /></Link></li>
                                    <li><Link to="/book?type=consultation"><HiOutlineChatBubbleLeftRight aria-hidden="true" /><strong>Free consultation</strong><span>Talk through your needs with an expert.</span><HiArrowSmallRight className="go" aria-hidden="true" /></Link></li>
                                    <li><Link to="/book?type=discovery"><HiOutlineLightBulb aria-hidden="true" /><strong>Discovery workshop</strong><span>Plan your setup and rollout together.</span><HiArrowSmallRight className="go" aria-hidden="true" /></Link></li>
                              </ul>
                        </div>
                  </Band>
            ),
            audience: (
                  <Band key="audience" id="audience" label="pd-audience">
                        <Head eyebrow="Who it is for" id="pd-audience">Built for <span>teams like yours</span></Head>
                        <ul className="pd-cards4">
                              {product.audience.map(([t, d], i) => <li key={t}><span className="pd-ico"><HiOutlineUsers aria-hidden="true" /></span><em>{String(i + 1).padStart(2, '0')}</em><h3>{t}</h3><p>{d}</p></li>)}
                        </ul>
                        <h3 className="pd-h3">A clear view for every role</h3>
                        <ul className="pd-roles">
                              {product.roles.map(([t, d]) => <li key={t}><b aria-hidden="true">{t.charAt(0)}</b><div><strong>{t}</strong><span>{d}</span></div></li>)}
                        </ul>
                  </Band>
            ),
            benefits: (
                  <Band key="benefits" tint label="pd-benefits">
                        <Head eyebrow="Why teams choose it" id="pd-benefits">What <span>changes</span> for you</Head>
                        <ul className="pd-bento">
                              {product.benefits.map(([t, d], i) => (
                                    <li key={t} className={i === 0 ? 'big' : ''}>{i === 0 && <HiOutlineArrowTrendingUp aria-hidden="true" />}<h3>{t}</h3><p>{d}</p></li>
                              ))}
                        </ul>
                        <div className="pd-chip-head">Connects to what you already use</div>
                        <ul className="pd-chips">{product.connects.map((c) => <li key={c}><HiCheck aria-hidden="true" />{c}</li>)}</ul>
                  </Band>
            ),
            how: (
                  <Band key="how" id="how" label="pd-steps">
                        <Head eyebrow="How it works" id="pd-steps">From first call to <span>go-live</span></Head>
                        <ol className="pd-steps">
                              {product.steps.map(([t, d], i) => <li key={t}><span aria-hidden="true">{i + 1}</span><h3>{t}</h3><p>{d}</p></li>)}
                        </ol>
                  </Band>
            ),
            faq: (
                  <Band key="faq" id="faq" tint label="pd-faq">
                        <div className="pd-faq-head">
                              <span className="site-eyebrow">FAQ</span>
                              <h2 id="pd-faq" className="pd-h2">Questions about <span>{product.name}</span></h2>
                              <p className="pd-sub">Straight answers to what people ask us most.</p>
                        </div>
                        <div className="pd-faq">
                              {[0, 1].map((col) => (
                                    <div key={col} className="pd-faq-col">
                                          {product.faqs.filter((_, i) => i % 2 === col).map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
                                    </div>
                              ))}
                        </div>
                        <div className="pd-ask">
                              <div><strong>Still have a question?</strong><p>Talk to our team. We reply fast, and the call is free.</p></div>
                              <div className="pd-ask-actions">
                                    <Link to={demo} className="hero-primary-btn">Book a free demo <HiArrowSmallRight className="text-lg" aria-hidden="true" /></Link>
                                    <Link to="/contacts" className="hero-secondary-btn">Send a message</Link>
                              </div>
                        </div>
                  </Band>
            ),
            more: (
                  <Band key="more" tint label="pd-more">
                        <Head eyebrow="The ERP family" id="pd-more">More ERP solutions from <span>Bright Future Soft</span></Head>
                        <ul className="pd-more">
                              {others.map((p) => (
                                    <li key={p.slug} style={{ '--pd-a': p.theme.a }}>
                                          <Link to={`/products/${p.slug}`}><i /><strong>{p.name}</strong><span>{p.category}</span><em>Explore <HiArrowSmallRight aria-hidden="true" /></em></Link>
                                    </li>
                              ))}
                        </ul>
                  </Band>
            ),
      };

      return (
            <article className={`pd pd-t-${th.hero}`} style={vars}>
                  <header className="pd-hero pd-hero-center" aria-labelledby="product-title">
                        <div className="pd-wrap pd-hero-2">
                              {copy}
                        </div>
                  </header>

                  <div className="pd-trust">
                        <ul className="pd-wrap">
                              {TRUST.map(([Icon, t, d]) => <li key={t}><Icon aria-hidden="true" /><div><strong>{t}</strong><span>{d}</span></div></li>)}
                        </ul>
                  </div>

                  <div className="pd-subnav">
                        <div className="pd-wrap pd-subnav-in">
                              <strong>{product.name}</strong>
                              <nav aria-label="On this page">{NAV.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
                              <Link to={demo} className="pd-subnav-cta">Book a demo</Link>
                        </div>
                  </div>

                  {["tour", ...th.order.filter((k) => k !== "tour")].map((k) => S[k])}

                  <div className={`pd-float ${showBar ? 'is-on' : ''}`} aria-hidden={!showBar}>
                        <span><strong>{product.name}</strong> · Free live demo</span>
                        <Link to={demo} tabIndex={showBar ? 0 : -1}>Book now <HiArrowSmallRight aria-hidden="true" /></Link>
                  </div>
            </article>
      );
};

export default ProductPage;
