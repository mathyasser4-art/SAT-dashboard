import React, { useState } from 'react'
import { sortSkills, saveSkills } from '../../api/chapterSkills.api'

// The smallest lesson the backend divides into skills (MIN_QUESTIONS in services/lessonSkills.js)
export const MIN_SKILL_QUESTIONS = 4

// The skill title of each question of the lesson: Map(question id -> title)
export const skillByQuestion = (skills) => {
    const out = new Map()
    ;(skills || []).forEach(s => (s.questions || []).forEach(id => out.set(String(id), s.title)))
    return out
}

// The lesson's skills on its dashboard page: the list in teaching order with how many questions each has; the AI
// divides the lesson (or sorts its new questions, or divides it again from the start); the admin renames, reorders,
// adds and removes skills. Each question's own skill is chosen on its row (Chapter.js).
// skills: [{ title, questions }]; onSkills(skills) is called with the lesson's skills after every change
// lastError: why the AI could not divide the lesson the last time it tried on its own (chapter.skillsError)
// aiOn: whether the backend sorts with the AI (SKILLS_AI=on, chapter.skillsAI). Off (it costs API money), the admin
// writes the skills and chooses each question's skill by hand, and no AI button shows
const ChapterSkills = ({ chapterID, skills = [], questions = [], onSkills, lastError, aiOn = false }) => {
    const [busy, setBusy] = useState('')
    const [error, setError] = useState(null)
    const [rows, setRows] = useState(null)

    const by = skillByQuestion(skills)
    // How many of the lesson's questions a skill has (a deleted question may still be listed until the next save)
    const inLesson = new Set(questions.map(q => String(q._id)))
    const countOf = (s) => (s.questions || []).filter(id => inLesson.has(String(id))).length
    const unsorted = questions.filter(q => q && !by.has(String(q._id))).length
    const tooShort = questions.length < MIN_SKILL_QUESTIONS

    const run = async (what, job) => {
        setBusy(what)
        setError(null)
        try {
            onSkills(await job())
            return true
        } catch (e) {
            setError(e.message)
            return false
        } finally {
            setBusy('')
        }
    }

    const divide = (redo) => {
        if (redo && !window.confirm('The AI writes this lesson\'s skills again from the start and sorts every question into them. Your own skill names and the questions you moved are replaced. Go on?')) return
        run(redo ? 'redo' : 'sort', () => sortSkills(chapterID, redo))
    }

    const startEditing = () => {
        setError(null)
        setRows(skills.map(s => ({ title: s.title, was: s.title })))
    }
    const change = (i, title) => setRows(rows.map((r, at) => (at === i ? { ...r, title } : r)))
    const move = (i, by) => {
        const to = i + by
        if (to < 0 || to >= rows.length) return
        const next = [...rows]
        ;[next[i], next[to]] = [next[to], next[i]]
        setRows(next)
    }
    const remove = (i) => setRows(rows.filter((_, at) => at !== i))
    const save = async () => {
        const removed = skills.filter(s => !rows.some(r => r.was === s.title) && countOf(s))
        const after = aiOn ? 'They will be sorted into the other skills the next time the lesson opens.' : 'They will be under no skill until you choose one on their rows.'
        if (removed.length && !window.confirm(`${removed.map(s => `"${s.title}"`).join(', ')} ${removed.length === 1 ? 'has' : 'have'} questions. ${after} Go on?`)) return
        if (await run('save', () => saveSkills(chapterID, rows.map(r => ({ title: r.title.trim(), was: r.was || undefined }))))) setRows(null)
    }

    const loader = <span className="button-loader"></span>

    return (
        <div className="chapter-skills">
            <div className="chapter-skills-head">
                <p className="chapter-skills-title">
                    Skills
                    {skills.length > 0 && <span className="chapter-skills-count">{skills.length}</span>}
                </p>
                {!rows && skills.length > 0 && (
                    <div className="chapter-skills-actions">
                        {aiOn && unsorted > 0 && (
                            <button type="button" className="chapter-skills-btn primary" onClick={() => divide(false)} disabled={Boolean(busy)}>
                                {busy === 'sort' ? loader : `Sort ${unsorted} new question${unsorted === 1 ? '' : 's'} with AI`}
                            </button>
                        )}
                        <button type="button" className="chapter-skills-btn" onClick={startEditing} disabled={Boolean(busy)}>Edit skills</button>
                        {aiOn && (
                            <button type="button" className="chapter-skills-btn" onClick={() => divide(true)} disabled={Boolean(busy)}>
                                {busy === 'redo' ? loader : 'Divide again with AI'}
                            </button>
                        )}
                    </div>
                )}
            </div>

            {error && <p className="text-error">{error}</p>}
            {!error && aiOn && lastError && !tooShort && (skills.length === 0 || unsorted > 0) && (
                <p className="text-error">The AI could not divide this lesson the last time it tried: {lastError}</p>
            )}

            {!rows && skills.length === 0 && !aiOn && (
                <div className="chapter-skills-empty">
                    <p className="chapter-skills-note">This lesson is not divided into skills. To divide it, add its skills, then choose each question's skill on its row.</p>
                    <button type="button" className="chapter-skills-btn primary" onClick={() => { setError(null); setRows([{ title: '' }, { title: '' }]) }}>
                        Add skills
                    </button>
                </div>
            )}

            {!rows && skills.length === 0 && aiOn && (
                tooShort ? (
                    <p className="chapter-skills-note">A lesson needs at least {MIN_SKILL_QUESTIONS} questions to be divided into skills.</p>
                ) : (
                    <div className="chapter-skills-empty">
                        <p className="chapter-skills-note">This lesson is not divided into skills yet. The AI divides every lesson on its own, one at a time, or now:</p>
                        <button type="button" className="chapter-skills-btn primary" onClick={() => divide(false)} disabled={Boolean(busy)}>
                            {busy === 'sort' ? loader : 'Divide into skills with AI'}
                        </button>
                    </div>
                )
            )}

            {!rows && skills.length > 0 && (
                <ol className="chapter-skills-list">
                    {skills.map(s => (
                        <li key={s.title}>
                            <span className="chapter-skill-name">{s.title}</span>
                            <span className="chapter-skill-questions">{countOf(s)} question{countOf(s) === 1 ? '' : 's'}</span>
                        </li>
                    ))}
                </ol>
            )}
            {!rows && unsorted > 0 && skills.length > 0 && (
                <p className="chapter-skills-note">{unsorted} question{unsorted === 1 ? ' is' : 's are'} under no skill yet: {aiOn ? `the AI sorts ${unsorted === 1 ? 'it' : 'them'} on its own soon, or ` : ''}choose a skill on {unsorted === 1 ? 'its' : 'their'} row.</p>
            )}

            {rows && (
                <div className="chapter-skills-edit">
                    {rows.map((r, i) => (
                        <div key={i} className="chapter-skill-row">
                            <span className="chapter-skill-number">{i + 1}.</span>
                            <input
                                type="text"
                                value={r.title}
                                maxLength={80}
                                placeholder="Skill name"
                                onChange={e => change(i, e.target.value)}
                                aria-label={`Skill ${i + 1} name`}
                            />
                            <button type="button" className="chapter-skill-icon" onClick={() => move(i, -1)} disabled={i === 0} title="Move up" aria-label="Move up"><i className="fa fa-arrow-up" aria-hidden="true"></i></button>
                            <button type="button" className="chapter-skill-icon" onClick={() => move(i, 1)} disabled={i === rows.length - 1} title="Move down" aria-label="Move down"><i className="fa fa-arrow-down" aria-hidden="true"></i></button>
                            <button type="button" className="chapter-skill-icon danger" onClick={() => remove(i)} title="Remove this skill" aria-label="Remove this skill"><i className="fa fa-trash-o" aria-hidden="true"></i></button>
                        </div>
                    ))}
                    <div className="chapter-skills-actions">
                        <button type="button" className="chapter-skills-btn" onClick={() => setRows([...rows, { title: '' }])}>+ Add skill</button>
                        <button type="button" className="chapter-skills-btn primary" onClick={save} disabled={Boolean(busy)}>{busy === 'save' ? loader : 'Save skills'}</button>
                        <button type="button" className="chapter-skills-btn" onClick={() => { setRows(null); setError(null) }} disabled={Boolean(busy)}>Cancel</button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ChapterSkills
