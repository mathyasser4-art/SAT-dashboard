// Moves a question from one lesson to the end of another (the backend's services/moveQuestion.js). Rejects with the
// server's message, and nothing is moved then.
export const moveQuestion = (questionID, fromChapterID, toChapterID) => fetch(`/api/question/moveQuestion/${questionID}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: fromChapterID, to: toChapterID }),
})
    .then(response => response.json().catch(() => ({})))
    .then(json => {
        if (json.message !== 'success') throw new Error(json.message || 'Failed to move the question.')
    })
