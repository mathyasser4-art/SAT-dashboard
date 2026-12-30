const load = (apiUrl) => {
    jest.resetModules()
    if (apiUrl === undefined) delete process.env.REACT_APP_API_URL
    else process.env.REACT_APP_API_URL = apiUrl
    return require('./apiBase').toBackend
}

afterEach(() => { delete process.env.REACT_APP_API_URL })

test('without REACT_APP_API_URL, /api paths are left for the vercel.json rewrite', () => {
    const toBackend = load(undefined)
    expect(toBackend('/api/report/all')).toBe('/api/report/all')
})

test('with REACT_APP_API_URL, /api paths go straight to that backend', () => {
    const toBackend = load('https://satarea-backend.up.railway.app/')
    expect(toBackend('/api/report/all')).toBe('https://satarea-backend.up.railway.app/report/all')
    expect(toBackend('/api/feedback/admin?view=new')).toBe('https://satarea-backend.up.railway.app/feedback/admin?view=new')
    expect(toBackend('/apiary')).toBe('/apiary')
    expect(toBackend('https://res.cloudinary.com/x.png')).toBe('https://res.cloudinary.com/x.png')
})

describe('the login', () => {
    const KEY = 'O_authDB'
    const setUp = (status = 200) => {
        jest.resetModules()
        process.env.REACT_APP_API_URL = 'https://satarea-backend.up.railway.app'
        const { install } = require('./apiBase')
        const sent = []
        const win = { fetch: (url, init) => { sent.push({ url, headers: new Headers((init && init.headers) || {}), init }); return Promise.resolve({ status }) } }
        install(win)
        return { win, sent }
    }
    afterEach(() => localStorage.clear())

    test('goes with every request to the backend, on top of what the request has', async () => {
        localStorage.setItem(KEY, 'abc')
        const { win, sent } = setUp()
        await win.fetch('/api/chapter/videos/x', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: '{}' })
        await win.fetch('/api/question/addQuestion', { method: 'POST', body: new FormData() })
        expect(sent[0].url).toBe('https://satarea-backend.up.railway.app/chapter/videos/x')
        expect(sent[0].headers.get('authrization')).toBe('pracYas09abc')
        expect(sent[0].headers.get('content-type')).toBe('application/json')
        expect(sent[0].init).toMatchObject({ method: 'PUT', body: '{}' })
        // A form with a picture keeps the type the browser gives it
        expect(sent[1].headers.get('authrization')).toBe('pracYas09abc')
        expect(sent[1].headers.has('content-type')).toBe(false)
    })

    test('never goes to another site, or with the sign-in itself', async () => {
        localStorage.setItem(KEY, 'abc')
        const { win, sent } = setUp()
        await win.fetch('https://res.cloudinary.com/x.png')
        await win.fetch('/api/admin/login', { method: 'POST' })
        sent.forEach(r => expect(r.headers.has('authrization')).toBe(false))
    })

    test('is dropped when the backend says it is no longer good, not for any other error', async () => {
        localStorage.setItem(KEY, 'abc')
        const refused = setUp(403)
        await refused.win.fetch('/api/report/all')
        expect(localStorage.getItem(KEY)).toBe('abc')
        const ended = setUp(401)
        await ended.win.fetch('/api/report/all')
        expect(localStorage.getItem(KEY)).toBeNull()
    })

    test('with an ended login the request goes again without it, also when the API file had put it there', async () => {
        localStorage.setItem(KEY, 'abc')
        jest.resetModules()
        const { install } = require('./apiBase')
        const sent = []
        const win = { fetch: (url, init) => {
            const headers = new Headers(init.headers)
            sent.push({ headers, body: init.body })
            return Promise.resolve({ status: headers.has('authrization') || headers.has('authorization') ? 401 : 200 })
        } }
        install(win)
        const response = await win.fetch('/api/report/all', { method: 'PUT', headers: { authrization: 'pracYas09abc', Authorization: 'Bearer abc' }, body: '{"a":1}' })
        expect(response.status).toBe(200)
        expect(sent).toHaveLength(2)
        expect(sent[1].body).toBe('{"a":1}')
        expect(require('./session').loginNeeded()).toBe(false)
    })

    test('a late answer to an old login does not drop the new one', async () => {
        localStorage.setItem(KEY, 'old')
        jest.resetModules()
        const { install } = require('./apiBase')
        const win = { fetch: () => { localStorage.setItem(KEY, 'new'); return Promise.resolve({ status: 401 }) } }
        install(win)
        await win.fetch('/api/report/all')
        expect(localStorage.getItem(KEY)).toBe('new')
    })
})
