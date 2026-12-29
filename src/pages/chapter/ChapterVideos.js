import React, { useState } from 'react'
import { saveChapterVideos } from '../../api/chapterVideos.api'
import { parseVideoLines } from '../../components/VideoLink/videoLinks'

// The explanation videos of a whole lesson or exam module at once: one line per question, its number (as on this page)
// and its video's link. Each question with a video has a "Watch" button on the website.
// onVideos([{ question, videoUrl }]) is called with every video of the lesson after a save
const ChapterVideos = ({ chapterID, questions = [], onVideos }) => {
    const [text, setText] = useState(null)
    const [busy, setBusy] = useState(false)
    const [error, setError] = useState(null)
    const [saved, setSaved] = useState(0)

    const withVideo = questions.filter(q => q.videoUrl).length
    const missing = questions.map((q, i) => (q.videoUrl ? 0 : i + 1)).filter(Boolean)
    const { videos, errors, notes } = parseVideoLines(text, questions.length)
    const replaced = videos.filter(v => questions[v.number - 1].videoUrl && questions[v.number - 1].videoUrl !== v.url).map(v => v.number)

    const save = async () => {
        setBusy(true)
        setError(null)
        try {
            onVideos(await saveChapterVideos(chapterID, videos.map(v => ({ question: questions[v.number - 1]._id, videoUrl: v.url }))))
            setSaved(videos.length)
            setText(null)
        } catch (e) {
            setError(e.message)
        } finally {
            setBusy(false)
        }
    }

    return (
        <div className="chapter-skills chapter-videos">
            <div className="chapter-skills-head">
                <p className="chapter-skills-title">
                    Videos
                    <span className="chapter-skills-count">{withVideo} / {questions.length}</span>
                </p>
                {text === null && questions.length > 0 && (
                    <button type="button" className="chapter-skills-btn primary" onClick={() => { setText(''); setSaved(0); setError(null) }}>Add video links</button>
                )}
            </div>

            {text === null && (
                <p className="chapter-skills-note" role="status">
                    {saved > 0 && `${saved} video link${saved === 1 ? '' : 's'} saved. `}
                    {withVideo === 0 && 'No question here has a video yet. A question with one has a Watch button on the website.'}
                    {withVideo > 0 && missing.length > 0 && `No video yet: question${missing.length === 1 ? '' : 's'} ${missing.join(', ')}.`}
                    {withVideo > 0 && missing.length === 0 && 'Every question has its video.'}
                </p>
            )}

            {text !== null && (
                <div className="chapter-skills-edit">
                    <label className="chapter-skills-note" htmlFor="chapter-videos-text">
                        One line for each question: its number on this page, a space, then the video's link. Questions you leave out stay as they are.
                    </label>
                    <textarea
                        id="chapter-videos-text"
                        rows={8}
                        spellCheck={false}
                        value={text}
                        onChange={e => { setText(e.target.value); setError(null) }}
                        placeholder={'1 https://drive.google.com/file/d/…\n2 https://drive.google.com/file/d/…'}
                    />
                    {errors.length > 0 && <ul className="chapter-videos-errors">{errors.map((e, i) => <li key={i}>{e}</li>)}</ul>}
                    {notes.map(n => <p key={n} className="chapter-skills-note">{n}</p>)}
                    {replaced.length > 0 && <p className="chapter-skills-note">Replaces the video of question{replaced.length === 1 ? '' : 's'} {replaced.join(', ')}.</p>}
                    {error && <p className="text-error">{error}</p>}
                    <div className="chapter-skills-actions">
                        <button type="button" className="chapter-skills-btn primary" onClick={save} disabled={busy || errors.length > 0 || videos.length === 0}>
                            {busy ? <span className="button-loader"></span> : `Save ${videos.length} link${videos.length === 1 ? '' : 's'}`}
                        </button>
                        <button type="button" className="chapter-skills-btn" onClick={() => setText(null)} disabled={busy}>Cancel</button>
                    </div>
                </div>
            )}
        </div>
    )
}

export default ChapterVideos
