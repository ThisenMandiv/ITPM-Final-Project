import axios from 'axios'

const BASE = '/api/sports-items'

export const getSportsItems = (params = {}) => axios.get(BASE, { params })
export const createSportsItem = (data) => axios.post(BASE, data)
export const getSportsItemById = (id) => axios.get(`${BASE}/${id}`)
export const updateSportsItem = (id, data) => axios.put(`${BASE}/${id}`, data)
export const deleteSportsItem = (id) => axios.delete(`${BASE}/${id}`)
