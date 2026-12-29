import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Chapter from './Chapter'

const TYPE = '65a4963482dbaac16d820fc6'
const units = [{ _id: 'u1', unitName: 'Algebra', chapters: [{ _id: 'c1', chapterName: 'Linear' }, { _id: 'c2', chapterName: 'Slopes' }] }]
let copied
const answers = (url) => {
    if (/getChapterQuestion/.test(url)) return { message: 'success', chapter: { _id: 'c1', chapterName: 'Linear', questions: [{ _id: 'q1', question: 'What is 1 + 1?' }] } }
    if (/getAllSystem/.test(url)) return { message: 'success', allSystem: [{ _id: 's', systemName: 'Basics', subjects: [{ _id: 'sub1', subjectName: 'Algebra' }] }] }
    if (/getUnit/.test(url)) return { message: 'success', allUnit: units }
    if (/copyQuestion/.test(url)) return copied
    return { message: 'success', reports: [] }
}
beforeEach(() => {
    global.fetch = jest.fn((url) => Promise.resolve({ ok: true, json: () => Promise.resolve(answers(String(url))), text: () => Promise.resolve(JSON.stringify(answers(String(url)))) }))
})
afterEach(() => { delete global.fetch })

const openCopy = async () => {
    render(
        <MemoryRouter initialEntries={[`/chapter/Practice/c1/${TYPE}/u1/sub1`]}>
            <Routes><Route path="/chapter/:questionTypeName/:chapterID/:questionTypeID/:unitID/:subjectID" element={<Chapter />} /></Routes>
        </MemoryRouter>
    )
    fireEvent.click(await screen.findByTitle('Copy or move question'))
    const popup = document.querySelector('.move-question-popup')
    const slopes = await within(popup).findByRole('option', { name: 'Slopes' })
    fireEvent.change(slopes.closest('select'), { target: { value: 'c2' } })
    fireEvent.click(within(popup).getByText('Copy'))
    return popup
}
const copyCalls = () => global.fetch.mock.calls.filter(([url]) => /copyQuestion|addQuestion/.test(url))

test('Copy asks the server to copy the whole question to the lesson chosen, once', async () => {
    copied = { message: 'success', questionData: { _id: 'q2' } }
    const popup = await openCopy()
    await waitFor(() => expect(popup).toHaveClass('d-none'))
    expect(copyCalls()).toHaveLength(1)
    const [url, sent] = copyCalls()[0]
    expect(url).toBe('/api/question/copyQuestion/q1')
    expect(sent.method).toBe('POST')
    expect(JSON.parse(sent.body)).toEqual({ chapter: 'c2' })
})

test("when the server can't copy it, the window stays open and says why", async () => {
    copied = { message: "The question's picture could not be copied, so nothing was copied. Please try again." }
    const popup = await openCopy()
    expect(await within(popup).findByText(/nothing was copied/)).toBeInTheDocument()
    expect(popup).toHaveClass('d-flex')
    expect(within(popup).getByText('Copy')).toBeInTheDocument()
})
