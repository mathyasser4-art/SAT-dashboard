// The site's assistants: they sign in on the website and answer the students' "Ask" questions
// (when none answers within 2 minutes, the AI does). Backend: src/modules/ask/assistants.controller.js
const URL = '/api/admin/assistants'

const request = async (method, url, body) => {
    // The signed-in admin's token, when the dashboard has one
    const token = localStorage.getItem('O_authDB') || ''
    const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { authrization: `pracYas09${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json().catch(() => null)
    if (!response.ok || !data || data.message !== 'success') {
        throw new Error((data && data.message) || `Request failed (${response.status})`)
    }
    return data
}

export const getAssistants = () => request('GET', URL)
export const createAssistant = (assistant) => request('POST', URL, assistant)
export const updateAssistant = (id, changes) => request('PUT', `${URL}/${id}`, changes)
export const deleteAssistant = (id) => request('DELETE', `${URL}/${id}`)
