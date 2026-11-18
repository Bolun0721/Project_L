import request from './request'

export const getOverview = () => request.get('/stats/overview')
export const getPublicStats = () => request.get('/stats/public')
export const resetDemoData = () => request.post('/admin/reset')
