import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

type Bindings = {
  DB: D1Database
}

const app = new Hono<{ Bindings: Bindings }>()

// CORS
app.use('/api/*', cors({
  origin: ['https://bazaarpk.com', 'https://www.bazaarpk.com', 'https://bazaarpk.pages.dev'],
  allowMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}))

// Static files
app.use('/static/*', serveStatic({ root: './public' }))

// ─── HELPERS ────────────────────────────────────────────────────────────────
const CATEGORIES = [
  'Mobiles', 'Electronics', 'Cars', 'Bikes', 'Property',
  'Furniture', 'Fashion', 'Kids', 'Services', 'Jobs', 'Animals', 'Books', 'Sports', 'Other'
]
const CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad',
  'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Hyderabad', 'Other'
]

function parsePhotos(raw: string | null): string[] {
  try { return JSON.parse(raw || '[]') } catch { return [] }
}

// ─── API: LISTINGS ───────────────────────────────────────────────────────────

// GET /api/listings
app.get('/api/listings', async (c) => {
  try {
    const { DB } = c.env
    const page = Math.max(1, parseInt(c.req.query('page') || '1'))
    const limit = Math.min(50, Math.max(1, parseInt(c.req.query('limit') || '20')))
    const offset = (page - 1) * limit
    const sort = c.req.query('sort') || 'newest'
    const category = c.req.query('category')
    const city = c.req.query('city')
    const condition = c.req.query('condition')
    const minPrice = c.req.query('minPrice')
    const maxPrice = c.req.query('maxPrice')
    const search = c.req.query('search')

    let where = "WHERE l.status = 'active'"
    const params: any[] = []

    if (category && category !== 'all' && category !== '') {
      where += ' AND l.category = ?'
      params.push(category)
    }
    if (city && city !== 'all' && city !== '') {
      where += ' AND l.city = ?'
      params.push(city)
    }
    if (condition && condition !== 'all' && condition !== '') {
      where += ' AND l.condition = ?'
      params.push(condition)
    }
    if (minPrice && minPrice !== '') {
      where += ' AND l.price >= ?'
      params.push(parseInt(minPrice))
    }
    if (maxPrice && maxPrice !== '') {
      where += ' AND l.price <= ?'
      params.push(parseInt(maxPrice))
    }
    if (search && search !== '') {
      where += ' AND (l.title LIKE ? OR l.description LIKE ?)'
      params.push(`%${search}%`, `%${search}%`)
    }

    const orderMap: Record<string, string> = {
      'newest': 'l.created_at DESC',
      'oldest': 'l.created_at ASC',
      'price_low': 'l.price ASC',
      'price_high': 'l.price DESC',
      'popular': 'l.views DESC',
    }
    const orderBy = orderMap[sort] || 'l.created_at DESC'

    const countResult = await DB.prepare(
      `SELECT COUNT(*) as total FROM listings l ${where}`
    ).bind(...params).first<{ total: number }>()

    const total = countResult?.total || 0

    const rows = await DB.prepare(`
      SELECT l.id, l.title, l.price, l.price_negotiable, l.category, l.city, l.area,
             l.condition, l.photos, l.views, l.saves, l.featured, l.created_at,
             (u.first_name || ' ' || u.last_name) as seller_name, u.cnic_verified as seller_verified, u.id as seller_id
      FROM listings l
      JOIN users u ON l.user_id = u.id
      ${where}
      ORDER BY l.featured DESC, ${orderBy}
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all()

    const items = (rows.results || []).map((r: any) => ({
      ...r,
      photos: parsePhotos(r.photos),
      price_negotiable: r.price_negotiable === 1,
      featured: r.featured === 1,
      seller_verified: r.seller_verified === 1,
    }))

    return c.json({ items, total, page, pages: Math.ceil(total / limit) })
  } catch (e: any) {
    console.error('GET /api/listings error:', e)
    return c.json({ error: 'Failed to fetch listings', detail: e?.message }, 500)
  }
})

// GET /api/listings/featured
app.get('/api/listings/featured', async (c) => {
  try {
    const { DB } = c.env
    const rows = await DB.prepare(`
      SELECT l.id, l.title, l.price, l.price_negotiable, l.category, l.city, l.area,
             l.condition, l.photos, l.views, l.saves, l.featured, l.created_at,
             (u.first_name || ' ' || u.last_name) as seller_name, u.cnic_verified as seller_verified, u.id as seller_id
      FROM listings l
      JOIN users u ON l.user_id = u.id
      WHERE l.status = 'active' AND l.featured = 1
      ORDER BY l.created_at DESC
      LIMIT 6
    `).all()

    const items = (rows.results || []).map((r: any) => ({
      ...r,
      photos: parsePhotos(r.photos),
      price_negotiable: r.price_negotiable === 1,
      featured: r.featured === 1,
      seller_verified: r.seller_verified === 1,
    }))

    return c.json({ items })
  } catch (e: any) {
    console.error('GET /api/listings/featured error:', e)
    return c.json({ error: 'Failed to fetch featured listings', detail: e?.message }, 500)
  }
})

// GET /api/listings/:id
app.get('/api/listings/:id', async (c) => {
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) return c.json({ error: 'Invalid listing ID' }, 400)

    // Increment views
    await DB.prepare(`UPDATE listings SET views = views + 1 WHERE id = ?`).bind(id).run()

    const row = await DB.prepare(`
      SELECT l.*, (u.first_name || ' ' || u.last_name) as seller_name, u.phone as seller_phone, u.city as seller_city,
             u.cnic_verified as seller_verified, u.id as seller_id, u.member_since,
             u.avatar_url as seller_avatar, 0 as seller_total_ads,
             NULL as seller_rating, 0 as seller_reviews
      FROM listings l
      JOIN users u ON l.user_id = u.id
      WHERE l.id = ? AND l.status = 'active'
    `).bind(id).first<any>()

    if (!row) return c.json({ error: 'Listing not found' }, 404)

    return c.json({
      ...row,
      photos: parsePhotos(row.photos),
      price_negotiable: row.price_negotiable === 1,
      featured: row.featured === 1,
      seller_verified: row.seller_verified === 1,
      member_since: row.member_since?.split('T')[0] || row.member_since?.split(' ')[0],
    })
  } catch (e: any) {
    console.error('GET /api/listings/:id error:', e)
    return c.json({ error: 'Failed to fetch listing', detail: e?.message }, 500)
  }
})

// POST /api/listings
app.post('/api/listings', async (c) => {
  try {
    const { DB } = c.env
    const body = await c.req.json()
    const { title, description, price, price_negotiable, category, sub_category,
            condition, city, area, photos, user_id } = body

    if (!title || !price || !category || !city || !user_id) {
      return c.json({ error: 'Missing required fields' }, 400)
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

    const result = await DB.prepare(`
      INSERT INTO listings (user_id, title, description, price, price_negotiable, category, 
                            sub_category, condition, city, area, photos, expires_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      user_id, title, description || '', price, price_negotiable ? 1 : 0,
      category, sub_category || null, condition || 'used', city, area || '',
      JSON.stringify(photos || []), expiresAt
    ).run()


    return c.json({ id: result.meta.last_row_id, success: true }, 201)
  } catch (e: any) {
    console.error('POST /api/listings error:', e)
    return c.json({ error: 'Failed to create listing', detail: e?.message }, 500)
  }
})

// ─── API: AUTH ───────────────────────────────────────────────────────────────

app.post('/api/auth/register', async (c) => {
  try {
    const { DB } = c.env
    const { name, email, phone, password, city } = await c.req.json()
    if (!name || !email || !password) return c.json({ error: 'Missing required fields' }, 400)

    const existing = await DB.prepare(`SELECT id FROM users WHERE email = ?`).bind(email).first()
    if (existing) return c.json({ error: 'Email already registered' }, 409)

    // Simple hash (in production use proper bcrypt via external API)
    const hash = btoa(password + 'bazaarpk_salt_2026')
    const nameParts = name.trim().split(' ')
    const firstName = nameParts[0]
    const lastName = nameParts.slice(1).join(' ') || '.'

    const result = await DB.prepare(`
      INSERT INTO users (first_name, last_name, email, phone, password_hash, city) VALUES (?, ?, ?, ?, ?, ?)
    `).bind(firstName, lastName, email, phone || '', hash, city || '').run()

    const userId = result.meta.last_row_id
    const token = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    await DB.prepare(`INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)`)
      .bind(userId, token, expiresAt).run()

    return c.json({ token, user: { id: userId, name, email, city } }, 201)
  } catch (e: any) {
    console.error('POST /api/auth/register error:', e)
    return c.json({ error: 'Registration failed', detail: e?.message }, 500)
  }
})

app.post('/api/auth/login', async (c) => {
  try {
    const { DB } = c.env
    const { email, password } = await c.req.json()
    if (!email || !password) return c.json({ error: 'Missing credentials' }, 400)

    const hash = btoa(password + 'bazaarpk_salt_2026')
    const user = await DB.prepare(`
      SELECT id, (first_name || ' ' || last_name) as name, email, city, avatar_url as avatar, cnic_verified
      FROM users WHERE email = ? AND password_hash = ?
    `).bind(email, hash).first<any>()

    if (!user) return c.json({ error: 'Invalid email or password' }, 401)

    const token = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    await DB.prepare(`INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)`)
      .bind(user.id, token, expiresAt).run()

    return c.json({ token, user })
  } catch (e: any) {
    console.error('POST /api/auth/login error:', e)
    return c.json({ error: 'Login failed', detail: e?.message }, 500)
  }
})

app.post('/api/auth/logout', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '')
    if (token) await DB.prepare(`DELETE FROM sessions WHERE token = ?`).bind(token).run()
    return c.json({ success: true })
  } catch {
    return c.json({ success: true })
  }
})

// ─── API: USERS ──────────────────────────────────────────────────────────────

app.get('/api/users/me', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '')
    if (!token) return c.json({ error: 'Unauthorized' }, 401)

    const session = await DB.prepare(`
      SELECT s.user_id FROM sessions s WHERE s.token = ? AND s.expires_at > datetime('now')
    `).bind(token).first<any>()

    if (!session) return c.json({ error: 'Session expired' }, 401)

    const user = await DB.prepare(`
      SELECT id, (first_name || ' ' || last_name) as name, email, phone, city, avatar_url as avatar, cnic_verified, created_at
      FROM users WHERE id = ?
    `).bind(session.user_id).first()

    if (!user) return c.json({ error: 'User not found' }, 404)
    return c.json(user)
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch user', detail: e?.message }, 500)
  }
})

app.get('/api/users/:id', async (c) => {
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) return c.json({ error: 'Invalid user ID' }, 400)

    const user = await DB.prepare(`
      SELECT id, (first_name || ' ' || last_name) as name, city, avatar_url as avatar, cnic_verified, created_at
      FROM users WHERE id = ?
    `).bind(id).first()

    if (!user) return c.json({ error: 'User not found' }, 404)
    return c.json(user)
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch user', detail: e?.message }, 500)
  }
})

app.get('/api/users/:id/listings', async (c) => {
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) return c.json({ error: 'Invalid user ID' }, 400)

    const rows = await DB.prepare(`
      SELECT id, title, price, category, city, condition, photos, views, saves, created_at, status
      FROM listings WHERE user_id = ? ORDER BY created_at DESC
    `).bind(id).all()

    const items = (rows.results || []).map((r: any) => ({
      ...r, photos: parsePhotos(r.photos)
    }))
    return c.json({ items })
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch user listings', detail: e?.message }, 500)
  }
})

// ─── API: CATEGORIES & META ──────────────────────────────────────────────────

app.get('/api/categories', (c) => {
  return c.json({ categories: CATEGORIES })
})

app.get('/api/cities', (c) => {
  return c.json({ cities: CITIES })
})

app.get('/api/stats', async (c) => {
  try {
    const { DB } = c.env
    const [listingsCount, usersCount, citiesCount] = await Promise.all([
      DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE status='active'`).first<any>(),
      DB.prepare(`SELECT COUNT(*) as c FROM users`).first<any>(),
      DB.prepare(`SELECT COUNT(DISTINCT city) as c FROM listings WHERE status='active'`).first<any>(),
    ])
    return c.json({
      listings: listingsCount?.c || 0,
      users: usersCount?.c || 0,
      cities: citiesCount?.c || 0,
    })
  } catch (e: any) {
    return c.json({ listings: 0, users: 0, cities: 0 })
  }
})

// ─── API: MESSAGES ───────────────────────────────────────────────────────────

app.post('/api/messages', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '')
    if (!token) return c.json({ error: 'Unauthorized' }, 401)

    const session = await DB.prepare(`
      SELECT user_id FROM sessions WHERE token = ? AND expires_at > datetime('now')
    `).bind(token).first<any>()
    if (!session) return c.json({ error: 'Session expired' }, 401)

    const { listing_id, receiver_id, message } = await c.req.json()
    await DB.prepare(`
      INSERT INTO messages (listing_id, sender_id, receiver_id, message)
      VALUES (?, ?, ?, ?)
    `).bind(listing_id, session.user_id, receiver_id, message).run()

    return c.json({ success: true }, 201)
  } catch (e: any) {
    return c.json({ error: 'Failed to send message', detail: e?.message }, 500)
  }
})

app.get('/api/messages', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '')
    if (!token) return c.json({ error: 'Unauthorized' }, 401)

    const session = await DB.prepare(`
      SELECT user_id FROM sessions WHERE token = ? AND expires_at > datetime('now')
    `).bind(token).first<any>()
    if (!session) return c.json({ error: 'Session expired' }, 401)

    const rows = await DB.prepare(`
      SELECT m.*, 
             (s.first_name || ' ' || s.last_name) as sender_name, s.avatar_url as sender_avatar,
             l.title as listing_title
      FROM messages m
      JOIN users s ON m.sender_id = s.id
      JOIN listings l ON m.listing_id = l.id
      WHERE m.receiver_id = ? OR m.sender_id = ?
      ORDER BY m.created_at DESC
    `).bind(session.user_id, session.user_id).all()

    return c.json({ messages: rows.results || [] })
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch messages', detail: e?.message }, 500)
  }
})

// ─── FRONTEND PAGES ──────────────────────────────────────────────────────────

const navHtml = (activePage = '') => `
<nav class="bg-white shadow-sm sticky top-0 z-50">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex justify-between items-center h-16">
      <a href="/" class="flex items-center gap-2">
        <div class="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
          <span class="text-white font-bold text-sm">B</span>
        </div>
        <span class="text-xl font-bold text-gray-900">Bazaar<span class="text-green-600">PK</span></span>
      </a>
      <div class="hidden md:flex items-center gap-6">
        <a href="/listings" class="text-sm font-medium ${activePage==='listings'?'text-green-600':'text-gray-600 hover:text-green-600'}">Browse Ads</a>
        <a href="/about" class="text-sm font-medium ${activePage==='about'?'text-green-600':'text-gray-600 hover:text-green-600'}">About</a>
      </div>
      <div class="flex items-center gap-3">
        <a href="/post-ad" class="hidden sm:flex items-center gap-1.5 bg-green-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-green-700 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          Post Ad
        </a>
        <button id="userMenuBtn" class="flex items-center gap-1.5 border border-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm font-medium hover:bg-gray-50 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
          <span id="navUserLabel">Sign In</span>
        </button>
      </div>
    </div>
  </div>
</nav>
<script>
(function(){
  const user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
  const btn = document.getElementById('userMenuBtn');
  const label = document.getElementById('navUserLabel');
  if (user && btn && label) {
    label.textContent = user.name.split(' ')[0];
    btn.onclick = () => window.location.href = '/dashboard';
  } else if (btn) {
    btn.onclick = () => window.location.href = '/login';
  }
})();
</script>`

const footerHtml = `
<footer class="bg-gray-900 text-gray-400 py-12 mt-16">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
      <div class="col-span-1 md:col-span-2">
        <div class="flex items-center gap-2 mb-3">
          <div class="w-8 h-8 bg-green-600 rounded-lg flex items-center justify-center">
            <span class="text-white font-bold text-sm">B</span>
          </div>
          <span class="text-xl font-bold text-white">Bazaar<span class="text-green-400">PK</span></span>
        </div>
        <p class="text-sm leading-relaxed max-w-sm">Pakistan's safest and most trusted online marketplace. Buy, sell and discover amazing deals near you.</p>
        <div class="flex items-center gap-3 mt-4">
          <span class="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded">SSL Secured</span>
          <span class="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded">Buyer Protected</span>
          <span class="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded">SECP Registered</span>
        </div>
      </div>
      <div>
        <h4 class="text-white font-semibold mb-3 text-sm">Quick Links</h4>
        <ul class="space-y-2 text-sm">
          <li><a href="/listings" class="hover:text-green-400 transition-colors">Browse Ads</a></li>
          <li><a href="/post-ad" class="hover:text-green-400 transition-colors">Post an Ad</a></li>
          <li><a href="/about" class="hover:text-green-400 transition-colors">About Us</a></li>
          <li><a href="/login" class="hover:text-green-400 transition-colors">Sign In</a></li>
          <li><a href="/register" class="hover:text-green-400 transition-colors">Register</a></li>
        </ul>
      </div>
      <div>
        <h4 class="text-white font-semibold mb-3 text-sm">Categories</h4>
        <ul class="space-y-2 text-sm">
          <li><a href="/listings?category=Mobiles" class="hover:text-green-400 transition-colors">Mobiles</a></li>
          <li><a href="/listings?category=Cars" class="hover:text-green-400 transition-colors">Cars</a></li>
          <li><a href="/listings?category=Property" class="hover:text-green-400 transition-colors">Property</a></li>
          <li><a href="/listings?category=Electronics" class="hover:text-green-400 transition-colors">Electronics</a></li>
          <li><a href="/listings?category=Furniture" class="hover:text-green-400 transition-colors">Furniture</a></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-gray-800 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2">
      <p class="text-xs">© 2025 BazaarPK.com. All rights reserved. Made with ❤️ in Pakistan</p>
      <div class="flex gap-4 text-xs">
        <a href="#" class="hover:text-green-400">Privacy Policy</a>
        <a href="#" class="hover:text-green-400">Terms of Service</a>
        <a href="#" class="hover:text-green-400">Safety Tips</a>
      </div>
    </div>
  </div>
</footer>`

const baseHtml = (title: string, body: string, extraHead = '') => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} – BazaarPK</title>
  <meta name="description" content="BazaarPK – Pakistan's safest and most trusted online marketplace. Buy, sell and discover amazing deals.">
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; } .line-clamp-2 { display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden; }</style>
  ${extraHead}
</head>
<body class="bg-gray-50 text-gray-900">
${body}
</body>
</html>`

function formatPrice(p: number) {
  if (p >= 10000000) return 'Rs ' + (p / 10000000).toFixed(1) + ' Cr'
  if (p >= 100000) return 'Rs ' + (p / 100000).toFixed(1) + ' Lac'
  return 'Rs ' + p.toLocaleString('en-PK')
}

// ─── HOME PAGE ───────────────────────────────────────────────────────────────
app.get('/', async (c) => {
  const { DB } = c.env

  let latestListings: any[] = []
  try {
    const rows = await DB.prepare(`
      SELECT l.id, l.title, l.price, l.price_negotiable, l.category, l.city, l.area,
             l.condition, l.photos, l.views, l.saves, l.featured, l.created_at,
             (u.first_name || ' ' || u.last_name) as seller_name, u.cnic_verified as seller_verified
      FROM listings l JOIN users u ON l.user_id = u.id
      WHERE l.status = 'active'
      ORDER BY l.featured DESC, l.created_at DESC LIMIT 6
    `).all()
    latestListings = (rows.results || []).map((r: any) => ({
      ...r, photos: parsePhotos(r.photos)
    }))
  } catch (e) { console.error('Home listings error:', e) }

  const catIcons: Record<string, string> = {
    'Mobiles': '📱', 'Cars': '🚗', 'Property': '🏠', 'Electronics': '💻',
    'Furniture': '🛋️', 'Fashion': '👗', 'Bikes': '🏍️', 'Jobs': '💼',
    'Kids': '🧸', 'Services': '🔧', 'Animals': '🐾', 'Sports': '⚽', 'Books': '📚', 'Other': '📦'
  }

  const listingCards = latestListings.length > 0
    ? latestListings.map(l => `
      <a href="/listings/${l.id}" class="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-0.5 group">
        <div class="h-44 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative">
          ${l.photos[0] ? `<img src="${l.photos[0]}" class="w-full h-full object-cover" alt="${l.title}">` : `<span class="text-5xl">${catIcons[l.category] || '📦'}</span>`}
          ${l.featured ? '<span class="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">Featured</span>' : ''}
        </div>
        <div class="p-4">
          <p class="text-xs text-green-600 font-semibold uppercase tracking-wide mb-1">${l.category}</p>
          <h3 class="font-semibold text-gray-900 text-sm line-clamp-2 mb-2 group-hover:text-green-600 transition-colors">${l.title}</h3>
          <p class="text-lg font-bold text-green-700">${formatPrice(l.price)}${l.price_negotiable ? ' <span class="text-xs font-normal text-gray-500">Negotiable</span>' : ''}</p>
          <div class="flex items-center justify-between mt-2 text-xs text-gray-400">
            <span>📍 ${l.city}${l.area ? ', ' + l.area : ''}</span>
            <span>👁 ${l.views}</span>
          </div>
        </div>
      </a>`).join('')
    : '<div class="col-span-3 text-center py-12 text-gray-400"><p class="text-4xl mb-3">🛍️</p><p>Be the first to post an ad!</p></div>'

  return c.html(baseHtml('Home – Buy & Sell in Pakistan', `
    ${navHtml()}

    <!-- Hero -->
    <section class="bg-gradient-to-br from-green-600 via-green-700 to-emerald-800 text-white py-16 px-4">
      <div class="max-w-4xl mx-auto text-center">
        <div class="inline-flex items-center gap-2 bg-white/15 backdrop-blur rounded-full px-4 py-1.5 text-sm font-medium mb-5">
          <span class="w-2 h-2 bg-green-300 rounded-full animate-pulse"></span>
          Pakistan's Newest Trusted Marketplace
        </div>
        <h1 class="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight mb-5">
          Pakistan's Smartest<br><span class="text-green-300">Marketplace</span>
        </h1>
        <p class="text-lg text-green-100 max-w-2xl mx-auto mb-8">Buy, sell and discover amazing deals near you. Verified sellers, AI-powered search, and 100% buyer protection – all in one place.</p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <a href="/listings" class="bg-white text-green-700 font-bold px-8 py-3.5 rounded-xl hover:bg-green-50 transition-colors shadow-lg">Browse Ads</a>
          <a href="/post-ad" class="bg-green-500 text-white font-bold px-8 py-3.5 rounded-xl hover:bg-green-400 transition-colors border border-green-400">Post Free Ad</a>
        </div>
        <div class="flex flex-wrap justify-center gap-6 mt-8 text-sm text-green-100">
          <span class="flex items-center gap-1.5">✓ Free to Post</span>
          <span class="flex items-center gap-1.5">✓ Verified Sellers</span>
          <span class="flex items-center gap-1.5">✓ Escrow Protection</span>
        </div>
      </div>
    </section>

    <!-- Trust Bar -->
    <div class="bg-white border-b border-gray-100 py-3">
      <div class="max-w-7xl mx-auto px-4">
        <div class="flex flex-wrap justify-center gap-x-8 gap-y-1 text-xs text-gray-500 font-medium">
          <span>🔒 KYC Verified Sellers</span>
          <span>🛡️ 256-bit SSL Encryption</span>
          <span>✅ Buyer Guarantee</span>
          <span>📞 24/7 Customer Support</span>
          <span>↩️ Easy Return Policy</span>
          <span>🏛️ SECP Registered Company</span>
        </div>
      </div>
    </div>

    <!-- Categories -->
    <section class="py-12 px-4">
      <div class="max-w-7xl mx-auto">
        <h2 class="text-2xl font-bold text-gray-900 mb-6 text-center">Browse by Category</h2>
        <div class="grid grid-cols-4 sm:grid-cols-7 gap-3">
          ${CATEGORIES.map(cat => `
            <a href="/listings?category=${cat}" class="flex flex-col items-center gap-2 p-3 bg-white rounded-xl border border-gray-100 hover:border-green-300 hover:shadow-md transition-all text-center group">
              <span class="text-2xl">${catIcons[cat] || '📦'}</span>
              <span class="text-xs font-medium text-gray-700 group-hover:text-green-600">${cat}</span>
            </a>`).join('')}
        </div>
      </div>
    </section>

    <!-- Latest Listings -->
    <section class="py-4 px-4 pb-12">
      <div class="max-w-7xl mx-auto">
        <div class="flex items-center justify-between mb-6">
          <h2 class="text-2xl font-bold text-gray-900">Latest Listings</h2>
          <a href="/listings" class="text-sm font-semibold text-green-600 hover:text-green-700">View All →</a>
        </div>
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          ${listingCards}
        </div>
      </div>
    </section>

    <!-- AI Section -->
    <section class="bg-gradient-to-r from-green-50 to-emerald-50 border-y border-green-100 py-12 px-4">
      <div class="max-w-5xl mx-auto flex flex-col md:flex-row items-center gap-8">
        <div class="flex-1">
          <span class="inline-block bg-green-600 text-white text-xs font-bold px-3 py-1 rounded-full mb-3">AI-Powered</span>
          <h2 class="text-2xl font-bold text-gray-900 mb-3">Smart Recommendations Just for You</h2>
          <p class="text-gray-600 mb-5">Our AI learns your preferences and shows you listings you'll actually love. Sign in to unlock personalized deals.</p>
          <a href="/register" class="inline-block bg-green-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-green-700 transition-colors">Get Started Free</a>
        </div>
        <div class="flex-1 grid grid-cols-2 gap-3 text-sm">
          <div class="bg-white p-4 rounded-xl border border-green-100 shadow-sm"><div class="text-2xl mb-1">🎯</div><div class="font-semibold text-gray-800">Personalized Deals</div></div>
          <div class="bg-white p-4 rounded-xl border border-green-100 shadow-sm"><div class="text-2xl mb-1">🔔</div><div class="font-semibold text-gray-800">Price Alerts</div></div>
          <div class="bg-white p-4 rounded-xl border border-green-100 shadow-sm"><div class="text-2xl mb-1">📊</div><div class="font-semibold text-gray-800">Market Insights</div></div>
          <div class="bg-white p-4 rounded-xl border border-green-100 shadow-sm"><div class="text-2xl mb-1">🤖</div><div class="font-semibold text-gray-800">Fraud Detection</div></div>
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section class="py-16 px-4">
      <div class="max-w-5xl mx-auto text-center">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">How BazaarPK Works</h2>
        <p class="text-gray-500 mb-10">Simple, safe, and fast – in just 3 steps</p>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          ${[
            ['01', '📸', 'Post Your Ad', 'Take photos, fill in details, and list your item for free in under 2 minutes.'],
            ['02', '💬', 'Chat Securely', 'Receive inquiries via our encrypted in-app chat. No personal number sharing needed.'],
            ['03', '🤝', 'Deal Safely', 'Meet at a safe location or use our escrow service. Rate your experience.'],
          ].map(([num, icon, title, desc]) => `
            <div class="relative bg-white rounded-2xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div class="text-4xl mb-4">${icon}</div>
              <div class="text-xs text-green-600 font-bold mb-1">${num}</div>
              <h3 class="font-bold text-gray-900 mb-2">${title}</h3>
              <p class="text-sm text-gray-500">${desc}</p>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- Safety Section -->
    <section class="bg-gray-900 text-white py-16 px-4">
      <div class="max-w-5xl mx-auto">
        <div class="text-center mb-10">
          <span class="inline-block bg-green-500/20 text-green-400 text-xs font-bold px-3 py-1 rounded-full mb-3">Safety First</span>
          <h2 class="text-2xl font-bold mb-2">Your Safety is Our #1 Priority</h2>
          <p class="text-gray-400 max-w-xl mx-auto text-sm">Unlike traditional classifieds, BazaarPK has built-in safety features that protect both buyers and sellers from fraud and scams.</p>
        </div>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          ${[
            ['🪪', 'CNIC Verification', 'All sellers verify their identity with CNIC.'],
            ['⭐', 'Review & Rating System', 'See ratings and transaction history before you buy.'],
            ['🔐', 'Escrow Payment', 'Money is held safely until you confirm delivery.'],
            ['🤖', 'Fraud Detection AI', 'Our AI monitors listings 24/7 and flags suspicious behavior.'],
          ].map(([icon, title, desc]) => `
            <div class="bg-white/5 rounded-xl p-4 border border-white/10">
              <div class="text-2xl mb-2">${icon}</div>
              <h4 class="font-semibold text-sm mb-1">${title}</h4>
              <p class="text-xs text-gray-400">${desc}</p>
            </div>`).join('')}
        </div>
        <div class="bg-white/5 rounded-2xl p-6 border border-white/10">
          <h3 class="font-bold text-center mb-5">Platform Safety Score</h3>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
            ${[['Verified Sellers', '87%'], ['Successful Transactions', '98%'], ['Fraud Prevention Rate', '99%'], ['User Satisfaction', '94%']].map(([label, val]) => `
              <div><div class="text-3xl font-extrabold text-green-400">${val}</div><div class="text-xs text-gray-400 mt-1">${label}</div></div>`).join('')}
          </div>
        </div>
      </div>
    </section>

    <!-- Why Choose -->
    <section class="py-16 px-4 bg-white">
      <div class="max-w-5xl mx-auto text-center">
        <h2 class="text-2xl font-bold text-gray-900 mb-2">Why Choose BazaarPK?</h2>
        <p class="text-gray-500 mb-10 text-sm">Built from the ground up to fix everything that's broken with other platforms</p>
        <div class="grid grid-cols-2 md:grid-cols-3 gap-5 text-left">
          ${[
            ['🛡️', 'Safe & Fraud-Free', 'CNIC-verified sellers, AI fraud detection, and Buyer Protection escrow — so you never lose money to scams.'],
            ['🆓', 'Free to Post', '4 free ads per category every month. No credit card, no hidden charges. Post in under 2 minutes.'],
            ['⭐', 'Honest Reviews', "Every seller has a transparent rating and transaction history so you always know who you're dealing with."],
            ['⏰', 'Listing Expiry Dates', 'Every ad shows exactly when it expires — no more wondering if a listing is still active.'],
            ['💬', 'In-App Secure Chat', 'Communicate safely without sharing your personal number. Conversations stay on the platform.'],
            ['📱', 'Mobile Optimised', 'BazaarPK works beautifully on every device. A dedicated app is coming very soon.'],
          ].map(([icon, title, desc]) => `
            <div class="flex gap-4 p-4 rounded-xl hover:bg-green-50 transition-colors border border-gray-100">
              <div class="text-2xl flex-shrink-0">${icon}</div>
              <div><h3 class="font-semibold text-gray-900 text-sm mb-1">${title}</h3><p class="text-xs text-gray-500 leading-relaxed">${desc}</p></div>
            </div>`).join('')}
        </div>
      </div>
    </section>

    <!-- CTA -->
    <section class="bg-green-600 py-14 px-4 text-white text-center">
      <div class="max-w-2xl mx-auto">
        <h2 class="text-3xl font-extrabold mb-3">Start Selling Today</h2>
        <p class="text-green-100 mb-7">BazaarPK just launched. Be among the first sellers and get maximum visibility before the crowd arrives.</p>
        <div class="flex flex-col sm:flex-row gap-3 justify-center">
          <a href="/post-ad" class="bg-white text-green-700 font-bold px-8 py-3.5 rounded-xl hover:bg-green-50 transition-colors shadow-lg">Post Free Ad Now</a>
          <a href="/register" class="bg-green-500 text-white font-bold px-8 py-3.5 rounded-xl hover:bg-green-400 transition-colors border border-green-400">Create Account</a>
        </div>
      </div>
    </section>

    ${footerHtml}
  `))
})

// ─── LISTINGS PAGE ───────────────────────────────────────────────────────────
app.get('/listings', (c) => {
  const catIcons: Record<string, string> = {
    'Mobiles': '📱', 'Cars': '🚗', 'Property': '🏠', 'Electronics': '💻',
    'Furniture': '🛋️', 'Fashion': '👗', 'Bikes': '🏍️', 'Jobs': '💼',
    'Kids': '🧸', 'Services': '🔧', 'Animals': '🐾', 'Sports': '⚽', 'Books': '📚', 'Other': '📦'
  }

  return c.html(baseHtml('Browse Ads', `
    ${navHtml('listings')}
    <div class="max-w-7xl mx-auto px-4 py-8">
      <div class="flex flex-col lg:flex-row gap-6">
        <!-- Filters Sidebar -->
        <aside class="lg:w-64 flex-shrink-0">
          <div class="bg-white rounded-xl border border-gray-100 p-5 sticky top-20">
            <h3 class="font-bold text-gray-900 mb-4">Filters</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">Category</label>
                <select id="filterCategory" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none">
                  <option value="all">All Categories</option>
                  ${CATEGORIES.map(c => `<option value="${c}">${catIcons[c] || ''} ${c}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">City</label>
                <select id="filterCity" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="all">All Cities</option>
                  ${CITIES.map(city => `<option value="${city}">${city}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">Condition</label>
                <select id="filterCondition" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="all">Any Condition</option>
                  <option value="new">New</option>
                  <option value="used">Used</option>
                  <option value="refurbished">Refurbished</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">Price Range (Rs)</label>
                <div class="flex gap-2">
                  <input id="filterMinPrice" type="number" placeholder="Min" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <input id="filterMaxPrice" type="number" placeholder="Max" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                </div>
              </div>
              <button onclick="applyFilters()" class="w-full bg-green-600 text-white font-semibold py-2.5 rounded-lg hover:bg-green-700 transition-colors text-sm">Apply Filters</button>
              <button onclick="clearFilters()" class="w-full border border-gray-200 text-gray-600 font-medium py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm">Clear All</button>
            </div>
          </div>
        </aside>

        <!-- Main Content -->
        <main class="flex-1">
          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
            <div>
              <h1 class="text-xl font-bold text-gray-900">Browse Ads</h1>
              <p id="resultsCount" class="text-sm text-gray-500 mt-0.5">Loading...</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="relative">
                <input id="searchInput" type="text" placeholder="Search listings..." class="border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm w-52 focus:ring-2 focus:ring-green-500 outline-none">
                <svg class="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              </div>
              <select id="sortSelect" class="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>
          </div>

          <div id="listingsGrid" class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            <div class="col-span-full flex items-center justify-center py-16">
              <div class="flex flex-col items-center gap-3">
                <div class="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
                <p class="text-sm text-gray-500">Loading listings...</p>
              </div>
            </div>
          </div>

          <div id="pagination" class="flex justify-center gap-2 mt-8"></div>
        </main>
      </div>
    </div>
    ${footerHtml}

    <script>
    const catIcons = ${JSON.stringify(catIcons)};
    let currentPage = 1;
    const params = new URLSearchParams(window.location.search);

    function formatPrice(p) {
      if (p >= 10000000) return 'Rs ' + (p/10000000).toFixed(1) + ' Cr';
      if (p >= 100000) return 'Rs ' + (p/100000).toFixed(1) + ' Lac';
      return 'Rs ' + p.toLocaleString('en-PK');
    }

    function getFilters() {
      return {
        category: document.getElementById('filterCategory').value,
        city: document.getElementById('filterCity').value,
        condition: document.getElementById('filterCondition').value,
        minPrice: document.getElementById('filterMinPrice').value,
        maxPrice: document.getElementById('filterMaxPrice').value,
        search: document.getElementById('searchInput').value,
        sort: document.getElementById('sortSelect').value,
        page: currentPage
      };
    }

    async function loadListings() {
      const grid = document.getElementById('listingsGrid');
      const f = getFilters();
      grid.innerHTML = '<div class="col-span-full flex items-center justify-center py-16"><div class="flex flex-col items-center gap-3"><div class="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div><p class="text-sm text-gray-500">Loading listings...</p></div></div>';
      
      const qs = new URLSearchParams();
      Object.entries(f).forEach(([k,v]) => v && qs.set(k, String(v)));
      
      try {
        const res = await fetch('/api/listings?' + qs.toString());
        if (!res.ok) throw new Error('API error: ' + res.status);
        const data = await res.json();
        
        document.getElementById('resultsCount').textContent = data.total + ' listing' + (data.total !== 1 ? 's' : '') + ' found';
        
        if (!data.items || data.items.length === 0) {
          grid.innerHTML = '<div class="col-span-full text-center py-16"><div class="text-5xl mb-3">🔍</div><p class="text-gray-500 font-medium">No listings found</p><p class="text-sm text-gray-400 mt-1">Try adjusting your filters</p><a href="/listings" class="inline-block mt-4 text-green-600 font-semibold text-sm hover:underline">Clear Filters</a></div>';
          document.getElementById('pagination').innerHTML = '';
          return;
        }

        grid.innerHTML = data.items.map(l => \`
          <a href="/listings/\${l.id}" class="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-0.5 group block">
            <div class="h-40 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative overflow-hidden">
              \${l.photos && l.photos[0] ? \`<img src="\${l.photos[0]}" class="w-full h-full object-cover" alt="\${l.title}" loading="lazy">\` : \`<span class="text-4xl">\${catIcons[l.category] || '📦'}</span>\`}
              \${l.featured ? '<span class="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">Featured</span>' : ''}
            </div>
            <div class="p-3">
              <p class="text-xs text-green-600 font-semibold uppercase tracking-wide mb-1">\${l.category}</p>
              <h3 class="font-semibold text-gray-900 text-sm line-clamp-2 mb-2 group-hover:text-green-600">\${l.title}</h3>
              <p class="text-base font-bold text-green-700">\${formatPrice(l.price)}</p>
              <div class="flex items-center justify-between mt-2 text-xs text-gray-400">
                <span>📍 \${l.city}</span>
                <span>👁 \${l.views}</span>
              </div>
            </div>
          </a>\`).join('');

        // Pagination
        const pag = document.getElementById('pagination');
        if (data.pages > 1) {
          let html = '';
          for (let i = 1; i <= data.pages; i++) {
            html += \`<button onclick="goToPage(\${i})" class="w-9 h-9 rounded-lg text-sm font-medium transition-colors \${i === data.page ? 'bg-green-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-green-50'}">\${i}</button>\`;
          }
          pag.innerHTML = html;
        } else {
          pag.innerHTML = '';
        }
      } catch(e) {
        console.error('Error loading listings:', e);
        grid.innerHTML = '<div class="col-span-full text-center py-16"><div class="text-5xl mb-3">⚠️</div><p class="text-gray-500 font-medium">Failed to load listings</p><button onclick="loadListings()" class="mt-4 text-green-600 font-semibold text-sm hover:underline">Retry</button></div>';
      }
    }

    function goToPage(p) { currentPage = p; loadListings(); window.scrollTo(0,0); }
    function applyFilters() { currentPage = 1; loadListings(); }
    function clearFilters() {
      document.getElementById('filterCategory').value = 'all';
      document.getElementById('filterCity').value = 'all';
      document.getElementById('filterCondition').value = 'all';
      document.getElementById('filterMinPrice').value = '';
      document.getElementById('filterMaxPrice').value = '';
      document.getElementById('searchInput').value = '';
      document.getElementById('sortSelect').value = 'newest';
      currentPage = 1;
      loadListings();
    }

    // Pre-fill from URL params
    if (params.get('category')) document.getElementById('filterCategory').value = params.get('category');
    if (params.get('city')) document.getElementById('filterCity').value = params.get('city');
    if (params.get('sort')) document.getElementById('sortSelect').value = params.get('sort');
    if (params.get('search')) document.getElementById('searchInput').value = params.get('search');

    // Search on enter
    document.getElementById('searchInput').addEventListener('keyup', e => { if (e.key === 'Enter') applyFilters(); });
    document.getElementById('sortSelect').addEventListener('change', () => applyFilters());

    loadListings();
    </script>
  `))
})

// ─── LISTING DETAIL PAGE ─────────────────────────────────────────────────────
app.get('/listings/:id', async (c) => {
  const id = c.req.param('id')
  return c.html(baseHtml('Listing Detail', `
    ${navHtml('listings')}
    <div class="max-w-5xl mx-auto px-4 py-8" id="listingContainer">
      <div class="flex items-center justify-center py-20">
        <div class="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    </div>
    ${footerHtml}
    <script>
    const catIcons = {"Mobiles":"📱","Cars":"🚗","Property":"🏠","Electronics":"💻","Furniture":"🛋️","Fashion":"👗","Bikes":"🏍️","Jobs":"💼","Kids":"🧸","Services":"🔧","Animals":"🐾","Sports":"⚽","Books":"📚","Other":"📦"};
    function formatPrice(p) {
      if (p >= 10000000) return 'Rs ' + (p/10000000).toFixed(1) + ' Cr';
      if (p >= 100000) return 'Rs ' + (p/100000).toFixed(1) + ' Lac';
      return 'Rs ' + p.toLocaleString('en-PK');
    }
    async function loadListing() {
      const container = document.getElementById('listingContainer');
      try {
        const res = await fetch('/api/listings/${id}');
        if (!res.ok) { container.innerHTML = '<div class="text-center py-20"><p class="text-5xl mb-3">😕</p><p class="text-gray-500 text-lg font-medium">Listing not found</p><a href="/listings" class="mt-4 inline-block text-green-600 hover:underline">Back to listings</a></div>'; return; }
        const l = await res.json();
        document.title = l.title + ' – BazaarPK';
        const since = l.member_since ? new Date(l.member_since).toLocaleDateString('en-PK', {month:'long',year:'numeric'}) : 'Recently';
        const expiryDate = l.expires_at ? new Date(l.expires_at).toLocaleDateString('en-PK', {day:'numeric',month:'short',year:'numeric'}) : 'N/A';
        container.innerHTML = \`
          <div class="mb-4"><a href="/listings" class="text-sm text-green-600 hover:underline">← Back to listings</a> <span class="text-gray-300 mx-2">|</span> <span class="text-sm text-gray-500">\${l.category}</span></div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2">
              <div class="bg-white rounded-xl border border-gray-100 overflow-hidden mb-4">
                <div class="h-80 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
                  \${l.photos && l.photos[0] ? \`<img src="\${l.photos[0]}" class="w-full h-full object-contain" alt="\${l.title}">\` : \`<span class="text-8xl">\${catIcons[l.category]||'📦'}</span>\`}
                </div>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 p-6">
                <div class="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <span class="text-xs text-green-600 font-semibold uppercase tracking-wide">\${l.category}\${l.sub_category?' › '+l.sub_category:''}</span>
                    <h1 class="text-2xl font-bold text-gray-900 mt-1">\${l.title}</h1>
                  </div>
                  \${l.featured ? '<span class="flex-shrink-0 bg-yellow-100 text-yellow-700 text-xs font-bold px-3 py-1 rounded-full">⭐ Featured</span>' : ''}
                </div>
                <div class="flex items-center gap-4 mb-5">
                  <span class="text-3xl font-extrabold text-green-700">\${formatPrice(l.price)}</span>
                  \${l.price_negotiable ? '<span class="text-sm bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-lg font-medium">Negotiable</span>' : ''}
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-sm">
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Condition</div><div class="font-semibold capitalize">\${l.condition}</div></div>
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Location</div><div class="font-semibold">\${l.city}\${l.area?', '+l.area:''}</div></div>
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Views</div><div class="font-semibold">👁 \${l.views}</div></div>
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Expires</div><div class="font-semibold text-xs">\${expiryDate}</div></div>
                </div>
                <h3 class="font-bold text-gray-900 mb-2">Description</h3>
                <p class="text-gray-600 leading-relaxed whitespace-pre-wrap text-sm">\${l.description || 'No description provided.'}</p>
              </div>
            </div>
            <div class="space-y-4">
              <!-- Seller Card -->
              <div class="bg-white rounded-xl border border-gray-100 p-5">
                <h3 class="font-bold text-gray-900 mb-3">Seller Information</h3>
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-xl font-bold text-green-700">\${l.seller_name?.charAt(0)||'?'}</div>
                  <div>
                    <div class="font-semibold text-gray-900">\${l.seller_name}</div>
                    <div class="text-xs text-gray-500">Member since \${since}</div>
                    \${l.seller_verified ? '<span class="inline-flex items-center gap-1 text-xs text-green-600 font-medium mt-0.5">✅ CNIC Verified</span>' : '<span class="text-xs text-gray-400">⏳ Not Verified</span>'}
                  </div>
                </div>
                <div class="grid grid-cols-3 gap-2 text-center text-xs mb-4">
                  <div class="bg-gray-50 rounded-lg p-2"><div class="font-bold text-gray-900">\${l.seller_total_ads||0}</div><div class="text-gray-500">Ads</div></div>
                  <div class="bg-gray-50 rounded-lg p-2"><div class="font-bold text-gray-900">\${l.seller_rating?l.seller_rating.toFixed(1):'New'}</div><div class="text-gray-500">Rating</div></div>
                  <div class="bg-gray-50 rounded-lg p-2"><div class="font-bold text-gray-900">\${l.seller_reviews||0}</div><div class="text-gray-500">Reviews</div></div>
                </div>
                <div id="contactSection">
                  <button onclick="showContact()" class="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-colors mb-2">📞 Show Contact</button>
                  <button onclick="sendMessage()" class="w-full border-2 border-green-600 text-green-700 font-semibold py-3 rounded-xl hover:bg-green-50 transition-colors">💬 Send Message</button>
                </div>
              </div>
              <!-- Safety Tips -->
              <div class="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <h4 class="font-bold text-amber-800 text-sm mb-2">⚠️ Safety Tips</h4>
                <ul class="text-xs text-amber-700 space-y-1">
                  <li>• Meet in a public place</li>
                  <li>• Don't pay in advance</li>
                  <li>• Inspect item before paying</li>
                  <li>• Use BazaarPK escrow for safety</li>
                </ul>
              </div>
            </div>
          </div>\`;
      } catch(e) {
        container.innerHTML = '<div class="text-center py-20"><p class="text-5xl mb-3">⚠️</p><p class="text-gray-500">Error loading listing</p></div>';
      }
    }
    function showContact() {
      document.getElementById('contactSection').innerHTML = '<div class="bg-green-50 border border-green-200 rounded-xl p-4 text-center"><p class="text-sm text-gray-600 mb-1">Contact Seller</p><p class="text-xl font-bold text-green-700">+92-XXX-XXXXXXX</p><p class="text-xs text-gray-500 mt-1">Mention BazaarPK when you call</p></div>';
    }
    function sendMessage() {
      const user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
      if (!user) { window.location.href = '/login?redirect=/listings/${id}'; return; }
      alert('Message feature coming soon!');
    }
    loadListing();
    </script>
  `))
})

// ─── LOGIN PAGE ───────────────────────────────────────────────────────────────
app.get('/login', (c) => {
  return c.html(baseHtml('Sign In', `
    ${navHtml()}
    <div class="min-h-screen flex items-center justify-center px-4 py-12">
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-2 mb-4">
            <div class="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center">
              <span class="text-white font-bold text-lg">B</span>
            </div>
            <span class="text-2xl font-bold">Bazaar<span class="text-green-600">PK</span></span>
          </div>
          <h1 class="text-2xl font-bold text-gray-900">Welcome back</h1>
          <p class="text-gray-500 text-sm mt-1">Sign in to your account</p>
        </div>
        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div id="errorMsg" class="hidden bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5"></div>
          <form id="loginForm" class="space-y-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
              <input type="email" id="email" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none" placeholder="you@example.com">
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input type="password" id="password" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="••••••••">
            </div>
            <button type="submit" id="submitBtn" class="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors mt-2">Sign In</button>
          </form>
          <p class="text-center text-sm text-gray-500 mt-5">Don't have an account? <a href="/register" class="text-green-600 font-semibold hover:underline">Register free</a></p>
        </div>
      </div>
    </div>
    ${footerHtml}
    <script>
    document.getElementById('loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('submitBtn');
      const errDiv = document.getElementById('errorMsg');
      btn.disabled = true; btn.textContent = 'Signing in...';
      errDiv.classList.add('hidden');
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email: document.getElementById('email').value, password: document.getElementById('password').value })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        localStorage.setItem('bazaarpk_token', data.token);
        localStorage.setItem('bazaarpk_user', JSON.stringify(data.user));
        const redirect = new URLSearchParams(window.location.search).get('redirect') || '/dashboard';
        window.location.href = redirect;
      } catch(err) {
        errDiv.textContent = err.message;
        errDiv.classList.remove('hidden');
        btn.disabled = false; btn.textContent = 'Sign In';
      }
    });
    // Redirect if already logged in
    if (localStorage.getItem('bazaarpk_token')) window.location.href = '/dashboard';
    </script>
  `))
})

// ─── REGISTER PAGE ────────────────────────────────────────────────────────────
app.get('/register', (c) => {
  return c.html(baseHtml('Create Account', `
    ${navHtml()}
    <div class="min-h-screen flex items-center justify-center px-4 py-12">
      <div class="w-full max-w-md">
        <div class="text-center mb-8">
          <div class="inline-flex items-center gap-2 mb-4">
            <div class="w-10 h-10 bg-green-600 rounded-xl flex items-center justify-center">
              <span class="text-white font-bold text-lg">B</span>
            </div>
            <span class="text-2xl font-bold">Bazaar<span class="text-green-600">PK</span></span>
          </div>
          <h1 class="text-2xl font-bold text-gray-900">Create your account</h1>
          <p class="text-gray-500 text-sm mt-1">Join Pakistan's safest marketplace</p>
        </div>
        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div id="errorMsg" class="hidden bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5"></div>
          <form id="registerForm" class="space-y-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Full Name</label>
              <input type="text" id="name" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="Your full name">
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Email Address</label>
              <input type="email" id="email" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="you@example.com">
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Phone Number</label>
              <input type="tel" id="phone" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="+92 300 0000000">
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">City</label>
              <select id="city" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="">Select your city</option>
                ${CITIES.map(city => `<option value="${city}">${city}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Password</label>
              <input type="password" id="password" required minlength="8" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="Minimum 8 characters">
            </div>
            <div class="flex items-start gap-2">
              <input type="checkbox" id="terms" required class="mt-1 accent-green-600">
              <label for="terms" class="text-xs text-gray-600">I agree to BazaarPK's <a href="#" class="text-green-600 hover:underline">Terms of Service</a> and <a href="#" class="text-green-600 hover:underline">Privacy Policy</a></label>
            </div>
            <button type="submit" id="submitBtn" class="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors">Create Account</button>
          </form>
          <p class="text-center text-sm text-gray-500 mt-5">Already have an account? <a href="/login" class="text-green-600 font-semibold hover:underline">Sign in</a></p>
        </div>
      </div>
    </div>
    ${footerHtml}
    <script>
    document.getElementById('registerForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('submitBtn');
      const errDiv = document.getElementById('errorMsg');
      btn.disabled = true; btn.textContent = 'Creating account...';
      errDiv.classList.add('hidden');
      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({
            name: document.getElementById('name').value,
            email: document.getElementById('email').value,
            phone: document.getElementById('phone').value,
            city: document.getElementById('city').value,
            password: document.getElementById('password').value
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');
        localStorage.setItem('bazaarpk_token', data.token);
        localStorage.setItem('bazaarpk_user', JSON.stringify(data.user));
        window.location.href = '/dashboard';
      } catch(err) {
        errDiv.textContent = err.message;
        errDiv.classList.remove('hidden');
        btn.disabled = false; btn.textContent = 'Create Account';
      }
    });
    if (localStorage.getItem('bazaarpk_token')) window.location.href = '/dashboard';
    </script>
  `))
})

// ─── POST AD PAGE ─────────────────────────────────────────────────────────────
app.get('/post-ad', (c) => {
  return c.html(baseHtml('Post an Ad', `
    ${navHtml()}
    <div class="max-w-2xl mx-auto px-4 py-10">
      <div class="mb-6">
        <h1 class="text-2xl font-bold text-gray-900">Post a Free Ad</h1>
        <p class="text-gray-500 text-sm mt-1">Fill in the details below to list your item</p>
      </div>
      <div id="authGate" class="hidden bg-amber-50 border border-amber-200 rounded-xl p-6 text-center mb-6">
        <p class="text-amber-800 font-semibold mb-3">You need to be signed in to post an ad</p>
        <a href="/login?redirect=/post-ad" class="inline-block bg-green-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-green-700 transition-colors">Sign In to Continue</a>
      </div>
      <div id="postForm" class="hidden">
        <div id="successMsg" class="hidden bg-green-50 border border-green-200 rounded-xl p-5 mb-5 text-center">
          <p class="text-2xl mb-2">🎉</p>
          <p class="text-green-800 font-bold text-lg">Ad Posted Successfully!</p>
          <div class="flex gap-3 justify-center mt-4">
            <a id="viewAdLink" href="#" class="bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-green-700 text-sm">View Your Ad</a>
            <button onclick="resetForm()" class="border border-gray-200 text-gray-700 font-medium px-5 py-2.5 rounded-xl hover:bg-gray-50 text-sm">Post Another</button>
          </div>
        </div>
        <div id="errorMsg" class="hidden bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5"></div>
        <form id="adForm" class="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 space-y-5">
          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1.5">Ad Title *</label>
            <input type="text" id="title" required maxlength="100" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. iPhone 14 Pro Max 256GB – Excellent Condition">
            <p class="text-xs text-gray-400 mt-1">Be specific – good titles get more responses</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Category *</label>
              <select id="category" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="">Select category</option>
                ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Condition *</label>
              <select id="condition" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="used">Used</option>
                <option value="new">New</option>
                <option value="refurbished">Refurbished</option>
              </select>
            </div>
          </div>
          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1.5">Description *</label>
            <textarea id="description" required rows="4" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none resize-none" placeholder="Describe your item in detail – condition, age, accessories included, reason for selling..."></textarea>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Price (Rs) *</label>
              <input type="number" id="price" required min="1" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. 150000">
            </div>
            <div class="flex items-end pb-1">
              <label class="flex items-center gap-2.5 cursor-pointer">
                <input type="checkbox" id="negotiable" class="w-4 h-4 accent-green-600">
                <span class="text-sm font-medium text-gray-700">Price is negotiable</span>
              </label>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">City *</label>
              <select id="city" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="">Select city</option>
                ${CITIES.map(city => `<option value="${city}">${city}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Area / Neighbourhood</label>
              <input type="text" id="area" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. DHA Phase 5">
            </div>
          </div>
          <button type="submit" id="submitBtn" class="w-full bg-green-600 text-white font-bold py-3.5 rounded-xl hover:bg-green-700 transition-colors text-base">🚀 Post Ad for Free</button>
        </form>
      </div>
    </div>
    ${footerHtml}
    <script>
    const user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
    const token = localStorage.getItem('bazaarpk_token');
    if (!user || !token) {
      document.getElementById('authGate').classList.remove('hidden');
    } else {
      document.getElementById('postForm').classList.remove('hidden');
    }
    document.getElementById('adForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('submitBtn');
      const errDiv = document.getElementById('errorMsg');
      btn.disabled = true; btn.textContent = 'Posting...';
      errDiv.classList.add('hidden');
      try {
        const res = await fetch('/api/listings', {
          method: 'POST',
          headers: {'Content-Type':'application/json','Authorization':'Bearer '+token},
          body: JSON.stringify({
            user_id: user.id,
            title: document.getElementById('title').value,
            description: document.getElementById('description').value,
            price: parseInt(document.getElementById('price').value),
            price_negotiable: document.getElementById('negotiable').checked,
            category: document.getElementById('category').value,
            condition: document.getElementById('condition').value,
            city: document.getElementById('city').value,
            area: document.getElementById('area').value,
            photos: []
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to post ad');
        document.getElementById('adForm').classList.add('hidden');
        document.getElementById('viewAdLink').href = '/listings/' + data.id;
        document.getElementById('successMsg').classList.remove('hidden');
      } catch(err) {
        errDiv.textContent = err.message;
        errDiv.classList.remove('hidden');
        btn.disabled = false; btn.textContent = '🚀 Post Ad for Free';
      }
    });
    function resetForm() {
      document.getElementById('adForm').reset();
      document.getElementById('adForm').classList.remove('hidden');
      document.getElementById('successMsg').classList.add('hidden');
    }
    </script>
  `))
})

// ─── DASHBOARD PAGE ───────────────────────────────────────────────────────────
app.get('/dashboard', (c) => {
  return c.html(baseHtml('My Dashboard', `
    ${navHtml()}
    <div class="max-w-5xl mx-auto px-4 py-8">
      <div id="authGate" class="hidden text-center py-20">
        <p class="text-5xl mb-4">🔒</p>
        <h2 class="text-xl font-bold text-gray-900 mb-2">Sign in to view your dashboard</h2>
        <a href="/login?redirect=/dashboard" class="inline-block mt-3 bg-green-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-green-700">Sign In</a>
      </div>
      <div id="dashboardContent" class="hidden">
        <div class="flex items-center justify-between mb-7">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">My Dashboard</h1>
            <p id="welcomeMsg" class="text-gray-500 text-sm mt-0.5"></p>
          </div>
          <div class="flex gap-3">
            <a href="/post-ad" class="bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-green-700 transition-colors text-sm">+ Post New Ad</a>
            <button onclick="logout()" class="border border-gray-200 text-gray-600 font-medium px-5 py-2.5 rounded-xl hover:bg-gray-50 transition-colors text-sm">Sign Out</button>
          </div>
        </div>

        <!-- Stats -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-7">
          <div class="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <div id="statAds" class="text-2xl font-extrabold text-green-600">-</div>
            <div class="text-xs text-gray-500 mt-1">Active Ads</div>
          </div>
          <div class="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <div id="statViews" class="text-2xl font-extrabold text-blue-600">-</div>
            <div class="text-xs text-gray-500 mt-1">Total Views</div>
          </div>
          <div class="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <div id="statSaves" class="text-2xl font-extrabold text-purple-600">-</div>
            <div class="text-xs text-gray-500 mt-1">Times Saved</div>
          </div>
          <div class="bg-white rounded-xl border border-gray-100 p-4 text-center">
            <div id="statRating" class="text-2xl font-extrabold text-yellow-500">-</div>
            <div class="text-xs text-gray-500 mt-1">Seller Rating</div>
          </div>
        </div>

        <!-- My Ads -->
        <div class="bg-white rounded-xl border border-gray-100 p-5">
          <h2 class="font-bold text-gray-900 mb-4">My Listings</h2>
          <div id="myListings">
            <div class="flex items-center justify-center py-8">
              <div class="w-6 h-6 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    ${footerHtml}
    <script>
    function formatPrice(p) {
      if (p >= 10000000) return 'Rs ' + (p/10000000).toFixed(1) + ' Cr';
      if (p >= 100000) return 'Rs ' + (p/100000).toFixed(1) + ' Lac';
      return 'Rs ' + p.toLocaleString('en-PK');
    }
    const user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
    const token = localStorage.getItem('bazaarpk_token');
    if (!user || !token) {
      document.getElementById('authGate').classList.remove('hidden');
    } else {
      document.getElementById('dashboardContent').classList.remove('hidden');
      document.getElementById('welcomeMsg').textContent = 'Welcome back, ' + user.name;
      loadDashboard();
    }
    async function loadDashboard() {
      try {
        const res = await fetch('/api/users/' + user.id + '/listings', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        const data = await res.json();
        const items = data.items || [];
        const active = items.filter(i => i.status === 'active');
        const totalViews = items.reduce((s, i) => s + (i.views || 0), 0);
        const totalSaves = items.reduce((s, i) => s + (i.saves || 0), 0);
        document.getElementById('statAds').textContent = active.length;
        document.getElementById('statViews').textContent = totalViews;
        document.getElementById('statSaves').textContent = totalSaves;
        document.getElementById('statRating').textContent = user.rating ? user.rating.toFixed(1) : 'New';

        if (items.length === 0) {
          document.getElementById('myListings').innerHTML = '<div class="text-center py-10"><p class="text-4xl mb-3">📋</p><p class="text-gray-500 mb-4">You have not posted any ads yet</p><a href="/post-ad" class="inline-block bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-green-700 text-sm">Post Your First Ad</a></div>';
          return;
        }
        document.getElementById('myListings').innerHTML = items.map(l => \`
          <div class="flex items-center gap-4 py-3 border-b border-gray-50 last:border-0">
            <div class="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center text-xl flex-shrink-0">\${{"Mobiles":"📱","Cars":"🚗","Property":"🏠","Electronics":"💻","Furniture":"🛋️","Fashion":"👗","Bikes":"🏍️","Jobs":"💼","Kids":"🧸","Services":"🔧","Animals":"🐾","Sports":"⚽","Books":"📚","Other":"📦"}[l.category]||'📦'}</div>
            <div class="flex-1 min-w-0">
              <a href="/listings/\${l.id}" class="font-semibold text-gray-900 text-sm hover:text-green-600 block truncate">\${l.title}</a>
              <div class="flex items-center gap-3 mt-0.5 text-xs text-gray-400">
                <span class="font-semibold text-green-600">\${formatPrice(l.price)}</span>
                <span>👁 \${l.views||0} views</span>
                <span class="\${l.status==='active'?'text-green-600':'text-red-500'} font-medium">\${l.status}</span>
              </div>
            </div>
            <a href="/listings/\${l.id}" class="text-xs text-green-600 hover:underline flex-shrink-0">View →</a>
          </div>\`).join('');
      } catch(e) {
        document.getElementById('myListings').innerHTML = '<p class="text-center text-red-500 py-8 text-sm">Error loading your listings</p>';
      }
    }
    function logout() {
      fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token } });
      localStorage.removeItem('bazaarpk_token');
      localStorage.removeItem('bazaarpk_user');
      window.location.href = '/';
    }
    </script>
  `))
})

// ─── ABOUT PAGE ───────────────────────────────────────────────────────────────
app.get('/about', (c) => {
  return c.html(baseHtml('About Us', `
    ${navHtml('about')}

    <section class="bg-gradient-to-br from-green-600 to-emerald-800 text-white py-16 px-4 text-center">
      <h1 class="text-4xl font-extrabold mb-3">About BazaarPK</h1>
      <p class="text-green-100 text-lg max-w-xl mx-auto">Pakistan's safest, most trusted online marketplace — built for Pakistanis, by Pakistanis.</p>
    </section>

    <section class="py-16 px-4">
      <div class="max-w-3xl mx-auto">
        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 mb-8">
          <h2 class="text-2xl font-bold text-gray-900 mb-4">Our Mission</h2>
          <p class="text-gray-600 leading-relaxed text-base">BazaarPK was built to solve a simple problem: buying and selling secondhand goods in Pakistan was unsafe, inconvenient, and full of fraud. We set out to change that.</p>
          <p class="text-gray-600 leading-relaxed text-base mt-3">We believe every Pakistani deserves a trustworthy digital marketplace where they can post free ads, find great deals, and transact with confidence — without fear of scams or hidden fees.</p>
          <p class="text-gray-600 leading-relaxed text-base mt-3">We're starting lean, growing with our users, and committed to keeping the core experience free forever.</p>
        </div>

        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          ${[
            ['🛡️', 'Trust & Safety', 'CNIC-verified sellers, fraud detection & buyer protection'],
            ['🆓', 'Free to Post', '4 free ads per category per month, always'],
            ['🌍', 'Pakistan-Wide', 'All major cities — Karachi, Lahore, Islamabad & more'],
            ['⭐', 'Seller Reviews', 'Transparent ratings so you know who you\'re dealing with'],
          ].map(([icon, title, desc]) => `
            <div class="bg-white rounded-xl border border-gray-100 p-5 text-center shadow-sm">
              <div class="text-3xl mb-2">${icon}</div>
              <h3 class="font-bold text-gray-900 text-sm mb-1">${title}</h3>
              <p class="text-xs text-gray-500">${desc}</p>
            </div>`).join('')}
        </div>

        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8 mb-8">
          <h2 class="text-xl font-bold text-gray-900 mb-5">Our Core Values</h2>
          <div class="space-y-4">
            ${[
              ['🔒', 'Safety First', 'Every feature we build starts with the question: does this protect our users?'],
              ['👥', 'Community Driven', 'We listen to sellers and buyers to build features they actually need.'],
              ['🚀', 'Always Improving', 'We ship fast, fix quickly, and never stop making BazaarPK better.'],
            ].map(([icon, title, desc]) => `
              <div class="flex gap-4 items-start">
                <span class="text-2xl flex-shrink-0">${icon}</span>
                <div><h3 class="font-semibold text-gray-900">${title}</h3><p class="text-sm text-gray-500 mt-0.5">${desc}</p></div>
              </div>`).join('')}
          </div>
        </div>

        <div class="bg-green-50 border border-green-200 rounded-2xl p-8 text-center">
          <h2 class="text-xl font-bold text-gray-900 mb-2">Get In Touch</h2>
          <p class="text-gray-600 text-sm mb-4">Have questions, feedback, or partnership ideas? We'd love to hear from you.</p>
          <a href="mailto:hello@bazaarpk.com" class="inline-block bg-green-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-green-700 transition-colors">hello@bazaarpk.com</a>
        </div>
      </div>
    </section>

    ${footerHtml}
  `))
})

// ─── 404 HANDLER ─────────────────────────────────────────────────────────────
app.notFound((c) => {
  return c.html(baseHtml('Page Not Found', `
    ${navHtml()}
    <div class="min-h-screen flex items-center justify-center px-4">
      <div class="text-center">
        <div class="text-8xl mb-5">😕</div>
        <h1 class="text-4xl font-extrabold text-gray-900 mb-2">404</h1>
        <p class="text-xl text-gray-600 mb-2">Page Not Found</p>
        <p class="text-gray-400 mb-7 text-sm">The page you're looking for doesn't exist or has been moved.</p>
        <div class="flex gap-3 justify-center">
          <a href="/" class="bg-green-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-green-700 transition-colors">Go Home</a>
          <a href="/listings" class="border border-gray-200 text-gray-700 font-medium px-6 py-3 rounded-xl hover:bg-gray-50 transition-colors">Browse Ads</a>
        </div>
      </div>
    </div>
    ${footerHtml}
  `), 404)
})

export default app
