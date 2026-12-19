// The Users and Live pages (backend: src/services/userStats.js, userAdmin.js, presence.js)

// Sends the admin's login token when there is one. A token that has expired is retried without it,
// the way the dashboard's other pages call the backend.
const request = async (method, url, body) => {
    const token = localStorage.getItem('O_authDB') || ''
    const send = (withToken) => fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...(withToken ? { authrization: `pracYas09${token}` } : {}) },
        body: body ? JSON.stringify(body) : undefined,
    })
    let response = await send(!!token)
    if (token && [401, 403, 404].includes(response.status)) response = await send(false)
    const data = await response.json().catch(() => null)
    if (!response.ok || !data || data.message !== 'success') {
        throw new Error((data && data.message) || `Request failed (${response.status})`)
    }
    return data
}

const query = (params) => Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&')

// Learners by plan, every role, sign-ups and visitors per day, active accounts, plans paid this month
export const getUserStats = () => request('GET', '/api/user/admin/stats').then(d => d.stats)
// filters: { page, role, status, q, sort }
export const listUsers = (filters) => request('GET', `/api/user/admin/list?${query(filters)}`)
// A new premium account: { userName, email, phone, password, plan, method, amount, note }
export const createPremiumAccount = (fields) => request('POST', '/api/user/admin/premium', fields)
export const endPlan = (userId) => request('POST', `/api/user/admin/${userId}/cancel-premium`)
export const giveTrial = (userId, days) => request('POST', `/api/user/admin/${userId}/trial`, days ? { days } : {})
// Activates or renews an existing account's plan (the Payments page's "Activate by hand")
export const activatePlan = (fields) => request('POST', '/api/payment/admin/activate', fields)
// The plans and their prices, as the website shows them
export const getPlans = () => request('GET', '/api/payment/info')

// Who is on the website now
export const getLive = (site) => request('GET', `/api/presence/admin/live?${query({ site })}`)
export const getOnlineCount = () => request('GET', '/api/presence/admin/count').then(d => d.online || 0)
