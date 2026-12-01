// A lesson's skills (the backend's services/lessonSkills.js): every lesson is divided into a few skills, in teaching
// order, each with its questions. Each call resolves to the lesson's skills: [{ title, questions: [question id] }],
// or rejects with the server's message.
const send = (url, method, body) => fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {}),
})
    .then(response => response.json().catch(() => ({})))
    .then(json => {
        if (json.message !== 'success') throw new Error(json.message || 'The skills could not be saved.')
        return json.skills || []
    })

// The AI divides the lesson into skills (redo: writes them again from the start), or sorts its new questions
export const sortSkills = (chapterID, redo = false) => send(`/api/chapter/sortSkills/${chapterID}`, 'POST', { redo })

// The lesson's skills as edited, in order: [{ title, was }], was being a skill's title before (none for a new one)
export const saveSkills = (chapterID, skills) => send(`/api/chapter/skills/${chapterID}`, 'PUT', { skills })

// One question put under another of the lesson's skills
export const moveQuestionToSkill = (chapterID, questionID, skill) => send(`/api/chapter/questionSkill/${chapterID}/${questionID}`, 'PUT', { skill })
