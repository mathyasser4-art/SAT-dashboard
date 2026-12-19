import React, { useCallback, useEffect, useState } from 'react';
import { getLive } from '../../api/users.api';
import { number, duration, planBadge } from '../users/format';
import '../users/Users.css'
import './Live.css'

const REFRESH_MS = 10000;
const DEVICE_ICONS = { phone: 'fa-mobile', tablet: 'fa-tablet', desktop: 'fa-desktop' };
const DEVICE_NAMES = { phone: 'Phones', tablet: 'Tablets', desktop: 'Computers' };

// Who has the website open right now: every browser whose page sent a heartbeat in the last two minutes,
// signed in or a guest, with the page, the device and since when. Refreshes every 10 seconds.
const Live = () => {
    const [data, setData] = useState(null);
    const [error, setError] = useState('');
    const [site, setSite] = useState('');
    const [who, setWho] = useState('all');
    const [updated, setUpdated] = useState(null);

    const load = useCallback(() => {
        getLive(site)
            .then(d => { setData(d); setError(''); setUpdated(new Date()); })
            .catch(e => setError(e.message));
    }, [site]);

    useEffect(() => {
        load();
        // Paused while this tab is in the background
        const timer = setInterval(() => { if (!document.hidden) load(); }, REFRESH_MS);
        return () => clearInterval(timer);
    }, [load]);

    const now = data ? new Date(data.now).getTime() : Date.now();
    const s = data?.summary;
    const sites = s ? Object.entries(s.bySite).sort((a, b) => b[1] - a[1]) : [];
    const visitors = (data?.visitors || []).filter(v => who === 'all' || (who === 'signedIn' ? v.user : !v.user));

    return (
        <div className="users-page">
            <header className="users-head">
                <div>
                    <h1><span className="users-dot live-pulse" aria-hidden="true"></span> Live: on the website now</h1>
                    <p className="users-muted">
                        Everyone with a page of the site open in the last {data ? Math.round(data.onlineSeconds / 60) : 2} minutes, signed in or not.
                        {updated && ` Updated ${updated.toLocaleTimeString()}, every 10 seconds.`}
                    </p>
                </div>
                <button type="button" className="users-btn" onClick={load}><i className="fa fa-refresh" aria-hidden="true"></i> Refresh</button>
            </header>
            {error && <p className="users-error" role="alert">{error}</p>}
            {!data && !error && <div className='d-flex justify-content-center'><span className="page-loader"></span></div>}

            {s && (
                <>
                    <div className="users-tiles">
                        <div className="users-tile users-tile-live"><strong>{number(s.total)}</strong><span>On the website now</span></div>
                        <button type="button" className={`users-tile${who === 'signedIn' ? ' is-active' : ''}`} onClick={() => setWho(who === 'signedIn' ? 'all' : 'signedIn')} aria-pressed={who === 'signedIn'}>
                            <strong>{number(s.signedIn)}</strong><span>Signed in</span>
                        </button>
                        <button type="button" className={`users-tile${who === 'guests' ? ' is-active' : ''}`} onClick={() => setWho(who === 'guests' ? 'all' : 'guests')} aria-pressed={who === 'guests'}>
                            <strong>{number(s.guests)}</strong><span>Guests (not signed in)</span>
                        </button>
                        {Object.keys(DEVICE_NAMES).map(type => (
                            <div key={type} className="users-tile">
                                <strong><i className={`fa ${DEVICE_ICONS[type]} live-device-icon`} aria-hidden="true"></i>{number(s.byDevice[type])}</strong>
                                <span>{DEVICE_NAMES[type]}</span>
                            </div>
                        ))}
                        <div className="users-tile"><strong>{number(data.recent.lastHour)}</strong><span>In the last hour</span></div>
                        <div className="users-tile"><strong>{number(data.recent.today)}</strong><span>Visitors today</span></div>
                    </div>

                    <div className="live-side">
                        {s.topPages.length > 0 && (
                            <section className="live-box" aria-labelledby="pages-title">
                                <h2 id="pages-title">Pages open now</h2>
                                <ol className="live-pages">
                                    {s.topPages.map(p => <li key={p.path}><code>{p.path}</code><strong>{number(p.n)}</strong></li>)}
                                </ol>
                            </section>
                        )}
                        {sites.length > 1 && (
                            <section className="live-box" aria-labelledby="sites-title">
                                <h2 id="sites-title">Sites</h2>
                                <div className="users-chips">
                                    <button type="button" className={!site ? 'is-active' : ''} onClick={() => setSite('')}>All ({number(s.total)})</button>
                                    {sites.map(([name, n]) => (
                                        <button key={name} type="button" className={site === name ? 'is-active' : ''} onClick={() => setSite(name)}>{name === 'unknown' ? 'Other' : name} ({number(n)})</button>
                                    ))}
                                </div>
                            </section>
                        )}
                    </div>

                    <h2>{who === 'signedIn' ? 'Signed in' : who === 'guests' ? 'Guests' : 'Everyone'} ({number(visitors.length)})</h2>
                    {visitors.length === 0 ? (
                        <p className="users-muted users-empty">Nobody here right now.</p>
                    ) : (
                        <div className="users-table">
                            <table>
                                <thead>
                                    <tr><th>Who</th><th>Device</th><th>Page</th><th>On the site for</th><th>Last seen</th><th>IP · time zone</th></tr>
                                </thead>
                                <tbody>
                                    {visitors.map(v => {
                                        const badge = v.user ? planBadge(v.user.plan) : null;
                                        return (
                                            <tr key={v._id}>
                                                <td>
                                                    {v.user ? (
                                                        <>
                                                            <strong dir="auto">{v.user.userName}</strong>
                                                            <small className="users-badge-detail">{v.user.role === 'User' ? 'Learner' : v.user.role}{v.user.email && !v.user.email.endsWith('@satarea.user') ? ` · ${v.user.email}` : ''}{v.user.phone ? ` · ${v.user.phone}` : ''}</small>
                                                            {badge && v.user.role === 'User' && <span className={`users-badge users-badge-${badge.tone}`}>{badge.label}</span>}
                                                        </>
                                                    ) : (
                                                        <span className="users-muted">Guest <small>· {v.device}</small></span>
                                                    )}
                                                </td>
                                                <td>
                                                    <i className={`fa ${DEVICE_ICONS[v.deviceType] || 'fa-desktop'} live-device-icon`} aria-hidden="true"></i> {v.deviceName || 'Unknown device'}
                                                    {v.screen && <small className="users-badge-detail">screen {v.screen.replace('x', ' × ')}</small>}
                                                </td>
                                                <td>
                                                    <code className="live-path">{v.path || '/'}</code>
                                                    {sites.length > 1 && v.site && <small className="users-badge-detail">{v.site}</small>}
                                                </td>
                                                <td className="nowrap">{duration(now - new Date(v.visitStartedAt).getTime())}</td>
                                                <td className="nowrap">{duration(now - new Date(v.lastSeenAt).getTime())} ago</td>
                                                <td>
                                                    <span dir="ltr">{(v.ip || '').replace(/^::ffff:/, '') || '—'}</span>
                                                    {v.timezone && <small className="users-badge-detail">{v.timezone.replace(/_/g, ' ')}</small>}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                    {data.shownCount > visitors.length && who === 'all' && <p className="users-muted">Showing the first {number(visitors.length)} of {number(data.shownCount)}.</p>}
                </>
            )}
        </div>
    );
};

export default Live;
