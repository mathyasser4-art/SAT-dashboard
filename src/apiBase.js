// Every request to the backend passes here (index.js loads this file first):
//
// 1. It goes to this dashboard's own backend. The API files call '/api/...', which vercel.json forwards to the backend
//    written there (mrshahin.com's server). A Vercel project for another site's dashboard sets REACT_APP_API_URL to that
//    site's backend (e.g. SATAREA's own Railway server); its requests are sent straight to it instead.
// 2. It carries the admin's login when there is one (session.js), so no API file has to add it.
// 3. When the backend says the login is no longer good (401), it is dropped and the request is sent again without it: the
//    backend may need none. When it refuses that too, the dashboard shows its sign-in page.
import { getToken, signedOut, askForLogin } from './session'

const API_URL = (process.env.REACT_APP_API_URL || '').trim().replace(/\/+$/, '')
const isApi = (url) => typeof url === 'string' && (url === '/api' || url.startsWith('/api/') || url.startsWith('/api?'))

// '/api/report/all' → 'https://<backend>/report/all' when REACT_APP_API_URL is set
export const toBackend = (url) => (API_URL && isApi(url) ? API_URL + url.slice('/api'.length) : url)

// The request with this login on it, in place of any an API file put there, or with none
const withLogin = (init, token) => {
    const headers = new Headers((init && init.headers) || {})
    headers.delete('authorization')
    headers.delete('authrization')
    if (token) headers.set('authrization', `pracYas09${token}`)
    return { ...init, headers }
}

export const install = (win) => {
    const fetchFromBrowser = win.fetch.bind(win)
    win.fetch = async (input, init) => {
        // Only our own backend gets the login
        if (!isApi(input) || input.startsWith('/api/admin/login')) return fetchFromBrowser(toBackend(input), init)
        const token = getToken()
        const send = (login) => fetchFromBrowser(toBackend(input), withLogin(init, login))
        let response = await send(token)
        if (response.status === 401 && token) {
            // Not when another login was made in the meantime
            if (getToken() === token) signedOut()
            response = await send(getToken())
        }
        if (response.status === 401 && !getToken()) askForLogin(token ? 'Please sign in again.' : '')
        return response
    }
}

if (typeof window !== 'undefined' && typeof window.fetch === 'function') install(window)
