import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import App from './App'
import { signedOut } from './session'

const KEY = 'O_authDB'
let answer
const calls = (what) => global.fetch.mock.calls.filter(([url]) => String(url).includes(what))
beforeEach(() => {
    localStorage.clear()
    answer = { message: 'success', userToken: 'abc' }
    global.fetch = jest.fn((url) => {
        const body = String(url).includes('/admin/login') ? answer : { message: 'success', reports: [], pending: 0, online: 0 }
        return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(body), text: () => Promise.resolve(JSON.stringify(body)) })
    })
})
afterEach(() => { delete global.fetch })

const open = (path = '/feedback') => render(<MemoryRouter initialEntries={[path]}><App /></MemoryRouter>)
const signIn = (email, password) => {
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: email } })
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } })
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('without a login only the sign-in page shows, and nothing is asked of the server', () => {
    open()
    expect(screen.getByRole('heading', { name: 'Sign in to the dashboard' })).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(global.fetch).not.toHaveBeenCalled()
})

test('signing in opens the page that was asked for, and Sign out closes it again', async () => {
    open()
    signIn(' admin@test.local ', 'secret')
    expect(await screen.findByRole('navigation')).toBeInTheDocument()
    expect(JSON.parse(calls('/admin/login')[0][1].body)).toEqual({ email: 'admin@test.local', password: 'secret' })
    expect(localStorage.getItem(KEY)).toBe('abc')
    await waitFor(() => expect(calls('/feedback/admin').length).toBeGreaterThan(0))

    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }))
    expect(await screen.findByRole('heading', { name: 'Sign in to the dashboard' })).toBeInTheDocument()
    expect(calls('/sessions/logout')).toHaveLength(1)
    expect(localStorage.getItem(KEY)).toBeNull()
})

test('a refused login says why and keeps the dashboard closed', async () => {
    answer = { message: 'wrong password' }
    open()
    signIn('admin@test.local', 'nope')
    expect(await screen.findByRole('alert')).toHaveTextContent('The password is not right.')
    expect(screen.queryByRole('navigation')).toBeNull()
    expect(screen.getByRole('button', { name: 'Sign in' })).toBeEnabled()
})

test('a login the server has ended goes back to the sign-in page, and says so', async () => {
    localStorage.setItem(KEY, 'abc')
    open()
    expect(await screen.findByRole('navigation')).toBeInTheDocument()
    await waitFor(() => signedOut('Please sign in again.'))
    expect(await screen.findByText('Please sign in again.')).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).toBeNull()
})
