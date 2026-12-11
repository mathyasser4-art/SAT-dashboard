import { render, screen, fireEvent } from '@testing-library/react'
import ChapterSkills from './ChapterSkills'

const questions = [{ _id: 'a' }, { _id: 'b' }, { _id: 'c' }, { _id: 'd' }, { _id: 'e' }]
const skills = [{ title: 'Slope', questions: ['a', 'b'] }, { title: 'Intercepts', questions: ['c'] }]

test('with sorting by AI off, no AI button shows and the skills are edited by hand', () => {
    render(<ChapterSkills chapterID="x" skills={skills} questions={questions} onSkills={() => {}} lastError="old error" />)
    expect(screen.queryByText(/with AI/)).toBeNull()
    expect(screen.queryByText(/old error/)).toBeNull()
    expect(screen.getByText('Edit skills')).toBeInTheDocument()
    expect(screen.getByText(/2 questions are under no skill yet: choose a skill on their row/)).toBeInTheDocument()
})

test('with sorting by AI off, a lesson with no skills gets them by hand', () => {
    render(<ChapterSkills chapterID="x" skills={[]} questions={questions} onSkills={() => {}} />)
    expect(screen.queryByText(/with AI/)).toBeNull()
    fireEvent.click(screen.getByText('Add skills'))
    expect(screen.getByLabelText('Skill 1 name')).toBeInTheDocument()
    expect(screen.getByLabelText('Skill 2 name')).toBeInTheDocument()
    expect(screen.getByText('Save skills')).toBeInTheDocument()
})

test('with sorting by AI on, its buttons show as before', () => {
    render(<ChapterSkills chapterID="x" skills={skills} questions={questions} onSkills={() => {}} aiOn />)
    expect(screen.getByText('Sort 2 new questions with AI')).toBeInTheDocument()
    expect(screen.getByText('Divide again with AI')).toBeInTheDocument()
})
