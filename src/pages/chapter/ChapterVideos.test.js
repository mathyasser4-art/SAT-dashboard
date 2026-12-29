import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import ChapterVideos from './ChapterVideos'
import { parseVideoLines, videoKind } from '../../components/VideoLink/videoLinks'

const D = (n) => `https://drive.google.com/file/d/1AbCdEfGhIjKlMnOpQrStUvWx${n}/view?usp=sharing`
const YT = 'https://youtu.be/dQw4w9WgXcQ?t=90'

test('one line per question: its number and link, however they are separated', () => {
    const { videos, errors } = parseVideoLines(`3 ${D('c')}\nQ1: ${D('a')}\n\n  Question 2 - ${YT}  \n4\t${D('d')}\r\n5, ${D('e')}`, 22)
    expect(errors).toEqual([])
    expect(videos.map(v => [v.number, v.kind])).toEqual([[1, 'Google Drive'], [2, 'YouTube'], [3, 'Google Drive'], [4, 'Google Drive'], [5, 'Google Drive']])
    expect(videos[3].url).toBe(D('d'))
})

test('a wrong line says what is wrong, and which question', () => {
    const { videos, errors } = parseVideoLines([D('a'), `23 ${D('a')}`, `0 ${D('a')}`, `1 ${D('a')}`, `1 ${D('b')}`, '2 https://drive.google.com/drive/folders/1AbCdEfGhIjKlMnOpQrStUvWxYz', '3 https://example.com', '1 4 https://x.com/a.mp4'].join('\n'), 22)
    expect(videos.map(v => v.number)).toEqual([1])
    expect(errors).toHaveLength(7)
    expect(errors[1]).toMatch(/^Question 23: this page has questions 1 to 22/)
    expect(errors[3]).toBe('Question 1 is in the list twice.')
    expect(errors[4]).toMatch(/opens a folder/)
})

test('the same video for two questions is only pointed out', () => {
    const { errors, notes } = parseVideoLines(`1 ${D('a')}\n2 ${D('a')}`, 22)
    expect(errors).toEqual([])
    expect(notes).toEqual(['Questions 1, 2 have the same video.'])
    expect(videoKind('https://files.example.com/q1.mp4')).toBe('Video file')
})

describe('the page', () => {
    const questions = [{ _id: 'a', videoUrl: D('a') }, { _id: 'b' }, { _id: 'c' }]
    const paste = (text) => {
        fireEvent.click(screen.getByText('Add video links'))
        fireEvent.change(screen.getByRole('textbox'), { target: { value: text } })
    }
    afterEach(() => { delete global.fetch })

    test('says which questions have no video yet', () => {
        render(<ChapterVideos chapterID="x" questions={questions} onVideos={() => {}} />)
        expect(screen.getByText('1 / 3')).toBeInTheDocument()
        expect(screen.getByText(/No video yet: questions 2, 3\./)).toBeInTheDocument()
    })

    test('saves each link to the question with that number', async () => {
        const videos = [{ question: 'a', videoUrl: YT }, { question: 'c', videoUrl: D('c') }]
        global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({ message: 'success', videos }) }))
        const onVideos = jest.fn()
        render(<ChapterVideos chapterID="x" questions={questions} onVideos={onVideos} />)
        paste(`3 ${D('c')}\n1 ${YT}`)
        expect(screen.getByText('Replaces the video of question 1.')).toBeInTheDocument()
        fireEvent.click(screen.getByText('Save 2 links'))
        await waitFor(() => expect(onVideos).toHaveBeenCalledWith(videos))
        const [url, sent] = global.fetch.mock.calls[0]
        expect(url).toBe('/api/chapter/videos/x')
        expect(JSON.parse(sent.body)).toEqual({ videos })
        expect(screen.getByRole('status')).toHaveTextContent('2 video links saved.')
    })

    test('nothing is saved while a line is wrong, and the server\'s refusal shows', async () => {
        global.fetch = jest.fn(() => Promise.resolve({ json: () => Promise.resolve({ message: 'Reload the page and try again.' }) }))
        render(<ChapterVideos chapterID="x" questions={questions} onVideos={() => {}} />)
        paste(`9 ${D('c')}\n2 ${YT}`)
        expect(screen.getByText('Save 1 link')).toBeDisabled()
        fireEvent.change(screen.getByRole('textbox'), { target: { value: `2 ${YT}` } })
        fireEvent.click(screen.getByText('Save 1 link'))
        expect(await screen.findByText('Reload the page and try again.')).toBeInTheDocument()
        expect(screen.getByRole('textbox')).toHaveValue(`2 ${YT}`)
    })
})
