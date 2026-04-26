import client from './client'
import type { User } from '../types'

export async function register(email: string, password: string, confirm_password: string): Promise<User> {
  const res = await client.post<User>('/api/auth/register', { email, password, confirm_password })
  return res.data
}

export async function login(email: string, password: string): Promise<User> {
  const res = await client.post<User>('/api/auth/login', { email, password })
  return res.data
}

export async function logout(): Promise<void> {
  await client.post('/api/auth/logout')
}

