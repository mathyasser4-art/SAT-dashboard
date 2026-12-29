// Resolves to the login's token, or rejects with the reason in words
const login = async (email, password) => {
    const response = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
    }).catch(() => {
        throw new Error('The server did not answer. Check your internet connection and try again.')
    })
    const data = await response.json().catch(() => null)
    if (!data || data.message !== 'success' || !data.userToken) {
        throw new Error((data && WORDS[data.message]) || (data && data.message) || 'The server did not answer. Please try again.')
    }
    return data.userToken
}

// The backend's short messages, for the person signing in
const WORDS = {
    'wrong password': 'The password is not right.',
    'this email is not registered': 'No account has this email.',
    'You do not have access to complete this operation': 'This account is not an admin account.',
    'this account is not verify': 'This account has not been verified yet.',
}

export default login
