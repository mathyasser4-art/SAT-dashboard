// Every request to the backend passes here (index.js loads this file first):
//
// 1. It goes to this dashboard's own backend. The API files call '/api/...', which vercel.json forwards to the backend
//    written there (mrshahin.com's server). A Vercel project for another site's dashboard sets REACT_APP_API_URL to that
//    site's backend (e.g. SATAREA's own Railway server); its requests are sent straight to it instead.
// 2. It carries the admin's login (session.js), so no API file has to add it.
// 3. When the backend says the login is no longer good (401), the dashboard goes back to its login page.
import { getToken, signedOut } from './session'

const API_URL = (process.env.REACT_APP_API_URL || '').trim().replace(/\/+$/, '')
const isApi = (url) => typeof url === 'string' && (url === '/api' || url.startsWith('/api/') || url.startsWith('/api?'))

// '/api/report/all' → 'https://<backend>/report/all' when REACT_APP_API_URL is set
export const toBackend = (url) => (API_URL && isApi(url) ? API_URL + url.slice('/api'.length) : url)

// The request with the login on it; one that has its own already is left as it is
const withLogin = (init, token) => {
    const headers = new Headers((init && init.headers) || {})
    if (token && !headers.has('authorization') && !headers.has('authrization')) headers.set('authrization', `pracYas09${token}`)
    return { ...init, headers }
}

export const install = (win) => {
    const fetchFromBrowser = win.fetch.bind(win)
    win.fetch = async (input, init) => {
        // Only our own backend gets the login
        if (!isApi(input) || input.startsWith('/api/admin/login')) return fetchFromBrowser(toBackend(input), init)
        const token = getToken()
        const response = await fetchFromBrowser(toBackend(input), withLogin(init, token))
        // Not when another login was made in the meantime
        if (response.status === 401 && getToken() === token) signedOut('Please sign in again.')
        return response
    }
}

if (typeof window !== 'undefined' && typeof window.fetch === 'function') install(window)
