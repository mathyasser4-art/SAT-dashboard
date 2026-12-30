import React, { useState } from 'react'
import logo from '../../satarea_logo.svg'
import login from '../../api/login.api'
import { signedIn, signedOutMessage } from '../../session'
import '../../reusable.css'
import './Login.css'

// Shown in place of every page while the backend asks for a login; signing in opens the page that was asked for
const Login = () => {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')

    const submit = async (e) => {
        e.preventDefault()
        if (loading) return
        if (!email.trim() || !password) {
            setError('Enter your email and password.')
            return
        }
        setError('')
        setLoading(true)
        try {
            signedIn(await login(email.trim(), password))
        } catch (err) {
            setError(err.message)
            setLoading(false)
        }
    }

    return (
        <main className="login">
            <form onSubmit={submit} noValidate>
                <img src={logo} alt="SATAREA Admin" />
                <h1>Sign in to the dashboard</h1>
                {signedOutMessage() && !error && <p className="login-note">{signedOutMessage()}</p>}
                <label htmlFor="login-email">Email</label>
                <input id="login-email" type="email" autoComplete="username" autoCapitalize="none" value={email} onChange={e => setEmail(e.target.value)} />
                <label htmlFor="login-password">Password</label>
                <input id="login-password" type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
                {error && <p className="login-error" role="alert">{error}</p>}
                <button className="button" type="submit" disabled={loading}>{loading ? <span className="button-loader"></span> : 'Sign in'}</button>
                <p className="login-note">Forgot your password? Reset it on the website's login page with this email, then sign in here.</p>
            </form>
        </main>
    )
}

export default Login
