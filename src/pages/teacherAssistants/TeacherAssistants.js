import React, { useEffect, useState } from 'react';
import { getTeacherAssistants, createTeacherAssistant, updateTeacherAssistant, deleteTeacherAssistant } from '../../api/teacherAssistants.api';
import '../../reusable.css'
import '../notices/Notices.css'
import '../assistants/Assistants.css'

const when = (d) => (d ? new Date(d).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Never');
const EMPTY = { userName: '', email: '', password: '', teacher: '', canDelete: false };

// A teacher's assistants: each signs in on the website with their own name (or email) and password, and is
// signed in as the teacher, with the teacher's classes, students, homework, library and questions. Each one
// has their own devices, so they never log the teacher or each other out. Payments and the teacher's own
// devices stay the teacher's; deleting needs "Can delete".
const TeacherAssistants = () => {
    const [list, setList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [form, setForm] = useState(EMPTY);
    const [saving, setSaving] = useState(false);
    const [status, setStatus] = useState(null);

    const load = () => {
        getTeacherAssistants()
            .then(d => {
                const assistants = d.assistants || [];
                setList(assistants);
                // The next assistant is most likely for the same teacher
                setForm(f => (f.teacher || !assistants[0]?.teacher ? f : { ...f, teacher: assistants[0].teacher.email || assistants[0].teacher.userName }));
            })
            .catch(e => setStatus({ error: true, text: e.message }))
            .finally(() => setLoading(false));
    };
    useEffect(load, []);

    const set = (key) => (e) => setForm(f => ({ ...f, [key]: key === 'canDelete' ? e.target.checked : e.target.value }));

    const submit = async (e) => {
        e.preventDefault();
        setStatus(null);
        setSaving(true);
        try {
            const { assistant } = await createTeacherAssistant(form);
            setStatus({ text: `${assistant.userName} can sign in on the website now, with "${assistant.userName}" or ${assistant.email} and the password you typed, and will work as ${assistant.teacher?.userName}.` });
            setForm(f => ({ ...EMPTY, teacher: f.teacher }));
            load();
        } catch (err) {
            setStatus({ error: true, text: err.message });
        } finally {
            setSaving(false);
        }
    };

    const change = async (a, changes, done) => {
        setStatus(null);
        try {
            await updateTeacherAssistant(a._id, changes);
            if (done) setStatus({ text: done });
            load();
        } catch (err) {
            setStatus({ error: true, text: err.message });
        }
    };

    const newPassword = (a) => {
        const password = window.prompt(`New password for ${a.userName} (at least 6 characters). They are logged out until they sign in with it.`);
        if (password) change(a, { password }, `${a.userName}'s password is changed.`);
    };

    const remove = async (a) => {
        if (!window.confirm(`Delete ${a.userName}'s account? They are logged out at once. Nothing they did in ${a.teacher?.userName || 'the teacher'}'s account is deleted.`)) return;
        try {
            await deleteTeacherAssistant(a._id);
            load();
        } catch (err) {
            setStatus({ error: true, text: err.message });
        }
    };

    return (
        <div className="notices-container">
            <h1 className="notices-heading"><i className="fa fa-users" aria-hidden="true"></i> Teacher assistants</h1>
            <p className="notices-intro">
                A teacher's assistant signs in on the website with their own name (or email) and password, and works <strong>as the teacher</strong>:
                the same classes, students, homework, reports, library and question bank. Each assistant has their own devices, so they never log
                the teacher or each other out. Payments and logging the teacher's devices out stay the teacher's. Deleting (students, classes,
                homework, questions…) needs <strong>Can delete</strong>.
            </p>

            <form className="notices-form" onSubmit={submit}>
                <label>
                    <span>Teacher (the email or name the teacher signs in with)</span>
                    <input type="text" value={form.teacher} onChange={set('teacher')} placeholder="e.g. the teacher's email" required />
                </label>
                <label>
                    <span>Assistant's name (they can sign in with it)</span>
                    <input type="text" value={form.userName} maxLength={45} onChange={set('userName')} placeholder="e.g. Mona Assistant" required />
                </label>
                <label>
                    <span>Assistant's email</span>
                    <input type="email" value={form.email} onChange={set('email')} placeholder="mona@example.com" required />
                </label>
                <label>
                    <span>Password</span>
                    <input type="text" value={form.password} minLength={6} onChange={set('password')} placeholder="At least 6 characters" required autoComplete="new-password" />
                    <small>Give it to the assistant. You can set a new one below at any time.</small>
                </label>
                <label style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <input type="checkbox" checked={form.canDelete} onChange={set('canDelete')} style={{ width: 'auto' }} />
                    <span>Can delete (students, classes, homework, questions…)</span>
                </label>
                {status && <p className={status.error ? 'notices-error' : 'notices-ok'} role="status">{status.text}</p>}
                <button type="submit" disabled={saving}>{saving ? 'Adding…' : 'Add assistant'}</button>
            </form>

            <h2 className="notices-subheading">Assistants</h2>
            {loading ? (
                <div className='d-flex justify-content-center'><span className="page-loader"></span></div>
            ) : list.length === 0 ? (
                <p className="notices-intro">No teacher assistants yet.</p>
            ) : (
                <div className="notices-table">
                    <table>
                        <thead>
                            <tr><th>Assistant</th><th>Works as</th><th>Can delete</th><th>Last used</th><th></th></tr>
                        </thead>
                        <tbody>
                            {list.map(a => (
                                <tr key={a._id} className={a.disable ? 'assistants-off' : ''}>
                                    <td><strong>{a.userName}</strong><div className="notices-message">{a.email}</div>{a.disable && <div className="notices-message">Turned off</div>}</td>
                                    <td>{a.teacher ? <><strong>{a.teacher.userName}</strong><div className="notices-message">{a.teacher.email}</div></> : <span className="notices-error">Account not found</span>}</td>
                                    <td>
                                        <input type="checkbox" checked={a.canDelete} aria-label={`${a.userName} can delete`}
                                            onChange={() => change(a, { canDelete: !a.canDelete })} />
                                    </td>
                                    <td className="nowrap">{when(a.lastSeenAt)}</td>
                                    <td className="nowrap assistants-actions">
                                        <button type="button" onClick={() => change(a, { disable: !a.disable })}>{a.disable ? 'Turn on' : 'Turn off'}</button>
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

export default TeacherAssistants;
