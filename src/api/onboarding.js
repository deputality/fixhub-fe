import { api } from './client'

// шаги старта мастера: { percent, isVerified, completed, steps: [{ key, done }] }
// key: email, profile, service, documents, verified
export const getOnboarding = () => api('/api/performer/onboarding')
