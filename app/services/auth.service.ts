import type { TLoginSuccess } from '~/types/IUser'
import { apiFetch } from './http'

export type TCredentials = {
  email: string
  password: string
}

export type TRegisterPayload = TCredentials & {
  name: string
}

export function loginService(credentials: TCredentials) {
  return apiFetch<TLoginSuccess>('/auth/login', {
    method: 'POST',
    body: credentials,
  })
}

export function registerService(payload: TRegisterPayload) {
  return apiFetch<TLoginSuccess>('/auth/register', {
    method: 'POST',
    body: payload,
  })
}
