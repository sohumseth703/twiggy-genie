export interface OrderPreview {
  confirmationId: string
  restaurant: string
  items: {
    dishId: string
    restaurantId: string
    name: string
    quantity: number
    unitPrice: number
    totalPrice: number
  }[]
  subtotal: number
  deliveryFee: number
  total: number
  deliveryAddress: string
  message: string
}

export interface Order {
  id: string
  userId: string
  restaurantId: string
  items: OrderPreview['items']
  subtotal: number
  deliveryFee: number
  total: number
  deliveryAddress: string
  status:
    | 'PLACED'
    | 'ACCEPTED'
    | 'PREPARING'
    | 'OUT_FOR_DELIVERY'
    | 'DELIVERED'
    | 'CANCELLED'
  confirmationId: string
  createdAt: string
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
    throw new Error(result.message || 'Order request failed')
  }

  return result.data
}

function authHeaders(token: string): HeadersInit {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  }
}

export async function previewOrder(token: string): Promise<OrderPreview> {
  const response = await fetch('/api/orders/preview', {
    method: 'POST',
    headers: authHeaders(token),
  })
  return handleResponse<OrderPreview>(response)
}

export async function placeOrder(token: string, confirmationId: string): Promise<Order> {
  const response = await fetch('/api/orders/place', {
    method: 'POST',
    headers: authHeaders(token),
    body: JSON.stringify({ confirmationId }),
  })
  return handleResponse<Order>(response)
}

export async function getOrders(token: string): Promise<Order[]> {
  const response = await fetch('/api/orders', {
    method: 'GET',
    headers: authHeaders(token),
  })
  return handleResponse<Order[]>(response)
}

export async function cancelOrder(token: string, orderId: string): Promise<Order> {
  const response = await fetch(`/api/orders/${encodeURIComponent(orderId)}/cancel`, {
    method: 'POST',
    headers: authHeaders(token),
  })
  return handleResponse<Order>(response)
}
