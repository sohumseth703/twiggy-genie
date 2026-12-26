
import { useEffect, useState } from 'react'
import {
  getRestaurants,
  type Restaurant,
} from './services/restaurantApi'
import {
  searchDishes,
  type Dish,
} from './services/dishApi'
import {
  loginUser,
  registerUser,
  type User,
  type DietType,
} from './services/authApi'
import {
  getCart,
  addToCart,
  updateCartItem,
  clearCart,
  type Cart,
} from './services/cartApi'
import {
  previewOrder as requestOrderPreview,
  placeOrder as submitOrder,
  getOrders,
  cancelOrder,
  type OrderPreview,
  type Order,
} from './services/orderApi'
import './App.css'

type Message = {
  id: number
  role: 'assistant' | 'user'
  text: string
}

type Recommendation = {
  dish: Dish
  restaurant: Restaurant | undefined
}

const cities = [
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Chennai',
  'Pune',
]

function App() {
  const [input, setInput] = useState('')
  const [city, setCity] = useState('Delhi')

  const [messages, setMessages] = useState<Message[]>([
    {
      id: 1,
      role: 'assistant',
      text: "Namaste! I'm Genie, your personal food-ordering assistant. Tell me what you're craving, and I'll help you find the perfect meal.",
    },
  ])

  const [restaurants, setRestaurants] = useState<Restaurant[]>([])
  const [recommendations, setRecommendations] = useState<Recommendation[]>([])
  const [loadingRestaurants, setLoadingRestaurants] = useState(true)
  const [searching, setSearching] = useState(false)
  const [restaurantError, setRestaurantError] = useState('')
  const [searchError, setSearchError] = useState('')

  // Authentication state
  const [user, setUser] = useState<User | null>(() => {
    try {
      const saved = sessionStorage.getItem('twiggy_user')
      return saved ? JSON.parse(saved) as User : null
    } catch {
      return null
    }
  })

  const [token, setToken] = useState<string | null>(
    () => sessionStorage.getItem('twiggy_token')
  )

  const [showAuth, setShowAuth] = useState(false)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register')
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    city: 'Delhi',
    address: '',
    diet: 'veg' as DietType,
    allergens: '',
    budget: '500',
  })

  // Cart state
  const [cart, setCart] = useState<Cart | null>(null)
  const [cartLoading, setCartLoading] = useState(false)
  const [cartError, setCartError] = useState('')

  // Checkout and order state
  const [orderPreview, setOrderPreview] = useState<OrderPreview | null>(null)
  const [showOrderPreview, setShowOrderPreview] = useState(false)
  const [orderLoading, setOrderLoading] = useState(false)
  const [orderError, setOrderError] = useState('')
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null)
  const [recentOrders, setRecentOrders] = useState<Order[]>([])
  const [showRecentOrders, setShowRecentOrders] = useState(false)
  const [ordersLoading, setOrdersLoading] = useState(false)
  const [ordersError, setOrdersError] = useState('')
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null)
  const [cancelOrderError, setCancelOrderError] = useState('')

  useEffect(() => {
    async function loadRestaurants() {
      try {
        setLoadingRestaurants(true)
        setRestaurantError('')

        const data = await getRestaurants()
        setRestaurants(data)
      } catch (error) {
        setRestaurantError(
          error instanceof Error
            ? error.message
            : 'Could not load restaurants'
        )
      } finally {
        setLoadingRestaurants(false)
      }
    }

    loadRestaurants()
  }, [])

  // Refresh order history while the Recent orders panel is open.
  useEffect(() => {
    if (!token || !showRecentOrders) return

    let isActive = true

    async function loadRecentOrders(showSpinner: boolean) {
      try {
        if (showSpinner) setOrdersLoading(true)
        setOrdersError('')
        const data = await getOrders(token!)
        if (isActive) setRecentOrders(data)
      } catch (error) {
        if (isActive) {
          setOrdersError(
            error instanceof Error ? error.message : 'Could not load your orders.'
          )
        }
      } finally {
        if (isActive && showSpinner) setOrdersLoading(false)
      }
    }

    void loadRecentOrders(true)
    const intervalId = window.setInterval(() => {
      void loadRecentOrders(false)
    }, 10000)

    return () => {
      isActive = false
      window.clearInterval(intervalId)
    }
  }, [token, showRecentOrders])

  // Load the authenticated user's cart
  useEffect(() => {
    if (!token) {
      setCart(null)
      return
    }

    async function loadCart() {
      try {
        setCartLoading(true)
        setCartError('')
        const data = await getCart(token!)
        setCart(data)
      } catch (error) {
        setCartError(
          error instanceof Error ? error.message : 'Could not load cart'
        )
      } finally {
        setCartLoading(false)
      }
    }

    loadCart()
  }, [token])

  const suggestions = [
    'Spicy vegetarian food under ₹300',
    'Find Jain-friendly restaurants',
    'South Indian food without peanuts',
    'Something delicious under ₹500',
  ]

  function addAssistantMessage(text: string) {
    setMessages((previous) => [
      ...previous,
      {
        id: Date.now() + 1,
        role: 'assistant',
        text,
      },
    ])
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim()

    if (!trimmed || searching) return

    setMessages((previous) => [
      ...previous,
      {
        id: Date.now(),
        role: 'user',
        text: trimmed,
      },
    ])

    setInput('')
    setSearching(true)
    setSearchError('')
    setRecommendations([])

    try {
      const lower = trimmed.toLowerCase()

      let diet: DietType | undefined

      if (lower.includes('jain')) {
        diet = 'jain'
      } else if (
        lower.includes('non-veg') ||
        lower.includes('nonveg') ||
        lower.includes('chicken') ||
        lower.includes('mutton')
      ) {
        diet = 'nonveg'
      } else if (
        lower.includes('egg') ||
        lower.includes('eggetarian')
      ) {
        diet = 'eggetarian'
      } else if (
        lower.includes('veg') ||
        lower.includes('vegetarian')
      ) {
        diet = 'veg'
      }

      const budgetMatch = lower.match(
        /(?:under|below|within|max|maximum|budget of)\s*₹?\s*(\d+)/
      )

      const maxPrice = budgetMatch
        ? Number(budgetMatch[1])
        : undefined

      const allergenNames = [
        'peanut',
        'peanuts',
        'milk',
        'dairy',
        'gluten',
        'soy',
        'soya',
        'tree_nut',
        'shellfish',
        'egg',
      ]

      const excludeAllergens = allergenNames.filter((allergen) =>
        lower.includes(allergen.replace('_', ' '))
      )

      const asksForSpicy =
        lower.includes('spicy') &&
        !lower.includes('not spicy') &&
        !lower.includes('less spicy')

      const asksForMild =
        lower.includes('mild') ||
        lower.includes('not spicy') ||
        lower.includes('less spicy')

      const results = await searchDishes({
        city,
        diet,
        maxPrice,
        minSpice: asksForSpicy ? 4 : undefined,
        maxSpice: asksForMild ? 1 : undefined,
        excludeAllergens,
      })

      const matchingDishes = results.slice(0, 12).map((dish) => ({
        dish,
        restaurant: restaurants.find(
          (restaurant) => restaurant.id === dish.restaurant_id
        ),
      }))

      setRecommendations(matchingDishes)

      if (matchingDishes.length === 0) {
        addAssistantMessage(
          `I couldn't find matching dishes in ${city}. Try changing your budget or food preferences.`
        )
      } else {
        addAssistantMessage(
          `I found ${results.length} matching dishes in ${city}. Here are some options for you. These results are filtered using your stated preferences.`
        )
      }
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Something went wrong while searching.'

      setSearchError(message)
      addAssistantMessage(
        'Sorry, I could not complete your food search. Please try again.'
      )
    } finally {
      setSearching(false)
    }
  }

  async function handleAuthentication(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setAuthLoading(true)
    setAuthError('')

    try {
      let result

      if (authMode === 'register') {
        if (authForm.password.length < 8) {
          throw new Error('Password must contain at least 8 characters.')
        }

        const budget = Number(authForm.budget)

        if (!Number.isFinite(budget) || budget <= 0) {
          throw new Error('Please enter a valid budget.')
        }

        result = await registerUser({
          name: authForm.name.trim(),
          email: authForm.email.trim(),
          password: authForm.password,
          city: authForm.city,
          address: authForm.address.trim(),
          diet: authForm.diet,
          allergens: authForm.allergens
            .split(',')
            .map((item) => item.trim().toLowerCase())
            .filter(Boolean),
          budget,
        })
      } else {
        result = await loginUser(
          authForm.email.trim(),
          authForm.password
        )
      }

      setUser(result.user)
      setToken(result.token)
      setCity(result.user.city)

      sessionStorage.setItem('twiggy_token', result.token)
      sessionStorage.setItem(
        'twiggy_user',
        JSON.stringify(result.user)
      )

      setShowAuth(false)
      setAuthError('')
      addAssistantMessage(
        `Welcome${result.user.name ? `, ${result.user.name}` : ''}! You're signed in. You can now add dishes to your cart.`
      )
    } catch (error) {
      setAuthError(
        error instanceof Error ? error.message : 'Authentication failed.'
      )
    } finally {
      setAuthLoading(false)
    }
  }

  function logout() {
    sessionStorage.removeItem('twiggy_token')
    sessionStorage.removeItem('twiggy_user')

    setToken(null)
    setUser(null)
    setCart(null)
    setCartError('')

    addAssistantMessage('You have been signed out.')
  }

  async function handleAddToCart(dish: Dish) {
    if (!token) {
      setAuthMode('register')
      setShowAuth(true)
      setAuthError('')
      return
    }

    try {
      setCartLoading(true)
      setCartError('')

      const updatedCart = await addToCart(token, dish.id, 1)
      setCart(updatedCart)
    } catch (error) {
      setCartError(
        error instanceof Error ? error.message : 'Could not add dish to cart.'
      )
    } finally {
      setCartLoading(false)
    }
  }

  async function changeQuantity(dishId: string, quantity: number) {
    if (!token) return

    try {
      setCartLoading(true)
      setCartError('')

      const updatedCart = await updateCartItem(
        token,
        dishId,
        quantity
      )

      setCart(updatedCart)
    } catch (error) {
      setCartError(
        error instanceof Error ? error.message : 'Could not update cart.'
      )
    } finally {
      setCartLoading(false)
    }
  }

  async function handleClearCart() {
    if (!token) return

    try {
      setCartLoading(true)
      setCartError('')

      const updatedCart = await clearCart(token)
      setCart(updatedCart)
    } catch (error) {
      setCartError(
        error instanceof Error ? error.message : 'Could not clear cart.'
      )
    } finally {
      setCartLoading(false)
    }
  }

  async function handleCheckout() {
    if (!token || !cart || cart.items.length === 0 || orderLoading) return

    try {
      setOrderLoading(true)
      setOrderError('')
      setCompletedOrder(null)
      const preview = await requestOrderPreview(token)
      setOrderPreview(preview)
      setShowOrderPreview(true)
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : 'Could not preview your order.'
      )
    } finally {
      setOrderLoading(false)
    }
  }

  async function handleConfirmOrder() {
    if (!token || !orderPreview || orderLoading) return

    try {
      setOrderLoading(true)
      setOrderError('')
      const order = await submitOrder(token, orderPreview.confirmationId)
      setCompletedOrder(order)
      setOrderPreview(null)
      setShowOrderPreview(false)
      const updatedCart = await getCart(token)
      setCart(updatedCart)
      addAssistantMessage(`Your order has been placed successfully. Order status: ${order.status}.`)
    } catch (error) {
      setOrderError(
        error instanceof Error ? error.message : 'Could not place your order.'
      )
    } finally {
      setOrderLoading(false)
    }
  }

  async function openRecentOrders() {
    if (!token) {
      setAuthMode('login')
      setShowAuth(true)
      setAuthError('Please sign in to view your orders.')
      return
    }

    setOrdersError('')
    setShowRecentOrders(true)
  }

  function resetChat() {
    setMessages([
      {
        id: Date.now(),
        role: 'assistant',
        text: 'Hello again! What would you like to eat today?',
      },
    ])

    setRecommendations([])
    setSearchError('')
  }

  async function handleCancelOrder(orderId: string) {
    if (!token || cancellingOrderId) return

    const confirmed = window.confirm('Are you sure you want to cancel this order?')
    if (!confirmed) return

    try {
      setCancellingOrderId(orderId)
      setCancelOrderError('')
      const updatedOrder = await cancelOrder(token, orderId)
      setRecentOrders((previous) =>
        previous.map((order) =>
          order.id === updatedOrder.id ? updatedOrder : order
        )
      )
    } catch (error) {
      setCancelOrderError(
        error instanceof Error ? error.message : 'Could not cancel this order.'
      )
    } finally {
      setCancellingOrderId(null)
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">T</div>
          <div>
            <h1>twiggy</h1>
            <span>FOOD, YOUR WAY</span>
          </div>
        </div>

        <button className="new-chat-button" onClick={resetChat}>
          <span>＋</span> New conversation
        </button>

        <div className="sidebar-section">
          <p className="sidebar-label">YOUR ASSISTANT</p>
          <div className="sidebar-link active">
            <span>✦</span> Genie
          </div>
          <button
            type="button"
            className={`sidebar-link ${showRecentOrders ? 'active' : ''}`}
            onClick={openRecentOrders}
            style={{ width: '100%', border: 'none', textAlign: 'left', cursor: 'pointer', font: 'inherit', background: showRecentOrders ? '#FCE9E2' : '#FFFFFF', color: showRecentOrders ? '#D94F2B' : '#555555', fontWeight: showRecentOrders ? 600 : 500, borderRadius: '12px', opacity: 1 }}
          >
            <span>◷</span> Recent orders
          </button>
          <div className="sidebar-link">
            <span>♡</span> Favourites
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="profile-avatar">
            {user?.name?.charAt(0).toUpperCase() ?? 'G'}
          </div>
          <div className="profile-details">
            <strong>{user?.name ?? 'Guest user'}</strong>
            <span>{user?.email ?? 'Your food journey starts here'}</span>
          </div>
          {user ? (
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              style={{ cursor: 'pointer' }}
            >
              ↪
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setAuthMode('register')
                setShowAuth(true)
              }}
              title="Sign in or register"
              style={{ cursor: 'pointer' }}
            >
              ⚙
            </button>
          )}
        </div>
      </aside>

      <main className="chat-section">
        <header className="topbar">
          <div>
            <span className="online-dot" />
            <strong>Genie AI</strong>
            <span className="powered-label">Your food companion</span>
          </div>

          <div className="topbar-right">
            <span className="secure-label">⌑ Secure ordering</span>
            {user ? (
              <div className="top-avatar">
                {user.name.charAt(0).toUpperCase()}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthMode('login')
                  setShowAuth(true)
                }}
              >
                Sign in
              </button>
            )}
          </div>
        </header>

        <div className="chat-content">
          <div className="welcome-heading">
            <div className="welcome-sparkle">✦</div>
            <p className="eyebrow">YOUR PERSONAL FOOD ASSISTANT</p>
            <h2>Good food. Great mood.</h2>

            <p className="welcome-description">
              Tell me what you feel like eating. I'll find the right food
              for you.
            </p>

            <div style={{ marginTop: '12px', fontSize: '13px' }}>
              {loadingRestaurants && <p>Loading restaurants...</p>}

              {!loadingRestaurants && !restaurantError && (
                <p>
                  ✓ Connected! {restaurants.length} restaurants available.
                </p>
              )}

              {restaurantError && (
                <p style={{ color: 'red' }}>{restaurantError}</p>
              )}
            </div>

            <div style={{ marginTop: '12px' }}>
              <label htmlFor="city-select">Search city: </label>
              <select
                id="city-select"
                value={city}
                onChange={(event) => setCity(event.target.value)}
              >
                {cities.map((cityName) => (
                  <option key={cityName} value={cityName}>
                    {cityName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="messages">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`message-row ${message.role}`}
              >
                {message.role === 'assistant' && (
                  <div className="message-avatar">✦</div>
                )}
                <div className="message-bubble">{message.text}</div>
              </div>
            ))}
          </div>

          {searching && (
            <p style={{ textAlign: 'center', padding: '12px' }}>
              Genie is searching the menu...
            </p>
          )}

          {searchError && (
            <p style={{ color: 'red', textAlign: 'center' }}>
              {searchError}
            </p>
          )}

          {recommendations.length > 0 && (
            <div style={{ marginTop: '20px' }}>
              <h3>Recommended dishes</h3>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                  gap: '12px',
                  marginTop: '12px',
                }}
              >
                {recommendations.map(({ dish, restaurant }) => (
                  <div
                    key={dish.id}
                    style={{
                      padding: '14px',
                      border: '1px solid #eadfd7',
                      borderRadius: '12px',
                      background: '#fff',
                    }}
                  >
                    <strong>{dish.name}</strong>

                    <p style={{ fontSize: '12px', margin: '7px 0' }}>
                      {restaurant?.name ?? dish.restaurant_id}
                    </p>

                    <p style={{ fontWeight: 700, margin: '7px 0' }}>
                      ₹{dish.price}
                    </p>

                    <p style={{ fontSize: '12px', margin: '5px 0' }}>
                      ⭐ {dish.rating} · {dish.prep_minutes} min preparation
                    </p>

                    <p style={{ fontSize: '12px', margin: '5px 0' }}>
                      {dish.veg_type === 'veg'
                        ? 'Vegetarian'
                        : dish.veg_type === 'egg'
                          ? 'Contains egg'
                          : 'Non-vegetarian'}
                      {dish.jain_friendly ? ' · Jain-friendly' : ''}
                    </p>

                    <p style={{ fontSize: '11px', color: '#777' }}>
                      Spice level: {dish.spice_level}/5
                    </p>

                    <p style={{ fontSize: '11px', color: '#777' }}>
                      Allergens:{' '}
                      {dish.allergens.length > 0
                        ? dish.allergens.join(', ')
                        : 'None listed'}
                    </p>

                    <button
                      type="button"
                      onClick={() => handleAddToCart(dish)}
                      disabled={cartLoading}
                      style={{
                        width: '100%',
                        marginTop: '10px',
                        padding: '9px',
                        border: 'none',
                        borderRadius: '8px',
                        background: '#e56b36',
                        color: 'white',
                        cursor: 'pointer',
                      }}
                    >
                      + Add to cart
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="suggestions-section">
            <p className="suggestions-title">NEED SOME INSPIRATION?</p>

            <div className="suggestion-grid">
              {suggestions.map((suggestion) => (
                <button
                  className="suggestion-card"
                  key={suggestion}
                  onClick={() => sendMessage(suggestion)}
                  disabled={searching}
                >
                  <span>✧</span>
                  {suggestion}
                  <span className="suggestion-arrow">↗</span>
                </button>
              ))}
            </div>
          </div>

          <div className="chat-composer">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') sendMessage(input)
              }}
              placeholder="Tell Genie what you'd love to eat..."
            />

            <button
              className="send-button"
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || searching}
              aria-label="Send message"
            >
              ↑
            </button>
          </div>

          <p className="composer-note">
            Genie will confirm your order before placing it.
          </p>
        </div>
      </main>

      <aside className="cart-panel">
        <div className="cart-header">
          <div>
            <p className="eyebrow">YOUR ORDER</p>
            <h2>
              Your cart <span>{cart?.items.length ?? 0}</span>
            </h2>
          </div>
          <span className="cart-icon">▢</span>
        </div>

        {!user && (
          <div style={{ padding: '12px', textAlign: 'center' }}>
            <p>Sign in to start adding dishes to your cart.</p>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register')
                setShowAuth(true)
              }}
            >
              Create account
            </button>
          </div>
        )}

        {user && (
          <>
            {cartLoading && <p style={{ padding: '10px' }}>Updating cart...</p>}

            {cartError && (
              <p style={{ color: 'red', padding: '10px', fontSize: '12px' }}>
                {cartError}
              </p>
            )}

            {!cartLoading && (!cart || cart.items.length === 0) && (
              <div className="empty-cart">
                <div className="empty-cart-icon">🛍️</div>
                <h3>Your cart is waiting</h3>
                <p>
                  Your delicious discoveries will appear here. Ask Genie to
                  find something you love!
                </p>
              </div>
            )}

            {cart && cart.items.length > 0 && (
              <div style={{ padding: '12px' }}>
                {cart.items.map((item) => (
                  <div
                    key={item.dishId}
                    style={{
                      padding: '12px 0',
                      borderBottom: '1px solid #eadfd7',
                    }}
                  >
                    <strong>{item.name}</strong>

                    <p style={{ fontSize: '13px', margin: '5px 0' }}>
                      ₹{item.unitPrice} each
                    </p>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                      }}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          changeQuantity(item.dishId, item.quantity - 1)
                        }
                        disabled={cartLoading}
                      >
                        −
                      </button>

                      <span>{item.quantity}</span>

                      <button
                        type="button"
                        onClick={() =>
                          changeQuantity(item.dishId, item.quantity + 1)
                        }
                        disabled={cartLoading}
                      >
                        +
                      </button>

                      <strong style={{ marginLeft: 'auto' }}>
                        ₹{item.totalPrice}
                      </strong>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={handleClearCart}
                  disabled={cartLoading}
                  style={{ marginTop: '12px' }}
                >
                  Clear cart
                </button>
              </div>
            )}
          </>
        )}

        <div className="cart-footer">
          <div className="cart-total">
            <span>Subtotal</span>
            <strong>₹{cart?.subtotal ?? 0}</strong>
          </div>

          <div className="cart-total">
            <span>Delivery fee</span>
            <strong>Calculated at preview</strong>
          </div>

          <div className="cart-grand-total">
            <span>Total</span>
            <strong>₹{cart?.subtotal ?? 0}</strong>
          </div>

          <button
            className="checkout-button"
            type="button"
            onClick={handleCheckout}
            disabled={!user || !cart || cart.items.length === 0 || cartLoading || orderLoading}
          >
            {orderLoading ? 'Please wait...' : 'Continue to checkout'}
          </button>
          {orderError && (
            <p style={{ color: 'red', fontSize: '12px', marginTop: '8px' }}>
              {orderError}
            </p>
          )}

          <p className="checkout-note">
            Your order will only be placed after your confirmation.
          </p>
        </div>
      </aside>

      {showOrderPreview && orderPreview && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1100,
            background: 'rgba(0,0,0,0.58)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              width: '100%',
              maxWidth: '520px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0 }}>Review your order</h2>
              <button
                type="button"
                onClick={() => {
                  setShowOrderPreview(false)
                  setOrderError('')
                }}
                disabled={orderLoading}
                aria-label="Close order preview"
              >
                ✕
              </button>
            </div>
            <p style={{ color: '#666', fontSize: '13px' }}>
              Please check everything before confirming. Your order has not been placed yet.
            </p>
            <p><strong>Restaurant:</strong> {orderPreview.restaurant}</p>
            <h3>Items</h3>
            {orderPreview.items.map((item) => (
              <div key={item.dishId} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', padding: '8px 0', borderBottom: '1px solid #eee' }}>
                <span>{item.name} × {item.quantity}</span>
                <strong>₹{item.totalPrice}</strong>
              </div>
            ))}
            <div style={{ marginTop: '16px', display: 'grid', gap: '9px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><strong>₹{orderPreview.subtotal}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Delivery fee</span><strong>₹{orderPreview.deliveryFee}</strong></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', borderTop: '1px solid #ddd', paddingTop: '10px' }}><strong>Total</strong><strong>₹{orderPreview.total}</strong></div>
            </div>
            <p style={{ marginTop: '16px' }}><strong>Deliver to:</strong><br />{orderPreview.deliveryAddress}</p>
            <p style={{ color: '#666', fontSize: '12px' }}>{orderPreview.message} This confirmation expires after five minutes. If your cart changes, preview again.</p>
            {orderError && <p style={{ color: 'red', fontSize: '13px' }}>{orderError}</p>}
            <div style={{ display: 'flex', gap: '10px', marginTop: '18px' }}>
              <button
                type="button"
                onClick={() => {
                  setShowOrderPreview(false)
                  setOrderPreview(null)
                  setOrderError('')
                }}
                disabled={orderLoading}
                style={{ flex: 1, padding: '12px', borderRadius: '8px' }}
              >
                Back to cart
              </button>
              <button
                type="button"
                onClick={handleConfirmOrder}
                disabled={orderLoading}
                style={{ flex: 1, padding: '12px', border: 'none', borderRadius: '8px', background: '#e56b36', color: 'white', cursor: 'pointer' }}
              >
                {orderLoading ? 'Placing order...' : 'Confirm and place order'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showRecentOrders && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1050,
            background: 'rgba(0,0,0,0.58)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setShowRecentOrders(false)
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="recent-orders-title"
            style={{ background: 'white', borderRadius: '16px', padding: '24px', width: '100%', maxWidth: '620px', maxHeight: '85vh', overflowY: 'auto' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
              <div>
                <h2 id="recent-orders-title" style={{ margin: 0, color: "#242424" }}>Recent orders</h2>
                <p style={{ color: '#777', fontSize: '12px', marginBottom: 0 }}>Order status refreshes automatically every 10 seconds.</p>
              </div>
              <button type="button" onClick={() => setShowRecentOrders(false)} aria-label="Close recent orders">✕</button>
            </div>

            {ordersLoading && <p>Loading your orders...</p>}
            {ordersError && <p style={{ color: 'red' }}>{ordersError}</p>}
            {cancelOrderError && <p style={{ color: '#b42318', fontSize: '13px' }}>{cancelOrderError}</p>}

            {!ordersLoading && !ordersError && recentOrders.length === 0 && (
              <div style={{ padding: '28px 8px', textAlign: 'center', color: '#777' }}>
                <p>You have no orders yet.</p>
                <p style={{ fontSize: '13px' }}>Orders you place with Genie will appear here.</p>
              </div>
            )}

            <div style={{ display: 'grid', gap: '12px', marginTop: '16px' }}>
              {recentOrders.map((order) => (
                <article key={order.id} style={{ border: '1px solid #eadfd7', borderRadius: '12px', padding: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap' }}>
                    <div>
                      <strong>Order #{order.id.slice(0, 8)}</strong>
                      <p style={{ margin: '5px 0', color: '#777', fontSize: '12px' }}>{new Date(order.createdAt).toLocaleString()}</p>
                    </div>
                    <strong style={{ color: order.status === 'DELIVERED' ? '#23834a' : order.status === 'CANCELLED' ? '#b42318' : '#b85a2c' }}>{order.status.replace(/_/g, ' ')}</strong>
                  </div>
                  <div style={{ marginTop: '10px' }}>
                    {order.items.map((item) => (
                      <div key={`${order.id}-${item.dishId}`} style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '13px', padding: '4px 0' }}>
                        <span>{item.name} × {item.quantity}</span>
                        <span>₹{item.totalPrice}</span>
                      </div>
                    ))}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid #eee', marginTop: '8px', paddingTop: '9px' }}>
                    <span>Total paid</span><strong>₹{order.total}</strong>
                  </div>
                  <p style={{ fontSize: '11px', color: '#777', marginBottom: 0, overflowWrap: 'anywhere' }}>Order ID: {order.id}</p>
                  {order.status !== 'OUT_FOR_DELIVERY' &&
                    order.status !== 'DELIVERED' &&
                    order.status !== 'CANCELLED' && (
                      <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          onClick={() => handleCancelOrder(order.id)}
                          disabled={cancellingOrderId !== null}
                          style={{
                            border: '1px solid #b42318',
                            borderRadius: '8px',
                            padding: '8px 14px',
                            background: 'white',
                            color: '#b42318',
                            cursor: cancellingOrderId ? 'not-allowed' : 'pointer',
                            opacity: cancellingOrderId && cancellingOrderId !== order.id ? 0.55 : 1,
                          }}
                        >
                          {cancellingOrderId === order.id ? 'Cancelling...' : 'Cancel order'}
                        </button>
                      </div>
                    )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}

      {completedOrder && (
        <div
          style={{ position: 'fixed', inset: 0, zIndex: 1100, background: 'rgba(0,0,0,0.58)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}
        >
          <div style={{ background: 'white', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '440px', textAlign: 'center' }}>
            <div style={{ fontSize: '42px' }}>✓</div>
            <h2>Order placed!</h2>
            <p>Your order has been successfully placed.</p>
            <p><strong>Order ID</strong><br /><span style={{ fontSize: '12px', overflowWrap: 'anywhere' }}>{completedOrder.id}</span></p>
            <p><strong>Total paid:</strong> ₹{completedOrder.total}</p>
            <p><strong>Status:</strong> {completedOrder.status}</p>
            <button type="button" onClick={() => setCompletedOrder(null)} style={{ width: '100%', padding: '12px', border: 'none', borderRadius: '8px', background: '#e56b36', color: 'white' }}>
              Continue browsing
            </button>
          </div>
        </div>
      )}

      {showAuth && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1000,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '24px',
              width: '100%',
              maxWidth: '440px',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <h2>
                {authMode === 'register' ? 'Create your account' : 'Welcome back'}
              </h2>

              <button
                type="button"
                onClick={() => {
                  setShowAuth(false)
                  setAuthError('')
                }}
              >
                ✕
              </button>
            </div>

            <p style={{ color: '#777', fontSize: '13px' }}>
              {authMode === 'register'
                ? 'Tell Genie your food preferences to get started.'
                : 'Sign in to access your Twiggy account.'}
            </p>

            <form onSubmit={handleAuthentication}>
              {authMode === 'register' && (
                <>
                  <label>Name</label>
                  <input
                    required
                    value={authForm.name}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, name: event.target.value })
                    }
                    style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
                  />
                </>
              )}

              <label>Email</label>
              <input
                type="email"
                required
                value={authForm.email}
                onChange={(event) =>
                  setAuthForm({ ...authForm, email: event.target.value })
                }
                style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
              />

              <label>Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={authForm.password}
                onChange={(event) =>
                  setAuthForm({ ...authForm, password: event.target.value })
                }
                style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
              />

              {authMode === 'register' && (
                <>
                  <label>City</label>
                  <select
                    value={authForm.city}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, city: event.target.value })
                    }
                    style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
                  >
                    {cities.map((cityName) => (
                      <option key={cityName} value={cityName}>
                        {cityName}
                      </option>
                    ))}
                  </select>

                  <label>Delivery address</label>
                  <input
                    required
                    value={authForm.address}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, address: event.target.value })
                    }
                    style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
                  />

                  <label>Diet preference</label>
                  <select
                    value={authForm.diet}
                    onChange={(event) =>
                      setAuthForm({
                        ...authForm,
                        diet: event.target.value as DietType,
                      })
                    }
                    style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
                  >
                    <option value="veg">Vegetarian</option>
                    <option value="jain">Jain</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="nonveg">Non-vegetarian</option>
                  </select>

                  <label>Allergens to avoid (comma-separated)</label>
                  <input
                    placeholder="e.g. peanuts, dairy, gluten"
                    value={authForm.allergens}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, allergens: event.target.value })
                    }
                    style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
                  />

                  <label>Maximum food budget (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={authForm.budget}
                    onChange={(event) =>
                      setAuthForm({ ...authForm, budget: event.target.value })
                    }
                    style={{ width: '100%', margin: '5px 0 12px', padding: '10px' }}
                  />
                </>
              )}

              {authError && (
                <p style={{ color: 'red', fontSize: '13px' }}>
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading}
                style={{
                  width: '100%',
                  padding: '12px',
                  marginTop: '10px',
                  border: 'none',
                  borderRadius: '8px',
                  background: '#e56b36',
                  color: 'white',
                  cursor: 'pointer',
                }}
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'register'
                    ? 'Create account'
                    : 'Sign in'}
              </button>
            </form>

            <p style={{ textAlign: 'center', marginTop: '16px', fontSize: '13px' }}>
              {authMode === 'register'
                ? 'Already have an account?'
                : "Don't have an account?"}{' '}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'register' ? 'login' : 'register')
                  setAuthError('')
                }}
              >
                {authMode === 'register' ? 'Sign in' : 'Register'}
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
