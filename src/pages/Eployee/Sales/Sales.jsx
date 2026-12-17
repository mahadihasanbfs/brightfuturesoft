import { useContext, useState } from 'react';
import { AuthContext } from '../../../context/UseContext/AuthProvider';
import { ADMIN_DESIGNATIONS } from '../../../layout/access';
import { useQuery } from '@tanstack/react-query';
import { accessApi } from '../../../layout/access';
import { Activity, LayoutDashboard, MapPinPlus, MapPinned, TrendingUp, Users } from 'lucide-react';
import './Sales.css';
import LeadDetail from './LeadDetail';
import Monitor from './Monitor';
import Overview from './Overview';
import Pipeline from './Pipeline';
import VisitEntry from './VisitEntry';
import Visits from './Visits';

const TABS = [['overview', 'Overview', <LayoutDashboard key="o" size={17} />], ['pipeline', 'Leads', <Users key="l" size={17} />], ['visits', 'Visits', <MapPinned key="v" size={17} />], ['monitor', 'Monitor', <Activity key="m" size={17} />]];

// Software sales: leads pipeline, field visits (photos + GPS) and visiting cards.
export default function Sales() {
      const { user } = useContext(AuthContext);
      const [tab, setTab] = useState('overview');
      const [openId, setOpenId] = useState(null);
      const [stage, setStage] = useState('open'); // Overview's funnel jumps straight to a stage of Leads
      const showStage = (id) => { setStage(id); setTab('pipeline'); };
      const [visiting, setVisiting] = useState(false);
      const { data: access } = useQuery({ queryKey: ['access-me'], queryFn: () => accessApi('/me'), staleTime: 30000 });
      const admin = ADMIN_DESIGNATIONS.includes(user?.designation) || Boolean(access?.admin);

      return (
            <main className="sales">
                  <header className="sl-top">
                        <span className="sl-logo" aria-hidden="true"><TrendingUp size={22} /></span>
                        <div>
                              <h1>Software Sales</h1>
                              <p>Leads, visits and results for the whole team.</p>
                        </div>
                        <button type="button" className="sl-new" onClick={() => setVisiting(true)}><MapPinPlus size={18} /> New visit</button>
                  </header>
                  <nav className="sl-tabs" role="tablist">
                        {TABS.map(([id, label, icon]) => (
                              <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}>{icon}<span>{label}</span></button>
                        ))}
                  </nav>
                  {tab === 'overview' && <Overview onOpen={setOpenId} onStage={showStage} onTab={setTab} />}
                  {tab === 'pipeline' && <Pipeline admin onOpen={setOpenId} stage={stage} onStage={setStage} />}
                  {tab === 'visits' && <Visits onOpen={setOpenId} />}
                  {tab === 'monitor' && <Monitor admin onOpen={setOpenId} />}
                  {visiting && <VisitEntry onClose={() => setVisiting(false)} />}
                  {openId && <LeadDetail id={openId} me={user?._id} admin={admin} onClose={() => setOpenId(null)} />}
            </main>
      );
}
