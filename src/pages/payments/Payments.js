import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { getPayments, approvePayment, rejectPayment, confirmPayment, revokePayment } from '../../api/payments.api';
import ActivateByHand from './ActivateByHand';
import '../../reusable.css'
import './Payments.css'

const TABS = [
    // Accounts activated by themselves when the screenshot was uploaded, not looked at yet
    { status: 'review', label: 'To check' },
    { status: 'pending', label: 'Waiting for approval' },
    { status: 'approved', label: 'Approved' },
    { status: 'rejected', label: 'Rejected' },
];
// cash and free: a plan the admin gave by hand on the Users or Payments page
const METHODS = { instapay: 'InstaPay', vodafone_cash: 'Vodafone Cash', cash: 'Cash', free: 'Free (no payment)' };
const PLAN_NAMES = { monthly: 'Monthly', yearly: 'Yearly' };
const when = (d) => d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '–';
const day = (d) => d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '';

const PaymentRow = ({ p, onApprove, onReject, onConfirm, onRevoke, busy }) => {
    const [reason, setReason] = useState('');
    const u = p.user || {};
    const toCheck = p.status === 'approved' && p.autoApproved && !p.checkedAt;
    const activeUntil = u.isSubscribed && u.subscriptionExpiresAt && new Date(u.subscriptionExpiresAt) > new Date() ? day(u.subscriptionExpiresAt) : '';
    return (
        <li className={`pay-item pay-${p.status}`}>
            {!p.receiptUrl ? (
                <div className="pay-receipt pay-no-receipt" title="Activated by hand from the dashboard">No screenshot<br />(activated by hand)</div>
            ) : (
            <a className="pay-receipt" href={p.receiptUrl} target="_blank" rel="noreferrer" title="Open the screenshot in full size"
                onClick={(e) => {
                    // Screenshots kept in the database (data: links) cannot be opened as a new tab in most browsers
                    if (p.receiptUrl?.startsWith('data:')) {
                        e.preventDefault();
                        const w = window.open('');
                        if (w) {
                            w.document.title = 'Transfer screenshot';
                            const img = w.document.createElement('img');
                            img.src = p.receiptUrl;
                            img.style.maxWidth = '100%';
                            w.document.body.appendChild(img);
                        }
                    }
                }}>
                <img src={p.receiptUrl} alt={`Transfer screenshot from ${u.userName || 'user'}`} loading="lazy" />
            </a>
            )}
            <div className="pay-body">
                <div className="pay-head">
                    <strong className="pay-amount">{Number(p.amount).toLocaleString('en-US')} {p.currency || 'EGP'}</strong>
                    <span className="pay-chip">{PLAN_NAMES[p.plan] || p.plan}</span>
                    <span className="pay-chip pay-chip-method">{METHODS[p.method] || p.method}</span>
                    {p.autoApproved && <span className={`pay-chip ${toCheck ? 'pay-chip-auto' : 'pay-chip-method'}`} title="Activated automatically when the screenshot was uploaded">{toCheck ? 'Activated automatically: check it' : 'Activated automatically · checked'}</span>}
                    {p.revokedAt && <span className="pay-chip pay-chip-revoked">Revoked</span>}
                    {p.code && <span className="pay-chip pay-chip-code" title={`${p.discountPercent}% off with a partner's code`}>{p.code} −{p.discountPercent}%</span>}
                    <span className="pay-date">{when(p.createdAt)}</span>
                </div>
                <dl className="pay-details">
                    <dt>Account</dt><dd>{u.userName || 'deleted account'}{u.fullName ? ` (${u.fullName})` : ''} · {u.role || ''}</dd>
                    {u.email && <><dt>Email</dt><dd>{u.email}</dd></>}
                    {u.phone && <><dt>Phone</dt><dd dir="ltr">{u.phone}</dd></>}
                    <dt>Sent from</dt><dd dir="ltr"><strong>{p.senderNumber || '–'}</strong></dd>
                    {p.code && <><dt>Discount code</dt><dd><strong>{p.code}</strong>{p.codeCompany ? ` from ${p.codeCompany}` : ''}: {p.discountPercent}% off {Number(p.originalAmount || p.amount).toLocaleString('en-US')} EGP, so the amount to receive is <strong>{Number(p.amount).toLocaleString('en-US')} EGP</strong></dd></>}
                    {!p.code && u.referralCode && <><dt>Came with code</dt><dd>{u.referralCode} (not used on this payment)</dd></>}
                    {p.note && <><dt>Note</dt><dd dir="auto">{p.note}</dd></>}
                    {activeUntil && <><dt>Now active until</dt><dd>{activeUntil}</dd></>}
                    {p.status === 'pending' && p.adminNote && <><dt>Why it waits</dt><dd className="pay-warn">{p.adminNote}</dd></>}
                    {p.status === 'approved' && p.activatedUntil && <><dt>Activated until</dt><dd>{day(p.activatedUntil)} ({p.autoApproved ? 'activated automatically' : 'approved'} {when(p.reviewedAt)})</dd></>}
                    {p.status === 'approved' && !p.receiptUrl && p.adminNote && <><dt>How</dt><dd>{p.adminNote}</dd></>}
                    {p.status === 'rejected' && <><dt>{p.revokedAt ? 'Revoked' : 'Rejected'}</dt><dd>{p.adminNote} ({when(p.revokedAt || p.reviewedAt)})</dd></>}
                </dl>
                {p.status === 'approved' && p.receiptUrl && (
                    <div className="pay-actions">
                        {toCheck && (
                            <button type="button" className="pay-approve" disabled={busy} onClick={() => onConfirm(p)}>
                                <i className="fa fa-check" aria-hidden="true"></i> The money arrived
                            </button>
                        )}
                        <input type="text" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} placeholder="Reason, e.g. No money arrived from this number" dir="auto" />
                        <button type="button" className="pay-reject" disabled={busy || !reason.trim()} onClick={() => onRevoke(p, reason)}>
                            <i className="fa fa-ban" aria-hidden="true"></i> Revoke and switch off
                        </button>
                    </div>
                )}
                {p.status !== 'approved' && (
                    <div className="pay-actions">
                        <button type="button" className="pay-approve" disabled={busy} onClick={() => onApprove(p)}>
                            <i className="fa fa-check" aria-hidden="true"></i> Approve and activate {PLAN_NAMES[p.plan]?.toLowerCase()} plan
                        </button>
                        {p.status === 'pending' && (
                            <>
                                <input type="text" value={reason} maxLength={500} onChange={e => setReason(e.target.value)} placeholder="Reason, e.g. The amount is 100 EGP, not 200" dir="auto" />
                                <button type="button" className="pay-reject" disabled={busy || !reason.trim()} onClick={() => onReject(p, reason)}>
                                    <i className="fa fa-times" aria-hidden="true"></i> Reject
                                </button>
                            </>
                        )}
                    </div>
                )}
            </div>
        </li>
    );
};

// Users who paid by InstaPay or Vodafone Cash. Uploading the screenshot activates the account at once;
// "To check" lists them: check the screenshot against the money received, then confirm it, or revoke it
// (the plan's days are taken back and the user sees the reason). Screenshots that wait (the same picture
// sent twice, or a second one before the first is checked) are approved or rejected as before.
const Payments = () => {
    const [searchParams] = useSearchParams();
    const [view, setView] = useState('review');
    const [items, setItems] = useState([]);
    const [counts, setCounts] = useState({});
    const [payTo, setPayTo] = useState(null);
    const [autoActivate, setAutoActivate] = useState(true);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [status, setStatus] = useState(null);

    const load = useCallback((v) => {
        setLoading(true);
        getPayments(v)
            .then(d => { setItems(d.items || []); setCounts(d.counts || {}); setPayTo(d.payTo || null); setAutoActivate(d.autoActivate !== false); })
            .catch(e => setStatus({ error: true, text: e.message }))
            .finally(() => setLoading(false));
    }, []);
    useEffect(() => { load(view); }, [view, load]);

    const approve = async (p) => {
        const name = p.user?.userName || 'this user';
        if (!window.confirm(`Did you receive ${p.amount} EGP from ${p.senderNumber}? Approving activates the ${PLAN_NAMES[p.plan]?.toLowerCase()} plan for ${name}.`)) return;
        setStatus(null); setBusy(true);
        try {
            const r = await approvePayment(p._id);
            setStatus({ text: `Approved. ${name}'s account is active until ${day(r.payment.activatedUntil)}, and they got a notification.` });
            load(view);
        } catch (e) { setStatus({ error: true, text: e.message }); }
        finally { setBusy(false); }
    };
    const reject = async (p, reason) => {
        setStatus(null); setBusy(true);
        try {
            await rejectPayment(p._id, reason.trim());
            setStatus({ text: `Rejected. ${p.user?.userName || 'The user'} was told why and can upload another screenshot.` });
            load(view);
        } catch (e) { setStatus({ error: true, text: e.message }); }
        finally { setBusy(false); }
    };

    const confirm = async (p) => {
        setStatus(null); setBusy(true);
        try {
            await confirmPayment(p._id);
            setStatus({ text: `Checked. ${p.user?.userName || 'The user'}'s account stays active.` });
            load(view);
        } catch (e) { setStatus({ error: true, text: e.message }); }
        finally { setBusy(false); }
    };
    const revoke = async (p, reason) => {
        const name = p.user?.userName || 'this user';
        if (!window.confirm(`Revoke this payment? The ${PLAN_NAMES[p.plan]?.toLowerCase()} plan's days are taken off ${name}'s account, and they see your reason.`)) return;
        setStatus(null); setBusy(true);
        try {
            await revokePayment(p._id, reason.trim());
            setStatus({ text: `Revoked. The time was taken off ${name}'s account and they were told why.` });
            load(view);
        } catch (e) { setStatus({ error: true, text: e.message }); }
        finally { setBusy(false); }
    };

    return (
        <div className="pay-container">
            <h1 className="pay-heading"><i className="fa fa-money" aria-hidden="true"></i> Payments</h1>
            <p className="pay-intro">
                Users send 200 EGP (monthly) or 1000 EGP (yearly) by InstaPay or Vodafone Cash
                {payTo ? <> to <strong dir="ltr">{payTo.number}</strong></> : null}, then upload a screenshot of the transfer.
                {autoActivate
                    ? <>The account is <strong>activated automatically</strong> as soon as the screenshot is uploaded. Check each one under <em>To check</em>: if the money arrived, press <em>The money arrived</em>; if not, revoke it and the plan's days are taken back.</>
                    : <>Check that the money arrived, then approve to activate their account.</>}
                A payment made with a partner's discount code shows the code and the lower amount to receive.
                Make the codes and see what each partner brought on the <Link to="/codes">Discount codes</Link> page.
            </p>

            <ActivateByHand initialQuery={searchParams.get('find') || ''} onActivated={() => load(view)} />

            <div className="pay-tabs" role="tablist">
                {TABS.map(tab => (
                    <button key={tab.status} type="button" role="tab" aria-selected={view === tab.status} className={view === tab.status ? 'active' : ''} onClick={() => setView(tab.status)}>
                        {tab.label}{counts[tab.status] ? <span className={`pay-count ${['pending', 'review'].includes(tab.status) ? 'pay-count-alert' : ''}`}>{counts[tab.status]}</span> : null}
                    </button>
                ))}
            </div>

            {status && <p className={status.error ? 'pay-error' : 'pay-ok'} role="status">{status.text}</p>}

            {loading ? (
                <div className='d-flex justify-content-center'><span className="page-loader"></span></div>
            ) : items.length === 0 ? (
                <p className="pay-intro">{view === 'review' ? 'Nothing to check: every automatic activation has been checked.' : view === 'pending' ? 'No payments waiting for approval.' : 'Nothing here yet.'}</p>
            ) : (
                <ul className="pay-list">
                    {items.map(p => <PaymentRow key={p._id} p={p} onApprove={approve} onReject={reject} onConfirm={confirm} onRevoke={revoke} busy={busy} />)}
                </ul>
            )}
        </div>
    );
};

export default Payments;
