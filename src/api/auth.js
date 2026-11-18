import request from './request'

export const login = (data) => request.post('/auth/login', data)
export const health = () => request.get('/health')
