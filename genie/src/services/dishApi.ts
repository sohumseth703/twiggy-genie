
export interface Dish {
  id: string
  restaurant_id: string
  name: string
  veg_type: 'veg' | 'nonveg' | 'egg'
  jain_friendly: boolean
  spice_level: number
  allergens: string[]
  price: number
  prep_minutes: number
  rating: number
}

export interface DishSearchFilters {
  city?: string
  diet?: 'veg' | 'jain' | 'eggetarian' | 'nonveg'
  maxPrice?: number
  minSpice?: number
  maxSpice?: number
  excludeAllergens?: string[]
}

interface DishSearchResponse {
  success: boolean
  count: number
  filters: {
    city: string | null
    diet: string | null
    maxPrice: number | string | null
    minSpice: number | string | null
    maxSpice: number | string | null
    excludeAllergens: string[]
  }
  data: Dish[]
}

export async function searchDishes(
  filters: DishSearchFilters
): Promise<Dish[]> {
  const params = new URLSearchParams()

  if (filters.city) params.set('city', filters.city)
  if (filters.diet) params.set('diet', filters.diet)

  if (filters.maxPrice !== undefined) {
    params.set('maxPrice', String(filters.maxPrice))
  }

  if (filters.minSpice !== undefined) {
    params.set('minSpice', String(filters.minSpice))
  }

  if (filters.maxSpice !== undefined) {
    params.set('maxSpice', String(filters.maxSpice))
  }

  if (filters.excludeAllergens?.length) {
    params.set('excludeAllergens', filters.excludeAllergens.join(','))
  }

  const response = await fetch(
    `/api/dishes/search?${params.toString()}`
  )

  if (!response.ok) {
    throw new Error(`Dish search failed: ${response.status}`)
  }

  const result: DishSearchResponse = await response.json()

  if (!result.success || !Array.isArray(result.data)) {
    throw new Error('Invalid dish search response from server')
  }

  return result.data
}
