
export type DietType = 'veg' | 'jain' | 'eggetarian' | 'nonveg'

export interface User {
  id: string
  name: string
  email: string
  city: string
  address: string
  diet: DietType
  allergens: string[]
  budget: number
}

export interface AuthResponse {
  token: string
  user: User
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  city: string
  address: string
  diet: DietType
  allergens: string[]
  budget: number
}

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

async function handleResponse<T>(response: Response): Promise<T> {
  const result: ApiResponse<T> = await response.json()

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Request failed')
  }

  return result.data
}

export async function registerUser(
  input: RegisterInput
): Promise<AuthResponse> {
  const response = await fetch('/api/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  })

  return handleResponse<AuthResponse>(response)
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthResponse> {
  const response = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  })

  return handleResponse<AuthResponse>(response)
}

export async function getCurrentUser(
  token: string
): Promise<User> {
  const response = await fetch('/api/auth/me', {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  return handleResponse<User>(response)
}
