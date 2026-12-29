// The video links the website's player can play (the backend checks them again: src/services/questionVideo.js)
const YOUTUBE = /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)[A-Za-z0-9_-]{11}(?![A-Za-z0-9_-])/
const DRIVE = /drive\.google\.com\/(?:file\/d\/|open\?(?:[^#\s]*&)?id=|uc\?(?:[^#\s]*&)?id=)[A-Za-z0-9_-]{20,}/
const FILE = /^https:\/\/\S+\.(?:mp4|webm)(?:[?#]\S*)?$/i

// 'Google Drive', 'YouTube' or 'Video file'; '' for a link that is not a video
export const videoKind = (url) => {
    const link = String(url || '').trim()
    if (!link || /\s/.test(link)) return ''
    if (DRIVE.test(link)) return 'Google Drive'
    if (YOUTUBE.test(link)) return 'YouTube'
    return FILE.test(link) ? 'Video file' : ''
}

// "14 https://…", also "Q14: https://…", "Question 14 - https://…" and two columns copied from a spreadsheet
const LINE = /^(?:question|q)?\s*#?\s*(\d{1,4})\s*[.,:;)|–—-]*\s*(https?:\/\/\S+)$/i

/**
 * The lines pasted for a lesson of `count` questions, one per question.
 * Returns { videos: [{ number, url, kind }] in the questions' order, errors: [text], notes: [text] }: errors stop the
 * save, notes are only worth a look.
 */
export const parseVideoLines = (text, count) => {
    const videos = new Map()
    const errors = []
    String(text || '').split(/\r?\n/).map(line => line.trim()).filter(Boolean).forEach(line => {
        const shown = line.length > 60 ? `${line.slice(0, 60)}…` : line
        const found = line.match(LINE)
        if (!found) {
            errors.push(`"${shown}": write the question's number, a space, then its link.`)
            return
        }
        const number = Number(found[1])
        const url = found[2]
        const kind = videoKind(url)
        if (number < 1 || number > count) errors.push(`Question ${number}: this page has questions 1 to ${count}.`)
        else if (videos.has(number)) errors.push(`Question ${number} is in the list twice.`)
        else if (/drive\.google\.com\/(?:drive\/|folderview)/.test(url)) errors.push(`Question ${number}: this link opens a folder. Use the link of the video itself.`)
        else if (!kind) errors.push(`Question ${number}: this is not a Google Drive, YouTube or .mp4 video link.`)
        else videos.set(number, { number, url, kind })
    })

    const list = [...videos.values()].sort((a, b) => a.number - b.number)
    const byUrl = new Map()
    list.forEach(v => byUrl.set(v.url, [...(byUrl.get(v.url) || []), v.number]))
    const notes = [...byUrl.values()].filter(numbers => numbers.length > 1).map(numbers => `Questions ${numbers.join(', ')} have the same video.`)
    return { videos: list, errors, notes }
}
