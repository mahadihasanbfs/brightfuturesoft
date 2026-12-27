import { HiOutlineSquares2X2, HiOutlineHome, HiOutlineBanknotes, HiOutlineCube, HiOutlineUsers, HiOutlineShoppingCart, HiOutlineBuildingStorefront, HiOutlineGlobeAlt, HiOutlineUserGroup, HiOutlineChevronRight, HiOutlineBell, HiOutlineSun, HiOutlineMagnifyingGlass } from 'react-icons/hi2';

// Four product-specific sample screens. Each product shows a different kind of screen, drawn in code.
const Dot = ({ c }) => <i className="psx-dot" style={{ background: c }} />;

export const PharmacyShot = () => {
      const items = [['Napa 500mg', 'Paracetamol · Strip', '৳ 12', 'B21 · Exp 08/27', 420], ['Seclo 20mg', 'Omeprazole · Strip', '৳ 42', 'B07 · Exp 03/27', 188], ['Monas 10mg', 'Montelukast · Strip', '৳ 140', 'B15 · Exp 11/26', 24], ['Ace Plus', 'Paracetamol + Caffeine', '৳ 18', 'B33 · Exp 01/28', 310], ['Fexo 120mg', 'Fexofenadine · Strip', '৳ 85', 'B11 · Exp 06/27', 96], ['Maxpro 20mg', 'Esomeprazole · Strip', '৳ 90', 'B02 · Exp 12/26', 8]];
      return (
            <div className="psx psx-pos" role="img" aria-label="Sample pharmacy billing screen">
                  <div className="psx-pos-main">
                        <div className="psx-bar"><b>Pharmacy POS</b><span>Counter 1 · Rahim</span><em>Invoice #20418</em></div>
                        <div className="psx-search"><span>Search medicine, generic or scan barcode</span><kbd>F2</kbd></div>
                        <div className="psx-chips"><b>All</b><span>Tablet</span><span>Syrup</span><span>Injection</span><span>Baby care</span><span>Devices</span></div>
                        <div className="psx-meds">
                              {items.map(([n, g, p, b, s]) => (
                                    <div key={n} className="psx-med"><strong>{n}</strong><span>{g}</span><div><b>{p}</b><em className={s < 30 ? 'low' : ''}>{s} in stock</em></div><small>{b}</small></div>
                              ))}
                        </div>
                  </div>
                  <aside className="psx-cart">
                        <div className="psx-cust"><b>Walk-in customer</b><span>Change</span></div>
                        <div className="psx-lines">
                              {[['Napa 500mg', '3 strips', '৳ 36'], ['Seclo 20mg', '1 strip', '৳ 42'], ['Fexo 120mg', '2 strips', '৳ 170']].map(([n, q, t]) => <div key={n}><span><strong>{n}</strong><small>{q}</small></span><b>{t}</b></div>)}
                        </div>
                        <dl className="psx-sum"><div><dt>Subtotal</dt><dd>৳ 248</dd></div><div><dt>Discount 5%</dt><dd>− ৳ 12</dd></div><div className="t"><dt>Total</dt><dd>৳ 236</dd></div></dl>
                        <div className="psx-pay"><b>Cash</b><span>Card</span><span>bKash</span></div>
                        <div className="psx-go">Complete sale · F9</div>
                  </aside>
            </div>
      );
};

export const BusinessShot = () => {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      const sales = [34, 38, 36, 44, 48, 46, 54, 58, 55, 64, 70, 78];
      const cost = [24, 26, 27, 30, 33, 32, 36, 39, 38, 43, 46, 50];
      const X = (i) => 20 + i * 52;
      const Y = (v) => 190 - v * 2.1;
      const line = sales.map((v, i) => `${i ? 'L' : 'M'}${X(i)} ${Y(v)}`).join(' ');
      const spark = (pts) => pts.map((v, i) => `${i ? 'L' : 'M'}${i * 16} ${28 - v}`).join(' ');
      const nav = [
            ['Main', [[HiOutlineSquares2X2, 'App Store'], [HiOutlineHome, 'Dashboard', 1]]],
            ['Modules', [[HiOutlineBanknotes, 'Accounting'], [HiOutlineCube, 'Item'], [HiOutlineUsers, 'Customer'], [HiOutlineShoppingCart, 'Sale'], [HiOutlineBuildingStorefront, 'POS'], [HiOutlineGlobeAlt, 'E-Commerce'], [HiOutlineUserGroup, 'HR and payroll']]],
      ];
      return (
            <div className="ob" role="img" aria-label="Sample Orybiz business dashboard">
                  <aside className="ob-side">
                        <div className="ob-logo"><b>O</b>ORYBIZ</div>
                        {nav.map(([g, items]) => (
                              <div key={g} className="ob-grp"><small>{g}</small>
                                    {items.map(([Icon, t, on]) => <div key={t} className={`ob-item ${on ? 'on' : ''}`}><Icon />{t}{!on && <HiOutlineChevronRight className="c" />}</div>)}
                                    {g === 'Main' && <div className="ob-subs"><span className="on">Business</span><span>Accounting</span></div>}
                              </div>
                        ))}
                        <div className="ob-me"><b>AR</b><div><strong>Akikur Rahman</strong><span>Falak Closet</span></div></div>
                  </aside>
                  <div className="ob-main">
                        <div className="ob-top">
                              <b className="back">Back</b><span>Home <i>›</i> Business</span>
                              <div className="ob-find"><HiOutlineMagnifyingGlass />Search anything</div>
                              <em>Visit eCommerce</em><u><HiOutlineBell /></u><u className="r"><HiOutlineSun /></u>
                        </div>
                        <div className="ob-body">
                              <div className="ob-head"><h3>Business dashboard</h3><span>This month · Head Office</span></div>
                              <div className="ob-kpis">
                                    {[['Sales', '৳ 42.6L', '+8.4%', [6, 9, 8, 12, 11, 16, 20]], ['Purchase', '৳ 31.2L', '+3.1%', [8, 7, 10, 9, 12, 11, 14]], ['Receivable', '৳ 9.8L', '-2.0%', [14, 12, 13, 10, 11, 9, 9]], ['Stock value', '৳ 1.2Cr', '+5.6%', [5, 7, 8, 9, 12, 13, 17]]].map(([l, v, d, sp]) => (
                                          <div key={l} className="ob-kpi"><small>{l}</small><b>{v}</b><span className={d.startsWith('-') ? 'dn' : 'up'}>{d} vs last month</span>
                                                <svg viewBox="0 0 96 30" aria-hidden="true"><path d={spark(sp)} fill="none" strokeWidth="2" strokeLinecap="round" style={{ stroke: d.startsWith('-') ? '#ef4444' : 'var(--pd-a)' }} /></svg></div>
                                    ))}
                              </div>
                              <div className="ob-row">
                                    <div className="ob-card"><h4>Revenue overview<small>Sales vs cost, last 12 months</small></h4>
                                          <svg viewBox="0 0 640 220" className="ob-chart" preserveAspectRatio="none" aria-hidden="true">
                                                {[40, 90, 140, 190].map((y) => <line key={y} x1="0" x2="640" y1={y} y2={y} stroke="#eef1f5" />)}
                                                {months.map((m, i) => <g key={m}><rect x={X(i) - 9} y={Y(cost[i])} width="18" height={190 - Y(cost[i])} rx="4" fill="#dbe4f6" /><text x={X(i)} y="210" textAnchor="middle" fontSize="11" fill="#8392a5">{m}</text></g>)}
                                                <path d={`${line} L${X(11)} 190 L${X(0)} 190Z`} style={{ fill: 'var(--pd-at)' }} opacity=".6" />
                                                <path d={line} fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" style={{ stroke: 'var(--pd-a)' }} />
                                          </svg>
                                    </div>
                                    <div className="ob-card"><h4>Sales by channel<small>This month</small></h4>
                                          <div className="ob-dn">
                                                <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="16" fill="none" stroke="#eef1f6" strokeWidth="7" /><circle cx="22" cy="22" r="16" fill="none" strokeWidth="7" strokeDasharray="52 100.5" transform="rotate(-90 22 22)" style={{ stroke: 'var(--pd-a)' }} /><circle cx="22" cy="22" r="16" fill="none" strokeWidth="7" strokeDasharray="31 100.5" strokeDashoffset="-52" transform="rotate(-90 22 22)" stroke="#6ea8fe" /><circle cx="22" cy="22" r="16" fill="none" strokeWidth="7" strokeDasharray="17 100.5" strokeDashoffset="-83" transform="rotate(-90 22 22)" stroke="#f5b942" /></svg>
                                                <div><b>৳ 42.6L</b><small>total sales</small></div>
                                          </div>
                                          <ul className="ob-leg"><li><i style={{ background: 'var(--pd-a)' }} />POS<b>52%</b></li><li><i style={{ background: '#6ea8fe' }} />E-Commerce<b>31%</b></li><li><i style={{ background: '#f5b942' }} />Wholesale<b>17%</b></li></ul>
                                    </div>
                              </div>
                              <div className="ob-row b">
                                    <div className="ob-card"><h4>Recent orders<small>View all</small></h4>
                                          <table className="ob-tb"><tbody>
                                                {[['#5521', 'Rahman Traders', 'POS', '৳ 1,24,000', 'Paid', 'ok'], ['#5520', 'Falak Closet', 'E-Commerce', '৳ 38,500', 'Packed', 'wait'], ['#5519', 'Dhaka Mart', 'Wholesale', '৳ 2,10,000', 'Due', 'due'], ['#5518', 'Nila Fashion', 'POS', '৳ 12,900', 'Paid', 'ok']].map(([id, c, ch, amt, st, k]) => <tr key={id}><td>{id}</td><td><strong>{c}</strong></td><td>{ch}</td><td>{amt}</td><td><span className={k}>{st}</span></td></tr>)}
                                          </tbody></table>
                                    </div>
                                    <div className="ob-card"><h4>Top selling items<small>This month</small></h4>
                                          <div className="ob-top3">{[['Cotton Panjabi', 82], ['Leather Wallet', 64], ['Running Shoes', 47], ['Denim Jacket', 33]].map(([n, w]) => <div key={n}><span>{n}<b>{w}%</b></span><u><i style={{ width: `${w}%` }} /></u></div>)}</div>
                                    </div>
                              </div>
                        </div>
                  </div>
            </div>
      );
};

export const RestaurantShot = () => {
      const tables = [['T1', 'free', ''], ['T2', 'busy', '32m'], ['T3', 'bill', '58m'], ['T4', 'busy', '12m'], ['T5', 'rsv', '8:00 PM'], ['T6', 'free', ''], ['T7', 'busy', '21m'], ['T8', 'busy', '40m'], ['T9', 'free', ''], ['T10', 'rsv', '8:30 PM'], ['T11', 'busy', '5m'], ['T12', 'bill', '1h 04m']];
      const tk = (n, t, lines, c) => <div className={`psx-tk ${c}`}><div><b>{n}</b><span>{t}</span></div>{lines.map((l) => <p key={l}>{l}</p>)}</div>;
      return (
            <div className="psx psx-rest" role="img" aria-label="Sample restaurant floor and kitchen screen">
                  <div className="psx-bar"><b>ReoPOS</b><span>Main Outlet · Dinner service</span><em>Today ৳ 1,18,400</em></div>
                  <div className="psx-rest-body">
                        <section>
                              <h4>Floor <small>14 of 20 tables in use</small></h4>
                              <div className="psx-floor">{tables.map(([t, s, m]) => <div key={t} className={`psx-tb ${s}`}><b>{t}</b><span>{m || 'Free'}</span></div>)}</div>
                              <div className="psx-key"><span><Dot c="#d9dfe8" />Free</span><span><Dot c="var(--pd-a)" />Occupied</span><span><Dot c="#f5b942" />Bill requested</span><span><Dot c="#8aa4d6" />Reserved</span></div>
                        </section>
                        <section className="psx-kds">
                              <h4>Kitchen <small>6 tickets</small></h4>
                              <div className="psx-cols">
                                    <div><em>New · 2</em>{tk('T7', '1m', ['2 × Chicken biryani', '1 × Borhani'], 'new')}{tk('Online #482', '3m', ['1 × Beef tehari'], 'new')}</div>
                                    <div><em>Cooking · 3</em>{tk('T4', '9m', ['1 × Grilled platter', '2 × Naan'], 'cook')}{tk('T11', '6m', ['3 × Kacchi'], 'cook')}</div>
                                    <div><em>Ready · 1</em>{tk('T8', '14m', ['2 × Mutton rezala'], 'ready')}</div>
                              </div>
                        </section>
                  </div>
            </div>
      );
};

export const LearningShot = () => (
      <div className="psx psx-lms" role="img" aria-label="Sample course player screen">
            <div className="psx-bar"><b>Full-Stack Web Development</b><span>Module 4 of 9 · Instructor: Nusrat Jahan</span><em>64% complete</em></div>
            <div className="psx-lms-body">
                  <div className="psx-player">
                        <div className="psx-video"><span className="psx-play" /><div className="psx-scrub"><i /></div><small>Lesson 4.3 · REST APIs with Express</small></div>
                        <div className="psx-ptabs"><b>Overview</b><span>Resources</span><span>Notes</span><span>Q and A</span></div>
                        <p>Build and test a REST API step by step. By the end of this lesson you will have working routes, validation and error handling.</p>
                        <div className="psx-meta"><span>18 min</span><span>Quiz after lesson</span><span>2 files</span></div>
                  </div>
                  <aside className="psx-outline">
                        <div className="psx-ring"><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="18" fill="none" stroke="#e9edf3" strokeWidth="4" /><circle cx="22" cy="22" r="18" fill="none" strokeWidth="4" strokeLinecap="round" strokeDasharray="72 113" transform="rotate(-90 22 22)" style={{ stroke: 'var(--pd-a)' }} /></svg><span><b>64%</b><small>Certificate at 100%</small></span></div>
                        {[['1 · Foundations', 'done'], ['2 · JavaScript in depth', 'done'], ['3 · React basics', 'done'], ['4 · Back-end with Node', 'now'], ['5 · Databases', ''], ['6 · Authentication', ''], ['7 · Deployment', '']].map(([t, s]) => <div key={t} className={`psx-mod ${s}`}><i />{t}</div>)}
                  </aside>
            </div>
      </div>
);
