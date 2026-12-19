import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getUserStats, listUsers, endPlan, giveTrial, activatePlan, getPlans } from '../../api/users.api';
import DayChart from './DayChart';
import CreatePremium from './CreatePremium';
import { number, when, day, planBadge, priceOf, ADMIN_METHODS } from './format';
import '../../reusable.css'
import './Users.css'

const ROLE_NAMES = {
    User: 'Learners', Student: 'School students', Teacher: 'Teachers', School: 'Schools', Parent: 'Parents',
    Supervisor: 'Supervisors', IT: 'IT', Admin: 'Admins', Assistant: 'Ask assistants', TeacherAssistant: 'Teacher assistants',
};
const STATUS_CHIPS = [
    ['', 'All learners'], ['premium', 'Premium'], ['monthly', 'Monthly'], ['yearly', 'Yearly'], ['ending', 'Ending within 7 days'],
    ['trial', 'Free trial'], ['expired', 'Trial ended'], ['noTrial', 'No trial (same device)'],
];
const SORTS = { newest: 'Newest first', oldest: 'Oldest first', ending: 'Plan ending soonest' };

const Tile = ({ value, label, detail, onClick, active, tone }) => {
    const body = (
        <>
            <strong>{value}</strong>
            <span>{label}</span>
            {detail && <small>{detail}</small>}
        </>
    );
    const cls = `users-tile${tone ? ` users-tile-${tone}` : ''}${active ? ' is-active' : ''}`;
    return onClick
        ? <button type="button" className={cls} onClick={onClick} aria-pressed={!!active}>{body}</button>
        : <div className={cls}>{body}</div>;
};

// Make premium / renew: plan, how it was paid, and the amount, for one account in the list
const ActivateRow = ({ user, plans, usdPrices, onDone, onCancel }) => {
    const [plan, setPlan] = useState('monthly');
    const [method, setMethod] = useState('instapay');
    const [amount, setAmount] = useState('');
    const [currency, setCurrency] = useState('EGP');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const price = priceOf(plans, usdPrices, plan, currency);
    const renewing = user.plan?.status === 'premium';

    const submit = async (e) => {
        e.preventDefault();
        const length = plan === 'yearly' ? '1 year' : '1 month';
        if (!window.confirm(`${renewing ? 'Renew' : 'Activate'} ${user.userName}'s account for ${length}?${renewing ? ' The time they still have is kept and the new plan is added after it.' : ''}`)) return;
        setBusy(true); setError('');
        try {
            await activatePlan({ userId: user._id, plan, method, amount: method === 'free' ? '' : amount, ...(usdPrices ? { currency } : {}) });
            onDone(`${user.userName} is premium (${length}) and got a notification.`);
        } catch (err) {
            setError(err.message);
        } finally {
            setBusy(false);
        }
    };

    return (
        <form className="users-activate" onSubmit={submit}>
            <label>Plan
                <select value={plan} onChange={e => setPlan(e.target.value)}>
                    <option value="monthly">Monthly (30 days)</option>
                    <option value="yearly">Yearly (365 days)</option>
                </select>
            </label>
            <label>Paid by
                <select value={method} onChange={e => setMethod(e.target.value)}>
                    {Object.entries(ADMIN_METHODS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
            </label>
            {usdPrices && method !== 'free' && (
                <label>Currency
                    <select value={currency} onChange={e => setCurrency(e.target.value)}>
                        <option value="EGP">EGP</option>
                        <option value="USD">USD</option>
                    </select>
                </label>
            )}
            {method !== 'free' && (
                <label>Amount
                    <input type="number" min="0" step="1" value={amount} onChange={e => setAmount(e.target.value)} placeholder={price ? String(price) : ''} />
                </label>
            )}
            <button type="submit" className="users-btn users-btn-primary" disabled={busy}>{busy ? 'Saving…' : renewing ? 'Renew' : 'Make premium'}</button>
            <button type="button" className="users-btn" onClick={onCancel}>Cancel</button>
            {error && <span className="users-error" role="alert">{error}</span>}
        </form>
    );
};

// The Users page: how many accounts there are and what they pay, sign-ups and visitors per day, and every
// account with filters, where the admin makes premium accounts, renews or ends plans, and gives free trials.
const Users = () => {
    const [stats, setStats] = useState(null);
    const [statsError, setStatsError] = useState('');
    const [filters, setFilters] = useState({ role: 'User', status: '', q: '', sort: 'newest', page: 1 });
    const [search, setSearch] = useState('');
    const [list, setList] = useState(null);
    const [listLoading, setListLoading] = useState(true);
    const [listError, setListError] = useState('');
    const [creating, setCreating] = useState(false);
    const [openRow, setOpenRow] = useState('');
    const [notice, setNotice] = useState(null);
    const [plans, setPlans] = useState({ plans: [], usdPrices: null });
    const listRef = useRef(null);

    const loadStats = useCallback(() => {
        getUserStats().then(s => { setStats(s); setStatsError(''); }).catch(e => setStatsError(e.message));
    }, []);
    const loadList = useCallback(() => {
        setListLoading(true);
        listUsers(filters)
            .then(d => { setList(d); setListError(''); })
            .catch(e => setListError(e.message))
            .finally(() => setListLoading(false));
    }, [filters]);

    useEffect(() => {
        loadStats();
        getPlans().then(d => setPlans({ plans: d.plans || [], usdPrices: d.usdPrices || null })).catch(() => {});
        const timer = setInterval(loadStats, 60000);
        return () => clearInterval(timer);
    }, [loadStats]);
    useEffect(() => { loadList(); }, [loadList]);

    const refreshAll = () => { loadStats(); loadList(); };
    const filterBy = (status) => {
        setFilters(f => ({ ...f, role: 'User', status, page: 1 }));
        if (listRef.current) listRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const setFilter = (key) => (e) => setFilters(f => ({ ...f, [key]: e.target.value, page: 1, ...(key === 'role' && e.target.value !== 'User' ? { status: '' } : {}) }));
    const go = (page) => setFilters(f => ({ ...f, page }));

    const act = async (fn, done) => {
        setNotice(null);
        try {
            await fn();
            setNotice({ text: done });
            refreshAll();
        } catch (err) {
            setNotice({ error: true, text: err.message });
        }
    };
    const end = (u) => {
        if (!window.confirm(`End ${u.userName}'s paid plan now? They lose premium access at once.`)) return;
        act(() => endPlan(u._id), `${u.userName}'s plan was ended.`);
    };
    const trial = (u) => {
        if (!window.confirm(`Give ${u.userName} a free trial starting now?`)) return;
        act(() => giveTrial(u._id), `${u.userName} has a free trial now. Their open website shows it within a minute.`);
    };

    const L = stats?.learners;
    const premiumDetail = L ? [L.monthly && `${number(L.monthly)} monthly`, L.yearly && `${number(L.yearly)} yearly`, L.manual && `${number(L.manual)} by hand`].filter(Boolean).join(' · ') : '';
    const amounts = stats ? Object.entries(stats.paidThisMonth.amounts || {}).map(([c, a]) => `${number(a)} ${c}`).join(' + ') : '';

    return (
        <div className="users-page">
            <header className="users-head">
                <div>
                    <h1><i className="fa fa-users" aria-hidden="true"></i> Users</h1>
                    <p className="users-muted">Days are counted in {stats?.zone || 'Cairo'} time. The counts refresh every minute.</p>
                </div>
                <div className="users-actions">
                    <button type="button" className="users-btn" onClick={refreshAll}><i className="fa fa-refresh" aria-hidden="true"></i> Refresh</button>
                    <button type="button" className="users-btn users-btn-primary" onClick={() => setCreating(true)}><i className="fa fa-user-plus" aria-hidden="true"></i> Create premium account</button>
                </div>
            </header>

            {creating && <CreatePremium plans={plans.plans} usdPrices={plans.usdPrices} onCreated={refreshAll} onClose={() => setCreating(false)} />}
            {statsError && <p className="users-error" role="alert">Could not load the counts: {statsError}</p>}

            {stats && (
                <>
                    <section aria-labelledby="now-title">
                        <h2 id="now-title">Right now and recently</h2>
                        <div className="users-tiles">
                            <Link to="/live" className="users-tile users-tile-live">
                                <strong><span className="users-dot" aria-hidden="true"></span>{number(stats.online.total)}</strong>
                                <span>On the website now</span>
                                <small>{number(stats.online.signedIn)} signed in · {number(stats.online.guests)} guests · see who →</small>
                            </Link>
                            <Tile value={number(stats.visitors.today)} label="Visitors today" detail="different browsers, signed in or not" />
                            <Tile value={number(stats.active.today)} label="Accounts active today" />
                            <Tile value={number(stats.active.last7Days)} label="Active in the last 7 days" />
                            <Tile value={number(stats.active.last30Days)} label="Active in the last 30 days" />
                        </div>
                    </section>

                    <section aria-labelledby="learners-title">
                        <h2 id="learners-title">Learners <span className="users-muted">(accounts made on the website)</span></h2>
                        <div className="users-tiles">
                            <Tile value={number(L.total)} label="All learners" onClick={() => filterBy('')} active={filters.role === 'User' && !filters.status} />
                            <Tile value={number(L.premium)} label="Premium" detail={premiumDetail || 'monthly and yearly plans'} tone="premium" onClick={() => filterBy('premium')} active={filters.status === 'premium'} />
                            <Tile value={number(L.trial)} label="On the free trial" tone="trial" onClick={() => filterBy('trial')} active={filters.status === 'trial'} />
                            <Tile value={number(L.expired)} label="Trial ended, not paying" onClick={() => filterBy('expired')} active={filters.status === 'expired'} />
                            <Tile value={number(L.noTrial)} label="No trial: device used before" tone="warn" onClick={() => filterBy('noTrial')} active={filters.status === 'noTrial'} />
                            <Tile value={number(L.ending)} label="Plans ending within 7 days" detail="to remind about renewing" onClick={() => filterBy('ending')} active={filters.status === 'ending'} />
                        </div>
                    </section>

                    <section aria-labelledby="signups-title">
                        <h2 id="signups-title">Sign-ups and payments</h2>
                        <div className="users-tiles">
                            <Tile value={number(stats.signups.today)} label="Signed up today" />
                            <Tile value={number(stats.signups.yesterday)} label="Yesterday" />
                            <Tile value={number(stats.signups.last7Days)} label="Last 7 days" />
                            <Tile value={number(stats.signups.thisMonth)} label="This month" />
                            <Tile value={number(stats.paidThisMonth.count)} label="Plans paid this month" detail={`${number(stats.paidThisMonth.monthly)} monthly · ${number(stats.paidThisMonth.yearly)} yearly`} />
                            <Tile value={amounts || '0'} label="Paid this month" detail="screenshots and by hand, not taken back" />
                        </div>
                    </section>

                    <div className="users-charts">
                        <DayChart title="Visitors per day" days={stats.days} valueKey="visitors" unit="visitors" />
                        <DayChart title="Sign-ups per day" days={stats.days} valueKey="signups" unit="sign-ups" />
                    </div>

                    <section aria-labelledby="roles-title">
                        <h2 id="roles-title">All accounts: {number(stats.accounts)}</h2>
                        <ul className="users-roles">
                            {Object.entries(stats.byRole).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).map(([role, n]) => (
                                <li key={role}>
                                    <button type="button" onClick={() => { setFilters(f => ({ ...f, role, status: '', page: 1 })); if (listRef.current) listRef.current.scrollIntoView({ behavior: 'smooth' }); }}>
                                        <strong>{number(n)}</strong> {ROLE_NAMES[role] || role}
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                </>
            )}

            <section ref={listRef} className="users-list" aria-labelledby="list-title">
                <h2 id="list-title">Accounts{list ? ` (${number(list.total)})` : ''}</h2>
                <form className="users-toolbar" onSubmit={(e) => { e.preventDefault(); setFilters(f => ({ ...f, q: search.trim(), page: 1 })); }}>
                    <input type="search" value={search} onChange={e => setSearch(e.target.value)} placeholder="Name, email or phone" aria-label="Find an account" dir="auto" />
                    <button type="submit" className="users-btn"><i className="fa fa-search" aria-hidden="true"></i> Find</button>
                    <select value={filters.role} onChange={setFilter('role')} aria-label="Role">
                        <option value="User">Learners</option>
                        <option value="all">All accounts</option>
                        {Object.entries(ROLE_NAMES).filter(([r]) => r !== 'User' && (!stats || stats.byRole[r] !== undefined)).map(([r, name]) => <option key={r} value={r}>{name}</option>)}
                    </select>
                    <select value={filters.sort} onChange={setFilter('sort')} aria-label="Order">
                        {Object.entries(SORTS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                </form>
                {filters.role === 'User' && (
                    <div className="users-chips" role="group" aria-label="Plan">
                        {STATUS_CHIPS.map(([id, name]) => (
                            <button key={id || 'all'} type="button" className={filters.status === id ? 'is-active' : ''} aria-pressed={filters.status === id}
                                onClick={() => setFilters(f => ({ ...f, status: id, page: 1 }))}>{name}</button>
                        ))}
                    </div>
                )}
                {filters.q && <p className="users-muted">Showing accounts matching “{filters.q}”. <button type="button" className="users-link" onClick={() => { setSearch(''); setFilters(f => ({ ...f, q: '', page: 1 })); }}>Clear</button></p>}
                {notice && <p className={notice.error ? 'users-error' : 'users-ok'} role="status">{notice.text}</p>}
                {listError && <p className="users-error" role="alert">{listError}</p>}

                {list && list.users.length === 0 && !listLoading && <p className="users-muted users-empty">No accounts match these filters.</p>}
                {list && list.users.length > 0 && (
                    <div className={`users-table${listLoading ? ' is-loading' : ''}`}>
                        <table>
                            <thead>
                                <tr><th>Name</th><th>Email / phone</th><th>Role</th><th>Plan</th><th>Joined</th><th>Last active</th><th><span className="users-sr">Actions</span></th></tr>
                            </thead>
                            <tbody>
                                {list.users.map(u => {
                                    const badge = planBadge(u.plan, u);
                                    const learner = u.role === 'User';
                                    const status = u.plan?.status;
                                    return (
                                        <React.Fragment key={u._id}>
                                            <tr>
                                                <td>
                                                    <strong dir="auto">{u.userName}</strong>
                                                    {u.onlineNow && <span className="users-online" title={`On ${u.onlineNow.path || 'the website'} now (${u.onlineNow.deviceName})`}><span className="users-dot" aria-hidden="true"></span> online</span>}
                                                    {u.createdFromDashboard && <small className="users-muted"> · made here</small>}
                                                </td>
                                                <td className="users-contact">
                                                    {u.email && !u.email.endsWith('@satarea.user') && <span>{u.email}</span>}
                                                    {u.phone && <span dir="ltr">{u.phone}</span>}
                                                </td>
                                                <td>{ROLE_NAMES[u.role] ? ROLE_NAMES[u.role].replace(/s$/, '') : u.role}</td>
                                                <td>
                                                    <span className={`users-badge users-badge-${badge.tone}`}>{badge.label}</span>
                                                    {badge.detail && <small className="users-badge-detail">{badge.detail}</small>}
                                                </td>
                                                <td className="nowrap">{day(u.createdAt)}</td>
                                                <td className="nowrap">
                                                    {u.onlineNow ? 'Now' : u.lastSeenAt ? when(u.lastSeenAt) : 'Never signed in'}
                                                    {(u.onlineNow?.deviceName || u.lastDevice) && <small className="users-badge-detail">{u.onlineNow?.deviceName || u.lastDevice}{u.deviceCount > 1 ? ` · ${u.deviceCount} devices` : ''}</small>}
                                                </td>
                                                <td className="users-row-actions">
                                                    {learner && (
                                                        <>
                                                            <button type="button" className="users-btn users-btn-small users-btn-primary" onClick={() => setOpenRow(openRow === u._id ? '' : u._id)}>
                                                                {status === 'premium' ? 'Renew' : 'Make premium'}
                                                            </button>
                                                            {status === 'premium' && <button type="button" className="users-btn users-btn-small" onClick={() => end(u)}>End plan</button>}
                                                            {(status === 'expired' || status === 'noTrial') && <button type="button" className="users-btn users-btn-small" onClick={() => trial(u)}>Give trial</button>}
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                            {openRow === u._id && (
                                                <tr className="users-activate-row">
                                                    <td colSpan={7}>
                                                        <ActivateRow user={u} plans={plans.plans} usdPrices={plans.usdPrices}
                                                            onCancel={() => setOpenRow('')}
                                                            onDone={(text) => { setOpenRow(''); setNotice({ text }); refreshAll(); }} />
                                                    </td>
                                                </tr>
                                            )}
                                        </React.Fragment>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
                {list && list.totalPages > 1 && (
                    <nav className="users-pages" aria-label="Pages">
                        <button type="button" className="users-btn" disabled={list.page <= 1} onClick={() => go(list.page - 1)}>← Previous</button>
                        <span>Page {list.page} of {number(list.totalPages)}</span>
                        <button type="button" className="users-btn" disabled={list.page >= list.totalPages} onClick={() => go(list.page + 1)}>Next →</button>
                    </nav>
                )}
                {listLoading && !list && <div className='d-flex justify-content-center'><span className="page-loader"></span></div>}
            </section>
        </div>
    );
};

export default Users;
