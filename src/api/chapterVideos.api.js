// The explanation videos of a lesson's questions, many at once (the backend's updateChapterVideos). videos:
// [{ question: question id, videoUrl }]. Resolves to every video of the lesson, or rejects with the server's message
// (nothing is saved then).
export const saveChapterVideos = (chapterID, videos) => fetch(`/api/chapter/videos/${chapterID}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ videos }),
})
    .then(response => response.json().catch(() => ({})))
    .then(json => {
        if (json.message !== 'success') throw new Error(json.message || 'The video links could not be saved.')
        return json.videos || []
    })
