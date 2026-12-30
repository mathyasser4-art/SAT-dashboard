import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { install } from './apiBase'
import { signedIn } from './session'

const KEY = 'O_authDB'
let answer
// closed: the server wants a login (DISABLE_ADMIN_AUTH removed on Railway). ended: a login it no longer takes
let closed
let ended
let server
const calls = (what) => server.mock.calls.filter(([url]) => String(url).includes(what))
beforeEach(() => {
    localStorage.clear()
    answer = { message: 'success', userToken: 'abc' }
    closed = false
    ended = ''
    server = jest.fn((url, init) => {
        const login = new Headers((init && init.headers) || {}).get('authrization')
        const signingIn = String(url).includes('/admin/login')
        const refused = !signingIn && (login ? login === `pracYas09${ended}` : closed)
        const body = refused ? { message: 'refused' } : signingIn ? answer : { message: 'success', reports: [], pending: 0, online: 0 }
        return Promise.resolve({ ok: !refused, status: refused ? 401 : 200, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) })
    })
    window.fetch = server
    install(window)
})
afterEach(() => { delete window.fetch })

const open = (path = '/feedback') => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const signInPage = () => screen.findByRole('heading', { name: 'Sign in to the dashboard' })
const signIn = (email, password) => {
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('the dashboard opens with no username or password, and has nothing to sign out of', async () => {
    open()
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    await waitFor(() => expect(calls('/feedback/admin').length).toBeGreaterThan(0))
    expect(screen.queryByRole('heading', { name: 'Sign in to the dashboard' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
})

test('a login the server has ended does not close it: the page loads without one', async () => {
    signedIn('old')
    ended = 'old'
    open()
    await waitFor(() => expect(localStorage.getItem(KEY)).toBeNull())
    expect(screen.getByRole('navigation')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull())
    expect(screen.queryByRole('heading', { name: 'Sign in to the dashboard' })).toBeNull()
})

// From here on the server wants a login
test('when the server asks for a login the sign-in page shows; signing in opens the page, and Sign out closes it', async () => {
    closed = true
    open()
    await signInPage()
    expect(screen.queryByRole('navigation')).toBeNull()
    signIn(' admin@test.local ', 'secret')
    expect(await screen.findByRole('navigation')).toBeInTheDocument()
    expect(JSON.parse(calls('/admin/login')[0][1].body)).toEqual({ email: 'admin@test.local', password: 'secret' })
    expect(localStorage.getItem(KEY)).toBe('abc')

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    await signInPage()
    expect(calls('/sessions/logout')).toHaveLength(1)
    expect(localStorage.getItem(KEY)).toBeNull()
})

test('a refused login says why and keeps the dashboard closed', async () => {
    closed = true
    answer = { message: 'wrong password' }
    open()
    await signInPage()
    signIn('admin@test.local', 'nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('The password is not right.')
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
})

test('a login the server has ended goes back to the sign-in page, and says so', async () => {
    closed = true
    ended = 'abc'
    signedIn('abc')
    open()
    expect(await screen.findByText('Please sign in again.')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
})
