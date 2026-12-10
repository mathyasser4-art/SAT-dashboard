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
    // These always need the platform admin's own sign-in (the page then shows its sign-in box)
    if (response.status === 401 || response.status === 403 || response.status === 404 && data && /user is not found/.test(data.message || '')) {
        const err = new Error(response.status === 403 && data && data.message ? data.message : 'Sign in with the platform admin account.')
        err.needsSignIn = true
        throw err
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

// Signs the dashboard in with the platform admin account (role Admin); keeps the token like the old login page
export const adminSignIn = async (email, password) => {
    const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email || '').trim(), password }),
    })
    const data = await response.json().catch(() => null)
    if (!data || data.message !== 'success' || !data.userToken) throw new Error((data && data.message) || `Sign-in failed (${response.status})`)
    localStorage.setItem('O_authDB', data.userToken)
}
