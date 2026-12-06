import React, { useEffect, useState } from 'react';
import { getAssistants, createAssistant, updateAssistant, deleteAssistant } from '../../api/assistants.api';
import '../../reusable.css'
import '../notices/Notices.css'
import './Assistants.css'

const when = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never');

// The assistants who answer the students' "Ask" questions on the website. Each signs in on the website with
// the name (or email) and password made here, and finds the questions in their inbox. A question waits 2
// minutes for an assistant; then, or at once when no assistant has the inbox open, the AI answers.
const Assistants = () => {
    const [list, setList] = useState([]);
    const [waiting, setWaiting] = useState(0);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState({ userName: '', email: '', password: '' });
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState(null);

    const load = () => {
        getAssistants()
            .then(d => { setList(d.assistants || []); setWaiting(d.waiting || 0); })
            .catch(e => setStatus({ error: true, text: e.message }))
            .finally(() => setLoading(false));
    };
    useEffect(() => {
        load();
        const timer = setInterval(load, 30000);
        return () => clearInterval(timer);
    }, []);

    const set = (key) => (e) => setForm(f => ({ ...f, [key]: e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        setStatus(null);
        setSaving(true);
        try {
            await createAssistant(form);
            setStatus({ text: `${form.userName.trim()} can sign in on the website now, with "${form.userName.trim()}" or ${form.email.trim()} and the password you typed.` });
            setForm({ userName: '', email: '', password: '' });
            load();
        } catch (err) {
            setStatus({ error: true, text: err.message });
        } finally {
            setSaving(false);
        }
    };

    const toggle = async (a) => {
        try {
            await updateAssistant(a._id, { disable: !a.disable });
            load();
        } catch (err) {
            setStatus({ error: true, text: err.message });
        }
    };

    const newPassword = async (a) => {
        const password = window.prompt(`New password for ${a.userName} (at least 6 characters):`);
        if (!password) return;
        try {
            await updateAssistant(a._id, { password });
            setStatus({ text: `${a.userName}'s password is changed.` });
        } catch (err) {
            setStatus({ error: true, text: err.message });
        }
    };

    const remove = async (a) => {
        if (!window.confirm(`Delete ${a.userName}'s account? The answers they wrote stay with the students.`)) return;
        try {
            await deleteAssistant(a._id);
            load();
        } catch (err) {
            setStatus({ error: true, text: err.message });
        }
    };

    return (
        <div className="notices-container">
            <h1 className="notices-heading"><i className="fa fa-life-ring" aria-hidden="true"></i> Assistants</h1>
            <p className="notices-intro">
                Assistants answer the questions students send with the <strong>Ask</strong> button. They sign in on the website and keep their
                inbox open: a question waits 2 minutes for them, then the AI answers. When no assistant has the inbox open, the AI answers at once.
                {waiting > 0 && <> <strong className="assistants-waiting">{waiting} question{waiting === 1 ? '' : 's'} waiting now.</strong></>}
            </p>

            <form className="notices-form" onSubmit={submit}>
                <label>
                    <span>Name (they can sign in with it)</span>
                    <input type="text" value={form.userName} maxLength={45} onChange={set('userName')} placeholder="e.g. Assistant Mona" required />
                </label>
                <label>
                    <span>Email</span>
                    <input type="email" value={form.email} onChange={set('email')} placeholder="mona@example.com" required />
                </label>
                <label>
                    <span>Password</span>
                    <input type="text" value={form.password} minLength={6} onChange={set('password')} placeholder="At least 6 characters" required autoComplete="new-password" />
                    <small>Give it to the assistant. You can set a new one below at any time.</small>
                </label>
                {status && <p className={status.error ? 'notices-error' : 'notices-ok'} role="status">{status.text}</p>}
                <button type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add assistant'}</button>
            </form>

            <h2 className="notices-subheading">Your assistants</h2>
            {loading ? (
                <div className='d-flex justify-content-center'><span className="page-loader"></span></div>
            ) : list.length === 0 ? (
                <p className="notices-intro">No assistants yet: until you add one, the AI answers every question at once.</p>
            ) : (
                <div className="notices-table">
                    <table>
                        <thead>
                            <tr><th>Assistant</th><th>Now</th><th>Last online</th><th>Answers</th><th></th></tr>
                        </thead>
                        <tbody>
                            {list.map(a => (
                                <tr key={a._id} className={a.disable ? 'assistants-off' : ''}>
                                    <td><strong>{a.userName}</strong><div className="notices-message">{a.email}</div></td>
                                    <td className="nowrap">
                                        {a.disable ? 'Turned off' : a.online
                                            ? <span className="assistants-online"><span className="assistants-dot" /> Online</span>
                                            : 'Offline'}
                                    </td>
                                    <td className="nowrap">{when(a.lastSeenAt)}</td>
                                    <td>{a.answered}</td>
                                    <td className="nowrap assistants-actions">
                                        <button type="button" onClick={() => toggle(a)}>{a.disable ? 'Turn on' : 'Turn off'}</button>
                                        <button type="button" onClick={() => newPassword(a)}>New password</button>
                                        <button type="button" className="notices-remove" onClick={() => remove(a)} title="Delete this assistant"><i className="fa fa-trash" aria-hidden="true"></i></button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    );
};

export default Assistants;
