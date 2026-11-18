import request from './request'

export const getReaders = (params) => request.get('/readers', { params })
export const addReader = (data) => request.post('/readers', data)
export const updateReader = (id, data) => request.put(`/readers/${id}`, data)
