// The admin's login on this dashboard, kept in this browser until they sign out or the backend ends it
const KEY = 'O_authDB'
const CHANGED = 'dashboard-session'
let message = ''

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
