// Copies a question, with its pictures, explanation, difficulty and video, to the end of another lesson (the backend's
// services/copyQuestion.js). Rejects with the server's message, and nothing is copied then.
export const copyQuestion = (questionID, chapterID) => fetch(`/api/question/copyQuestion/${questionID}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chapter: chapterID }),
})
    .then(response => response.json().catch(() => ({})))
    .then(json => {
        if (json.message !== 'success') throw new Error(json.message || 'Failed to copy the question.')
        return json.questionData
    })
