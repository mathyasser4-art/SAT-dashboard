import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import Chapter from './Chapter'

const TYPE = '65a4963482dbaac16d820fc6'
const units = [{ _id: 'u1', unitName: 'Algebra', chapters: [{ _id: 'c1', chapterName: 'Linear' }, { _id: 'c2', chapterName: 'Slopes' }] }]
let copied, moved
const answers = (url) => {
    if (/getChapterQuestion/.test(url)) return { message: 'success', chapter: { _id: 'c1', chapterName: 'Linear', questions: [{ _id: 'q1', question: 'What is 1 + 1?' }] } }
    if (/getAllSystem/.test(url)) return { message: 'success', allSystem: [{ _id: 's', systemName: 'Basics', subjects: [{ _id: 'sub1', subjectName: 'Algebra' }] }] }
    if (/getUnit/.test(url)) return { message: 'success', allUnit: units }
    if (/copyQuestion/.test(url)) return copied
    if (/moveQuestion/.test(url)) return moved
    return { message: 'success', reports: [] }
}
beforeEach(() => {
    global.fetch = jest.fn((url) => Promise.resolve({ ok: true, json: () => Promise.resolve(answers(String(url))), text: () => Promise.resolve(JSON.stringify(answers(String(url)))) }))
})
afterEach(() => { delete global.fetch })

const openWindow = async (press, lesson = 'Slopes') => {
    render(
        <MemoryRouter initialEntries={[`/chapter/Practice/c1/${TYPE}/u1/sub1`]}>
            <Routes><Route path="/chapter/:questionTypeName/:chapterID/:questionTypeID/:unitID/:subjectID" element={<Chapter />} /></Routes>
        </MemoryRouter>
    )
    fireEvent.click(await screen.findByTitle('Copy or move question'))
    const popup = document.querySelector('.move-question-popup')
    const slopes = await within(popup).findByRole('option', { name: 'Slopes' })
    fireEvent.change(slopes.closest('select'), { target: { value: lesson === 'Slopes' ? 'c2' : 'c1' } })
    fireEvent.click(within(popup).getByText(press))
    return popup
}
const callsTo = (what) => global.fetch.mock.calls.filter(([url]) => what.test(url))

test('Copy asks the server to copy the whole question to the lesson chosen, once', async () => {
    copied = { message: 'success', questionData: { _id: 'q2' } }
    const popup = await openWindow('Copy')
    await waitFor(() => expect(popup).toHaveClass('d-none'))
    expect(callsTo(/copyQuestion|addQuestion/)).toHaveLength(1)
    const [url, sent] = callsTo(/copyQuestion|addQuestion/)[0]
    expect(url).toBe('/api/question/copyQuestion/q1')
    expect(sent.method).toBe('POST')
    expect(JSON.parse(sent.body)).toEqual({ chapter: 'c2' })
})

test("when the server can't copy it, the window stays open and says why", async () => {
    copied = { message: "The question's picture could not be copied, so nothing was copied. Please try again." }
    const popup = await openWindow('Copy')
    expect(await within(popup).findByText(/nothing was copied/)).toBeInTheDocument()
    expect(popup).toHaveClass('d-flex')
    expect(within(popup).getByText('Copy')).toBeInTheDocument()
})

test('Move sends the lesson the question leaves and the one it goes to, and shows this lesson again', async () => {
    moved = { message: 'success' }
    const popup = await openWindow('Move')
    await waitFor(() => expect(callsTo(/getChapterQuestion/)).toHaveLength(2))
    const calls = callsTo(/moveQuestion|updateQuestion/)
    expect(calls).toHaveLength(1)
    expect(calls[0][0]).toBe('/api/question/moveQuestion/q1')
    expect(calls[0][1].method).toBe('PUT')
    expect(JSON.parse(calls[0][1].body)).toEqual({ from: 'c1', to: 'c2' })
    expect(popup).not.toHaveClass('d-flex')
    // The lesson is on the page again, so nothing is left loading after the test
    await screen.findByTitle('Copy or move question')
})

test('Move to the lesson it is in already asks for another one', async () => {
    const popup = await openWindow('Move', 'Linear')
    expect(within(popup).getByText(/already here/)).toBeInTheDocument()
    expect(callsTo(/moveQuestion/)).toHaveLength(0)
})

test('when the question cannot be moved, the window stays open and says why', async () => {
    moved = { message: 'This question is not in this lesson any more. Reload the page and try again.' }
    const popup = await openWindow('Move')
    expect(await within(popup).findByText(/not in this lesson any more/)).toBeInTheDocument()
    expect(popup).toHaveClass('d-flex')
})
