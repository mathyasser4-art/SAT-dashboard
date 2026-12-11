import React from 'react'
import './DifficultySelect.css'

// A question's difficulty, set by hand: the website's question page shows a lesson's Easy, Medium, Hard and Very Hard
// tabs (as on IGSchools) once its questions have different difficulties. '' = not set (the question is then only
// under All). Nothing here uses the AI.
export const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Very Hard']

const DifficultySelect = ({ value, onChange }) => (
    <fieldset className="difficulty-select">
        <legend>Difficulty</legend>
        <select value={value || ''} onChange={e => onChange(e.target.value)} aria-label="Difficulty">
            <option value="">Not set</option>
            {DIFFICULTIES.map(level => <option key={level} value={level}>{level}</option>)}
        </select>
        <p className="difficulty-select-note">Students can practise only the Easy, Medium or Hard questions of a lesson once its questions have different difficulties.</p>
    </fieldset>
)

export default DifficultySelect
