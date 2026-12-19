// Dates, counts and plans as the Users and Live pages show them

const DAY_MS = 86400000

export const number = (n) => (Number(n) || 0).toLocaleString('en-US')

export const day = (value) => value
    ? new Date(value).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
    : ''

// "16 Nov 2026, 14:05", and "Today, 14:05" / "Yesterday, 14:05" for the last two days
export const when = (value) => {
    if (!value) return '—'
    const d = new Date(value)
    const time = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    const start = new Date(d); start.setHours(0, 0, 0, 0)
    const today = new Date(); today.setHours(0, 0, 0, 0)
    const daysAgo = Math.round((today - start) / DAY_MS)
    if (daysAgo === 0) return `Today, ${time}`
    if (daysAgo === 1) return `Yesterday, ${time}`
    return `${day(d)}, ${time}`
}

// "45 s", "12 min", "1 h 5 min", "3 days"
export const duration = (ms) => {
    const s = Math.max(0, Math.round(ms / 1000))
    if (s < 60) return `${s} s`
    const m = Math.floor(s / 60)
    if (m < 60) return `${m} min`
    const h = Math.floor(m / 60)
    if (h < 48) return m % 60 ? `${h} h ${m % 60} min` : `${h} h`
    return `${Math.floor(h / 24)} days`
}

export const ago = (value, now = Date.now()) => value ? `${duration(now - new Date(value).getTime())} ago` : '—'

// "in 3 days", "in 5 h", "today"
const inTime = (value) => {
    const ms = new Date(value).getTime() - Date.now()
    if (ms <= 0) return 'ended'
    if (ms < DAY_MS) return `in ${duration(ms)}`
    const days = Math.ceil(ms / DAY_MS)
    return `in ${days} day${days === 1 ? '' : 's'}`
}

const PLAN_NAMES = { monthly: 'Monthly', yearly: 'Yearly' }

// What a plan badge says: { label, detail, tone } (tone picks the badge's colour; the label always says it in words)
export const planBadge = (plan, user = {}) => {
    if (!plan) return { label: '—', detail: '', tone: 'muted' }
    switch (plan.status) {
        case 'premium':
            return {
                label: `Premium${plan.plan ? ` · ${PLAN_NAMES[plan.plan] || plan.plan}` : ''}`,
                detail: plan.expiresAt ? `until ${day(plan.expiresAt)} (${inTime(plan.expiresAt)})` : 'no end date',
                tone: 'premium',
            }
        case 'trial':
            return { label: 'Free trial', detail: plan.trialExpiresAt ? `ends ${inTime(plan.trialExpiresAt)}` : '', tone: 'trial' }
        case 'noTrial': {
            const other = user.trialDenied && user.trialDenied.sameDeviceAs
            return { label: 'No trial', detail: other ? `same device as ${other.userName || other.email}` : 'device already had a trial', tone: 'warn' }
        }
        case 'expired':
            return { label: 'Trial ended', detail: plan.trialExpiresAt ? `on ${day(plan.trialExpiresAt)}` : '', tone: 'muted' }
        default:
            return { label: 'School / staff access', detail: '', tone: 'staff' }
    }
}

// Plans as /payment/info gives them, with each price in the currency chosen
export const priceOf = (plans, usdPrices, planId, currency) => {
    if (currency === 'USD' && usdPrices) return usdPrices[planId]
    const plan = (plans || []).find(p => p.id === planId)
    return plan ? plan.price : ''
}

// How the admin can say a plan was paid (only InstaPay and Vodafone Cash are offered on the website)
export const ADMIN_METHODS = {
    instapay: 'InstaPay',
    vodafone_cash: 'Vodafone Cash',
    cash: 'Cash',
    free: 'Free (no payment)',
}
