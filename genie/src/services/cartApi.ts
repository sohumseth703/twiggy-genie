
export interface CartItem {
  dishId: string
  restaurantId: string
  name: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export interface Cart {
  id: string
  userId: string
  items: CartItem[]
  subtotal: number
  updatedAt: string
}

interface ApiResponse<T> {
  success: boolean
  data: T
  message?: string
}

async function handleResponse<T>(response: Response): Promise<T> {
  const result: ApiResponse<T> = await response.json()

  if (!response.ok || !result.success) {
    throw new Error(result.message || 'Cart request failed')
  }

  return result.data
}

function authHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export async function getCart(token: string): Promise<Cart> {
  const response = await fetch('/api/cart', {
    method: 'GET',
    headers: authHeaders(token),
  })

  return handleResponse<Cart>(response)
}

export async function addToCart(
  token: string,
  dishId: string,
  quantity: number = 1
): Promise<Cart> {
  const response = await fetch('/api/cart/items', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ dishId, quantity }),
  })

  return handleResponse<Cart>(response)
}

export async function updateCartItem(
  token: string,
  dishId: string,
  quantity: number
): Promise<Cart> {
  const response = await fetch(
    `/api/cart/items/${encodeURIComponent(dishId)}`,
    {
      method: 'PATCH',
      headers: authHeaders(token),
      body: JSON.stringify({ quantity }),
    }
  )

  return handleResponse<Cart>(response)
}

export async function clearCart(token: string): Promise<Cart> {
  const response = await fetch('/api/cart', {
    method: 'DELETE',
    headers: authHeaders(token),
  })

  return handleResponse<Cart>(response)
}
