// The dashboard opens without a login (the owner's choice, 2026-12-30): the backend allows it with DISABLE_ADMIN_AUTH=true.
// When the backend asks for a login (that setting removed on Railway), the sign-in page shows by itself.
// An admin's login, when there is one, is kept in this browser until they sign out or the backend ends it.
const KEY = 'O_authDB'
const CHANGED = 'dashboard-session'
let message = ''
let asked = false

export const getToken = () => {
    try {
        return localStorage.getItem(KEY) || ''
    } catch (e) {
        return ''
    }
}

const tell = () => window.dispatchEvent(new Event(CHANGED))

export const signedIn = (token) => {
    message = ''
    localStorage.setItem(KEY, token)
    tell()
}

// why: shown on the login page
export const signedOut = (why = '') => {
    message = why
    try {
        localStorage.removeItem(KEY)
    } catch (e) {
        // Storage blocked: there was no login kept
    }
    tell()
}
export const signedOutMessage = () => message

// The backend refused a request with no login: from now on it takes one
export const askForLogin = (why = '') => {
    message = why
    asked = true
    tell()
}
export const loginNeeded = () => asked && !getToken()

// The Sign out button: the backend ends the login too, so the token is no use to anyone
export const signOut = async () => {
    await fetch('/api/sessions/logout', { method: 'POST', headers: { 'Content-Type': 'application/json' } }).catch(() => {})
    signedOut()
}

// Calls back when the login changes, in this tab or another
export const onSessionChange = (listener) => {
    window.addEventListener(CHANGED, listener)
    window.addEventListener('storage', listener)
    return () => {
        window.removeEventListener(CHANGED, listener)
        window.removeEventListener('storage', listener)
    }
}
