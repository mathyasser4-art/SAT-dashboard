// A teacher's assistants: they sign in on the website with their own name and password and work as the
// teacher (Mr. Shahin, for example), each from their own devices. Backend: src/modules/teacherAssistant
const URL = '/api/admin/teacher-assistants'

const request = async (method, url, body) => {
    // The signed-in admin's token, when the dashboard has one
    const token = localStorage.getItem('O_authDB') || ''
    const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(token ? { authrization: `pracYas09${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    })
    const data = await response.json().catch(() => null)
    // These always need the admin's own sign-in
    if (response.status === 401 || response.status === 403) {
        throw new Error('Log out of the dashboard and log in again as the admin to manage teacher assistants.')
    }
    if (!response.ok || !data || data.message !== 'success') {
        throw new Error((data && data.message) || `Request failed (${response.status})`)
    }
    return data
}

export const getTeacherAssistants = () => request('GET', URL)
export const createTeacherAssistant = (assistant) => request('POST', URL, assistant)
export const updateTeacherAssistant = (id, changes) => request('PUT', `${URL}/${id}`, changes)
export const deleteTeacherAssistant = (id) => request('DELETE', `${URL}/${id}`)
