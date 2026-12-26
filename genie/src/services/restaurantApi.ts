
export interface Restaurant {
  id: string
  name: string
  city: string
  cuisine: string
  description: string
  lat: number
  lng: number
  rating: number
  open_hours: string
  is_open: boolean
  price_band: number
}

interface RestaurantResponse {
  success: boolean
  count: number
  data: Restaurant[]
}

export async function getRestaurants(): Promise<Restaurant[]> {
  const response = await fetch('/api/restaurants')

  if (!response.ok) {
    throw new Error(`Failed to load restaurants: ${response.status}`)
  }

  const result: RestaurantResponse = await response.json()

  if (!result.success || !Array.isArray(result.data)) {
    throw new Error('Invalid restaurant response from server')
  }

  return result.data
}
