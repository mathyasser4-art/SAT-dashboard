import React from 'react'
import { videoKind } from './videoLinks'
import './VideoLinkInput.css'

// The link of a question's explanation video: the "Watch" button beside the question on the website. Empty: no button
const VideoLinkInput = ({ value, onChange }) => {
    const link = String(value || '').trim()
    const kind = videoKind(link)
    return (
        <div className="video-link-input">
            <label htmlFor="question-video-link">Video link</label>
            <input
                id="question-video-link"
                type="text"
                inputMode="url"
                autoComplete="off"
                value={value || ''}
                onChange={e => onChange(e.target.value)}
                placeholder="https://drive.google.com/file/d/…"
                aria-describedby="question-video-note"
            />
            <p id="question-video-note" className={link && !kind ? 'is-wrong' : ''}>
                {link && !kind && 'This is not a Google Drive, YouTube or .mp4 video link.'}
                {link && kind && <>{kind} video. <a href={link} target="_blank" rel="noopener noreferrer">Open it to check</a></>}
                {!link && 'Students see a Watch button beside this question, before they answer it too. Leave it empty for no button.'}
            </p>
        </div>
    )
}

export default VideoLinkInput
