import request from './request'

export const getBorrows = (params) => request.get('/borrows', { params })
export const borrowBook = (data) => request.post('/borrows', data)
export const returnBook = (id) => request.put(`/borrows/${id}/return`)
export const renewBook = (id) => request.put(`/borrows/${id}/renew`)
