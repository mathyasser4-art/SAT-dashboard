import React, { useState } from 'react';
import { createPremiumAccount } from '../../api/users.api';
import { ADMIN_METHODS, priceOf, day } from './format';

// The website the new account signs in on
const SITE = 'satarea.tech';

const newPassword = () => {
    const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
    const bytes = new Uint32Array(8);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes, b => chars[b % chars.length]).join('');
};

const EMPTY = { userName: '', email: '', phone: '', password: '', plan: 'monthly', method: 'instapay', amount: '', currency: 'EGP', note: '' };

// A new premium account (monthly or yearly) for someone who paid by phone, in cash, or gets it free. The
// account signs in on the website at once with the name, email or phone and the password typed here.
const CreatePremium = ({ plans, usdPrices, onCreated, onClose }) => {
    const [form, setForm] = useState(() => ({ ...EMPTY, password: newPassword() }));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const [made, setMade] = useState(null);
    const [copied, setCopied] = useState(false);

    const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));
    const price = priceOf(plans, usdPrices, form.plan, form.currency);
    const currency = form.currency === 'USD' ? 'USD' : 'EGP';

    const submit = async (e) => {
        e.preventDefault();
        setError('');
        setSaving(true);
        try {
            const fields = { ...form, amount: form.method === 'free' ? '' : form.amount };
            if (!usdPrices) delete fields.currency;
            const r = await createPremiumAccount(fields);
            setMade({ account: r.account, password: form.password });
            if (onCreated) onCreated();
        } catch (err) {
            setError(err.message);
        } finally {
            setSaving(false);
        }
    };

    if (made) {
        const a = made.account;
        const logins = [a.userName, a.email && !a.email.endsWith('@satarea.user') ? a.email : '', a.phone].filter(Boolean);
        const details = [
            `Website: https://${SITE}`,
            `Login: ${logins.join(' or ')}`,
            `Password: ${made.password}`,
            `Plan: ${a.plan?.plan === 'yearly' ? 'Yearly' : 'Monthly'}, until ${day(a.plan?.expiresAt)}`,
        ].join('\n');
        const copy = () => navigator.clipboard.writeText(details).then(() => setCopied(true)).catch(() => setCopied(false));
        return (
            <section className="users-panel" aria-labelledby="made-title">
                <h3 id="made-title"><i className="fa fa-check-circle" aria-hidden="true"></i> {a.userName}'s premium account is ready</h3>
                <p className="users-muted">Send them these details. They can sign in on {SITE} now.</p>
                <pre className="users-login">{details}</pre>
                <div className="users-actions">
                    <button type="button" className="users-btn users-btn-primary" onClick={copy}><i className="fa fa-clipboard" aria-hidden="true"></i> {copied ? 'Copied' : 'Copy login details'}</button>
                    <button type="button" className="users-btn" onClick={() => { setMade(null); setCopied(false); setForm({ ...EMPTY, password: newPassword() }); }}>Make another</button>
                    <button type="button" className="users-btn" onClick={onClose}>Close</button>
                </div>
            </section>
        );
    }

    return (
        <form className="users-panel" onSubmit={submit} aria-labelledby="create-title">
            <h3 id="create-title"><i className="fa fa-user-plus" aria-hidden="true"></i> Create a premium account</h3>
            <p className="users-muted">For someone who paid by phone, in cash, or gets a plan free. The account is active at once; no free trial comes after the plan ends.</p>
            <div className="users-form-grid">
                <label>Name
                    <input value={form.userName} onChange={set('userName')} required minLength={3} maxLength={45} placeholder="e.g. Ahmed Ali" dir="auto" />
                </label>
                <label>Email <span className="users-muted">(or a phone)</span>
                    <input type="email" value={form.email} onChange={set('email')} placeholder="name@gmail.com" dir="ltr" />
                </label>
                <label>Phone
                    <input value={form.phone} onChange={set('phone')} placeholder="01xxxxxxxxx" dir="ltr" inputMode="tel" />
                </label>
                <label>Password
                    <span className="users-inline">
                        <input value={form.password} onChange={set('password')} required minLength={6} dir="ltr" />
                        <button type="button" className="users-btn" onClick={() => setForm(f => ({ ...f, password: newPassword() }))} title="Make a new random password">New</button>
                    </span>
                </label>
                <label>Plan
                    <select value={form.plan} onChange={set('plan')}>
                        <option value="monthly">Monthly (30 days)</option>
                        <option value="yearly">Yearly (365 days)</option>
                    </select>
                </label>
                <label>Paid by
                    <select value={form.method} onChange={set('method')}>
                        {Object.entries(ADMIN_METHODS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                    </select>
                </label>
                {usdPrices && form.method !== 'free' && (
                    <label>Currency
                        <select value={form.currency} onChange={set('currency')}>
                            <option value="EGP">Egyptian pounds (EGP)</option>
                            <option value="USD">US dollars (USD)</option>
                        </select>
                    </label>
                )}
                {form.method !== 'free' && (
                    <label>Amount paid <span className="users-muted">({currency})</span>
                        <input type="number" min="0" step="1" value={form.amount} onChange={set('amount')} placeholder={price ? `${price} (the plan's price)` : ''} />
                    </label>
                )}
                <label className="users-form-wide">Note <span className="users-muted">(optional, only on the dashboard)</span>
                    <input value={form.note} onChange={set('note')} maxLength={500} placeholder="e.g. Paid at the centre on Saturday" dir="auto" />
                </label>
            </div>
            {error && <p className="users-error" role="alert">{error}</p>}
            <div className="users-actions">
                <button type="submit" className="users-btn users-btn-primary" disabled={saving}>{saving ? 'Creating…' : 'Create account'}</button>
                <button type="button" className="users-btn" onClick={onClose}>Cancel</button>
            </div>
        </form>
    );
};

export default CreatePremium;
