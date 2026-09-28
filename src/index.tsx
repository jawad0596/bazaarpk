import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { serveStatic } from 'hono/cloudflare-workers'

type Bindings = {
  DB: D1Database
  RESEND_API_KEY?: string
}

const app = new Hono<{ Bindings: Bindings }>()

// ─── SECURITY HEADERS (applied to every response) ───────────────────────────
app.use('*', async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('X-Frame-Options', 'DENY')
  c.header('X-XSS-Protection', '1; mode=block')
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin')
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains')
  c.header('Content-Security-Policy',
    "default-src 'self'; " +
    "script-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://cdn.jsdelivr.net https://static.cloudflareinsights.com; " +
    "style-src 'self' 'unsafe-inline' https://cdn.tailwindcss.com https://fonts.googleapis.com https://cdn.jsdelivr.net; " +
    "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net; " +
    "img-src 'self' data: https:; " +
    "connect-src 'self' https://cloudflareinsights.com; " +
    "frame-ancestors 'none'"
  )
})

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
  'Mobile & Computers', 'Cars', 'Bikes', 'Property',
  'Furniture', 'Fashion', 'Kids', 'Services', 'Jobs', 'Animals', 'Books', 'Sports', 'Other'
]

// Category-specific configuration
const CATEGORY_CONFIG: Record<string, any> = {
  'Mobile & Computers': {
    icon: '📱',
    subCategories: ['Mobile Phone', 'Tablet', 'Laptop', 'Desktop', 'Accessories', 'Other'],
    extraFields: ['ram', 'rom', 'display_size', 'processor'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' },
      { value: 'refurbished', label: 'Refurbished' },
      { value: 'for_parts', label: 'For Parts / Not Working' }
    ]
  },
  'Cars': {
    icon: '🚗',
    subCategories: ['Sedan', 'SUV', 'Hatchback', 'Pickup/Truck', 'Van/Bus', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' },
      { value: 'for_parts', label: 'For Parts' }
    ]
  },
  'Bikes': {
    icon: '🏍️',
    subCategories: ['Motorcycle', 'Scooter', 'Bicycle', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' },
      { value: 'for_parts', label: 'For Parts' }
    ]
  },
  'Property': {
    icon: '🏠',
    subCategories: ['House', 'Flat/Apartment', 'Plot', 'Commercial', 'Warehouse', 'Other'],
    extraFields: ['property_type', 'area_size', 'area_unit'],
    conditionOptions: [
      { value: 'plot', label: 'Plot / Land (Under Construction)' },
      { value: 'constructed', label: 'Constructed Building' },
      { value: 'new', label: 'Newly Built' },
      { value: 'used', label: 'Existing / Old' }
    ],
    areaUnits: ['Marla', 'Kanal', 'Square Feet', 'Square Yards', 'Acres']
  },
  'Furniture': {
    icon: '🛋️',
    subCategories: ['Sofa/Chairs', 'Beds', 'Tables/Desks', 'Cupboards/Wardrobes', 'Kitchen', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' },
      { value: 'refurbished', label: 'Refurbished' }
    ]
  },
  'Fashion': {
    icon: '👗',
    subCategories: ["Men's Clothing", "Women's Clothing", "Kids' Clothing", 'Shoes', 'Watches', 'Jewellery', 'Bags', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New with Tags' },
      { value: 'like_new', label: 'Like New' },
      { value: 'used', label: 'Used' }
    ]
  },
  'Kids': {
    icon: '🧸',
    subCategories: ['Toys', 'Strollers', 'Baby Gear', 'Books', 'Clothing', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'like_new', label: 'Like New' },
      { value: 'used', label: 'Used' }
    ]
  },
  'Services': {
    icon: '🔧',
    subCategories: ['Home Repair', 'Plumbing', 'Electrical', 'Cleaning', 'Tutoring', 'IT Services', 'Event Planning', 'Other'],
    conditionOptions: []  // No condition for services
  },
  'Jobs': {
    icon: '💼',
    subCategories: [
      'Accounting / Finance', 'Administration', 'Architecture / Interior Design',
      'Call Centre / Customer Service', 'Construction / Labour',
      'Content Writing / Editing', 'Data Entry / Back Office',
      'Delivery / Driver', 'Education / Teaching',
      'Engineering', 'Graphic Design / Web',
      'Health / Medical', 'Hotel / Restaurant',
      'IT / Software', 'Legal',
      'Management', 'Marketing / Sales',
      'Mechanic / Technical', 'Part Time',
      'Real Estate', 'Security / Safety',
      'Tailor / Stitching', 'Warehouse / Store',
      'Other'
    ],
    extraFields: ['job_type', 'salary_type'],
    conditionOptions: []  // No condition for jobs
  },
  'Animals': {
    icon: '🐾',
    subCategories: ['Cow', 'Goat', 'Sheep', 'Buffalo', 'Horse', 'Camel', 'Cat', 'Dog', 'Birds', 'Fish', 'Hen / Poultry', 'Other'],
    extraFields: ['animal_gender', 'animal_age', 'animal_age_unit'],
    conditionOptions: []  // No condition — age used instead
  },
  'Books': {
    icon: '📚',
    subCategories: ['Textbooks', 'Islamic', 'Fiction / Novels', 'Self Help', 'Comics', 'Magazines', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' }
    ]
  },
  'Sports': {
    icon: '⚽',
    subCategories: ['Cricket', 'Football', 'Badminton', 'Gym Equipment', 'Cycling', 'Other'],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' }
    ]
  },
  'Other': {
    icon: '📦',
    subCategories: [],
    conditionOptions: [
      { value: 'new', label: 'New' },
      { value: 'used', label: 'Used' },
      { value: 'refurbished', label: 'Refurbished' }
    ]
  }
}
const CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Faisalabad',
  'Multan', 'Peshawar', 'Quetta', 'Sialkot', 'Gujranwala', 'Hyderabad', 'Other'
]

function parsePhotos(raw: string | null): string[] {
  try { return JSON.parse(raw || '[]') } catch { return [] }
}

// Escapes user-generated content before injecting into server-rendered HTML
function escHtml(s: any): string {
  if (s === null || s === undefined) return ''
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function formatPriceServer(p: number): string {
  if (p >= 10000000) return 'Rs ' + (p / 10000000).toFixed(1) + ' Cr'
  if (p >= 100000) return 'Rs ' + (p / 100000).toFixed(1) + ' Lac'
  return 'Rs ' + Math.round(p).toLocaleString('en-PK')
}

const CAT_ICONS: Record<string, string> = {
  'Mobile & Computers': '\u{1F4F1}', 'Cars': '\u{1F697}', 'Property': '\u{1F3E0}',
  'Furniture': '\u{1F6CB}\uFE0F', 'Fashion': '\u{1F457}', 'Bikes': '\u{1F3CD}\uFE0F', 'Jobs': '\u{1F4BC}',
  'Kids': '\u{1F9F8}', 'Services': '\u{1F527}', 'Animals': '\u{1F43E}', 'Sports': '\u26BD', 'Books': '\u{1F4DA}', 'Other': '\u{1F4E6}'
}

// ─── SHARED LISTING QUERIES (used by both /api routes and SSR pages) ─────────
async function queryListings(DB: any, opts: {
  page?: number, limit?: number, sort?: string, category?: string, city?: string,
  condition?: string, minPrice?: string, maxPrice?: string, search?: string
}) {
  const page = Math.max(1, opts.page || 1)
  const limit = Math.min(50, Math.max(1, opts.limit || 20))
  const offset = (page - 1) * limit
  const sort = opts.sort || 'newest'

  // Auto-expire listings past their expiry date
  // This runs lazily on each browse request — efficient enough for current scale
  try {
    const { DB } = c.env as any
    if (DB) {
      await DB.prepare(`
        UPDATE listings SET status='expired', updated_at=CURRENT_TIMESTAMP
        WHERE status='active' AND expires_at IS NOT NULL AND expires_at < datetime('now')
      `).run()
    }
  } catch(_) {}
  let where = "WHERE l.status = 'active' AND l.photo_status = 'approved' AND (l.expires_at IS NULL OR l.expires_at > datetime('now'))"
  const params: any[] = []

  if (opts.category && opts.category !== 'all' && opts.category !== '') { where += ' AND l.category = ?'; params.push(opts.category) }
  if (opts.city && opts.city !== 'all' && opts.city !== '') { where += ' AND l.city = ?'; params.push(opts.city) }
  if (opts.condition && opts.condition !== 'all' && opts.condition !== '') { where += ' AND l.condition = ?'; params.push(opts.condition) }
  if (opts.minPrice && opts.minPrice !== '') { where += ' AND l.price >= ?'; params.push(parseInt(opts.minPrice)) }
  if (opts.maxPrice && opts.maxPrice !== '') { where += ' AND l.price <= ?'; params.push(parseInt(opts.maxPrice)) }
  if (opts.search && opts.search !== '') { where += ' AND (l.title LIKE ? OR l.description LIKE ?)'; params.push('%' + opts.search + '%', '%' + opts.search + '%') }

  const orderMap: Record<string, string> = {
    'newest': 'l.created_at DESC', 'oldest': 'l.created_at ASC',
    'price_low': 'l.price ASC', 'price_high': 'l.price DESC', 'popular': 'l.views DESC',
  }
  const orderBy = orderMap[sort] || 'l.created_at DESC'

  const countResult = await DB.prepare(`SELECT COUNT(*) as total FROM listings l ${where}`).bind(...params).first<{ total: number }>()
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

  return { items, total, page, pages: Math.ceil(total / limit) }
}

async function queryListingById(DB: any, id: number, requestingUserId: number | null, incrementView = true) {
  const row = await DB.prepare(`
    SELECT l.*, (u.first_name || ' ' || u.last_name) as seller_name, u.phone as seller_phone, u.city as seller_city,
           u.cnic_verified as seller_verified, u.id as seller_id, u.member_since,
           u.avatar_url as seller_avatar, 0 as seller_total_ads,
           NULL as seller_rating, 0 as seller_reviews
    FROM listings l
    JOIN users u ON l.user_id = u.id
    WHERE l.id = ?
  `).bind(id).first<any>()

  if (!row) return null

  const isOwner = requestingUserId !== null && row.user_id === requestingUserId
  if (!isOwner && (row.status !== 'active' || row.photo_status !== 'approved')) return null

  if (incrementView && row.status === 'active' && row.photo_status === 'approved') {
    await DB.prepare(`UPDATE listings SET views = views + 1 WHERE id = ?`).bind(id).run()
    row.views = (row.views || 0) + 1
  }

  return {
    ...row,
    photos: parsePhotos(row.photos),
    price_negotiable: row.price_negotiable === 1,
    featured: row.featured === 1,
    seller_verified: row.seller_verified === 1,
    member_since: row.member_since?.split('T')[0] || row.member_since?.split(' ')[0],
    isOwner,
  }
}

// Resolves the signed-in user from an Authorization header, or null.
async function getSessionUser(DB: any, authHeader: string | undefined) {
  const token = authHeader?.replace('Bearer ', '').trim()
  if (!token) return null
  return await DB.prepare(
    `SELECT u.id, u.email_verified FROM sessions s JOIN users u ON s.user_id = u.id
     WHERE s.token = ? AND s.expires_at > datetime('now')`
  ).bind(token).first<any>()
}

// ─── SSR RENDER HELPERS ──────────────────────────────────────────────────────
function renderListingCardHtml(l: any): string {
  const photo = (l.photos && l.photos[0])
    ? `<img src="${escHtml(l.photos[0])}" class="w-full h-full object-cover" alt="${escHtml(l.title)}" loading="lazy">`
    : `<span class="text-4xl">${CAT_ICONS[l.category] || '\u{1F4E6}'}</span>`
  return `
    <a href="/listings/${l.id}" class="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-0.5 group block">
      <div class="h-40 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative overflow-hidden">
        ${photo}
        ${l.featured ? '<span class="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">Featured</span>' : ''}
      </div>
      <div class="p-3">
        <p class="text-xs text-green-600 font-semibold uppercase tracking-wide mb-1">${escHtml(l.category)}</p>
        <h3 class="font-semibold text-gray-900 text-sm line-clamp-2 mb-2 group-hover:text-green-600">${escHtml(l.title)}</h3>
        <p class="text-base font-bold text-green-700">${formatPriceServer(l.price)}</p>
        <div class="flex items-center justify-between mt-2 text-xs text-gray-400">
          <span>\u{1F4CD} ${escHtml(l.city)}</span>
          <span>\u{1F441} ${l.views}</span>
        </div>
      </div>
    </a>`
}

function renderPaginationHtml(page: number, pages: number): string {
  if (pages <= 1) return ''
  let html = ''
  for (let i = 1; i <= pages; i++) {
    html += `<button onclick="goToPage(${i})" class="w-9 h-9 rounded-lg text-sm font-medium transition-colors ${i === page ? 'bg-green-600 text-white' : 'bg-white border border-gray-200 text-gray-700 hover:bg-green-50'}">${i}</button>`
  }
  return html
}

function renderListingDetailHtml(l: any, statusBannerHtml = ''): string {
  const since = l.member_since ? new Date(l.member_since).toLocaleDateString('en-PK', { month: 'long', year: 'numeric' }) : 'Recently'
  const expiryDate = l.expires_at ? new Date(l.expires_at).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A'

  let extraData: any = {}
  try { extraData = JSON.parse(l.extra_data || '{}') } catch (e) {}
  const badges: [string, string][] = []
  if (extraData.ram) badges.push(['RAM', extraData.ram])
  if (extraData.storage) badges.push(['Storage', extraData.storage])
  if (extraData.display) badges.push(['Display', extraData.display])
  if (extraData.processor) badges.push(['Processor', extraData.processor])
  if (extraData.animal_gender) badges.push(['Gender', extraData.animal_gender])
  if (extraData.animal_age) badges.push(['Age', extraData.animal_age])
  if (extraData.property_area) badges.push(['Area', extraData.property_area])
  if (extraData.job_type) badges.push(['Job Type', extraData.job_type])
  if (extraData.salary_type) badges.push(['Salary', extraData.salary_type])
  const badgesHtml = badges.length
    ? `<div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-sm">${badges.map(([k, v]) => `<div class="bg-blue-50 rounded-lg p-3"><div class="text-xs text-blue-500 mb-1">${escHtml(k)}</div><div class="font-semibold text-blue-800">${escHtml(v)}</div></div>`).join('')}</div>`
    : ''

  const photos: string[] = l.photos || []
  const galleryHtml = photos.length
    ? `
        <div class="relative h-80 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
          <img id="mainPhoto" src="${escHtml(photos[0])}" class="w-full h-full object-contain" alt="${escHtml(l.title)} \u2014 photo 1 of ${photos.length}">
          ${photos.length > 1 ? `
          <button onclick="prevPhoto()" aria-label="Previous photo" class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center text-2xl leading-none pb-1">\u2039</button>
          <button onclick="nextPhoto()" aria-label="Next photo" class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center text-2xl leading-none pb-1">\u203A</button>
          <div id="photoCounter" class="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-medium px-2.5 py-1 rounded-full">1 / ${photos.length}</div>` : ''}
        </div>
        ${photos.length > 1 ? `
        <div class="flex gap-2 p-3 overflow-x-auto bg-white">
          ${photos.map((p, i) => `<img src="${escHtml(p)}" data-thumb="${i}" onclick="showPhoto(${i})" alt="${escHtml(l.title)} \u2014 thumbnail ${i + 1}" class="w-16 h-16 flex-shrink-0 object-cover rounded-lg cursor-pointer border-2 transition-colors ${i === 0 ? 'border-green-500' : 'border-transparent hover:border-gray-300'}">`).join('')}
        </div>` : ''}`
    : `
        <div class="h-80 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
          <span class="text-8xl">${CAT_ICONS[l.category] || '\u{1F4E6}'}</span>
        </div>`

  return `
    ${statusBannerHtml}
    <div class="mb-4"><a href="/listings" class="text-sm text-green-600 hover:underline">\u2190 Back to listings</a> <span class="text-gray-300 mx-2">|</span> <span class="text-sm text-gray-500">${escHtml(l.category)}</span></div>
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div class="lg:col-span-2">
        <div class="bg-white rounded-xl border border-gray-100 overflow-hidden mb-4">
          ${galleryHtml}
        </div>
        <div class="bg-white rounded-xl border border-gray-100 p-6">
          <div class="flex items-start justify-between gap-4 mb-4">
            <div>
              <span class="text-xs text-green-600 font-semibold uppercase tracking-wide">${escHtml(l.category)}${l.sub_category ? ' \u203A ' + escHtml(l.sub_category) : ''}</span>
              <h1 class="text-2xl font-bold text-gray-900 mt-1">${escHtml(l.title)}</h1>
            </div>
            ${l.featured ? '<span class="flex-shrink-0 bg-yellow-100 text-yellow-700 text-xs font-bold px-3 py-1 rounded-full">\u2B50 Featured</span>' : ''}
          </div>
          <div class="flex items-center gap-4 mb-5">
            <span class="text-3xl font-extrabold text-green-700">${formatPriceServer(l.price)}</span>
            ${l.price_negotiable ? '<span class="text-sm bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-lg font-medium">Negotiable</span>' : ''}
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-sm">
            ${l.category !== 'Animals' && l.category !== 'Jobs' && l.category !== 'Services' ? `<div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Condition</div><div class="font-semibold capitalize">${escHtml(l.condition || '\u2014')}</div></div>` : ''}
            <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Location</div><div class="font-semibold">${escHtml(l.city)}${l.area ? ', ' + escHtml(l.area) : ''}</div></div>
            <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Views</div><div class="font-semibold">\u{1F441} ${l.views}</div></div>
            <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Expires</div><div class="font-semibold text-xs">${expiryDate}</div></div>
          </div>
          ${badgesHtml}
          <h3 class="font-bold text-gray-900 mb-2">Description</h3>
          <p class="text-gray-600 leading-relaxed whitespace-pre-wrap text-sm">${escHtml(l.description) || 'No description provided.'}</p>
        </div>
      </div>
      <div class="space-y-4">
        <div class="bg-white rounded-xl border border-gray-100 p-5">
          <h3 class="font-bold text-gray-900 mb-3">Seller Information</h3>
          <div class="flex items-center gap-3 mb-4">
            <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-xl font-bold text-green-700">${escHtml((l.seller_name || '?').charAt(0))}</div>
            <div>
              <div class="font-semibold text-gray-900">${escHtml(l.seller_name)}</div>
              <div class="text-xs text-gray-500">Member since ${since}</div>
              ${l.seller_verified ? '<span class="inline-flex items-center gap-1 text-xs text-green-600 font-medium mt-0.5">\u2705 Verified Seller</span>' : '<span class="text-xs text-gray-400">\u23F3 Not Verified</span>'}
            </div>
          </div>
          <div class="grid grid-cols-3 gap-2 text-center text-xs mb-4">
            <div class="bg-gray-50 rounded-lg p-2"><div class="font-bold text-gray-900">${l.seller_total_ads || 0}</div><div class="text-gray-500">Ads</div></div>
            <div class="bg-gray-50 rounded-lg p-2"><div class="font-bold text-gray-900">${l.seller_rating ? l.seller_rating.toFixed(1) : 'New'}</div><div class="text-gray-500">Rating</div></div>
            <div class="bg-gray-50 rounded-lg p-2"><div class="font-bold text-gray-900">${l.seller_reviews || 0}</div><div class="text-gray-500">Reviews</div></div>
          </div>
          <div id="contactSection">
            <button onclick="showContact()" class="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-colors mb-2">\u{1F4DE} Show Contact</button>
            <button onclick="sendMessage()" class="w-full border-2 border-green-600 text-green-700 font-semibold py-3 rounded-xl hover:bg-green-50 transition-colors">\u{1F4AC} Send Message</button>
          </div>
        </div>
        <div class="bg-amber-50 border border-amber-200 rounded-xl p-4">
          <h4 class="font-bold text-amber-800 text-sm mb-2">\u26A0\uFE0F Safety Tips</h4>
          <ul class="text-xs text-amber-700 space-y-1">
            <li>\u2022 Meet in a public place</li>
            <li>\u2022 Don't pay in advance</li>
            <li>\u2022 Inspect item before paying</li>
            <li>\u2022 Report suspicious sellers immediately</li>
          </ul>
        </div>
      </div>
    </div>`
}

function buildListingMetaDescription(l: any): string {
  const desc = (l.description || '').replace(/\s+/g, ' ').trim()
  const truncated = desc.length > 120 ? desc.slice(0, 117) + '...' : desc
  const base = `${l.title} for sale in ${l.city}${l.area ? ', ' + l.area : ''} \u2014 ${formatPriceServer(l.price)}.`
  return escHtml(truncated ? `${base} ${truncated}` : base)
}

function buildListingJsonLd(l: any): string {
  const data: any = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: l.title,
    description: (l.description || l.title || '').slice(0, 500),
    offers: {
      '@type': 'Offer', price: l.price, priceCurrency: 'PKR',
      availability: 'https://schema.org/InStock', areaServed: l.city,
    }
  }
  if (l.photos && l.photos.length) data.image = l.photos
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

// Shared client-side gallery + contact script for listing detail pages.
const listingDetailScript = (id: string | number) => `
      let photoIdx = 0;
      function showPhoto(i) {
        const ph = window.GALLERY_PHOTOS || [];
        if (!ph.length) return;
        photoIdx = (i + ph.length) % ph.length;
        const main = document.getElementById('mainPhoto');
        if (main) main.src = ph[photoIdx];
        const counter = document.getElementById('photoCounter');
        if (counter) counter.textContent = (photoIdx + 1) + ' / ' + ph.length;
        document.querySelectorAll('[data-thumb]').forEach((t, ti) => {
          t.className = t.className.replace(' border-green-500', '').replace(' border-transparent hover:border-gray-300', '');
          t.className += ti === photoIdx ? ' border-green-500' : ' border-transparent hover:border-gray-300';
        });
      }
      function prevPhoto() { showPhoto(photoIdx - 1); }
      function nextPhoto() { showPhoto(photoIdx + 1); }
      document.addEventListener('keydown', (e) => {
        const ph = window.GALLERY_PHOTOS || [];
        if (ph.length < 2) return;
        if (e.key === 'ArrowLeft') prevPhoto();
        if (e.key === 'ArrowRight') nextPhoto();
      });

      // Seller phone is never embedded in the page HTML. It is fetched on demand
      // from an authenticated endpoint, so it can't be scraped from the markup.
      async function showContact() {
        const box = document.getElementById('contactSection');
        const token = localStorage.getItem('bazaarpk_token');
        if (!token) { window.location.href = '/login?redirect=/listings/${id}'; return; }
        box.innerHTML = '<div class="text-center py-3 text-sm text-gray-500">Loading contact...</div>';
        try {
          const res = await fetch('/api/listings/${id}/contact', { headers: { 'Authorization': 'Bearer ' + token } });
          const data = await res.json();
          if (res.status === 401) { window.location.href = '/login?redirect=/listings/${id}'; return; }
          if (res.status === 403) {
            box.innerHTML = '<div class="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center"><p class="text-sm font-semibold text-amber-800 mb-1">Verify your email first</p><p class="text-xs text-amber-700 mb-3">Seller contact details are only shown to members with a verified email address.</p><a href="/verify-email" class="inline-block bg-amber-500 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-amber-600">Verify Email</a></div>';
            return;
          }
          if (!res.ok || !data.phone) {
            box.innerHTML = '<div class="bg-gray-50 border border-gray-200 rounded-xl p-4 text-center"><p class="text-sm text-gray-600">Seller has not added a phone number.</p></div>';
            return;
          }
          const tel = String(data.phone).replace(/[^0-9+]/g, '');
          box.innerHTML = '<div class="bg-green-50 border border-green-200 rounded-xl p-4 text-center">'
            + '<p class="text-sm text-gray-600 mb-1">Contact Seller</p>'
            + '<a href="tel:' + tel + '" class="text-xl font-bold text-green-700 hover:underline">' + data.phone + '</a>'
            + '<p class="text-xs text-gray-500 mt-1">Mention BazaarPK when you call</p></div>';
        } catch (e) {
          box.innerHTML = '<div class="bg-red-50 border border-red-200 rounded-xl p-4 text-center"><p class="text-sm text-red-600">Could not load contact. Please try again.</p></div>';
        }
      }
      function sendMessage() {
        const user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
        if (!user) { window.location.href = '/login?redirect=/listings/${id}'; return; }
        alert('Message feature coming soon!');
      }`


// ─── SECURITY HELPERS ────────────────────────────────────────────────────────

// ─── EMAIL OTP HELPER ────────────────────────────────────────────────────────

function generateOtpCode(): string {
  // Cryptographically random 6-digit code
  const arr = new Uint32Array(1)
  crypto.getRandomValues(arr)
  return String(arr[0] % 1000000).padStart(6, '0')
}

async function sendOtpEmail(email: string, code: string, purpose: 'email_verify' | 'login' = 'email_verify', env?: any): Promise<{sent: boolean, debugCode?: string}> {
  const subject = purpose === 'email_verify'
    ? 'Verify your BazaarPK email address'
    : 'Your BazaarPK login OTP'
  const heading = purpose === 'email_verify' ? 'Verify Your Email Address' : 'Your Login OTP'
  const bodyMsg = purpose === 'email_verify'
    ? 'You registered on BazaarPK. Enter the code below to verify your email and activate your account.'
    : 'Enter this code to complete your sign-in.'

  const htmlBody = `<!DOCTYPE html><html><head><meta charset="UTF-8"></head>
  <body style="margin:0;padding:0;background:#f3f4f6;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;padding:30px 0;">
  <tr><td align="center">
  <table width="500" cellpadding="0" cellspacing="0" style="background:white;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">
  <tr><td style="background:#16a34a;padding:24px;text-align:center;">
    <h1 style="color:white;margin:0;font-size:24px;font-family:Arial,sans-serif;">Bazaar<span style="color:#bbf7d0;">PK</span></h1>
    <p style="color:#dcfce7;margin:4px 0 0;font-size:13px;font-family:Arial,sans-serif;">Pakistan's Trusted Marketplace</p>
  </td></tr>
  <tr><td style="padding:32px;text-align:center;font-family:Arial,sans-serif;">
    <h2 style="color:#111827;margin-top:0;font-size:20px;">${heading}</h2>
    <p style="color:#4b5563;font-size:15px;line-height:1.6;">${bodyMsg}</p>
    <div style="background:#f0fdf4;border:2px solid #16a34a;border-radius:12px;padding:24px;margin:24px 0;">
      <p style="margin:0 0 8px;color:#166534;font-size:12px;letter-spacing:2px;text-transform:uppercase;">Verification Code</p>
      <span style="font-size:42px;font-weight:900;letter-spacing:10px;color:#15803d;font-family:Courier,monospace;">${code}</span>
    </div>
    <p style="color:#6b7280;font-size:13px;">Expires in <strong>10 minutes</strong>. Do not share with anyone.</p>
    <hr style="border:none;border-top:1px solid #e5e7eb;margin:20px 0;">
    <p style="color:#9ca3af;font-size:11px;margin:0;">© 2026 BazaarPK | <a href="https://bazaarpk.com" style="color:#16a34a;">bazaarpk.com</a></p>
  </td></tr>
  </table></td></tr></table></body></html>`

  // Try Resend API (primary — configure RESEND_API_KEY secret in Cloudflare Pages)
  const resendKey = env?.RESEND_API_KEY
  if (resendKey) {
    try {
      // Direct send to recipient (works once bazaarpk.com is verified in Resend dashboard)
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${resendKey}` },
        body: JSON.stringify({ from: 'BazaarPK <onboarding@resend.dev>', to: [email], subject, html: htmlBody })
      })
      const txt = await res.text()
      console.log(`Resend direct to ${email}: status=${res.status}, body=${txt.substring(0,300)}`)
      if (res.ok) return { sent: true }

      // If direct send failed (domain not verified), send admin notification instead
      // so admin can relay OTP to user manually or via support chat
      console.error(`Resend direct failed (${res.status}): ${txt}`)

      const adminNotifyHtml = `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
          <div style="background:#dc2626;padding:16px 20px;border-radius:8px 8px 0 0;">
            <h2 style="color:white;margin:0;font-size:18px;">📨 OTP Relay Required — BazaarPK</h2>
          </div>
          <div style="background:white;padding:20px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;">
            <p style="color:#374151;margin:0 0 12px;">A user needs their OTP code. Email domain is not yet verified in Resend, so please relay this code to the user.</p>
            <table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:100px;"><strong>User Email:</strong></td><td style="padding:8px 0;font-size:13px;"><a href="mailto:${email}">${email}</a></td></tr>
              <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;"><strong>Purpose:</strong></td><td style="padding:8px 0;font-size:13px;">${purpose === 'email_verify' ? 'Email Verification' : 'Login OTP'}</td></tr>
            </table>
            <div style="background:#fef3c7;border:2px solid #f59e0b;border-radius:8px;padding:16px;text-align:center;">
              <p style="margin:0 0 8px;color:#92400e;font-size:12px;text-transform:uppercase;letter-spacing:1px;">OTP Code (valid 10 min)</p>
              <span style="font-size:36px;font-weight:900;letter-spacing:8px;color:#78350f;font-family:Courier,monospace;">${code}</span>
            </div>
            <p style="margin-top:16px;color:#ef4444;font-size:13px;"><strong>Action required:</strong> Contact the user at ${email} and share the code above, or go to <a href="https://bazaarpk.com/admin" style="color:#16a34a;">Admin Panel → Users</a> to assist them.</p>
            <hr style="margin:16px 0;border:none;border-top:1px solid #e5e7eb;">
            <p style="font-size:11px;color:#9ca3af;">To fix this permanently: Verify <strong>bazaarpk.com</strong> at <a href="https://resend.com/domains">resend.com/domains</a> (add DNS TXT/MX records). Then update the <code>from</code> address in the code to <code>noreply@bazaarpk.com</code>.</p>
          </div>
        </div>`

      const adminRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${resendKey}` },
        body: JSON.stringify({
          from: 'BazaarPK System <onboarding@resend.dev>',
          to: ['jawad0596@gmail.com'],
          subject: `[RELAY NEEDED] OTP for ${email}`,
          html: adminNotifyHtml
        })
      })
      const adminTxt = await adminRes.text()
      console.log(`Admin OTP relay to jawad0596@gmail.com: status=${adminRes.status}, body=${adminTxt.substring(0,200)}`)
      if (adminRes.ok) {
        // Admin notified — user will be contacted manually
        return { sent: false, debugCode: code }
      }
    } catch (e) { console.error('Resend error:', e) }
  }

  // Try MailChannels (legacy fallback)
  try {
    const res = await fetch('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        personalizations: [{ to: [{ email }] }],
        from: { email: 'noreply@bazaarpk.com', name: 'BazaarPK' },
        subject, content: [{ type: 'text/html', value: htmlBody }]
      })
    })
    console.log(`MailChannels to ${email}: status=${res.status}`)
    if (res.status === 202) return { sent: true }
  } catch (e) { console.error('MailChannels error:', e) }

  // No provider succeeded — store code for admin lookup
  console.log(`OTP NOT SENT via email — code for ${email}: ${code}`)
  return { sent: false, debugCode: code }
}

// SHA-256 password hashing using Web Crypto API (available in Cloudflare Workers)
async function hashPassword(password: string): Promise<string> {
  const salt = 'bazaarpk$2026$sec'
  const data = new TextEncoder().encode(password + salt)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// Sanitize string: trim + strip HTML tags + enforce max length
function sanitize(val: any, maxLen = 500): string {
  if (typeof val !== 'string') return ''
  return val.trim().replace(/<[^>]*>/g, '').substring(0, maxLen)
}

// Validate that a URL is a safe https:// image URL
function isValidImageUrl(url: string): boolean {
  try {
    const u = new URL(url)
    if (u.protocol !== 'https:') return false
    if (!/\.(jpg|jpeg|png|webp|gif|avif)(\?.*)?$/i.test(u.pathname)) {
      // Also allow known image CDNs without extension check
      const allowed = ['imgur.com','i.imgur.com','cloudinary.com','res.cloudinary.com',
        'images.unsplash.com','drive.google.com','postimages.org','i.postimg.cc',
        'ibb.co','i.ibb.co','imgbb.com','i.imgbb.com','flickr.com','staticflickr.com']
      if (!allowed.some(d => u.hostname === d || u.hostname.endsWith('.' + d))) return false
    }
    return true
  } catch { return false }
}

// In-memory login attempt tracker (resets on worker restart — sufficient for edge)
const loginAttempts = new Map<string, { count: number; blockedUntil: number }>()

function getClientIp(c: any): string {
  return c.req.header('CF-Connecting-IP') ||
         c.req.header('X-Real-IP') ||
         c.req.header('X-Forwarded-For')?.split(',')[0]?.trim() ||
         'unknown'
}

function checkRateLimit(ip: string): { blocked: boolean; remaining: number } {
  const now = Date.now()
  const MAX_ATTEMPTS = 5
  const BLOCK_DURATION = 15 * 60 * 1000 // 15 minutes
  const entry = loginAttempts.get(ip)
  if (entry && entry.blockedUntil > now) {
    return { blocked: true, remaining: 0 }
  }
  if (entry && entry.blockedUntil <= now) {
    loginAttempts.delete(ip) // Reset after block expired
  }
  const current = loginAttempts.get(ip)
  return { blocked: false, remaining: MAX_ATTEMPTS - (current?.count || 0) }
}

function recordFailedLogin(ip: string): void {
  const now = Date.now()
  const MAX_ATTEMPTS = 5
  const BLOCK_DURATION = 15 * 60 * 1000
  const entry = loginAttempts.get(ip) || { count: 0, blockedUntil: 0 }
  entry.count += 1
  if (entry.count >= MAX_ATTEMPTS) {
    entry.blockedUntil = now + BLOCK_DURATION
  }
  loginAttempts.set(ip, entry)
}

function clearLoginAttempts(ip: string): void {
  loginAttempts.delete(ip)
}

// ─── TOTP 2FA (Google Authenticator compatible) ───────────────────────────────

function base32Decode(base32: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  let bits = 0, value = 0
  const output: number[] = []
  for (const char of base32.replace(/=+$/, '').toUpperCase()) {
    const idx = alphabet.indexOf(char)
    if (idx === -1) continue
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) { bits -= 8; output.push((value >> bits) & 0xFF) }
  }
  return new Uint8Array(output)
}

async function generateTOTP(secret: string, timeWindow = 0): Promise<string> {
  const keyBytes = base32Decode(secret)
  const epoch = Math.floor(Date.now() / 1000 / 30) + timeWindow
  const timeBuf = new ArrayBuffer(8)
  new DataView(timeBuf).setUint32(4, epoch, false)
  const cryptoKey = await crypto.subtle.importKey(
    'raw', keyBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']
  )
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, timeBuf))
  const offset = sig[sig.length - 1] & 0x0F
  const code = ((sig[offset] & 0x7F) << 24) | (sig[offset+1] << 16) | (sig[offset+2] << 8) | sig[offset+3]
  return String(code % 1000000).padStart(6, '0')
}

async function verifyTOTP(token: string, secret: string): Promise<boolean> {
  if (!token || !secret || token.length !== 6) return false
  for (const w of [-1, 0, 1]) {  // ±30s clock tolerance
    if (await generateTOTP(secret, w) === token) return true
  }
  return false
}

function generateTOTPSecret(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'
  const bytes = crypto.getRandomValues(new Uint8Array(20))
  return Array.from(bytes).map(b => alphabet[b % 32]).join('')
}

function getTOTPQRUrl(secret: string, email: string): string {
  const uri = `otpauth://totp/BazaarPK:${encodeURIComponent(email)}?secret=${secret}&issuer=BazaarPK&algorithm=SHA1&digits=6&period=30`
  return `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(uri)}`
}

// ─── LOGIN AUDIT LOGGER ───────────────────────────────────────────────────────
async function auditLog(DB: any, c: any, action: string, userId: number|null, email: string, detail = '') {
  try {
    const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For')?.split(',')[0] || 'unknown'
    const ua = (c.req.header('User-Agent') || '').substring(0, 200)
    await DB.prepare(
      `INSERT INTO login_audit (user_id, email, ip_address, user_agent, action, detail) VALUES (?,?,?,?,?,?)`
    ).bind(userId, email, ip, ua, action, detail).run()
  } catch (_) {}  // Never let logging break the request
}



// GET /api/listings
app.get('/api/listings', async (c) => {
  try {
    const { DB } = c.env
    const result = await queryListings(DB, {
      page: parseInt(c.req.query('page') || '1'),
      limit: parseInt(c.req.query('limit') || '20'),
      sort: c.req.query('sort'),
      category: c.req.query('category'),
      city: c.req.query('city'),
      condition: c.req.query('condition'),
      minPrice: c.req.query('minPrice'),
      maxPrice: c.req.query('maxPrice'),
      search: c.req.query('search'),
    })
    return c.json(result)
  } catch (e: any) {
    console.error('GET /api/listings error:', e)
    return c.json({ error: 'Failed to fetch listings', detail: e?.message }, 500)
  }
})

app.get('/api/listings/featured', async (c) => {
  try {
    const { DB } = c.env
    const rows = await DB.prepare(`
      SELECT l.id, l.title, l.price, l.price_negotiable, l.category, l.city, l.area,
             l.condition, l.photos, l.views, l.saves, l.featured, l.created_at,
             (u.first_name || ' ' || u.last_name) as seller_name, u.cnic_verified as seller_verified, u.id as seller_id
      FROM listings l
      JOIN users u ON l.user_id = u.id
      WHERE l.status = 'active' AND l.photo_status = 'approved' AND (l.expires_at IS NULL OR l.expires_at > datetime('now')) AND l.featured = 1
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

    const sessionUser = await getSessionUser(DB, c.req.header('Authorization'))
    const requestingUserId = sessionUser ? sessionUser.id : null

    // ?noview=1 skips the view-count increment (used by client-side owner checks
    // that re-fetch a listing already counted during server rendering).
    const incrementView = c.req.query('noview') !== '1'
    const listing = await queryListingById(DB, id, requestingUserId, incrementView)
    if (!listing) return c.json({ error: 'Listing not found' }, 404)

    // Never expose the seller's phone in the general listing payload — it is
    // served only from /api/listings/:id/contact to signed-in, verified users.
    const { seller_phone, ...safe } = listing
    return c.json(safe)
  } catch (e: any) {
    console.error('GET /api/listings/:id error:', e)
    return c.json({ error: 'Failed to fetch listing', detail: e?.message }, 500)
  }
})

// Seller contact details — signed in AND email-verified only.
app.get('/api/listings/:id/contact', async (c) => {
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) return c.json({ error: 'Invalid listing ID' }, 400)

    const sessionUser = await getSessionUser(DB, c.req.header('Authorization'))
    if (!sessionUser) return c.json({ error: 'Sign in to view seller contact details' }, 401)
    if (!sessionUser.email_verified) return c.json({ error: 'Verify your email to view seller contact details' }, 403)

    const listing = await queryListingById(DB, id, sessionUser.id, false)
    if (!listing) return c.json({ error: 'Listing not found' }, 404)

    return c.json({ phone: listing.seller_phone || null })
  } catch (e: any) {
    console.error('GET /api/listings/:id/contact error:', e)
    return c.json({ error: 'Failed to fetch contact', detail: e?.message }, 500)
  }
})

app.post('/api/photos/upload', async (c) => {
  try {
    const { DB } = c.env

    // Auth check
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '').trim()
    if (!token) return c.json({ error: 'Unauthorized' }, 401)
    const session = await DB.prepare(
      `SELECT user_id FROM sessions WHERE token=? AND expires_at > datetime('now')`
    ).bind(token).first<any>()
    if (!session) return c.json({ error: 'Session expired' }, 401)

    // Parse multipart form
    const formData = await c.req.formData()
    const file = formData.get('photo') as File | null
    const uploadToken = formData.get('upload_token') as string | null

    if (!file) return c.json({ error: 'No photo file provided' }, 400)

    // Validate mime type
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
    const mime = file.type || 'image/jpeg'
    if (!allowed.includes(mime)) {
      return c.json({ error: 'Only JPEG, PNG and WebP images are allowed' }, 400)
    }

    // 5 MB max
    if (file.size > 5 * 1024 * 1024) {
      return c.json({ error: 'Image too large. Maximum size is 5 MB.' }, 400)
    }

    // Convert to base64
    const arrayBuffer = await file.arrayBuffer()
    const bytes = new Uint8Array(arrayBuffer)
    let binary = ''
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i])
    const base64 = btoa(binary)

    const photoId = crypto.randomUUID()
    await DB.prepare(
      `INSERT INTO listing_photos (id, upload_token, mime_type, data, size_bytes)
       VALUES (?, ?, ?, ?, ?)`
    ).bind(photoId, uploadToken || null, mime, base64, file.size).run()

    return c.json({ id: photoId, url: `/api/photos/${photoId}` })
  } catch (e: any) {
    console.error('POST /api/photos/upload error:', e)
    return c.json({ error: 'Upload failed', detail: e?.message }, 500)
  }
})

// GET /api/photos/:id — serve the stored image
app.get('/api/photos/:id', async (c) => {
  try {
    const { DB } = c.env
    const id = c.req.param('id')
    const row = await DB.prepare(
      `SELECT mime_type, data FROM listing_photos WHERE id=?`
    ).bind(id).first<any>()
    if (!row) return c.json({ error: 'Not found' }, 404)

    // Convert base64 back to binary
    const binaryStr = atob(row.data)
    const bytes = new Uint8Array(binaryStr.length)
    for (let i = 0; i < binaryStr.length; i++) bytes[i] = binaryStr.charCodeAt(i)

    return new Response(bytes.buffer, {
      headers: {
        'Content-Type': row.mime_type,
        'Cache-Control': 'public, max-age=31536000, immutable',
      }
    })
  } catch (e: any) {
    return c.json({ error: 'Failed to serve photo' }, 500)
  }
})

// POST /api/listings
app.post('/api/listings', async (c) => {
  try {
    const { DB } = c.env
    const body = await c.req.json()
    const { title, description, price, price_negotiable, category, sub_category,
            condition, city, area, photo_ids, upload_token, photos: legacyPhotos, user_id, extra_data } = body

    // ── Input sanitization ──
    const safeTitle = sanitize(title, 150)
    const safeDesc  = sanitize(description, 2000)
    const safeArea  = sanitize(area, 100)
    const safePrice = Math.max(0, Math.min(999999999, parseInt(price) || 0))
    const safeExtraData = extra_data ? sanitize(extra_data, 1000) : null

    if (!safeTitle || !safePrice || !category || !city || !user_id) {
      return c.json({ error: 'Missing required fields' }, 400)
    }
    if (!CATEGORIES.includes(category)) {
      return c.json({ error: 'Invalid category' }, 400)
    }
    if (!CITIES.includes(city)) {
      return c.json({ error: 'Invalid city' }, 400)
    }

    // ── Resolve photos: new upload IDs take priority over legacy URLs ──
    let finalPhotoUrls: string[] = []

    if (photo_ids && photo_ids.length > 0) {
      // Verify IDs exist and link them to this listing (after insert)
      const placeholders = photo_ids.map(() => '?').join(',')
      const rows = await DB.prepare(
        `SELECT id FROM listing_photos WHERE id IN (${placeholders})`
      ).bind(...photo_ids).all()
      const validIds: string[] = (rows.results || []).map((r: any) => r.id)
      if (validIds.length === 0) {
        return c.json({ error: 'No valid photos found. Please re-upload your photos.' }, 400)
      }
      finalPhotoUrls = validIds.map((id: string) => `/api/photos/${id}`)
    } else if (upload_token) {
      // Photos uploaded with temp token
      const rows = await DB.prepare(
        `SELECT id FROM listing_photos WHERE upload_token=? ORDER BY created_at`
      ).bind(upload_token).all()
      const validIds: string[] = (rows.results || []).map((r: any) => r.id)
      if (validIds.length === 0) {
        return c.json({ error: 'No photos found for this upload session. Please re-upload.' }, 400)
      }
      finalPhotoUrls = validIds.map((id: string) => `/api/photos/${id}`)
    } else {
      return c.json({ error: 'At least one photo is required.' }, 400)
    }

    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()

    const result = await DB.prepare(`
      INSERT INTO listings (user_id, title, description, price, price_negotiable, category,
                            sub_category, condition, city, area, photos, expires_at, photo_status, status, extra_data)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      user_id, safeTitle, safeDesc, safePrice, price_negotiable ? 1 : 0,
      category, sub_category || null, condition || 'other', city, safeArea,
      JSON.stringify(finalPhotoUrls), expiresAt,
      'pending_review',
      'pending',
      safeExtraData
    ).run()

    const listingId = result.meta.last_row_id

    // Link uploaded photos to the new listing
    const idsToLink = photo_ids || []
    if (idsToLink.length > 0) {
      for (const pid of idsToLink) {
        await DB.prepare(`UPDATE listing_photos SET listing_id=? WHERE id=?`).bind(listingId, pid).run()
      }
    } else if (upload_token) {
      await DB.prepare(`UPDATE listing_photos SET listing_id=? WHERE upload_token=?`).bind(listingId, upload_token).run()
    }

    return c.json({ id: listingId, success: true }, 201)
  } catch (e: any) {
    console.error('POST /api/listings error:', e)
    return c.json({ error: 'Failed to create listing', detail: e?.message }, 500)
  }
})

// ─── API: AUTH ───────────────────────────────────────────────────────────────

app.post('/api/auth/register', async (c) => {
  try {
    const { DB } = c.env
    const body = await c.req.json()

    // ── Input validation & sanitization ──
    const name     = sanitize(body.name, 100)
    const email    = sanitize(body.email, 254).toLowerCase()
    const phone    = sanitize(body.phone, 20)
    const password = typeof body.password === 'string' ? body.password : ''
    const city     = sanitize(body.city, 60)

    if (!name || !email || !password)
      return c.json({ error: 'Missing required fields' }, 400)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return c.json({ error: 'Invalid email address' }, 400)
    if (password.length < 8)
      return c.json({ error: 'Password must be at least 8 characters' }, 400)
    if (password.length > 128)
      return c.json({ error: 'Password too long' }, 400)

    const existing = await DB.prepare(`SELECT id FROM users WHERE email = ?`).bind(email).first()
    if (existing) return c.json({ error: 'Email already registered' }, 409)

    // ── SHA-256 password hash ──
    const hash = await hashPassword(password)
    const nameParts = name.trim().split(' ')
    const firstName = nameParts[0]
    const lastName  = nameParts.slice(1).join(' ') || '.'

    // Insert user with email_verified=0, is_active=0 (pending email verification)
    const result = await DB.prepare(`
      INSERT INTO users (first_name, last_name, email, phone, password_hash, city, email_verified, is_active) VALUES (?, ?, ?, ?, ?, ?, 0, 0)
    `).bind(firstName, lastName, email, phone, hash, city).run()

    const userId = result.meta.last_row_id

    // Generate and send OTP
    const otpCode = generateOtpCode()
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes

    // Invalidate any old OTPs for this email
    await DB.prepare(`UPDATE otp_codes SET used=1 WHERE email=? AND purpose='email_verify'`).bind(email).run()

    await DB.prepare(`INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'email_verify', ?)`)
      .bind(email, otpCode, otpExpiry).run()

    const emailResult = await sendOtpEmail(email, otpCode, 'email_verify', c.env)

    return c.json({
      success: true,
      requiresVerification: true,
      email,
      message: emailResult.sent
        ? 'Account created! Check your email for the 6-digit verification code.'
        : 'Account created. A verification code has been generated — if you do not receive an email within 2 minutes, use the Resend button on the next page.',
      userId
    }, 201)
  } catch (e: any) {
    console.error('POST /api/auth/register error:', e)
    return c.json({ error: 'Registration failed' }, 500)
  }
})

app.post('/api/auth/login', async (c) => {
  try {
    const { DB } = c.env
    const ip   = getClientIp(c)
    const body = await c.req.json()

    // ── Rate limiting: block after 5 failed attempts for 15 min ──
    const rl = checkRateLimit(ip)
    if (rl.blocked) {
      return c.json({ error: 'Too many failed login attempts. Please wait 15 minutes and try again.' }, 429)
    }

    // ── Input sanitization ──
    const email    = sanitize(body.email, 254).toLowerCase()
    const password = typeof body.password === 'string' ? body.password : ''
    if (!email || !password) return c.json({ error: 'Missing credentials' }, 400)
    if (password.length > 128) return c.json({ error: 'Invalid credentials' }, 401)

    const hash = await hashPassword(password)
    const user = await DB.prepare(`
      SELECT id, (first_name || ' ' || last_name) as name, email, city, avatar_url as avatar, cnic_verified, is_admin, email_verified, is_active
      FROM users WHERE email = ? AND password_hash = ?
    `).bind(email, hash).first<any>()

    if (!user) {
      recordFailedLogin(ip)
      await auditLog(DB, c, 'login_failed', null, email, 'Invalid credentials')
      // Generic message — never reveal whether email exists
      return c.json({ error: 'Invalid email or password' }, 401)
    }

    // ── Email verification check ──
    if (!user.email_verified || !user.is_active) {
      // Resend a fresh OTP so they can verify
      const otpCode = generateOtpCode()
      const otpExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString()
      await DB.prepare(`UPDATE otp_codes SET used=1 WHERE email=? AND purpose='email_verify'`).bind(email).run()
      await DB.prepare(`INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'email_verify', ?)`)
        .bind(email, otpCode, otpExpiry).run()
      await sendOtpEmail(email, otpCode, 'email_verify', c.env)
      return c.json({
        error: 'Email not verified',
        requiresVerification: true,
        email,
        message: 'Your email address is not verified. A new verification code has been sent to your email.'
      }, 403)
    }

    // ── Success: clear failed attempts, issue token ──
    clearLoginAttempts(ip)
    const ua = (c.req.header('User-Agent') || '').substring(0, 200)

    // NOTE: 2FA check removed from login flow — 2FA is managed via the admin Security tab only

    const token = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()

    await DB.prepare(`INSERT INTO sessions (user_id, token, expires_at, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)`)
      .bind(user.id, token, expiresAt, ip, ua).run()

    await auditLog(DB, c, 'login_success', user.id, email, 'User login')
    return c.json({ token, user })
  } catch (e: any) {
    console.error('POST /api/auth/login error:', e)
    return c.json({ error: 'Login failed' }, 500)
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

// ─── API: EMAIL OTP VERIFICATION ─────────────────────────────────────────────

// POST /api/auth/send-otp — resend a verification OTP
app.post('/api/auth/send-otp', async (c) => {
  try {
    const { DB } = c.env
    const body = await c.req.json()
    const email = sanitize(body.email, 254).toLowerCase()
    if (!email) return c.json({ error: 'Email required' }, 400)

    const user = await DB.prepare(`SELECT id, email_verified FROM users WHERE email=?`).bind(email).first<any>()
    if (!user) return c.json({ error: 'No account found with this email' }, 404)
    if (user.email_verified) return c.json({ error: 'Email already verified' }, 400)

    // Rate limit: max 3 OTPs per 10 minutes per email
    const recentCount = await DB.prepare(`
      SELECT COUNT(*) as cnt FROM otp_codes
      WHERE email=? AND purpose='email_verify' AND created_at > datetime('now','-10 minutes') AND used=0
    `).bind(email).first<any>()
    if (recentCount?.cnt >= 3) {
      return c.json({ error: 'Too many OTP requests. Please wait 10 minutes.' }, 429)
    }

    const otpCode = generateOtpCode()
    const otpExpiry = new Date(Date.now() + 10 * 60 * 1000).toISOString()
    await DB.prepare(`UPDATE otp_codes SET used=1 WHERE email=? AND purpose='email_verify'`).bind(email).run()
    await DB.prepare(`INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'email_verify', ?)`)
      .bind(email, otpCode, otpExpiry).run()

    const emailResult = await sendOtpEmail(email, otpCode, 'email_verify', c.env)
    return c.json({
      success: true,
      message: emailResult.sent ? 'Verification code sent to your email.' : 'Code generated. If you do not receive an email within 2 minutes, please check your spam folder or contact support.'
    })
  } catch (e: any) {
    console.error('POST /api/auth/send-otp error:', e)
    return c.json({ error: 'Failed to send OTP' }, 500)
  }
})

// POST /api/auth/verify-otp — verify the OTP and activate the account
app.post('/api/auth/verify-otp', async (c) => {
  try {
    const { DB } = c.env
    const body = await c.req.json()
    const email = sanitize(body.email, 254).toLowerCase()
    const code  = sanitize(body.code, 10).replace(/\s/g, '')

    if (!email || !code) return c.json({ error: 'Email and code required' }, 400)
    if (!/^\d{6}$/.test(code)) return c.json({ error: 'Invalid code format' }, 400)

    // Look up the latest unused, unexpired OTP for this email
    const otp = await DB.prepare(`
      SELECT id, code FROM otp_codes
      WHERE email=? AND purpose='email_verify' AND used=0 AND expires_at > datetime('now')
      ORDER BY created_at DESC LIMIT 1
    `).bind(email).first<any>()

    if (!otp) {
      return c.json({ error: 'Code expired or not found. Please request a new code.' }, 400)
    }

    if (otp.code !== code) {
      return c.json({ error: 'Incorrect code. Please check your email and try again.' }, 400)
    }

    // Mark OTP as used
    await DB.prepare(`UPDATE otp_codes SET used=1 WHERE id=?`).bind(otp.id).run()

    // Activate the user account
    await DB.prepare(`
      UPDATE users SET email_verified=1, is_active=1, updated_at=datetime('now') WHERE email=?
    `).bind(email).run()

    // Create a login session for the user
    const user = await DB.prepare(`
      SELECT id, (first_name || ' ' || last_name) as name, email, city, avatar_url as avatar, cnic_verified, is_admin
      FROM users WHERE email=?
    `).bind(email).first<any>()

    if (!user) return c.json({ error: 'Account not found after verification' }, 500)

    const token = crypto.randomUUID()
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    await DB.prepare(`INSERT INTO sessions (user_id, token, expires_at) VALUES (?, ?, ?)`)
      .bind(user.id, token, expiresAt).run()

    await auditLog(DB, c, 'email_verified', user.id, email, 'Email verified via OTP')

    return c.json({ success: true, token, user, message: 'Email verified! Welcome to BazaarPK.' })
  } catch (e: any) {
    console.error('POST /api/auth/verify-otp error:', e)
    return c.json({ error: 'Verification failed' }, 500)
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
      SELECT id, (first_name || ' ' || last_name) as name, email, phone, city, avatar_url as avatar, cnic_verified, is_admin, created_at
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
      SELECT id, first_name, last_name, (first_name || ' ' || last_name) as name, email, phone, city, avatar_url as avatar, cnic_verified, created_at
      FROM users WHERE id = ?
    `).bind(id).first()

    if (!user) return c.json({ error: 'User not found' }, 404)
    return c.json(user)
  } catch (e: any) {
    return c.json({ error: 'Failed to fetch user', detail: e?.message }, 500)
  }
})

// PUT /api/users/profile — update own profile (name, phone, city only)
app.put('/api/users/profile', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '').trim()
    if (!token) return c.json({ error: 'Unauthorized' }, 401)
    const session = await DB.prepare(`SELECT user_id FROM sessions WHERE token=? AND expires_at > datetime('now')`).bind(token).first<any>()
    if (!session) return c.json({ error: 'Session expired' }, 401)
    const { first_name, last_name, phone, city } = await c.req.json()
    if (!first_name || !first_name.trim()) return c.json({ error: 'Name is required' }, 400)
    await DB.prepare(`
      UPDATE users SET first_name=?, last_name=?, phone=?, city=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).bind(sanitize(first_name), sanitize(last_name || ''), sanitize(phone || ''), sanitize(city || ''), session.user_id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/users/change-password
app.post('/api/users/change-password', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '').trim()
    if (!token) return c.json({ error: 'Unauthorized' }, 401)
    const session = await DB.prepare(`SELECT user_id FROM sessions WHERE token=? AND expires_at > datetime('now')`).bind(token).first<any>()
    if (!session) return c.json({ error: 'Session expired' }, 401)
    const { current_password, new_password } = await c.req.json()
    if (!current_password || !new_password) return c.json({ error: 'Both fields required' }, 400)
    if (new_password.length < 8) return c.json({ error: 'New password must be at least 8 characters' }, 400)
    if (!/[A-Z]/.test(new_password)) return c.json({ error: 'New password must contain at least one capital letter' }, 400)
    if (!/[0-9]/.test(new_password)) return c.json({ error: 'New password must contain at least one number' }, 400)
    const currentHash = await hashPassword(current_password)
    const user = await DB.prepare(`SELECT id, password_hash FROM users WHERE id=?`).bind(session.user_id).first<any>()
    if (!user || user.password_hash !== currentHash) return c.json({ error: 'Current password is incorrect' }, 400)
    const newHash = await hashPassword(new_password)
    await DB.prepare(`UPDATE users SET password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE id=?`).bind(newHash, session.user_id).run()
    // Revoke all sessions so user must log in again
    await DB.prepare(`DELETE FROM sessions WHERE user_id=?`).bind(session.user_id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// GET /api/users/:id/listings
app.get('/api/users/:id/listings', async (c) => {
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    if (isNaN(id)) return c.json({ error: 'Invalid user ID' }, 400)

    const rows = await DB.prepare(`
      SELECT id, title, price, category, city, condition, photos, views, saves, created_at, status, photo_status, expires_at, repost_count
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

// ─── API: SUPPORT CHAT ───────────────────────────────────────────────────────
// Receives unresolved chat widget messages and emails them to support inbox
app.post('/api/support/chat', async (c) => {
  try {
    const body = await c.req.json()
    const { email, message, page } = body

    if (!email || !message) return c.json({ error: 'Missing fields' }, 400)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return c.json({ error: 'Invalid email' }, 400)
    if (message.length > 2000) return c.json({ error: 'Message too long' }, 400)

    const ip = c.req.header('CF-Connecting-IP') || c.req.header('X-Forwarded-For') || 'unknown'

    // Send via Cloudflare Email Workers (mailto via MailChannels — free on CF Workers)
    // Falls back gracefully if email is not configured
    try {
      await fetch('https://api.mailchannels.net/tx/v1/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: 'support@bazaarpk.com', name: 'BazaarPK Support' }] }],
          from: { email: 'noreply@bazaarpk.com', name: 'BazaarPK Support Bot' },
          reply_to: { email: email },
          subject: `[Support] New unresolved chat from ${email}`,
          content: [{
            type: 'text/html',
            value: `
              <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
                <div style="background:#16a34a;padding:20px;border-radius:8px 8px 0 0;">
                  <h2 style="color:white;margin:0;">🤖 BazaarPK Support — Unresolved Chat</h2>
                </div>
                <div style="background:white;padding:24px;border:1px solid #e5e7eb;border-top:none;border-radius:0 0 8px 8px;">
                  <table style="width:100%;border-collapse:collapse;margin-bottom:20px;">
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;width:120px;"><strong>From:</strong></td><td style="padding:8px 0;font-size:13px;"><a href="mailto:${email}">${email}</a></td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;"><strong>Page:</strong></td><td style="padding:8px 0;font-size:13px;">${page || '/'}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;"><strong>IP:</strong></td><td style="padding:8px 0;font-size:13px;">${ip}</td></tr>
                    <tr><td style="padding:8px 0;color:#6b7280;font-size:13px;"><strong>Time:</strong></td><td style="padding:8px 0;font-size:13px;">${new Date().toLocaleString('en-PK', { timeZone: 'Asia/Karachi' })} PKT</td></tr>
                  </table>
                  <div style="background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:16px;">
                    <p style="margin:0 0 8px;color:#374151;font-weight:600;font-size:13px;">Issue Description:</p>
                    <p style="margin:0;color:#111827;font-size:14px;line-height:1.6;white-space:pre-wrap;">${message.replace(/</g,'&lt;').replace(/>/g,'&gt;')}</p>
                  </div>
                  <p style="margin-top:20px;font-size:12px;color:#9ca3af;">Reply directly to this email to respond to the user.</p>
                </div>
              </div>
            `
          }]
        })
      })
    } catch (mailErr) {
      // Email sending failed — still log it and return success to user
      console.error('Support email send failed:', mailErr)
    }

    return c.json({ success: true })
  } catch (e: any) {
    console.error('POST /api/support/chat error:', e)
    return c.json({ error: 'Failed to send support message' }, 500)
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
<!-- Top utility bar -->
<div style="background:linear-gradient(90deg,#0d1b5e 0%,#162270 50%,#0d1b5e 100%);position:relative;z-index:100;" class="text-white text-xs py-1.5 px-4 border-b border-white/10">
  <div class="max-w-7xl mx-auto flex justify-between items-center">
    <span class="flex items-center gap-2">
      <span class="hidden sm:flex items-center gap-1.5 text-white/80">🇵🇰</span>
      <span class="text-orange-300 font-semibold">Pakistan's Online Marketplace</span>
      <span class="hidden sm:inline text-white/50">–</span>
      <span class="hidden sm:inline text-white/70">Buy &amp; Sell Safely</span>
    </span>
    <div class="flex items-center gap-1 sm:gap-3">

      <!-- HELP DROPDOWN -->
      <div class="relative hidden sm:block" id="helpDropdownWrap">
        <button onclick="toggleHelp()" class="flex items-center gap-1 text-white/80 hover:text-orange-300 transition-colors px-2 py-1 rounded hover:bg-white/10">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          Help
          <svg class="w-2.5 h-2.5 transition-transform" id="helpChevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/></svg>
        </button>
        <!-- Help panel -->
        <div id="helpPanel" style="display:none;position:absolute;top:calc(100% + 8px);right:0;width:260px;background:white;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.18);border:1px solid #e5e7eb;z-index:999;overflow:hidden;">
          <div style="background:linear-gradient(135deg,#0d1b5e,#1e3a8a);padding:12px 16px;">
            <div style="color:white;font-weight:700;font-size:13px;">How can we help?</div>
            <div style="color:rgba(255,255,255,0.7);font-size:11px;margin-top:2px;">BazaarPK Support Center</div>
          </div>
          <div style="padding:8px;">
            <a href="/about" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:8px;text-decoration:none;color:#374151;font-size:12px;font-weight:500;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="width:28px;height:28px;background:#dcfce7;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">ℹ️</span>
              <div><div style="font-weight:600;color:#111827;">About BazaarPK</div><div style="color:#6b7280;font-size:11px;">Who we are &amp; our mission</div></div>
            </a>
            <a href="/safety" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:8px;text-decoration:none;color:#374151;font-size:12px;font-weight:500;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="width:28px;height:28px;background:#dcfce7;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🛡️</span>
              <div><div style="font-weight:600;color:#111827;">Safety Tips</div><div style="color:#6b7280;font-size:11px;">Stay safe while buying &amp; selling</div></div>
            </a>
            <a href="/terms" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:8px;text-decoration:none;color:#374151;font-size:12px;font-weight:500;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="width:28px;height:28px;background:#dcfce7;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">📄</span>
              <div><div style="font-weight:600;color:#111827;">Terms of Service</div><div style="color:#6b7280;font-size:11px;">Rules &amp; usage policies</div></div>
            </a>
            <a href="/privacy" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:8px;text-decoration:none;color:#374151;font-size:12px;font-weight:500;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="width:28px;height:28px;background:#dcfce7;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🔒</span>
              <div><div style="font-weight:600;color:#111827;">Privacy Policy</div><div style="color:#6b7280;font-size:11px;">How we protect your data</div></div>
            </a>
            <div style="border-top:1px solid #f3f4f6;margin:6px 0;"></div>
            <a href="mailto:support@bazaarpk.com" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:8px;text-decoration:none;color:#374151;font-size:12px;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="width:28px;height:28px;background:#fef9c3;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">✉️</span>
              <div><div style="font-weight:600;color:#111827;">Contact Support</div><div style="color:#6b7280;font-size:11px;">support@bazaarpk.com</div></div>
            </a>
          </div>
        </div>
      </div>

      <span class="hidden sm:inline text-white/30">|</span>

      <!-- LANGUAGE DROPDOWN -->
      <div class="relative" id="langDropdownWrap">
        <button onclick="toggleLang()" class="flex items-center gap-1 text-white/80 hover:text-orange-300 transition-colors px-2 py-1 rounded hover:bg-white/10">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"/></svg>
          <span id="currentLangLabel">🌐 English</span>
          <svg class="w-2.5 h-2.5 transition-transform" id="langChevron" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M19 9l-7 7-7-7"/></svg>
        </button>
        <!-- Language panel -->
        <div id="langPanel" style="display:none;position:absolute;top:calc(100% + 8px);right:0;width:230px;background:white;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.18);border:1px solid #e5e7eb;z-index:999;overflow:hidden;">
          <!-- Pakistan languages -->
          <div style="padding:8px 12px 4px;font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;">🇵🇰 Pakistan Languages</div>
          <div style="padding:0 8px 4px;">
            <button onclick="setLang('ur','اردو','🇵🇰')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🇵🇰</span><span style="font-weight:600;color:#111827;">اردو <span style="font-weight:400;color:#6b7280;">(Urdu)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">قومی زبان</span>
            </button>
            <button onclick="setLang('pa','ਪੰਜਾਬੀ','🌿')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🌿</span><span style="font-weight:600;color:#111827;">پنجابی <span style="font-weight:400;color:#6b7280;">(Punjabi)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">Punjab</span>
            </button>
            <button onclick="setLang('sd','سنڌي','🌊')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🌊</span><span style="font-weight:600;color:#111827;">سنڌي <span style="font-weight:400;color:#6b7280;">(Sindhi)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">Sindh</span>
            </button>
            <button onclick="setLang('ps','پښتو','🏔️')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🏔️</span><span style="font-weight:600;color:#111827;">پښتو <span style="font-weight:400;color:#6b7280;">(Pashto)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">KPK / FATA</span>
            </button>
            <button onclick="setLang('bal','بلوچی','🏜️')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🏜️</span><span style="font-weight:600;color:#111827;">بلوچی <span style="font-weight:400;color:#6b7280;">(Balochi)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">Balochistan</span>
            </button>
          </div>
          <!-- Divider -->
          <div style="border-top:1px solid #f3f4f6;margin:2px 0;"></div>
          <!-- International -->
          <div style="padding:6px 12px 4px;font-size:10px;font-weight:700;color:#9ca3af;text-transform:uppercase;letter-spacing:1px;">🌍 International</div>
          <div style="padding:0 8px 8px;">
            <button onclick="setLang('en','English','🌐')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:#f0fdf4;cursor:pointer;font-size:12px;text-align:left;">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🇬🇧</span><span style="font-weight:700;color:#15803d;">English</span></span>
              <span style="font-size:10px;background:#dcfce7;color:#15803d;padding:2px 6px;border-radius:4px;font-weight:600;">Active</span>
            </button>
            <button onclick="setLang('ar','عربي','🌙')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f9fafb'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🇸🇦</span><span style="font-weight:600;color:#111827;">عربي <span style="font-weight:400;color:#6b7280;">(Arabic)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">Middle East</span>
            </button>
            <button onclick="setLang('zh','中文','🐉')" style="width:100%;display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-radius:8px;border:none;background:none;cursor:pointer;font-size:12px;text-align:left;" onmouseover="this.style.background='#f9fafb'" onmouseout="this.style.background='none'">
              <span style="display:flex;align-items:center;gap:8px;"><span style="font-size:15px;">🇨🇳</span><span style="font-weight:600;color:#111827;">中文 <span style="font-weight:400;color:#6b7280;">(Chinese)</span></span></span>
              <span style="font-size:10px;color:#9ca3af;">CPEC Partner</span>
            </button>
          </div>
        </div>
      </div>

      <span class="hidden sm:inline text-white/30">|</span>

      <!-- SIGN IN / USER BUTTON -->
      <button id="topSignInBtn" class="flex items-center gap-1.5 text-white/90 hover:text-orange-300 transition-colors px-2 py-1 rounded hover:bg-white/10">
        <svg class="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M10 10a4 4 0 100-8 4 4 0 000 8zm-8 8a8 8 0 1116 0H2z"/></svg>
        <span id="topSignInLabel">Sign In</span>
      </button>
      <button id="topSignOutBtn" style="display:none;" onclick="navSignOut()" class="flex items-center gap-1.5 text-white/70 hover:text-red-300 transition-colors px-2 py-1 rounded hover:bg-white/10 text-xs">
        🚪 Sign Out
      </button>

    </div>
  </div>
</div>

<!-- Dropdown JS (outside nav so it's always available) -->
<script>
(function(){
  // ── Help dropdown ──
  window.toggleHelp = function() {
    var p = document.getElementById('helpPanel');
    var lp = document.getElementById('langPanel');
    var c = document.getElementById('helpChevron');
    if (!p) return;
    var open = p.style.display === 'block';
    p.style.display = open ? 'none' : 'block';
    if (c) c.style.transform = open ? '' : 'rotate(180deg)';
    if (lp) lp.style.display = 'none';
  };

  // ── Language dropdown ──
  window.toggleLang = function() {
    var p = document.getElementById('langPanel');
    var hp = document.getElementById('helpPanel');
    var c = document.getElementById('langChevron');
    if (!p) return;
    var open = p.style.display === 'block';
    p.style.display = open ? 'none' : 'block';
    if (c) c.style.transform = open ? '' : 'rotate(180deg)';
    if (hp) hp.style.display = 'none';
  };

  window.setLang = function(code, label, flag) {
    var el = document.getElementById('currentLangLabel');
    if (el) el.textContent = flag + ' ' + label;
    var p = document.getElementById('langPanel');
    var c = document.getElementById('langChevron');
    if (p) p.style.display = 'none';
    if (c) c.style.transform = '';
    localStorage.setItem('bazaarpk_lang', JSON.stringify({code:code, label:label, flag:flag}));
    // Show brief toast
    var t = document.createElement('div');
    t.textContent = 'Language set to ' + label;
    t.style.cssText = 'position:fixed;bottom:20px;right:20px;background:#15803d;color:white;padding:10px 18px;border-radius:10px;font-size:13px;font-weight:600;z-index:9999;box-shadow:0 4px 16px rgba(0,0,0,0.2);transition:opacity 0.4s';
    document.body.appendChild(t);
    setTimeout(function(){ t.style.opacity='0'; setTimeout(function(){ t.remove(); }, 400); }, 2000);
  };

  // Close dropdowns when clicking outside
  document.addEventListener('click', function(e) {
    var hw = document.getElementById('helpDropdownWrap');
    var lw = document.getElementById('langDropdownWrap');
    if (hw && !hw.contains(e.target)) {
      var hp = document.getElementById('helpPanel');
      var hc = document.getElementById('helpChevron');
      if (hp) hp.style.display = 'none';
      if (hc) hc.style.transform = '';
    }
    if (lw && !lw.contains(e.target)) {
      var lp = document.getElementById('langPanel');
      var lc = document.getElementById('langChevron');
      if (lp) lp.style.display = 'none';
      if (lc) lc.style.transform = '';
    }
  });

  // Restore saved language
  try {
    var saved = JSON.parse(localStorage.getItem('bazaarpk_lang') || 'null');
    if (saved) {
      var el = document.getElementById('currentLangLabel');
      if (el) el.textContent = saved.flag + ' ' + saved.label;
    }
  } catch(e){}
})();
</script>
<!-- Main nav -->
<nav class="bg-white shadow-md sticky top-0 z-50" style="border-bottom:2px solid #16a34a;">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="flex items-center gap-3 h-[68px]">
      <!-- Logo -->
      <a href="/" class="flex items-center gap-2.5 flex-shrink-0 group">
        <!-- 4-quadrant shopping bag icon -->
        <div class="relative flex-shrink-0" style="width:46px;height:50px;">
          <!-- Bag handle arch -->
          <div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:22px;height:11px;border:3px solid #16a34a;border-bottom:none;border-radius:11px 11px 0 0;background:transparent;z-index:2;"></div>
          <!-- Bag body -->
          <div style="position:absolute;bottom:0;left:0;right:0;height:40px;border-radius:7px;overflow:hidden;box-shadow:0 3px 10px rgba(0,0,0,0.18);border:2px solid rgba(255,255,255,0.6);">
            <!-- Top-left: green + B letter -->
            <div style="position:absolute;top:0;left:0;width:50%;height:50%;background:#16a34a;display:flex;align-items:center;justify-content:center;">
              <span style="color:white;font-size:13px;font-weight:900;font-family:system-ui,sans-serif;line-height:1;">B</span>
            </div>
            <!-- Top-right: green + house icon -->
            <div style="position:absolute;top:0;right:0;width:50%;height:50%;background:#15803d;display:flex;align-items:center;justify-content:center;">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="white"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
            </div>
            <!-- Bottom-left: green + car icon -->
            <div style="position:absolute;bottom:0;left:0;width:50%;height:50%;background:#15803d;display:flex;align-items:center;justify-content:center;">
              <svg width="12" height="10" viewBox="0 0 24 24" fill="white"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h14l3 5v5a2 2 0 01-2 2h-2M5 17a2 2 0 100 4 2 2 0 000-4zm12 0a2 2 0 100 4 2 2 0 000-4z"/></svg>
            </div>
            <!-- Bottom-right: orange + shirt icon -->
            <div style="position:absolute;bottom:0;right:0;width:50%;height:50%;background:#ea580c;display:flex;align-items:center;justify-content:center;">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="white"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3l-3 3 3 3M15 3l3 3-3 3M3 9h18v12a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/></svg>
            </div>
            <!-- Center divider lines -->
            <div style="position:absolute;top:0;bottom:0;left:50%;width:1.5px;background:rgba(255,255,255,0.5);"></div>
            <div style="position:absolute;left:0;right:0;top:50%;height:1.5px;background:rgba(255,255,255,0.5);"></div>
          </div>
        </div>
        <!-- Text -->
        <div class="leading-none">
          <div class="flex items-baseline gap-0">
            <span style="font-size:22px;font-weight:900;letter-spacing:-0.5px;color:#166534;font-family:system-ui,sans-serif;">Bazaar</span><span style="font-size:22px;font-weight:900;letter-spacing:-0.5px;color:#ea580c;font-family:system-ui,sans-serif;">PK</span><span style="font-size:11px;font-weight:500;color:#9ca3af;font-family:system-ui,sans-serif;">.com</span>
          </div>
          <div style="font-size:9px;font-weight:700;letter-spacing:2px;color:#6b7280;text-transform:uppercase;margin-top:1px;">Buy • Sell • Anything!</div>
        </div>
      </a>
      <!-- Divider -->
      <div class="hidden lg:block w-px h-8 bg-gray-200 flex-shrink-0 mx-1"></div>
      <!-- Category dropdown -->
      <div class="hidden lg:flex flex-shrink-0">
        <select onchange="window.location.href='/listings?category='+this.value" class="border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-orange-400 cursor-pointer font-medium">
          <option value="">☰ All Categories</option>
          ${['Mobile & Computers','Cars','Property','Furniture','Fashion','Books','Sports','Animals','Jobs','Services','Other'].map(c => `<option value="${c}">${c}</option>`).join('')}
        </select>
      </div>
      <!-- Search bar -->
      <div class="flex-1 flex">
        <div class="flex w-full rounded-xl overflow-hidden shadow-sm" style="border:2px solid #16a34a;">
          <input id="navSearch" type="text" placeholder="Search mobiles, cars, property, electronics..." class="flex-1 px-4 py-2.5 text-sm text-gray-700 outline-none bg-white" onkeydown="if(event.key==='Enter'){window.location.href='/listings?search='+encodeURIComponent(this.value)}">
          <button onclick="window.location.href='/listings?search='+encodeURIComponent(document.getElementById('navSearch').value)" style="background:linear-gradient(135deg,#16a34a,#15803d);min-width:48px;" class="hover:opacity-90 px-5 text-white transition-opacity flex items-center justify-center">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0"/></svg>
          </button>
        </div>
      </div>
      <!-- Nav links -->
      <div class="hidden lg:flex items-center gap-1 flex-shrink-0 text-sm font-medium">
        <a href="/listings" class="flex flex-col items-center px-3 py-1.5 rounded-lg transition-colors ${activePage==='listings'?'text-orange-500 bg-orange-50':'text-gray-600 hover:text-orange-500 hover:bg-gray-50'}">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/></svg>
          <span class="text-xs mt-0.5">Browse</span>
        </a>
        <a href="/post-ad" class="flex flex-col items-center px-3 py-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/></svg>
          <span class="text-xs mt-0.5">Free Plans</span>
        </a>
        <a href="/dashboard" class="flex flex-col items-center px-3 py-1.5 rounded-lg text-gray-600 hover:text-orange-500 hover:bg-gray-50 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"/></svg>
          <span class="text-xs mt-0.5">My Ads</span>
        </a>
        <button onclick="toggleChat()" class="flex flex-col items-center px-3 py-1.5 rounded-lg text-gray-600 hover:text-green-600 hover:bg-gray-50 transition-colors">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"/></svg>
          <span class="text-xs mt-0.5">Help</span>
        </button>
        <div class="relative" id="userMenuWrap">
          <button id="userMenuBtn" class="flex flex-col items-center px-3 py-1.5 rounded-lg text-gray-600 hover:text-orange-500 hover:bg-gray-50 transition-colors">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
            <span class="text-xs mt-0.5" id="navUserLabel">Sign In</span>
          </button>
          <div id="userMenuPanel" style="display:none;position:absolute;top:calc(100% + 8px);right:0;width:180px;background:white;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.18);border:1px solid #e5e7eb;z-index:999;overflow:hidden;">
            <a href="/dashboard" style="display:flex;align-items:center;gap:10px;padding:12px 16px;text-decoration:none;color:#374151;font-size:13px;font-weight:500;border-bottom:1px solid #f3f4f6;" onmouseover="this.style.background='#f0fdf4'" onmouseout="this.style.background='none'">
              <span>📋</span> My Ads
            </a>
            <button id="navSignOutBtn" onclick="navSignOut()" style="width:100%;display:flex;align-items:center;gap:10px;padding:12px 16px;border:none;background:none;color:#dc2626;font-size:13px;font-weight:500;cursor:pointer;text-align:left;" onmouseover="this.style.background='#fef2f2'" onmouseout="this.style.background='none'">
              <span>🚪</span> Sign Out
            </button>
          </div>
        </div>
      </div>
      <!-- Post Ad CTA -->
      <a href="/post-ad" style="background:linear-gradient(135deg,#f97316,#ea580c);box-shadow:0 4px 12px rgba(234,88,12,0.35);" class="flex-shrink-0 flex items-center gap-1.5 text-white px-4 py-2.5 rounded-xl text-sm font-bold transition-all hover:opacity-90 hover:shadow-lg">
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
        Post Ad
      </a>
    </div>
  </div>
</nav>
<script>
(function(){
  const user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
  const token = localStorage.getItem('bazaarpk_token');
  const btn = document.getElementById('userMenuBtn');
  const label = document.getElementById('navUserLabel');
  const panel = document.getElementById('userMenuPanel');
  const topBtn = document.getElementById('topSignInBtn');
  const topLabel = document.getElementById('topSignInLabel');

  window.navSignOut = function() {
    if (token) fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + token } });
    localStorage.removeItem('bazaarpk_token');
    localStorage.removeItem('bazaarpk_user');
    document.cookie = 'user_token=; path=/; max-age=0';
    window.location.href = '/';
  };

  if (user && token) {
    const firstName = (user.name && user.name.trim()) ? user.name.split(' ')[0] : (user.email ? user.email.split('@')[0] : 'Account');
    if (label) label.textContent = firstName;
    if (topLabel) topLabel.textContent = firstName;
    if (topBtn) topBtn.onclick = () => window.location.href = '/dashboard';
    const topSignOut = document.getElementById('topSignOutBtn');
    if (topSignOut) topSignOut.style.display = 'flex';
    if (btn && panel) {
      btn.onclick = function(e) {
        e.stopPropagation();
        panel.style.display = panel.style.display === 'block' ? 'none' : 'block';
      };
    }
  } else {
    if (panel) panel.style.display = 'none';
    if (btn) btn.onclick = () => window.location.href = '/login';
    if (topBtn) topBtn.onclick = () => window.location.href = '/login';
  }

  // Close user menu when clicking outside
  document.addEventListener('click', function(e) {
    var wrap = document.getElementById('userMenuWrap');
    if (wrap && !wrap.contains(e.target) && panel) panel.style.display = 'none';
  });
})();
</script>`

const footerHtml = `
<footer class="bg-gray-900 text-gray-400 py-12 mt-16">
  <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
    <div class="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
      <div class="col-span-1 md:col-span-2">
        <div class="flex items-center gap-2.5 mb-3">
          <!-- Footer 4-quadrant logo -->
          <div class="relative flex-shrink-0" style="width:42px;height:46px;">
            <div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:20px;height:10px;border:3px solid #16a34a;border-bottom:none;border-radius:10px 10px 0 0;background:transparent;z-index:2;"></div>
            <div style="position:absolute;bottom:0;left:0;right:0;height:36px;border-radius:6px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.3);border:1.5px solid rgba(255,255,255,0.2);">
              <div style="position:absolute;top:0;left:0;width:50%;height:50%;background:#16a34a;display:flex;align-items:center;justify-content:center;"><span style="color:white;font-size:12px;font-weight:900;font-family:system-ui,sans-serif;">B</span></div>
              <div style="position:absolute;top:0;right:0;width:50%;height:50%;background:#15803d;display:flex;align-items:center;justify-content:center;"><svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg></div>
              <div style="position:absolute;bottom:0;left:0;width:50%;height:50%;background:#15803d;display:flex;align-items:center;justify-content:center;"><svg width="11" height="9" viewBox="0 0 24 24" fill="white"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h14l3 5v5a2 2 0 01-2 2h-2M5 17a2 2 0 100 4 2 2 0 000-4zm12 0a2 2 0 100 4 2 2 0 000-4z"/></svg></div>
              <div style="position:absolute;bottom:0;right:0;width:50%;height:50%;background:#ea580c;display:flex;align-items:center;justify-content:center;"><svg width="10" height="10" viewBox="0 0 24 24" fill="white"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3l-3 3 3 3M15 3l3 3-3 3M3 9h18v12a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/></svg></div>
              <div style="position:absolute;top:0;bottom:0;left:50%;width:1.5px;background:rgba(255,255,255,0.4);"></div>
              <div style="position:absolute;left:0;right:0;top:50%;height:1.5px;background:rgba(255,255,255,0.4);"></div>
            </div>
          </div>
          <div class="leading-none">
            <div class="flex items-baseline gap-0">
              <span style="font-size:18px;font-weight:900;letter-spacing:-0.5px;color:#ffffff;font-family:system-ui,sans-serif;">Bazaar</span><span style="font-size:18px;font-weight:900;letter-spacing:-0.5px;color:#fb923c;font-family:system-ui,sans-serif;">PK</span><span style="font-size:11px;font-weight:500;color:#6b7280;font-family:system-ui,sans-serif;">.com</span>
            </div>
            <div style="font-size:9px;font-weight:700;letter-spacing:2px;color:#6b7280;text-transform:uppercase;margin-top:1px;">BUY • SELL • ANYTHING!</div>
          </div>
        </div>
        <p class="text-sm leading-relaxed max-w-sm">Pakistan's online marketplace to buy, sell, and discover great deals near you.</p>
        <div class="flex items-center gap-3 mt-4">
          <span class="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded">🔒 Secure Connection</span>
          <span class="text-xs bg-green-900/50 text-green-400 px-2 py-1 rounded">AI Fraud Detection</span>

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
          <li><a href="/listings?category=Mobile+%26+Computers" class="hover:text-green-400 transition-colors">Mobile & Computers</a></li>
          <li><a href="/listings?category=Cars" class="hover:text-green-400 transition-colors">Cars</a></li>
          <li><a href="/listings?category=Property" class="hover:text-green-400 transition-colors">Property</a></li>
          <li><a href="/listings?category=Jobs" class="hover:text-green-400 transition-colors">Jobs</a></li>
          <li><a href="/listings?category=Furniture" class="hover:text-green-400 transition-colors">Furniture</a></li>
        </ul>
      </div>
    </div>
    <div class="border-t border-gray-800 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2">
      <p class="text-xs">© 2025 BazaarPK.com. All rights reserved. Made with ❤️ in Pakistan</p>
      <div class="flex gap-4 text-xs">
        <a href="/privacy" class="hover:text-green-400">Privacy Policy</a>
        <a href="/terms" class="hover:text-green-400">Terms of Service</a>
        <a href="/safety" class="hover:text-green-400">Safety Tips</a>
      </div>
    </div>
  </div>
</footer>`

const baseHtml = (title: string, body: string, extraHead = '', description = "BazaarPK – Pakistan's online marketplace to buy, sell, and discover great deals.") => `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} – BazaarPK</title>
  <meta name="description" content="${description}">
  <meta property="og:title" content="${title} – BazaarPK">
  <meta property="og:description" content="${description}">
  <meta property="og:type" content="website">

  <!-- Favicon: inline SVG – BazaarPK badge icon -->
  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='url(%23g)'/%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%231a237e'/%3E%3Cstop offset='100%25' stop-color='%23e65100'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect x='3' y='3' width='26' height='26' rx='6' fill='%231a237e'/%3E%3Cpath d='M8 13h16l-1.5 11a2 2 0 01-2 1.8H11.5a2 2 0 01-2-1.8L8 13z' fill='white' opacity='.95'/%3E%3Cpath d='M12 13v-2a4 4 0 018 0v2' stroke='%23ff6b2b' stroke-width='2' stroke-linecap='round' fill='none'/%3E%3Cpath d='M16 17l1 2.5h2.5l-2 1.5.8 2.5-2.3-1.5-2.3 1.5.8-2.5-2-1.5H15z' fill='%23ff6b2b'/%3E%3C/svg%3E">
  <link rel="alternate icon" type="image/png" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='8' fill='%231a237e'/%3E%3Cpath d='M8 13h16l-1.5 11a2 2 0 01-2 1.8H11.5a2 2 0 01-2-1.8L8 13z' fill='white'/%3E%3Cpath d='M12 13v-2a4 4 0 018 0v2' stroke='%23ff6b2b' stroke-width='2' stroke-linecap='round' fill='none'/%3E%3C/svg%3E">
  <!-- Apple touch icon for iOS home screen -->
  <link rel="apple-touch-icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 180 180'%3E%3Crect width='180' height='180' rx='40' fill='%231a237e'/%3E%3Crect x='15' y='15' width='150' height='150' rx='30' fill='%23162270'/%3E%3Cpath d='M45 75h90l-8 62a11 11 0 01-11 10H64a11 11 0 01-11-10z' fill='white' opacity='.95'/%3E%3Cpath d='M68 75V64a22 22 0 0144 0v11' stroke='%23ff6b2b' stroke-width='11' stroke-linecap='round' fill='none'/%3E%3Cpath d='M90 95l5 14h14l-11 8.5 4.5 14-12.5-8.5-12.5 8.5 4.5-14L71 109h14z' fill='%23ff6b2b'/%3E%3C/svg%3E">
  <meta name="theme-color" content="#1a237e">
  <script src="https://cdn.tailwindcss.com"></script>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <style>body { font-family: 'Inter', sans-serif; } .line-clamp-2 { display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden; } @keyframes spin { to { transform: rotate(360deg); } }</style>
  ${extraHead}
</head>
<body class="bg-gray-50 text-gray-900">
${body}

<!-- ═══ HELP CHAT WIDGET ══════════════════════════════════════════════════════ -->
<div id="chatWidget" style="position:fixed;bottom:20px;right:20px;z-index:9999;font-family:'Inter',sans-serif;">
  <!-- Toggle button -->
  <button id="chatToggleBtn" onclick="toggleChat()" title="Help & Support"
    style="width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#16a34a,#15803d);color:white;border:none;cursor:pointer;box-shadow:0 4px 16px rgba(22,163,74,0.5);display:flex;align-items:center;justify-content:center;transition:transform 0.2s;"
    onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
    <svg id="chatIconOpen" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/>
    </svg>
    <svg id="chatIconClose" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" viewBox="0 0 24 24" style="display:none">
      <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
    </svg>
    <span id="chatUnreadBadge" style="display:none;position:absolute;top:2px;right:2px;width:14px;height:14px;background:#ef4444;border-radius:50%;font-size:9px;font-weight:700;color:white;align-items:center;justify-content:center;">1</span>
  </button>

  <!-- Chat panel -->
  <div id="chatPanel" style="display:none;position:absolute;bottom:68px;right:0;width:340px;max-height:520px;background:white;border-radius:16px;box-shadow:0 8px 40px rgba(0,0,0,0.18);border:1px solid #e5e7eb;overflow:hidden;flex-direction:column;">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#16a34a,#15803d);padding:14px 16px;color:white;flex-shrink:0;">
      <div style="display:flex;align-items:center;gap:10px;">
        <div style="width:36px;height:36px;background:rgba(255,255,255,0.2);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:18px;">🤖</div>
        <div>
          <div style="font-weight:700;font-size:14px;">BazaarPK Support</div>
          <div style="font-size:11px;opacity:0.85;display:flex;align-items:center;gap:4px;"><span style="width:7px;height:7px;background:#4ade80;border-radius:50%;display:inline-block;"></span>Online — Usually replies instantly</div>
        </div>
      </div>
    </div>

    <!-- Messages area -->
    <div id="chatMessages" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;max-height:310px;min-height:200px;">
      <!-- JS fills this -->
    </div>

    <!-- Quick-reply chips -->
    <div id="chatChips" style="padding:8px 12px;display:flex;flex-wrap:wrap;gap:6px;border-top:1px solid #f3f4f6;background:#fafafa;flex-shrink:0;">
    </div>

    <!-- Input row -->
    <div style="padding:10px 12px;border-top:1px solid #e5e7eb;display:flex;gap:8px;align-items:center;flex-shrink:0;">
      <input id="chatInput" type="text" placeholder="Type your question…" maxlength="300"
        style="flex:1;border:1px solid #d1d5db;border-radius:10px;padding:8px 12px;font-size:13px;outline:none;font-family:inherit;"
        onkeydown="if(event.key==='Enter')sendChatMsg()" onfocus="this.style.borderColor='#16a34a'" onblur="this.style.borderColor='#d1d5db'">
      <button onclick="sendChatMsg()" title="Send"
        style="width:36px;height:36px;background:#16a34a;color:white;border:none;border-radius:10px;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;"
        onmouseover="this.style.background='#15803d'" onmouseout="this.style.background='#16a34a'">
        <svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 24 24"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
      </button>
    </div>
  </div>
</div>

<script>
(function(){
  var _chatOpen = false;
  var _msgs = [];
  var _resolved = false;
  var _contactEmail = '';
  var _waitingEmail = false;
  var _waitingMsg = false;
  var _pendingIssue = '';

  var FAQ = [
    { q: 'How do I post an ad?', a: 'Tap <strong>Post Ad</strong> in the navigation bar. Sign in or register first, then fill in the details and upload at least one photo. Your ad will appear in Browse after admin approval (within 24 hours).' },
    { q: 'Why is my ad under review?', a: 'All new ads go through a quick review to ensure quality and safety. Approval typically takes up to 24 hours. You can track the status in your <a href="/dashboard" style="color:#16a34a;text-decoration:underline;">Dashboard</a> — look for the ⏳ Pending Review badge.' },
    { q: 'How do I contact a seller?', a: 'Open any listing and tap the <strong>WhatsApp</strong> or <strong>Call</strong> button on the seller card. Make sure you are signed in.' },
    { q: 'How do I delete or edit my ad?', a: 'Go to your <a href="/dashboard" style="color:#16a34a;text-decoration:underline;">Dashboard</a>, find the ad and click "Edit" or "Delete". If you need help, contact support.' },
    { q: 'Is BazaarPK free to use?', a: 'Yes! Posting ads is completely free. You get 4 free ads per category per month. Premium featured listings will be available soon.' },
    { q: 'How do I report a fraudulent ad?', a: 'On any listing page, tap the <strong>Report</strong> button at the bottom. Our team reviews reports within 2 business hours. Stay safe — never pay in advance without meeting in person.' },
    { q: 'I forgot my password', a: 'Go to the <a href="/login" style="color:#16a34a;text-decoration:underline;">Login page</a> and click <strong>Forgot Password</strong>. A reset link will be sent to your registered email.' },
    { q: 'How do I verify my account?', a: 'Account verification is handled by our team from your <a href="/dashboard" style="color:#16a34a;text-decoration:underline;">Dashboard → Profile</a>. Verified sellers get a blue ✓ badge on their listings.' },
    { q: 'Talk to a human / contact support', a: null },
  ];

  var CHIPS_INIT = ['Post an ad', 'Ad under review', 'Contact a seller', 'Delete/edit ad', 'Report fraud', 'Contact support'];

  function botMsg(html) {
    _msgs.push({ role:'bot', html: html });
    renderMsgs();
  }
  function userMsg(text) {
    _msgs.push({ role:'user', text: text });
    renderMsgs();
  }
  function renderMsgs() {
    var el = document.getElementById('chatMessages');
    el.innerHTML = _msgs.map(function(m){
      if (m.role === 'bot') return '<div style="display:flex;gap:8px;align-items:flex-start;"><div style="width:28px;height:28px;background:#dcfce7;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0;">🤖</div><div style="background:#f3f4f6;border-radius:12px 12px 12px 3px;padding:9px 12px;font-size:13px;line-height:1.5;max-width:250px;color:#111827;">' + m.html + '</div></div>';
      return '<div style="display:flex;justify-content:flex-end;"><div style="background:linear-gradient(135deg,#16a34a,#15803d);color:white;border-radius:12px 12px 3px 12px;padding:9px 12px;font-size:13px;line-height:1.5;max-width:240px;">' + escHtml(m.text) + '</div></div>';
    }).join('');
    el.scrollTop = el.scrollHeight;
  }
  function escHtml(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function setChips(arr) {
    var el = document.getElementById('chatChips');
    el.innerHTML = arr.map(function(c){ return '<button onclick="chipClick(this)" style="background:#f0fdf4;border:1px solid #bbf7d0;color:#15803d;font-size:11px;font-weight:600;padding:5px 10px;border-radius:20px;cursor:pointer;font-family:inherit;">' + escHtml(c) + '</button>'; }).join('');
  }
  window.chipClick = function(btn) {
    var txt = btn.textContent;
    userMsg(txt);
    document.getElementById('chatChips').innerHTML = '';
    handleUserInput(txt);
  };
  window.sendChatMsg = function() {
    var inp = document.getElementById('chatInput');
    var txt = inp.value.trim();
    if (!txt) return;
    inp.value = '';
    userMsg(txt);
    document.getElementById('chatChips').innerHTML = '';
    if (_waitingEmail) { handleEmailInput(txt); return; }
    if (_waitingMsg) { handleSupportMsg(txt); return; }
    handleUserInput(txt);
  };

  function handleUserInput(txt) {
    var lower = txt.toLowerCase();
    // Match FAQ
    var matched = null;
    var keywords = [
      ['post','ad','listing','sell'], ['review','pending','approve','approval','24'],
      ['contact','seller','buyer','call','whatsapp'], ['delete','edit','remove','modify'],
      ['free','cost','price','fee'], ['report','fraud','scam','fake'],
      ['forgot','password','reset','login'], ['verify','cnic','kyc','badge'],
      ['human','support','help','email','talk','person']
    ];
    for (var i = 0; i < keywords.length; i++) {
      if (keywords[i].some(function(k){ return lower.includes(k); })) { matched = i; break; }
    }
    if (matched !== null && matched < FAQ.length) {
      var faq = FAQ[matched];
      if (faq.a) {
        setTimeout(function(){
          botMsg(faq.a);
          setTimeout(function(){
            botMsg('Did that answer your question?');
            setChips(['✅ Yes, thanks!', '❌ No, I need more help']);
          }, 600);
        }, 400);
      } else {
        startSupportFlow();
      }
    } else {
      setTimeout(function(){
        botMsg('I didn\'t quite understand that. Let me show you common topics:');
        setChips(CHIPS_INIT);
      }, 400);
    }
  }

  function startSupportFlow() {
    _waitingEmail = true; _waitingMsg = false; _pendingIssue = '';
    setTimeout(function(){
      botMsg('No problem! I\'ll connect you with our support team. 📧<br><br>Please enter your <strong>email address</strong> so we can get back to you:');
      document.getElementById('chatInput').placeholder = 'Enter your email…';
      document.getElementById('chatInput').focus();
    }, 400);
  }
  function handleEmailInput(txt) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(txt)) {
      botMsg('That doesn\'t look like a valid email. Please try again:');
      return;
    }
    _contactEmail = txt;
    _waitingEmail = false; _waitingMsg = true;
    botMsg('Got it! Now please <strong>describe your issue</strong> in detail:');
    document.getElementById('chatInput').placeholder = 'Describe your issue…';
  }
  function handleSupportMsg(txt) {
    _pendingIssue = txt;
    _waitingMsg = false;
    document.getElementById('chatInput').placeholder = 'Type your question…';
    botMsg('⏳ Sending your message to our support team…');
    // Call API
    fetch('/api/support/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: _contactEmail, message: _pendingIssue, page: window.location.pathname })
    }).then(function(r){ return r.json(); }).then(function(d){
      if (d.success) {
        botMsg('✅ <strong>Message sent!</strong> Our team will reply to <strong>' + escHtml(_contactEmail) + '</strong> within 24 hours.<br><br>Is there anything else I can help you with?');
        setChips(CHIPS_INIT);
      } else {
        botMsg('⚠️ Something went wrong. Please email us directly at <strong>support@bazaarpk.com</strong>');
      }
    }).catch(function(){
      botMsg('⚠️ Network error. Please email us at <strong>support@bazaarpk.com</strong>');
    });
  }

  window.toggleChat = function() {
    _chatOpen = !_chatOpen;
    var panel = document.getElementById('chatPanel');
    var iconOpen = document.getElementById('chatIconOpen');
    var iconClose = document.getElementById('chatIconClose');
    var badge = document.getElementById('chatUnreadBadge');
    panel.style.display = _chatOpen ? 'flex' : 'none';
    iconOpen.style.display = _chatOpen ? 'none' : 'block';
    iconClose.style.display = _chatOpen ? 'block' : 'none';
    badge.style.display = 'none';
    if (_chatOpen && _msgs.length === 0) {
      // Welcome message
      botMsg('👋 Hi! I\'m the BazaarPK support bot.<br><br>How can I help you today?');
      setTimeout(function(){ setChips(CHIPS_INIT); }, 400);
    }
    if (_chatOpen) { setTimeout(function(){ document.getElementById('chatInput').focus(); }, 200); }
  };

  // Show badge after 4 seconds to attract attention
  setTimeout(function(){
    if (!_chatOpen) {
      var b = document.getElementById('chatUnreadBadge');
      b.style.display = 'flex';
    }
  }, 4000);
})();
</script>
<!-- ═══ END CHAT WIDGET ══════════════════════════════════════════════════════ -->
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
      WHERE l.status = 'active' AND l.photo_status = 'approved' AND (l.expires_at IS NULL OR l.expires_at > datetime('now'))
      ORDER BY l.featured DESC, l.created_at DESC LIMIT 6
    `).all()
    latestListings = (rows.results || []).map((r: any) => ({
      ...r, photos: parsePhotos(r.photos)
    }))
  } catch (e) { console.error('Home listings error:', e) }

  const catIcons: Record<string, string> = {
    'Mobile & Computers': '📱', 'Cars': '🚗', 'Property': '🏠',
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

    <!-- Hero Banner – green gradient, BazaarPK style -->
    <section style="background:linear-gradient(110deg,#064e3b 0%,#065f46 15%,#047857 30%,#059669 50%,#16a34a 70%,#4ade80 90%,#86efac 100%);position:relative;overflow:hidden;" class="text-white">
      <!-- Subtle radial glow behind text -->
      <div style="position:absolute;top:-40%;left:5%;width:55%;height:200%;background:radial-gradient(ellipse,rgba(255,255,255,0.12) 0%,transparent 65%);pointer-events:none;"></div>
      <!-- Angular geometric overlay (like the uploaded design) -->
      <div style="position:absolute;top:0;right:0;width:45%;height:100%;background:linear-gradient(135deg,transparent 0%,rgba(134,239,172,0.18) 50%,rgba(74,222,128,0.25) 100%);pointer-events:none;"></div>
      <!-- Diagonal polygon accent -->
      <div style="position:absolute;bottom:0;left:20%;width:60%;height:100%;background:linear-gradient(160deg,transparent 40%,rgba(255,255,255,0.04) 100%);pointer-events:none;"></div>

      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center" style="min-height:160px;padding:28px 0;">

          <!-- LEFT: Big logo + brand text + tagline -->
          <div class="flex items-center gap-5 flex-shrink-0 z-10" style="min-width:320px;">
            <!-- Large 4-quadrant icon -->
            <div class="relative flex-shrink-0" style="width:80px;height:86px;filter:drop-shadow(0 6px 18px rgba(0,0,0,0.35));">
              <!-- Handle -->
              <div style="position:absolute;top:0;left:50%;transform:translateX(-50%);width:38px;height:19px;border:5px solid rgba(255,255,255,0.9);border-bottom:none;border-radius:19px 19px 0 0;background:transparent;z-index:2;"></div>
              <!-- Body -->
              <div style="position:absolute;bottom:0;left:0;right:0;height:68px;border-radius:12px;overflow:hidden;border:2.5px solid rgba(255,255,255,0.75);">
                <!-- TL: dark green + B -->
                <div style="position:absolute;top:0;left:0;width:50%;height:50%;background:#15803d;display:flex;align-items:center;justify-content:center;">
                  <span style="color:white;font-size:22px;font-weight:900;font-family:Georgia,serif;line-height:1;text-shadow:0 1px 3px rgba(0,0,0,0.3);">B</span>
                </div>
                <!-- TR: medium green + house -->
                <div style="position:absolute;top:0;right:0;width:50%;height:50%;background:#16a34a;display:flex;align-items:center;justify-content:center;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                </div>
                <!-- BL: medium green + car -->
                <div style="position:absolute;bottom:0;left:0;width:50%;height:50%;background:#16a34a;display:flex;align-items:center;justify-content:center;">
                  <svg width="22" height="16" viewBox="0 0 24 24" fill="white"><path d="M5 17H3a2 2 0 01-2-2V9a2 2 0 012-2h14l3 5v5a2 2 0 01-2 2h-2M5 17a2 2 0 100 4 2 2 0 000-4zm12 0a2 2 0 100 4 2 2 0 000-4z"/></svg>
                </div>
                <!-- BR: orange + shirt -->
                <div style="position:absolute;bottom:0;right:0;width:50%;height:50%;background:#ea580c;display:flex;align-items:center;justify-content:center;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M9 3H5a2 2 0 00-2 2v4m6-6h10a2 2 0 012 2v4M9 3l-3 3 3 3M15 3l3 3-3 3M3 9h18v12a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/></svg>
                </div>
                <!-- Dividers -->
                <div style="position:absolute;top:0;bottom:0;left:50%;width:2px;background:rgba(255,255,255,0.5);"></div>
                <div style="position:absolute;left:0;right:0;top:50%;height:2px;background:rgba(255,255,255,0.5);"></div>
              </div>
            </div>
            <!-- Brand name + tagline -->
            <div style="filter:drop-shadow(0 2px 8px rgba(0,0,0,0.25));">
              <div class="flex items-baseline gap-0 leading-none">
                <span style="font-size:46px;font-weight:900;color:#ffffff;font-family:system-ui,sans-serif;letter-spacing:-1px;line-height:1;">Bazaar</span><span style="font-size:46px;font-weight:900;color:#f97316;font-family:system-ui,sans-serif;letter-spacing:-1px;line-height:1;">PK</span>
              </div>
              <div style="font-size:16px;font-weight:600;color:rgba(255,255,255,0.92);letter-spacing:0.5px;margin-top:4px;">Buy • Sell • Anything!</div>
              <!-- CTA buttons below tagline -->
              <div class="flex gap-3 mt-4">
                <a href="/listings" style="background:rgba(255,255,255,0.95);color:#15803d;font-weight:700;font-size:13px;padding:8px 20px;border-radius:8px;text-decoration:none;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 10px rgba(0,0,0,0.2);">
                  <svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0"/></svg>
                  Browse Ads
                </a>
                <a href="/post-ad" style="background:#f97316;color:white;font-weight:700;font-size:13px;padding:8px 20px;border-radius:8px;text-decoration:none;display:inline-flex;align-items:center;gap:6px;box-shadow:0 2px 10px rgba(249,115,22,0.4);">
                  <svg style="width:14px;height:14px;" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 4v16m8-8H4"/></svg>
                  Post Free Ad
                </a>
              </div>
            </div>
          </div>

          <!-- CENTER spacer with trust pills -->
          <div class="hidden lg:flex flex-1 flex-col items-center justify-center gap-2 z-10 px-6">
            <div class="flex flex-wrap justify-center gap-2">
              <span style="background:rgba(255,255,255,0.18);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,0.3);color:white;font-size:11px;font-weight:600;padding:4px 10px;border-radius:20px;">🔎 Reviewed Listings</span>
              <span style="background:rgba(255,255,255,0.18);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,0.3);color:white;font-size:11px;font-weight:600;padding:4px 10px;border-radius:20px;">🤖 AI Fraud Detection</span>
              <span style="background:rgba(255,255,255,0.18);backdrop-filter:blur(4px);border:1px solid rgba(255,255,255,0.3);color:white;font-size:11px;font-weight:600;padding:4px 10px;border-radius:20px;">✅ Free to Post</span>

            </div>
          </div>

          <!-- RIGHT: Overlapping product cluster – glossy 3D render style -->
          <div class="hidden md:block flex-shrink-0 z-10" style="position:relative;width:390px;height:170px;">

            <!-- ═══ HOUSE (back layer, center) ═══ -->
            <div style="position:absolute;bottom:0;left:88px;z-index:1;filter:drop-shadow(0 12px 20px rgba(0,0,0,0.35));">
              <svg width="110" height="138" viewBox="0 0 110 138" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="roofG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#f97316"/><stop offset="100%" stop-color="#c2410c"/></linearGradient>
                  <linearGradient id="wallG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fefce8"/><stop offset="100%" stop-color="#fef08a"/></linearGradient>
                  <linearGradient id="doorG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#b45309"/><stop offset="100%" stop-color="#78350f"/></linearGradient>
                  <filter id="houseShadow"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="rgba(0,0,0,0.2)"/></filter>
                </defs>
                <!-- Roof shadow -->
                <ellipse cx="55" cy="72" rx="48" ry="6" fill="rgba(0,0,0,0.15)"/>
                <!-- Roof back overhang -->
                <polygon points="3,72 55,8 107,72" fill="#b45309"/>
                <!-- Roof main -->
                <polygon points="7,72 55,12 103,72" fill="url(#roofG)"/>
                <!-- Roof ridge highlight -->
                <line x1="55" y1="12" x2="55" y2="25" stroke="rgba(255,255,255,0.4)" stroke-width="2"/>
                <!-- Roof gloss streak -->
                <polygon points="20,68 45,20 60,20 35,68" fill="rgba(255,255,255,0.08)"/>
                <!-- Chimney -->
                <rect x="72" y="28" width="10" height="22" rx="1" fill="#b45309"/>
                <rect x="70" y="26" width="14" height="5" rx="1" fill="#92400e"/>
                <!-- Wall -->
                <rect x="8" y="70" width="94" height="68" rx="2" fill="url(#wallG)"/>
                <!-- Wall right-side shading -->
                <rect x="95" y="70" width="7" height="68" rx="2" fill="rgba(0,0,0,0.07)"/>
                <!-- Left window -->
                <rect x="14" y="80" width="28" height="24" rx="3" fill="#bae6fd"/>
                <rect x="14" y="80" width="28" height="24" rx="3" fill="url(#wallG)" opacity="0.2"/>
                <line x1="28" y1="80" x2="28" y2="104" stroke="white" stroke-width="1.5"/>
                <line x1="14" y1="92" x2="42" y2="92" stroke="white" stroke-width="1.5"/>
                <!-- Window gloss -->
                <rect x="16" y="82" width="10" height="6" rx="1" fill="rgba(255,255,255,0.5)"/>
                <!-- Right window -->
                <rect x="68" y="80" width="28" height="24" rx="3" fill="#bae6fd"/>
                <line x1="82" y1="80" x2="82" y2="104" stroke="white" stroke-width="1.5"/>
                <line x1="68" y1="92" x2="96" y2="92" stroke="white" stroke-width="1.5"/>
                <rect x="70" y="82" width="10" height="6" rx="1" fill="rgba(255,255,255,0.5)"/>
                <!-- Door -->
                <rect x="38" y="100" width="28" height="38" rx="3" fill="url(#doorG)"/>
                <!-- Door panel detail -->
                <rect x="41" y="104" width="10" height="12" rx="1" fill="rgba(255,255,255,0.1)"/>
                <rect x="55" y="104" width="10" height="12" rx="1" fill="rgba(255,255,255,0.1)"/>
                <rect x="41" y="120" width="10" height="10" rx="1" fill="rgba(255,255,255,0.1)"/>
                <rect x="55" y="120" width="10" height="10" rx="1" fill="rgba(255,255,255,0.1)"/>
                <!-- Door knob -->
                <circle cx="63" cy="122" r="2.5" fill="#fbbf24"/>
                <circle cx="63" cy="122" r="1.2" fill="#f59e0b"/>
                <!-- FOR SALE sign -->
                <g transform="translate(76,106)">
                  <rect width="30" height="20" rx="2" fill="white" stroke="#16a34a" stroke-width="1.5"/>
                  <rect width="30" height="8" rx="2" fill="#16a34a"/>
                  <text x="15" y="6.5" text-anchor="middle" font-size="5.5" fill="white" font-weight="bold" font-family="Arial,sans-serif">FOR SALE</text>
                  <text x="15" y="16" text-anchor="middle" font-size="4.5" fill="#15803d" font-weight="bold" font-family="Arial,sans-serif">BAZAARPK</text>
                  <!-- Sign post -->
                  <line x1="15" y1="20" x2="15" y2="30" stroke="#6b7280" stroke-width="1.5"/>
                </g>
                <!-- Ground shadow -->
                <ellipse cx="55" cy="138" rx="50" ry="4" fill="rgba(0,0,0,0.15)"/>
              </svg>
            </div>

            <!-- ═══ CAR (front-left, angled 3/4 view) ═══ -->
            <div style="position:absolute;bottom:0;left:0;z-index:3;filter:drop-shadow(0 14px 22px rgba(0,0,0,0.45));">
              <svg width="195" height="108" viewBox="0 0 260 144" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="carBodyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ef4444"/><stop offset="60%" stop-color="#dc2626"/><stop offset="100%" stop-color="#991b1b"/></linearGradient>
                  <linearGradient id="carRoofG" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0%" stop-color="#dc2626"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient>
                  <linearGradient id="carHoodG" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#dc2626"/><stop offset="100%" stop-color="#f87171"/></linearGradient>
                  <linearGradient id="windscreenG" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#93c5fd" stop-opacity="0.95"/><stop offset="100%" stop-color="#1e40af" stop-opacity="0.7"/></linearGradient>
                  <linearGradient id="wheelG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#374151"/><stop offset="100%" stop-color="#111827"/></linearGradient>
                  <linearGradient id="rimG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#9ca3af"/><stop offset="100%" stop-color="#6b7280"/></linearGradient>
                </defs>
                <!-- Ground shadow / reflection -->
                <ellipse cx="130" cy="140" rx="115" ry="7" fill="rgba(0,0,0,0.3)"/>
                <!-- Car body lower (side skirt + doors) -->
                <path d="M18 88 Q14 90 12 98 L12 114 Q14 120 22 122 L238 122 Q248 120 250 112 L250 98 Q248 90 244 88 Z" fill="url(#carBodyG)"/>
                <!-- Body highlight streak -->
                <path d="M30 90 Q130 83 230 90" stroke="rgba(255,255,255,0.22)" stroke-width="3" fill="none"/>
                <!-- 3/4 perspective front panel -->
                <path d="M230 88 L250 78 L250 122 L230 122Z" fill="#b91c1c"/>
                <!-- Car cabin / roof -->
                <path d="M55 88 Q65 52 88 44 L185 44 Q210 48 218 88Z" fill="url(#carRoofG)"/>
                <!-- Cabin side shading (3/4 right face) -->
                <path d="M210 88 Q215 56 218 44 L225 50 Q222 70 220 88Z" fill="rgba(0,0,0,0.18)"/>
                <!-- Hood (front, angled) -->
                <path d="M218 88 L250 78 L252 70 Q235 58 218 55 L218 88Z" fill="url(#carHoodG)"/>
                <!-- Hood gloss -->
                <path d="M222 60 L248 72 L246 68 L222 56Z" fill="rgba(255,255,255,0.18)"/>
                <!-- Windscreen -->
                <path d="M72 86 Q78 56 94 48 L175 48 Q195 52 205 86Z" fill="url(#windscreenG)"/>
                <!-- Windscreen gloss -->
                <path d="M82 84 Q86 62 98 54 L115 54 Q102 68 95 84Z" fill="rgba(255,255,255,0.25)"/>
                <!-- Rear window -->
                <path d="M55 86 Q58 64 68 56 L85 56 Q75 68 72 86Z" fill="#3b82f6" opacity="0.6"/>
                <!-- Door lines -->
                <line x1="115" y1="88" x2="118" y2="122" stroke="rgba(0,0,0,0.2)" stroke-width="1.5"/>
                <line x1="178" y1="88" x2="180" y2="122" stroke="rgba(0,0,0,0.2)" stroke-width="1.5"/>
                <!-- Door handle front -->
                <rect x="185" y="104" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.4)"/>
                <!-- Door handle rear -->
                <rect x="125" y="104" width="22" height="5" rx="2.5" fill="rgba(255,255,255,0.4)"/>
                <!-- Front wheel arch -->
                <path d="M192 122 Q192 98 210 96 Q228 98 230 122Z" fill="#7f1d1d"/>
                <!-- Rear wheel arch -->
                <path d="M42 122 Q40 98 60 96 Q80 98 80 122Z" fill="#7f1d1d"/>
                <!-- REAR WHEEL -->
                <circle cx="62" cy="124" r="20" fill="url(#wheelG)"/>
                <circle cx="62" cy="124" r="14" fill="#1f2937"/>
                <circle cx="62" cy="124" r="10" fill="url(#rimG)"/>
                <circle cx="62" cy="124" r="4" fill="#e5e7eb"/>
                <!-- Rim spokes rear -->
                <line x1="62" y1="114" x2="62" y2="118" stroke="#374151" stroke-width="2"/>
                <line x1="62" y1="130" x2="62" y2="134" stroke="#374151" stroke-width="2"/>
                <line x1="52" y1="124" x2="56" y2="124" stroke="#374151" stroke-width="2"/>
                <line x1="68" y1="124" x2="72" y2="124" stroke="#374151" stroke-width="2"/>
                <line x1="55" y1="117" x2="58" y2="120" stroke="#374151" stroke-width="2"/>
                <line x1="66" y1="128" x2="69" y2="131" stroke="#374151" stroke-width="2"/>
                <!-- FRONT WHEEL -->
                <circle cx="211" cy="124" r="20" fill="url(#wheelG)"/>
                <circle cx="211" cy="124" r="14" fill="#1f2937"/>
                <circle cx="211" cy="124" r="10" fill="url(#rimG)"/>
                <circle cx="211" cy="124" r="4" fill="#e5e7eb"/>
                <line x1="211" y1="114" x2="211" y2="118" stroke="#374151" stroke-width="2"/>
                <line x1="211" y1="130" x2="211" y2="134" stroke="#374151" stroke-width="2"/>
                <line x1="201" y1="124" x2="205" y2="124" stroke="#374151" stroke-width="2"/>
                <line x1="217" y1="124" x2="221" y2="124" stroke="#374151" stroke-width="2"/>
                <!-- Headlight (front right) -->
                <path d="M236 80 Q248 76 252 80 L252 90 Q248 94 238 92 Z" fill="#fef9c3"/>
                <path d="M238 82 Q247 78 251 82 L251 88 Q247 92 240 90 Z" fill="#fef08a"/>
                <!-- Headlight DRL strip -->
                <line x1="238" y1="79" x2="252" y2="75" stroke="#fde68a" stroke-width="2.5" stroke-linecap="round"/>
                <!-- Grill -->
                <path d="M232 92 Q248 90 252 94 L252 102 Q248 106 232 104 Z" fill="#374151"/>
                <line x1="235" y1="95" x2="251" y2="93" stroke="#6b7280" stroke-width="1"/>
                <line x1="234" y1="99" x2="251" y2="97" stroke="#6b7280" stroke-width="1"/>
                <!-- Brand emblem on grill -->
                <circle cx="243" cy="98" r="4" fill="#d1d5db"/>
                <circle cx="243" cy="98" r="2.5" fill="#9ca3af"/>
                <!-- Rear tail light -->
                <rect x="13" y="90" width="12" height="16" rx="2" fill="#fca5a5" opacity="0.8"/>
                <rect x="14" y="92" width="4" height="6" rx="1" fill="#ef4444"/>
              </svg>
            </div>

            <!-- ═══ SMARTPHONE (tall, tilted slightly, behind shoe) ═══ -->
            <div style="position:absolute;bottom:0;right:88px;z-index:2;filter:drop-shadow(0 16px 28px rgba(0,0,0,0.5));transform:rotate(-4deg) translateY(-6px);">
              <svg width="72" height="148" viewBox="0 0 80 164" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="phoneBodyG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#374151"/><stop offset="100%" stop-color="#111827"/></linearGradient>
                  <linearGradient id="screenG" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0%" stop-color="#1e3a8a"/><stop offset="50%" stop-color="#1e40af"/><stop offset="100%" stop-color="#1d4ed8"/></linearGradient>
                  <linearGradient id="phoneGlossG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="rgba(255,255,255,0.25)"/><stop offset="100%" stop-color="rgba(255,255,255,0)"/></linearGradient>
                </defs>
                <!-- Phone outer body -->
                <rect x="1" y="1" width="78" height="162" rx="12" fill="url(#phoneBodyG)"/>
                <!-- Phone metal edge highlight (left) -->
                <rect x="1" y="1" width="4" height="162" rx="2" fill="rgba(255,255,255,0.08)"/>
                <!-- Screen bezel -->
                <rect x="5" y="5" width="70" height="154" rx="10" fill="#0f172a"/>
                <!-- Screen -->
                <rect x="8" y="20" width="64" height="118" rx="6" fill="url(#screenG)"/>
                <!-- Screen glow at top -->
                <rect x="8" y="20" width="64" height="30" rx="6" fill="rgba(96,165,250,0.15)"/>
                <!-- Status bar -->
                <rect x="8" y="20" width="64" height="10" rx="0" fill="rgba(0,0,0,0.3)"/>
                <!-- Time on status bar -->
                <text x="19" y="28" font-size="6" fill="white" font-family="Arial,sans-serif" font-weight="bold">10:30</text>
                <!-- Signal/wifi dots -->
                <circle cx="63" cy="25" r="1.5" fill="white"/>
                <circle cx="67" cy="25" r="1.5" fill="white"/>
                <circle cx="71" cy="25" r="1.5" fill="white"/>
                <!-- App icons row 1 -->
                <rect x="13" y="35" width="14" height="14" rx="4" fill="#3b82f6"/>
                <text x="20" y="45" text-anchor="middle" font-size="8" fill="white">📷</text>
                <rect x="33" y="35" width="14" height="14" rx="4" fill="#10b981"/>
                <text x="40" y="45" text-anchor="middle" font-size="8" fill="white">🛍</text>
                <rect x="53" y="35" width="14" height="14" rx="4" fill="#f59e0b"/>
                <text x="60" y="45" text-anchor="middle" font-size="8" fill="white">⭐</text>
                <!-- App icons row 2 -->
                <rect x="13" y="55" width="14" height="14" rx="4" fill="#ef4444"/>
                <text x="20" y="65" text-anchor="middle" font-size="8" fill="white">❤</text>
                <rect x="33" y="55" width="14" height="14" rx="4" fill="#8b5cf6"/>
                <text x="40" y="65" text-anchor="middle" font-size="8" fill="white">💬</text>
                <rect x="53" y="55" width="14" height="14" rx="4" fill="#06b6d4"/>
                <text x="60" y="65" text-anchor="middle" font-size="8" fill="white">🌐</text>
                <!-- BazaarPK app banner -->
                <rect x="10" y="76" width="60" height="34" rx="5" fill="#15803d"/>
                <rect x="10" y="76" width="60" height="34" rx="5" fill="rgba(255,255,255,0.05)"/>
                <text x="40" y="90" text-anchor="middle" font-size="8" fill="white" font-weight="bold" font-family="Arial,sans-serif">BazaarPK</text>
                <text x="40" y="101" text-anchor="middle" font-size="5.5" fill="#86efac" font-family="Arial,sans-serif">Buy • Sell • Anything!</text>
                <!-- Bottom app row -->
                <rect x="10" y="116" width="60" height="16" rx="3" fill="rgba(255,255,255,0.06)"/>
                <circle cx="23" cy="124" r="5" fill="#16a34a"/>
                <circle cx="40" cy="124" r="5" fill="#f97316"/>
                <circle cx="57" cy="124" r="5" fill="#3b82f6"/>
                <!-- Home bar -->
                <rect x="27" y="148" width="26" height="3" rx="1.5" fill="#374151"/>
                <!-- Notch/camera area -->
                <rect x="26" y="8" width="28" height="10" rx="5" fill="#0f172a"/>
                <circle cx="40" cy="13" r="3" fill="#1f2937"/>
                <circle cx="40" cy="13" r="1.5" fill="#374151"/>
                <!-- Glass gloss overlay -->
                <rect x="8" y="20" width="22" height="118" rx="6" fill="url(#phoneGlossG)"/>
                <!-- Side button -->
                <rect x="77" y="52" width="3" height="20" rx="1.5" fill="#4b5563"/>
                <rect x="77" y="78" width="3" height="14" rx="1.5" fill="#4b5563"/>
              </svg>
            </div>

            <!-- ═══ WATCH (upper right, tilted, partially behind shoe) ═══ -->
            <div style="position:absolute;top:-8px;right:0;z-index:2;filter:drop-shadow(0 10px 20px rgba(0,0,0,0.45));transform:rotate(12deg);">
              <svg width="90" height="138" viewBox="0 0 100 154" fill="none" xmlns="http://www.w3.org/2000/svg">
                <defs>
                  <linearGradient id="strapG" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#374151"/><stop offset="100%" stop-color="#1f2937"/></linearGradient>
                  <linearGradient id="caseG" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="#6b7280"/><stop offset="40%" stop-color="#374151"/><stop offset="100%" stop-color="#111827"/></linearGradient>
                  <linearGradient id="faceG" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0%" stop-color="#f1f5f9"/><stop offset="100%" stop-color="#e2e8f0"/></linearGradient>
                  <linearGradient id="watchGlossG" x1="0" y1="0" x2="0.5" y2="1"><stop offset="0%" stop-color="rgba(255,255,255,0.4)"/><stop offset="100%" stop-color="rgba(255,255,255,0)"/></linearGradient>
                  <radialGradient id="watchShineG" cx="35%" cy="30%"><stop offset="0%" stop-color="rgba(255,255,255,0.5)"/><stop offset="100%" stop-color="rgba(255,255,255,0)"/></radialGradient>
                </defs>
                <!-- Top strap -->
                <rect x="32" y="2" width="36" height="40" rx="5" fill="url(#strapG)"/>
                <!-- Strap texture lines -->
                <line x1="36" y1="9" x2="64" y2="9" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="15" x2="64" y2="15" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="21" x2="64" y2="21" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="27" x2="64" y2="27" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="33" x2="64" y2="33" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <!-- Strap hole dots -->
                <circle cx="50" cy="12" r="2" fill="#111827"/>
                <circle cx="50" cy="22" r="2" fill="#111827"/>
                <circle cx="50" cy="32" r="2" fill="#111827"/>
                <!-- Watch outer case (bezel) -->
                <circle cx="50" cy="80" r="38" fill="url(#caseG)"/>
                <!-- Bezel edge highlight -->
                <circle cx="50" cy="80" r="38" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="2"/>
                <!-- Bezel tick marks -->
                <circle cx="50" cy="44" r="1.5" fill="#9ca3af"/>
                <circle cx="50" cy="116" r="1.5" fill="#9ca3af"/>
                <circle cx="14" cy="80" r="1.5" fill="#9ca3af"/>
                <circle cx="86" cy="80" r="1.5" fill="#9ca3af"/>
                <!-- Inner bezel ring -->
                <circle cx="50" cy="80" r="33" fill="#1f2937"/>
                <!-- Watch face -->
                <circle cx="50" cy="80" r="28" fill="url(#faceG)"/>
                <!-- Face glow/shine -->
                <circle cx="50" cy="80" r="28" fill="url(#watchShineG)"/>
                <!-- Hour markers (12 positions) -->
                <rect x="48.5" y="54" width="3" height="7" rx="1.5" fill="#374151"/>
                <rect x="48.5" y="99" width="3" height="7" rx="1.5" fill="#374151"/>
                <rect x="24" y="78.5" width="7" height="3" rx="1.5" fill="#374151"/>
                <rect x="69" y="78.5" width="7" height="3" rx="1.5" fill="#374151"/>
                <!-- Minor markers -->
                <rect x="61.5" y="57" width="2" height="5" rx="1" fill="#9ca3af" transform="rotate(30,62.5,59.5)"/>
                <rect x="70" y="66" width="2" height="5" rx="1" fill="#9ca3af" transform="rotate(60,71,68.5)"/>
                <rect x="39.5" y="57" width="2" height="5" rx="1" fill="#9ca3af" transform="rotate(-30,40.5,59.5)"/>
                <rect x="28" y="66" width="2" height="5" rx="1" fill="#9ca3af" transform="rotate(-60,29,68.5)"/>
                <!-- Subdial (small seconds) -->
                <circle cx="50" cy="92" r="7" fill="rgba(0,0,0,0.08)"/>
                <circle cx="50" cy="92" r="6" fill="none" stroke="#9ca3af" stroke-width="0.5"/>
                <!-- Hour hand -->
                <line x1="50" y1="80" x2="44" y2="62" stroke="#1e293b" stroke-width="3.5" stroke-linecap="round"/>
                <!-- Minute hand -->
                <line x1="50" y1="80" x2="64" y2="63" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>
                <!-- Seconds hand -->
                <line x1="50" y1="80" x2="38" y2="95" stroke="#dc2626" stroke-width="1.5" stroke-linecap="round"/>
                <!-- Center jewel -->
                <circle cx="50" cy="80" r="4" fill="#374151"/>
                <circle cx="50" cy="80" r="2.5" fill="#dc2626"/>
                <circle cx="50" cy="80" r="1" fill="#fca5a5"/>
                <!-- Glass gloss arc -->
                <path d="M30 62 Q50 55 70 62" stroke="rgba(255,255,255,0.5)" stroke-width="2" fill="none" stroke-linecap="round"/>
                <!-- Crown -->
                <rect x="86" y="75" width="12" height="10" rx="3" fill="#6b7280"/>
                <rect x="87" y="76" width="10" height="8" rx="2" fill="#9ca3af"/>
                <!-- Bottom strap -->
                <rect x="32" y="118" width="36" height="34" rx="5" fill="url(#strapG)"/>
                <line x1="36" y1="125" x2="64" y2="125" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="131" x2="64" y2="131" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="137" x2="64" y2="137" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <line x1="36" y1="143" x2="64" y2="143" stroke="rgba(255,255,255,0.12)" stroke-width="1.5"/>
                <!-- Buckle -->
                <rect x="38" y="150" width="24" height="3" rx="1.5" fill="#4b5563"/>
                <circle cx="50" cy="151.5" r="2" fill="#6b7280"/>
              </svg>
            </div>

          </div>

        </div>
      </div>
      <!-- Wave divider -->
      <div style="margin-top:-1px;line-height:0;">
        <svg viewBox="0 0 1440 50" preserveAspectRatio="none" style="display:block;width:100%;height:32px;fill:#f9fafb;">
          <path d="M0,50 C240,0 480,40 720,20 C960,0 1200,45 1440,15 L1440,50 Z"/>
        </svg>
      </div>
    </section>

    <!-- Trust Bar -->
    <div class="bg-white border-b border-gray-100 py-3 shadow-sm">
      <div class="max-w-7xl mx-auto px-4">
        <div class="flex flex-wrap justify-center gap-x-6 gap-y-1.5 text-xs text-gray-500 font-medium">
          <span class="flex items-center gap-1">🆓 Free to Post</span>
          <span class="flex items-center gap-1">🔎 Manually Reviewed Ads</span>
          <span class="flex items-center gap-1">🤖 AI Fraud Detection</span>
          <span class="flex items-center gap-1">💬 In-App Secure Chat</span>
          <span class="flex items-center gap-1">⏰ Listing Expiry Dates</span>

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
            ['03', '🤝', 'Deal Safely', 'Meet at a safe location and rate your experience afterward.'],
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
            ['🔎', 'Manually Reviewed Ads', 'Every listing is checked by our team before it goes live.'],
            ['⭐', 'Review & Rating System', 'See ratings and transaction history before you buy.'],
            ['⏰', 'Listing Expiry Dates', 'Every ad shows exactly when it expires — no guessing.'],
            ['🤖', 'Fraud Detection AI', 'Our AI monitors listings 24/7 and flags suspicious behavior.'],
          ].map(([icon, title, desc]) => `
            <div class="bg-white/5 rounded-xl p-4 border border-white/10">
              <div class="text-2xl mb-2">${icon}</div>
              <h4 class="font-semibold text-sm mb-1">${title}</h4>
              <p class="text-xs text-gray-400">${desc}</p>
            </div>`).join('')}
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
            ['🛡️', 'Safe & Fraud-Free', 'AI fraud detection, manually reviewed listings, and secure in-app chat — built to keep scams out.'],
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
app.get('/listings', async (c) => {
  const { DB } = c.env
  const query = {
    category: c.req.query('category') || '',
    city: c.req.query('city') || '',
    condition: c.req.query('condition') || '',
    minPrice: c.req.query('minPrice') || '',
    maxPrice: c.req.query('maxPrice') || '',
    search: c.req.query('search') || '',
    sort: c.req.query('sort') || 'newest',
    page: parseInt(c.req.query('page') || '1') || 1,
  }

  let result: { items: any[], total: number, page: number, pages: number }
  try {
    result = await queryListings(DB, query)
  } catch (e) {
    console.error('SSR /listings query error:', e)
    result = { items: [], total: 0, page: 1, pages: 0 }
  }

  const gridHtml = result.items.length
    ? result.items.map(renderListingCardHtml).join('')
    : `<div class="col-span-full text-center py-16"><div class="text-5xl mb-3">\u{1F50D}</div><p class="text-gray-500 font-medium">No listings found</p><p class="text-sm text-gray-400 mt-1">Try adjusting your filters</p><a href="/listings" class="inline-block mt-4 text-green-600 font-semibold text-sm hover:underline">Clear Filters</a></div>`
  const paginationHtml = renderPaginationHtml(result.page, result.pages)
  const resultsCountText = `${result.total} listing${result.total !== 1 ? 's' : ''} found`
  const pageTitle = query.category ? `${query.category} for Sale` : 'Browse Ads'
  const pageDescription = query.category
    ? escHtml(`Browse ${query.category} listings for sale in Pakistan on BazaarPK.${query.city ? ' Filtered by ' + query.city + '.' : ''}`)
    : undefined

  return c.html(baseHtml(pageTitle, `
    ${navHtml('listings')}
    <div class="max-w-7xl mx-auto px-4 py-8">
      <div class="flex flex-col lg:flex-row gap-6">
        <aside class="lg:w-64 flex-shrink-0">
          <div class="bg-white rounded-xl border border-gray-100 p-5 sticky top-20">
            <h3 class="font-bold text-gray-900 mb-4">Filters</h3>
            <div class="space-y-4">
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">Category</label>
                <select id="filterCategory" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 focus:border-transparent outline-none">
                  <option value="all" ${!query.category ? 'selected' : ''}>All Categories</option>
                  ${CATEGORIES.map(cat => `<option value="${cat}" ${query.category === cat ? 'selected' : ''}>${CAT_ICONS[cat] || ''} ${cat}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">City</label>
                <select id="filterCity" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="all" ${!query.city ? 'selected' : ''}>All Cities</option>
                  ${CITIES.map(city => `<option value="${city}" ${query.city === city ? 'selected' : ''}>${city}</option>`).join('')}
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">Condition</label>
                <select id="filterCondition" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="all" ${!query.condition ? 'selected' : ''}>Any Condition</option>
                  <option value="new" ${query.condition === 'new' ? 'selected' : ''}>New</option>
                  <option value="used" ${query.condition === 'used' ? 'selected' : ''}>Used</option>
                  <option value="refurbished" ${query.condition === 'refurbished' ? 'selected' : ''}>Refurbished</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-semibold text-gray-600 mb-1.5">Price Range (Rs)</label>
                <div class="flex gap-2">
                  <input id="filterMinPrice" type="number" placeholder="Min" value="${escHtml(query.minPrice)}" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <input id="filterMaxPrice" type="number" placeholder="Max" value="${escHtml(query.maxPrice)}" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                </div>
              </div>
              <button onclick="applyFilters()" class="w-full bg-green-600 text-white font-semibold py-2.5 rounded-lg hover:bg-green-700 transition-colors text-sm">Apply Filters</button>
              <button onclick="clearFilters()" class="w-full border border-gray-200 text-gray-600 font-medium py-2 rounded-lg hover:bg-gray-50 transition-colors text-sm">Clear All</button>
            </div>
          </div>
        </aside>

        <main class="flex-1">
          <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-5">
            <div>
              <h1 class="text-xl font-bold text-gray-900">${query.category ? escHtml(query.category) : 'Browse Ads'}</h1>
              <p id="resultsCount" class="text-sm text-gray-500 mt-0.5">${resultsCountText}</p>
            </div>
            <div class="flex items-center gap-3">
              <div class="relative">
                <input id="searchInput" type="text" placeholder="Search listings..." value="${escHtml(query.search)}" class="border border-gray-200 rounded-lg pl-9 pr-3 py-2 text-sm w-52 focus:ring-2 focus:ring-green-500 outline-none">
                <svg class="w-4 h-4 text-gray-400 absolute left-2.5 top-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>
              </div>
              <select id="sortSelect" class="border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="newest" ${query.sort === 'newest' ? 'selected' : ''}>Newest First</option>
                <option value="oldest" ${query.sort === 'oldest' ? 'selected' : ''}>Oldest First</option>
                <option value="price_low" ${query.sort === 'price_low' ? 'selected' : ''}>Price: Low to High</option>
                <option value="price_high" ${query.sort === 'price_high' ? 'selected' : ''}>Price: High to Low</option>
                <option value="popular" ${query.sort === 'popular' ? 'selected' : ''}>Most Popular</option>
              </select>
            </div>
          </div>

          <div id="listingsGrid" class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
            ${gridHtml}
          </div>

          <div id="pagination" class="flex justify-center gap-2 mt-8">${paginationHtml}</div>
        </main>
      </div>
    </div>
    ${footerHtml}

    <script>
    const catIcons = ${JSON.stringify(CAT_ICONS)};
    let currentPage = ${result.page};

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

    async function loadListings(pushUrl) {
      const grid = document.getElementById('listingsGrid');
      const f = getFilters();
      grid.innerHTML = '<div class="col-span-full flex items-center justify-center py-16"><div class="flex flex-col items-center gap-3"><div class="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div><p class="text-sm text-gray-500">Loading listings...</p></div></div>';

      const qs = new URLSearchParams();
      Object.entries(f).forEach(([k,v]) => v && v !== 'all' && qs.set(k, String(v)));

      try {
        const res = await fetch('/api/listings?' + qs.toString());
        if (!res.ok) throw new Error('API error: ' + res.status);
        const data = await res.json();

        document.getElementById('resultsCount').textContent = data.total + ' listing' + (data.total !== 1 ? 's' : '') + ' found';
        if (pushUrl) {
          const newQs = new URLSearchParams(qs); newQs.delete('page');
          const q = newQs.toString();
          history.replaceState(null, '', '/listings' + (q ? '?' + q : ''));
        }

        if (!data.items || data.items.length === 0) {
          grid.innerHTML = '<div class="col-span-full text-center py-16"><div class="text-5xl mb-3">\u{1F50D}</div><p class="text-gray-500 font-medium">No listings found</p><p class="text-sm text-gray-400 mt-1">Try adjusting your filters</p><a href="/listings" class="inline-block mt-4 text-green-600 font-semibold text-sm hover:underline">Clear Filters</a></div>';
          document.getElementById('pagination').innerHTML = '';
          return;
        }

        grid.innerHTML = data.items.map(l => \`
          <a href="/listings/\${l.id}" class="bg-white rounded-xl border border-gray-100 overflow-hidden hover:shadow-lg transition-all hover:-translate-y-0.5 group block">
            <div class="h-40 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center relative overflow-hidden">
              \${l.photos && l.photos[0] ? \`<img src="\${l.photos[0]}" class="w-full h-full object-cover" alt="\${l.title}" loading="lazy">\` : \`<span class="text-4xl">\${catIcons[l.category] || '\u{1F4E6}'}</span>\`}
              \${l.featured ? '<span class="absolute top-2 left-2 bg-yellow-400 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full">Featured</span>' : ''}
            </div>
            <div class="p-3">
              <p class="text-xs text-green-600 font-semibold uppercase tracking-wide mb-1">\${l.category}</p>
              <h3 class="font-semibold text-gray-900 text-sm line-clamp-2 mb-2 group-hover:text-green-600">\${l.title}</h3>
              <p class="text-base font-bold text-green-700">\${formatPrice(l.price)}</p>
              <div class="flex items-center justify-between mt-2 text-xs text-gray-400">
                <span>\u{1F4CD} \${l.city}</span>
                <span>\u{1F441} \${l.views}</span>
              </div>
            </div>
          </a>\`).join('');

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
        grid.innerHTML = '<div class="col-span-full text-center py-16"><div class="text-5xl mb-3">\u26A0\uFE0F</div><p class="text-gray-500 font-medium">Failed to load listings</p><button onclick="loadListings()" class="mt-4 text-green-600 font-semibold text-sm hover:underline">Retry</button></div>';
      }
    }

    function goToPage(p) { currentPage = p; loadListings(true); window.scrollTo(0,0); }
    function applyFilters() { currentPage = 1; loadListings(true); }
    function clearFilters() {
      document.getElementById('filterCategory').value = 'all';
      document.getElementById('filterCity').value = 'all';
      document.getElementById('filterCondition').value = 'all';
      document.getElementById('filterMinPrice').value = '';
      document.getElementById('filterMaxPrice').value = '';
      document.getElementById('searchInput').value = '';
      document.getElementById('sortSelect').value = 'newest';
      currentPage = 1;
      loadListings(true);
    }

    // Initial results are server-rendered, so this JS only runs once the visitor
    // actually interacts with filters/search/sort.
    document.getElementById('searchInput').addEventListener('keyup', e => { if (e.key === 'Enter') applyFilters(); });
    document.getElementById('sortSelect').addEventListener('change', () => applyFilters());
    </script>
  `, '', pageDescription))
})

app.get('/listings/:id', async (c) => {
  const { DB } = c.env
  const id = parseInt(c.req.param('id'))

  const notFoundBody = `
    <div class="text-center py-20"><p class="text-5xl mb-3">\u{1F615}</p><p class="text-gray-500 text-lg font-medium">Listing not found</p><a href="/listings" class="mt-4 inline-block text-green-600 hover:underline">Back to listings</a></div>`

  if (isNaN(id)) {
    return c.html(baseHtml('Listing Not Found', `
      ${navHtml('listings')}
      <div class="max-w-5xl mx-auto px-4 py-8">${notFoundBody}</div>
      ${footerHtml}
    `), 404)
  }

  let listing: any = null
  try {
    listing = await queryListingById(DB, id, null)
  } catch (e) {
    console.error('SSR /listings/:id query error:', e)
  }

  // Publicly visible (active + approved): full server-rendered detail page.
  if (listing) {
    return c.html(baseHtml(escHtml(listing.title || 'Listing'), `
      ${navHtml('listings')}
      <div class="max-w-5xl mx-auto px-4 py-8" id="listingContainer">
        ${renderListingDetailHtml(listing)}
      </div>
      ${footerHtml}
      <script>
      window.GALLERY_PHOTOS = ${JSON.stringify(listing.photos || [])};
      ${listingDetailScript(id)}
      </script>
    `, buildListingJsonLd(listing), buildListingMetaDescription(listing)))
  }

  // Not publicly visible — 404 for guests and bots, but the owner's own browser
  // can reveal their pending/rejected ad via an authenticated check.
  return c.html(baseHtml('Listing Not Found', `
    ${navHtml('listings')}
    <div class="max-w-5xl mx-auto px-4 py-8" id="listingContainer">${notFoundBody}</div>
    ${footerHtml}
    <script>
    const catIcons = ${JSON.stringify(CAT_ICONS)};
    window.GALLERY_PHOTOS = [];
    function formatPrice(p) {
      if (p >= 10000000) return 'Rs ' + (p/10000000).toFixed(1) + ' Cr';
      if (p >= 100000) return 'Rs ' + (p/100000).toFixed(1) + ' Lac';
      return 'Rs ' + p.toLocaleString('en-PK');
    }
    ${listingDetailScript(id)}
    (async function() {
      const container = document.getElementById('listingContainer');
      const _token = localStorage.getItem('bazaarpk_token');
      const _user = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
      if (!_token || !_user) return;

      try {
        const res = await fetch('/api/listings/${id}?noview=1', { headers: { 'Authorization': 'Bearer ' + _token } });
        if (!res.ok) return;
        const l = await res.json();
        if (!l || l.seller_id !== _user.id) return;

        document.title = l.title + ' \u2013 BazaarPK';
        window.GALLERY_PHOTOS = l.photos || [];
        let statusBanner = '';
        if (l.photo_status === 'pending_review') {
          statusBanner = '<div class="bg-amber-50 border border-amber-300 rounded-xl px-5 py-4 mb-5 flex items-start gap-3"><span class="text-2xl">\u23F3</span><div><p class="font-bold text-amber-800">Your ad is under review</p><p class="text-sm text-amber-700 mt-0.5">Our team will review your listing within 24 hours. Once approved, it will appear publicly in Browse.</p></div></div>';
        } else if (l.photo_status === 'rejected') {
          statusBanner = '<div class="bg-red-50 border border-red-300 rounded-xl px-5 py-4 mb-5 flex items-start gap-3"><span class="text-2xl">\u274C</span><div><p class="font-bold text-red-800">Ad rejected</p><p class="text-sm text-red-700 mt-0.5">' + (l.rejection_reason || 'Please review our guidelines and repost.') + '</p></div></div>';
        }

        const ph = l.photos || [];
        const gallery = !ph.length
          ? \`<div class="h-80 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center"><span class="text-8xl">\${catIcons[l.category]||'\u{1F4E6}'}</span></div>\`
          : \`<div class="relative h-80 bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
              <img id="mainPhoto" src="\${ph[0]}" class="w-full h-full object-contain" alt="\${l.title}">
              \${ph.length > 1 ? \`<button onclick="prevPhoto()" aria-label="Previous photo" class="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center text-2xl leading-none pb-1">\u2039</button>
              <button onclick="nextPhoto()" aria-label="Next photo" class="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 bg-black/50 hover:bg-black/70 text-white rounded-full flex items-center justify-center text-2xl leading-none pb-1">\u203A</button>
              <div id="photoCounter" class="absolute bottom-3 right-3 bg-black/60 text-white text-xs font-medium px-2.5 py-1 rounded-full">1 / \${ph.length}</div>\` : ''}
            </div>
            \${ph.length > 1 ? \`<div class="flex gap-2 p-3 overflow-x-auto bg-white">\${ph.map((p, i) => \`<img src="\${p}" data-thumb="\${i}" onclick="showPhoto(\${i})" alt="thumbnail \${i+1}" class="w-16 h-16 flex-shrink-0 object-cover rounded-lg cursor-pointer border-2 transition-colors \${i === 0 ? 'border-green-500' : 'border-transparent hover:border-gray-300'}">\`).join('')}</div>\` : ''}\`;

        const since = l.member_since ? new Date(l.member_since).toLocaleDateString('en-PK', {month:'long',year:'numeric'}) : 'Recently';
        const expiryDate = l.expires_at ? new Date(l.expires_at).toLocaleDateString('en-PK', {day:'numeric',month:'short',year:'numeric'}) : 'N/A';
        container.innerHTML = \`
          \${statusBanner}
          <div class="mb-4"><a href="/listings" class="text-sm text-green-600 hover:underline">\u2190 Back to listings</a> <span class="text-gray-300 mx-2">|</span> <span class="text-sm text-gray-500">\${l.category}</span></div>
          <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div class="lg:col-span-2">
              <div class="bg-white rounded-xl border border-gray-100 overflow-hidden mb-4">\${gallery}</div>
              <div class="bg-white rounded-xl border border-gray-100 p-6">
                <div class="flex items-start justify-between gap-4 mb-4">
                  <div>
                    <span class="text-xs text-green-600 font-semibold uppercase tracking-wide">\${l.category}\${l.sub_category?' \u203A '+l.sub_category:''}</span>
                    <h1 class="text-2xl font-bold text-gray-900 mt-1">\${l.title}</h1>
                  </div>
                  \${l.featured ? '<span class="flex-shrink-0 bg-yellow-100 text-yellow-700 text-xs font-bold px-3 py-1 rounded-full">\u2B50 Featured</span>' : ''}
                </div>
                <div class="flex items-center gap-4 mb-5">
                  <span class="text-3xl font-extrabold text-green-700">\${formatPrice(l.price)}</span>
                  \${l.price_negotiable ? '<span class="text-sm bg-green-50 text-green-700 border border-green-200 px-2.5 py-1 rounded-lg font-medium">Negotiable</span>' : ''}
                </div>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5 text-sm">
                  \${l.category !== 'Animals' && l.category !== 'Jobs' && l.category !== 'Services' ? \`<div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Condition</div><div class="font-semibold capitalize">\${l.condition||'\u2014'}</div></div>\` : ''}
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Location</div><div class="font-semibold">\${l.city}\${l.area?', '+l.area:''}</div></div>
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Views</div><div class="font-semibold">\u{1F441} \${l.views}</div></div>
                  <div class="bg-gray-50 rounded-lg p-3"><div class="text-xs text-gray-500 mb-1">Expires</div><div class="font-semibold text-xs">\${expiryDate}</div></div>
                </div>
                <h3 class="font-bold text-gray-900 mb-2">Description</h3>
                <p class="text-gray-600 leading-relaxed whitespace-pre-wrap text-sm">\${l.description || 'No description provided.'}</p>
              </div>
            </div>
            <div class="space-y-4">
              <div class="bg-white rounded-xl border border-gray-100 p-5">
                <h3 class="font-bold text-gray-900 mb-3">Seller Information</h3>
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-xl font-bold text-green-700">\${l.seller_name?.charAt(0)||'?'}</div>
                  <div>
                    <div class="font-semibold text-gray-900">\${l.seller_name}</div>
                    <div class="text-xs text-gray-500">Member since \${since}</div>
                    \${l.seller_verified ? '<span class="inline-flex items-center gap-1 text-xs text-green-600 font-medium mt-0.5">\u2705 Verified Seller</span>' : '<span class="text-xs text-gray-400">\u23F3 Not Verified</span>'}
                  </div>
                </div>
                <div id="contactSection">
                  <button onclick="showContact()" class="w-full bg-green-600 text-white font-semibold py-3 rounded-xl hover:bg-green-700 transition-colors mb-2">\u{1F4DE} Show Contact</button>
                  <button onclick="sendMessage()" class="w-full border-2 border-green-600 text-green-700 font-semibold py-3 rounded-xl hover:bg-green-50 transition-colors">\u{1F4AC} Send Message</button>
                </div>
              </div>
              <div class="bg-amber-50 border border-amber-200 rounded-xl p-4">
                <h4 class="font-bold text-amber-800 text-sm mb-2">\u26A0\uFE0F Safety Tips</h4>
                <ul class="text-xs text-amber-700 space-y-1">
                  <li>\u2022 Meet in a public place</li>
                  <li>\u2022 Don't pay in advance</li>
                  <li>\u2022 Inspect item before paying</li>
                  <li>\u2022 Report suspicious sellers immediately</li>
                </ul>
              </div>
            </div>
          </div>\`;
      } catch (e) { }
    })();
    </script>
  `), 404)
})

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
              <div class="flex justify-between items-center mb-1.5">
                <label class="text-sm font-semibold text-gray-700">Password</label>
                <a href="/forgot-password" class="text-xs text-green-600 hover:underline">Forgot password?</a>
              </div>
              <div class="relative">
                <input type="password" id="password" required class="w-full border border-gray-200 rounded-xl px-4 py-3 pr-11 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="••••••••">
                <button type="button" onclick="var i=document.getElementById('password');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'👁':'🙈'" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">👁</button>
              </div>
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
        const emailVal = document.getElementById('email').value;
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email: emailVal, password: document.getElementById('password').value })
        });
        const data = await res.json();
        if (res.status === 403 && data.requiresVerification) {
          // Redirect to email verification page
          window.location.href = '/verify-email?email=' + encodeURIComponent(data.email || emailVal);
          return;
        }
        if (!res.ok) throw new Error(data.error || 'Login failed');
        localStorage.setItem('bazaarpk_token', data.token);
        localStorage.setItem('bazaarpk_user', JSON.stringify(data.user));
        document.cookie = 'user_token=' + data.token + '; path=/; max-age=604800; SameSite=Strict';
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
// ─── FORGOT PASSWORD ──────────────────────────────────────────────────────────
app.get('/forgot-password', (c) => {
  return c.html(baseHtml('Forgot Password', `
    ${navHtml()}
    <div class="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div class="w-full max-w-md">
        <div class="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div class="text-center mb-6">
            <div class="text-5xl mb-3">🔑</div>
            <h1 class="text-2xl font-extrabold text-gray-900">Forgot Password?</h1>
            <p class="text-gray-500 text-sm mt-1">Enter your email and we'll send a reset code</p>
          </div>
          <div id="stepRequest">
            <div class="space-y-4">
              <input type="email" id="fpEmail" placeholder="Your registered email" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
              <div id="fpMsg1" class="text-sm hidden"></div>
              <button onclick="sendResetCode()" class="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors">Send Reset Code</button>
            </div>
          </div>
          <div id="stepReset" class="hidden">
            <div class="space-y-4">
              <p class="text-sm text-gray-500 text-center">Enter the 6-digit code sent to your email</p>
              <input type="text" id="fpCode" placeholder="6-digit code" maxlength="6" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm text-center text-lg tracking-widest focus:ring-2 focus:ring-green-500 outline-none">
              <div class="relative">
                <input type="password" id="fpNewPw" placeholder="New password (min 8 chars)" class="w-full border border-gray-200 rounded-xl px-4 py-3 pr-11 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <button type="button" onclick="var i=document.getElementById('fpNewPw');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'👁':'🙈'" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">👁</button>
              </div>
              <div class="relative">
                <input type="password" id="fpConfirmPw" placeholder="Confirm new password" class="w-full border border-gray-200 rounded-xl px-4 py-3 pr-11 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <button type="button" onclick="var i=document.getElementById('fpConfirmPw');i.type=i.type==='password'?'text':'password';this.textContent=i.type==='password'?'👁':'🙈'" class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">👁</button>
              </div>
              <div id="fpMsg2" class="text-sm hidden"></div>
              <button onclick="resetPassword()" class="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors">Reset Password</button>
              <button onclick="sendResetCode()" class="w-full text-sm text-gray-500 hover:text-green-600">Resend code</button>
            </div>
          </div>
          <p class="text-center text-sm text-gray-500 mt-5">Remember it? <a href="/login" class="text-green-600 font-semibold hover:underline">Sign In</a></p>
        </div>
      </div>
    </div>
    ${footerHtml}
    <script>
    let _fpEmail = '';
    async function sendResetCode() {
      const email = document.getElementById('fpEmail') ? document.getElementById('fpEmail').value.trim() : _fpEmail;
      const msg = document.getElementById('fpMsg1');
      if (!email) { if(msg){msg.textContent='Please enter your email';msg.className='text-sm text-red-500';msg.classList.remove('hidden');} return; }
      _fpEmail = email;
      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email })
        });
        const d = await res.json();
        if (res.ok) {
          document.getElementById('stepRequest').classList.add('hidden');
          document.getElementById('stepReset').classList.remove('hidden');
        } else {
          if(msg){msg.textContent = '❌ ' + (d.error || 'Failed'); msg.className='text-sm text-red-500'; msg.classList.remove('hidden');}
        }
      } catch(e) { if(msg){msg.textContent='❌ Network error';msg.className='text-sm text-red-500';msg.classList.remove('hidden');} }
    }
    async function resetPassword() {
      const code = document.getElementById('fpCode').value.trim();
      const newPw = document.getElementById('fpNewPw').value;
      const confirm = document.getElementById('fpConfirmPw').value;
      const msg = document.getElementById('fpMsg2');
      if (!code || !newPw || !confirm) { msg.textContent='All fields required'; msg.className='text-sm text-red-500'; msg.classList.remove('hidden'); return; }
      if (newPw !== confirm) { msg.textContent='Passwords do not match'; msg.className='text-sm text-red-500'; msg.classList.remove('hidden'); return; }
      if (newPw.length < 8) { msg.textContent='Password must be at least 8 characters'; msg.className='text-sm text-red-500'; msg.classList.remove('hidden'); return; }
      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST', headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email: _fpEmail, code, new_password: newPw })
        });
        const d = await res.json();
        if (res.ok) {
          msg.textContent='✅ Password reset! Redirecting to login...';
          msg.className='text-sm text-green-600'; msg.classList.remove('hidden');
          setTimeout(() => window.location.href = '/login', 2000);
        } else {
          msg.textContent = '❌ ' + (d.error || 'Failed'); msg.className='text-sm text-red-500'; msg.classList.remove('hidden');
        }
      } catch(e) { msg.textContent='❌ Network error'; msg.className='text-sm text-red-500'; msg.classList.remove('hidden'); }
    }
    </script>
  `))
})

// POST /api/auth/forgot-password — send OTP reset code
app.post('/api/auth/forgot-password', async (c) => {
  try {
    const { DB } = c.env
    const { email } = await c.req.json()
    if (!email) return c.json({ error: 'Email required' }, 400)
    const user = await DB.prepare(`SELECT id, email FROM users WHERE email=? AND is_active=1`).bind(email.toLowerCase().trim()).first<any>()
    // Always return success to prevent email enumeration
    if (user) {
      const code = Math.floor(100000 + Math.random() * 900000).toString()
      const expiry = new Date(Date.now() + 10 * 60 * 1000).toISOString()
      await DB.prepare(`UPDATE otp_codes SET used=1 WHERE email=? AND purpose='pw_reset'`).bind(user.email).run()
      await DB.prepare(`INSERT INTO otp_codes (email, code, purpose, expires_at) VALUES (?, ?, 'pw_reset', ?)`).bind(user.email, code, expiry).run()
      await sendOtpEmail(user.email, code, 'pw_reset', c.env)
    }
    return c.json({ success: true, message: 'If this email is registered, a reset code has been sent.' })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/auth/reset-password — verify OTP and set new password
app.post('/api/auth/reset-password', async (c) => {
  try {
    const { DB } = c.env
    const { email, code, new_password } = await c.req.json()
    if (!email || !code || !new_password) return c.json({ error: 'All fields required' }, 400)
    if (new_password.length < 8) return c.json({ error: 'Password must be at least 8 characters' }, 400)
    const otp = await DB.prepare(`
      SELECT id FROM otp_codes WHERE email=? AND code=? AND purpose='pw_reset' AND used=0 AND expires_at > datetime('now')
    `).bind(email.toLowerCase().trim(), code).first<any>()
    if (!otp) return c.json({ error: 'Invalid or expired code. Please request a new one.' }, 400)
    const newHash = await hashPassword(new_password)
    await DB.prepare(`UPDATE users SET password_hash=?, updated_at=CURRENT_TIMESTAMP WHERE email=?`).bind(newHash, email.toLowerCase().trim()).run()
    await DB.prepare(`UPDATE otp_codes SET used=1 WHERE email=? AND purpose='pw_reset'`).bind(email.toLowerCase().trim()).run()
    await DB.prepare(`DELETE FROM sessions WHERE user_id=(SELECT id FROM users WHERE email=?)`).bind(email.toLowerCase().trim()).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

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
          <p class="text-gray-500 text-sm mt-1">Join BazaarPK today</p>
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
              <label for="terms" class="text-xs text-gray-600">I agree to BazaarPK's <a href="/terms" class="text-green-600 hover:underline">Terms of Service</a> and <a href="/privacy" class="text-green-600 hover:underline">Privacy Policy</a></label>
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
        // Redirect to email verification page
        window.location.href = '/verify-email?email=' + encodeURIComponent(data.email) + '&new=1';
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

// ─── EMAIL VERIFICATION PAGE ──────────────────────────────────────────────────
app.get('/verify-email', (c) => {
  return c.html(baseHtml('Verify Your Email', `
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
          <div class="text-5xl mb-3">📧</div>
          <h1 class="text-2xl font-bold text-gray-900">Verify Your Email</h1>
          <p class="text-gray-500 text-sm mt-1" id="subTitle">Enter the 6-digit code sent to your email</p>
        </div>
        <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
          <div id="successMsg" class="hidden bg-green-50 border border-green-200 text-green-800 text-sm rounded-lg px-4 py-3 mb-5 text-center"></div>
          <div id="errorMsg" class="hidden bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3 mb-5"></div>
          <div id="infoMsg" class="bg-blue-50 border border-blue-200 text-blue-800 text-sm rounded-lg px-4 py-3 mb-5 text-center hidden"></div>

          <div class="text-center mb-5">
            <p class="text-sm text-gray-600">Code sent to:</p>
            <p class="font-semibold text-gray-900 text-sm" id="emailDisplay"></p>
          </div>

          <div class="mb-5">
            <label class="block text-sm font-semibold text-gray-700 mb-2 text-center">Verification Code</label>
            <input type="text" id="otpInput" maxlength="6" inputmode="numeric" pattern="[0-9]*"
              class="w-full border-2 border-gray-200 rounded-xl px-4 py-4 text-3xl font-mono tracking-widest text-center focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
              placeholder="000000" autocomplete="one-time-code">
            <p class="text-xs text-gray-400 mt-2 text-center">The code expires in 10 minutes</p>
          </div>

          <button id="verifyBtn" onclick="doVerify()"
            class="w-full bg-green-600 text-white font-bold py-3 rounded-xl hover:bg-green-700 transition-colors mb-4">
            Verify Email & Continue
          </button>

          <div class="text-center">
            <p class="text-sm text-gray-500 mb-2">Didn't receive the code?</p>
            <button id="resendBtn" onclick="doResend()"
              class="text-green-600 font-semibold text-sm hover:underline disabled:opacity-50 disabled:no-underline" id="resendBtn">
              Resend Code
            </button>
            <span id="resendTimer" class="text-gray-400 text-sm hidden ml-2"></span>
          </div>
        </div>
        <p class="text-center text-xs text-gray-400 mt-4">
          Wrong email? <a href="/register" class="text-green-600 hover:underline">Register again</a>
          &nbsp;·&nbsp; Already verified? <a href="/login" class="text-green-600 hover:underline">Sign in</a>
          <br><span class="mt-1 inline-block">Not receiving emails? Contact us at <a href="mailto:support@bazaarpk.com" class="text-green-600 hover:underline">support@bazaarpk.com</a></span>
        </p>
      </div>
    </div>
    ${footerHtml}
    <script>
    const params = new URLSearchParams(window.location.search);
    const emailParam = params.get('email') || '';
    const isNew = params.get('new') === '1';
    document.getElementById('emailDisplay').textContent = emailParam;
    if (isNew) {
      document.getElementById('infoMsg').textContent = '✅ Account created! Please enter the verification code sent to ' + emailParam;
      document.getElementById('infoMsg').classList.remove('hidden');
    }

    // Auto-focus OTP input and restrict to digits
    const otpInput = document.getElementById('otpInput');
    otpInput.focus();
    otpInput.addEventListener('input', function() {
      this.value = this.value.replace(/[^0-9]/g, '').slice(0, 6);
      if (this.value.length === 6) doVerify();
    });

    async function doVerify() {
      const code = otpInput.value.trim();
      if (code.length !== 6) {
        showErr('Please enter the complete 6-digit code.');
        return;
      }
      const btn = document.getElementById('verifyBtn');
      btn.disabled = true; btn.textContent = 'Verifying...';
      hideMessages();
      try {
        const res = await fetch('/api/auth/verify-otp', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email: emailParam, code })
        });
        const data = await res.json();
        if (!res.ok) {
          showErr(data.error || 'Verification failed');
          btn.disabled = false; btn.textContent = 'Verify Email & Continue';
          return;
        }
        // Save session
        localStorage.setItem('bazaarpk_token', data.token);
        localStorage.setItem('bazaarpk_user', JSON.stringify(data.user));
        document.getElementById('successMsg').textContent = '🎉 ' + (data.message || 'Email verified! Redirecting…');
        document.getElementById('successMsg').classList.remove('hidden');
        btn.textContent = '✓ Verified!';
        setTimeout(() => { window.location.href = '/dashboard'; }, 1500);
      } catch(e) {
        showErr('Network error. Please try again.');
        btn.disabled = false; btn.textContent = 'Verify Email & Continue';
      }
    }

    let resendCooldown = 0;
    async function doResend() {
      if (resendCooldown > 0) return;
      const btn = document.getElementById('resendBtn');
      btn.disabled = true;
      hideMessages();
      try {
        const res = await fetch('/api/auth/send-otp', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email: emailParam })
        });
        const data = await res.json();
        if (!res.ok) {
          showErr(data.error || 'Failed to resend code');
        } else {
          document.getElementById('infoMsg').textContent = '📬 ' + (data.message || 'New code sent!');
          document.getElementById('infoMsg').classList.remove('hidden');
          otpInput.value = '';
          otpInput.focus();
          startResendTimer(60);
        }
      } catch(e) {
        showErr('Network error. Please try again.');
      } finally {
        btn.disabled = false;
      }
    }

    function startResendTimer(seconds) {
      resendCooldown = seconds;
      const btn = document.getElementById('resendBtn');
      const timer = document.getElementById('resendTimer');
      btn.classList.add('opacity-50');
      timer.classList.remove('hidden');
      const iv = setInterval(() => {
        resendCooldown--;
        timer.textContent = '(' + resendCooldown + 's)';
        if (resendCooldown <= 0) {
          clearInterval(iv);
          btn.classList.remove('opacity-50');
          timer.classList.add('hidden');
        }
      }, 1000);
    }

    function showErr(msg) { const d = document.getElementById('errorMsg'); d.textContent = msg; d.classList.remove('hidden'); }
    function hideMessages() {
      document.getElementById('errorMsg').classList.add('hidden');
      document.getElementById('successMsg').classList.add('hidden');
    }
    </script>
  `), {
    headers: { 'Cache-Control': 'no-store, no-cache' }
  })
})

// ─── POST AD PAGE ─────────────────────────────────────────────────────────────
// Redirect /post → /post-ad for convenience
app.get('/post', (c) => c.redirect('/post-ad', 301))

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
        <div id="successMsg" class="hidden bg-green-50 border border-green-200 rounded-xl p-6 mb-5 text-center">
          <p class="text-3xl mb-2">🎉</p>
          <p class="text-green-800 font-bold text-lg">Ad Submitted Successfully!</p>
          <p class="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2 mt-3 mb-2">
            ⏳ <strong>Under review</strong> — Our team will review and approve your ad within 24 hours. Once approved, it will appear publicly in Browse.
          </p>
          <p class="text-xs text-gray-500 mb-4">Redirecting to your dashboard in 3 seconds…</p>
          <div class="flex gap-3 justify-center flex-wrap">
            <a href="/dashboard" class="bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-green-700 text-sm">Go to My Dashboard Now</a>
            <button onclick="resetForm()" class="border border-gray-200 text-gray-700 font-medium px-5 py-2.5 rounded-xl hover:bg-gray-50 text-sm">Post Another Ad</button>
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
              <select id="category" required class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" onchange="onCategoryChange()">
                <option value="">Select category</option>
                ${CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}
              </select>
            </div>
            <div id="subCategoryBox" class="hidden">
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Sub-Category *</label>
              <select id="sub_category" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="">Select sub-category</option>
              </select>
            </div>
            <!-- Condition (shown for most categories, hidden for Animals/Jobs/Services) -->
            <div id="conditionBox">
              <label class="block text-sm font-semibold text-gray-700 mb-1.5">Condition *</label>
              <select id="condition" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="used">Used</option>
                <option value="new">New</option>
                <option value="refurbished">Refurbished</option>
              </select>
            </div>
          </div>

          <!-- ── Animals Extra Fields ── -->
          <div id="animalFields" class="hidden space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Gender</label>
                <select id="animal_gender" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Pair">Pair (Male + Female)</option>
                  <option value="Unknown">Unknown</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Age</label>
                <div class="flex gap-2">
                  <input type="number" id="animal_age" min="0" max="99" class="w-24 border border-gray-200 rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. 2">
                  <select id="animal_age_unit" class="flex-1 border border-gray-200 rounded-xl px-3 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                    <option value="months">Months</option>
                    <option value="years" selected>Years</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          <!-- ── Property Extra Fields ── -->
          <div id="propertyFields" class="hidden space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Area Size *</label>
                <input type="number" id="property_area_size" min="1" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. 10">
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Area Unit</label>
                <select id="property_area_unit" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="Marla">Marla</option>
                  <option value="Kanal">Kanal</option>
                  <option value="Square Feet">Square Feet</option>
                  <option value="Square Yards">Square Yards</option>
                  <option value="Acres">Acres</option>
                </select>
              </div>
            </div>
          </div>

          <!-- ── Mobile & Computers Extra Fields ── -->
          <div id="mobileComputerFields" class="hidden space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">RAM</label>
                <select id="device_ram" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="">Select RAM</option>
                  <option value="1GB">1 GB</option>
                  <option value="2GB">2 GB</option>
                  <option value="3GB">3 GB</option>
                  <option value="4GB">4 GB</option>
                  <option value="6GB">6 GB</option>
                  <option value="8GB">8 GB</option>
                  <option value="12GB">12 GB</option>
                  <option value="16GB">16 GB</option>
                  <option value="32GB">32 GB</option>
                  <option value="64GB">64 GB</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Storage (ROM)</label>
                <select id="device_rom" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="">Select Storage</option>
                  <option value="16GB">16 GB</option>
                  <option value="32GB">32 GB</option>
                  <option value="64GB">64 GB</option>
                  <option value="128GB">128 GB</option>
                  <option value="256GB">256 GB</option>
                  <option value="512GB">512 GB</option>
                  <option value="1TB">1 TB</option>
                  <option value="2TB">2 TB</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Display Size</label>
                <input type="text" id="device_display" maxlength="20" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder='e.g. 6.7" or 15.6"'>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Processor</label>
                <input type="text" id="device_processor" maxlength="50" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none" placeholder="e.g. Snapdragon 8 Gen 2 / Intel i7">
              </div>
            </div>
          </div>

          <!-- ── Jobs Extra Fields ── -->
          <div id="jobFields" class="hidden space-y-4">
            <div class="grid grid-cols-2 gap-4">
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Job Type</label>
                <select id="job_type" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="">Select type</option>
                  <option value="Full Time">Full Time</option>
                  <option value="Part Time">Part Time</option>
                  <option value="Freelance / Contract">Freelance / Contract</option>
                  <option value="Internship">Internship</option>
                  <option value="Seasonal">Seasonal</option>
                </select>
              </div>
              <div>
                <label class="block text-sm font-semibold text-gray-700 mb-1.5">Salary Type</label>
                <select id="salary_type" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="Monthly">Monthly</option>
                  <option value="Daily">Daily (per day)</option>
                  <option value="Hourly">Hourly</option>
                  <option value="Commission">Commission Based</option>
                  <option value="Negotiable">Negotiable</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <label class="block text-sm font-semibold text-gray-700 mb-1.5">Description *</label>
            <textarea id="description" required rows="4" class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-green-500 outline-none resize-none" placeholder="Describe your item in detail – condition, age, accessories included, reason for selling..."></textarea>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-sm font-semibold text-gray-700 mb-1.5" id="priceLabel">Price (Rs) *</label>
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

          <!-- PHOTOS - Direct File Upload -->
          <div id="photoSection" class="border-2 border-dashed border-green-300 bg-green-50 rounded-xl p-5 transition-colors">
            <div class="flex items-center gap-2 mb-1">
              <span class="text-lg">📸</span>
              <label class="block text-sm font-bold text-green-800">Photos <span class="text-red-500">*</span> <span class="font-normal text-green-700">(min 1, max 6 · JPEG/PNG/WebP · max 5 MB each)</span></label>
            </div>
            <p class="text-xs text-green-700 mb-4 bg-green-100 border border-green-200 rounded-lg px-3 py-2">
              📷 <strong>Upload photos directly</strong> from your device. Clear photos get more responses and are approved faster.
            </p>
            <div id="dropZone"
              class="border-2 border-dashed border-green-300 rounded-xl p-6 text-center cursor-pointer hover:bg-green-100 hover:border-green-500 transition-all"
              onclick="document.getElementById('photoFileInput').click()"
              ondragover="handleDragOver(event)" ondragleave="handleDragLeave(event)" ondrop="handleDrop(event)">
              <div class="flex flex-col items-center gap-2 pointer-events-none">
                <svg class="w-10 h-10 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                </svg>
                <p class="text-sm font-semibold text-green-700">Click to upload or drag &amp; drop photos here</p>
                <p class="text-xs text-green-500">JPEG · PNG · WebP · up to 5 MB each</p>
              </div>
            </div>
            <input type="file" id="photoFileInput" accept="image/jpeg,image/jpg,image/png,image/webp" multiple class="hidden" onchange="handleFileSelect(event)">
            <div id="uploadProgress" class="hidden mt-3">
              <div class="flex items-center justify-between mb-1">
                <span class="text-xs font-semibold text-green-700" id="uploadProgressLabel">Uploading…</span>
                <span class="text-xs text-green-600" id="uploadProgressPct">0%</span>
              </div>
              <div class="w-full bg-green-100 rounded-full h-2">
                <div id="uploadProgressBar" class="bg-green-500 h-2 rounded-full transition-all" style="width:0%"></div>
              </div>
            </div>
            <div id="photoPreviewGrid" class="grid grid-cols-3 gap-3 mt-4"></div>
            <p id="photoCount" class="text-xs text-green-700 font-medium mt-2"></p>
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
    // ── Uploaded photo state ────────────────────────────────────────────────
    var _uploadedPhotoIds = [];
    var _uploadToken = 'ut_' + Math.random().toString(36).slice(2) + Date.now();

    // ── Drag & Drop ──────────────────────────────────────────────────────────
    function handleDragOver(e) {
      e.preventDefault();
      document.getElementById('dropZone').classList.add('bg-green-100','border-green-500');
    }
    function handleDragLeave() {
      document.getElementById('dropZone').classList.remove('bg-green-100','border-green-500');
    }
    function handleDrop(e) {
      e.preventDefault();
      document.getElementById('dropZone').classList.remove('bg-green-100','border-green-500');
      processFiles(Array.from(e.dataTransfer.files));
    }
    function handleFileSelect(e) {
      processFiles(Array.from(e.target.files));
      e.target.value = '';
    }

    // ── File Processing ──────────────────────────────────────────────────────
    async function processFiles(files) {
      var allowed = ['image/jpeg','image/jpg','image/png','image/webp'];
      var toUpload = files.filter(function(f){ return allowed.includes(f.type) && f.size <= 5*1024*1024; });
      var rejected = files.filter(function(f){ return !allowed.includes(f.type) || f.size > 5*1024*1024; });
      if (rejected.length > 0) {
        showPhotoError(rejected.map(function(f){
          return f.size > 5*1024*1024 ? f.name+' is too large (max 5 MB)' : f.name+' is not a valid image type';
        }).join(' | '));
      }
      var available = 6 - _uploadedPhotoIds.length;
      if (available <= 0) { showPhotoError('Maximum 6 photos already added.'); return; }
      var batch = toUpload.slice(0, available);
      if (batch.length === 0) return;

      var prog = document.getElementById('uploadProgress');
      var progBar = document.getElementById('uploadProgressBar');
      var progPct = document.getElementById('uploadProgressPct');
      var progLabel = document.getElementById('uploadProgressLabel');
      prog.classList.remove('hidden');

      for (var i = 0; i < batch.length; i++) {
        var file = batch[i];
        progLabel.textContent = 'Uploading ' + (i+1) + ' of ' + batch.length + ': ' + file.name;
        progBar.style.width = Math.round((i/batch.length)*100) + '%';
        progPct.textContent = Math.round((i/batch.length)*100) + '%';

        var localUrl = URL.createObjectURL(file);
        var previewId = 'prev_' + Math.random().toString(36).slice(2);
        addPreviewCard(previewId, localUrl, file.name, true);

        try {
          var fd = new FormData();
          fd.append('photo', file);
          fd.append('upload_token', _uploadToken);
          var res = await fetch('/api/photos/upload', {
            method: 'POST',
            headers: { 'Authorization': 'Bearer ' + token },
            body: fd
          });
          var data = await res.json();
          if (!res.ok) {
            removePreviewCard(previewId);
            showPhotoError(data.error || 'Upload failed for ' + file.name);
            continue;
          }
          updatePreviewCard(previewId, data.id, data.url, file.name);
          _uploadedPhotoIds.push(data.id);
          updatePhotoCount();
        } catch(err) {
          removePreviewCard(previewId);
          showPhotoError('Network error uploading ' + file.name);
        }
      }
      progBar.style.width = '100%'; progPct.textContent = '100%';
      progLabel.textContent = 'Upload complete!';
      setTimeout(function(){ prog.classList.add('hidden'); progBar.style.width='0%'; }, 1500);
    }

    function addPreviewCard(id, src, name, loading) {
      var grid = document.getElementById('photoPreviewGrid');
      var card = document.createElement('div');
      card.id = id;
      card.className = 'relative aspect-square rounded-xl overflow-hidden bg-gray-100 border-2 border-gray-200 group';
      var img = document.createElement('img');
      img.src = src; img.alt = name; img.className = 'w-full h-full object-cover';
      card.appendChild(img);
      if (loading) {
        var overlay = document.createElement('div');
        overlay.className = 'absolute inset-0 bg-black/40 flex items-center justify-center';
        overlay.innerHTML = '<div style="width:24px;height:24px;border:3px solid white;border-top-color:transparent;border-radius:50%;animation:spin 0.7s linear infinite"></div>';
        card.appendChild(overlay);
      }
      var rBtn = document.createElement('button');
      rBtn.type = 'button';
      rBtn.className = 'absolute top-1 right-1 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-bold shadow opacity-0 group-hover:opacity-100 transition-opacity';
      rBtn.textContent = '×';
      rBtn.onclick = function(){ removePhoto(id); };
      card.appendChild(rBtn);
      grid.appendChild(card);
    }

    function updatePreviewCard(id, photoId, url, name) {
      var card = document.getElementById(id);
      if (!card) return;
      card.dataset.photoId = photoId;
      card.className = 'relative aspect-square rounded-xl overflow-hidden bg-gray-100 border-2 border-green-400 group';
      card.innerHTML = '';
      var img = document.createElement('img');
      img.src = url; img.alt = name; img.className = 'w-full h-full object-cover';
      card.appendChild(img);
      var badge = document.createElement('div');
      badge.className = 'absolute bottom-0 left-0 right-0 bg-green-600/80 text-white text-xs py-0.5 text-center';
      badge.textContent = '✓ Uploaded';
      card.appendChild(badge);
      var rBtn = document.createElement('button');
      rBtn.type = 'button';
      rBtn.className = 'absolute top-1 right-1 w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded-full text-sm font-bold shadow opacity-0 group-hover:opacity-100 transition-opacity';
      rBtn.textContent = '×';
      rBtn.onclick = function(){ removePhoto(id); };
      card.appendChild(rBtn);
    }

    function removePreviewCard(id) {
      var c = document.getElementById(id); if (c) c.remove();
    }

    function removePhoto(id) {
      var card = document.getElementById(id);
      if (!card) return;
      var pid = card.dataset.photoId;
      if (pid) _uploadedPhotoIds = _uploadedPhotoIds.filter(function(p){ return p !== pid; });
      card.remove();
      updatePhotoCount();
    }

    function updatePhotoCount() {
      var cnt = document.getElementById('photoCount');
      var n = _uploadedPhotoIds.length;
      cnt.textContent = n > 0 ? n + ' photo' + (n > 1 ? 's' : '') + ' ready ✓' : '';
      var dz = document.getElementById('dropZone');
      if (n >= 6) { dz.style.opacity='0.4'; dz.style.pointerEvents='none'; }
      else { dz.style.opacity=''; dz.style.pointerEvents=''; }
    }

    function showPhotoError(msg) {
      var e = document.getElementById('errorMsg');
      e.textContent = '📸 ' + msg;
      e.classList.remove('hidden');
      setTimeout(function(){ e.classList.add('hidden'); }, 6000);
    }

    // ── Category Configuration (mirrors server-side CATEGORY_CONFIG) ──────────
    const CAT_CONFIG = ${JSON.stringify(Object.fromEntries(
      Object.entries(CATEGORY_CONFIG).map(([k, v]) => [k, {
        subCategories: v.subCategories,
        extraFields: v.extraFields || [],
        conditionOptions: v.conditionOptions
      }])
    ))};

    function onCategoryChange() {
      const cat = document.getElementById('category').value;
      const cfg = CAT_CONFIG[cat] || {};

      // ── Sub-category ──
      const subBox = document.getElementById('subCategoryBox');
      const subSel = document.getElementById('sub_category');
      if (cfg.subCategories && cfg.subCategories.length > 0) {
        subSel.innerHTML = '<option value="">Select sub-category</option>' +
          cfg.subCategories.map(s => \`<option value="\${s}">\${s}</option>\`).join('');
        subBox.classList.remove('hidden');
      } else {
        subBox.classList.add('hidden');
      }

      // ── Condition ──
      const condBox = document.getElementById('conditionBox');
      const condSel = document.getElementById('condition');
      if (!cfg.conditionOptions || cfg.conditionOptions.length === 0) {
        condBox.classList.add('hidden');
        condSel.required = false;
      } else {
        condBox.classList.remove('hidden');
        condSel.required = true;
        condSel.innerHTML = cfg.conditionOptions.map(o => \`<option value="\${o.value}">\${o.label}</option>\`).join('');
      }

      // ── Extra fields visibility ──
      const extras = cfg.extraFields || [];
      document.getElementById('animalFields').classList.toggle('hidden', !extras.includes('animal_gender'));
      document.getElementById('propertyFields').classList.toggle('hidden', !extras.includes('area_size'));
      document.getElementById('mobileComputerFields').classList.toggle('hidden', !extras.includes('ram'));
      document.getElementById('jobFields').classList.toggle('hidden', !extras.includes('job_type'));

      // ── Price label ──
      const pl = document.getElementById('priceLabel');
      if (cat === 'Jobs') {
        pl.textContent = 'Salary (Rs) *';
      } else if (cat === 'Property') {
        pl.textContent = 'Price / Rent (Rs) *';
      } else if (cat === 'Services') {
        pl.textContent = 'Rate / Price (Rs) *';
      } else {
        pl.textContent = 'Price (Rs) *';
      }
    }

    // ── Form Submit ──────────────────────────────────────────────────────────
    document.getElementById('adForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = document.getElementById('submitBtn');
      const errDiv = document.getElementById('errorMsg');
      btn.disabled = true; btn.textContent = 'Posting…';
      errDiv.classList.add('hidden');

      if (_uploadedPhotoIds.length === 0) {
        errDiv.textContent = '📸 Please upload at least one photo before posting.';
        errDiv.classList.remove('hidden');
        btn.disabled = false; btn.textContent = '🚀 Post Ad for Free';
        document.getElementById('photoSection').scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const cat = document.getElementById('category').value;
      const cfg = CAT_CONFIG[cat] || {};

      // Build extra fields into description metadata
      const extraData = {};
      if ((cfg.extraFields||[]).includes('animal_gender')) {
        const g = document.getElementById('animal_gender').value;
        const a = document.getElementById('animal_age').value;
        const u = document.getElementById('animal_age_unit').value;
        if (g) extraData.animal_gender = g;
        if (a) extraData.animal_age = a + ' ' + u;
      }
      if ((cfg.extraFields||[]).includes('area_size')) {
        const sz = document.getElementById('property_area_size').value;
        const un = document.getElementById('property_area_unit').value;
        if (sz) extraData.property_area = sz + ' ' + un;
      }
      if ((cfg.extraFields||[]).includes('ram')) {
        const ram = document.getElementById('device_ram').value;
        const rom = document.getElementById('device_rom').value;
        const disp = document.getElementById('device_display').value;
        const proc = document.getElementById('device_processor').value;
        if (ram) extraData.ram = ram;
        if (rom) extraData.storage = rom;
        if (disp) extraData.display = disp;
        if (proc) extraData.processor = proc;
      }
      if ((cfg.extraFields||[]).includes('job_type')) {
        const jt = document.getElementById('job_type').value;
        const st = document.getElementById('salary_type').value;
        if (jt) extraData.job_type = jt;
        if (st) extraData.salary_type = st;
      }

      const condEl = document.getElementById('condition');
      const condVal = condEl && !condEl.closest('#conditionBox').classList.contains('hidden')
        ? condEl.value : 'other';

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
            category: cat,
            sub_category: document.getElementById('sub_category')?.value || '',
            extra_data: Object.keys(extraData).length ? JSON.stringify(extraData) : null,
            condition: condVal,
            city: document.getElementById('city').value,
            area: document.getElementById('area').value,
            photo_ids: _uploadedPhotoIds,
            upload_token: _uploadToken
          })
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to post ad');
        document.getElementById('adForm').classList.add('hidden');
        document.getElementById('successMsg').classList.remove('hidden');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        // Auto-redirect to dashboard after 3 seconds
        setTimeout(function(){ window.location.href = '/dashboard'; }, 3000);
      } catch(err) {
        errDiv.textContent = err.message;
        errDiv.classList.remove('hidden');
        btn.disabled = false; btn.textContent = '🚀 Post Ad for Free';
      }
    });

    function resetForm() {
      document.getElementById('adForm').reset();
      document.getElementById('photoPreviewGrid').innerHTML = '';
      document.getElementById('photoCount').textContent = '';
      document.getElementById('adForm').classList.remove('hidden');
      document.getElementById('successMsg').classList.add('hidden');
      _uploadedPhotoIds = [];
      _uploadToken = 'ut_' + Math.random().toString(36).slice(2) + Date.now();
      // Reset dynamic fields
      document.getElementById('animalFields').classList.add('hidden');
      document.getElementById('propertyFields').classList.add('hidden');
      document.getElementById('mobileComputerFields').classList.add('hidden');
      document.getElementById('jobFields').classList.add('hidden');
      document.getElementById('subCategoryBox').classList.add('hidden');
    }
    </script>
  `))
})

// ─── DASHBOARD PAGE ───────────────────────────────────────────────────────────
app.get('/dashboard', (c) => {
  return c.html(baseHtml('My Dashboard', `
    ${navHtml()}
    <div class="max-w-5xl mx-auto px-4 py-8">
      <div id="dashboardContent">
        <div class="flex items-center justify-between mb-7">
          <div>
            <h1 class="text-2xl font-bold text-gray-900">My Dashboard</h1>
            <p id="welcomeMsg" class="text-gray-500 text-sm mt-0.5">Loading...</p>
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
            <div class="text-xs text-gray-500 mt-1">Total Ads</div>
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
        <div class="bg-white rounded-xl border border-gray-100 p-5 mb-6">
          <h2 class="font-bold text-gray-900 mb-4">My Listings</h2>
          <div id="myListings">
            <div class="flex items-center justify-center py-8">
              <div class="w-6 h-6 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          </div>
        </div>

        <!-- Profile & Password -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

          <!-- Edit Profile -->
          <div class="bg-white rounded-xl border border-gray-100 p-5">
            <h2 class="font-bold text-gray-900 mb-4">✏️ Edit Profile</h2>
            <div class="space-y-3">
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Full Name</label>
                <input id="profileName" type="text" value="" id="profileNameVal" autocomplete="off" class="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
              </div>
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Email Address</label>
                <input type="text" id="profileEmailVal" value="" autocomplete="off" class="w-full mt-1 border border-gray-100 rounded-lg px-3 py-2 text-sm bg-gray-50 text-gray-400 cursor-not-allowed" disabled readonly>
                <p class="text-xs text-gray-400 mt-1">Email cannot be changed — it is your login username</p>
              </div>
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Phone Number</label>
                <input id="profilePhone" type="tel" value="" placeholder="e.g. 03001234567" autocomplete="off" class="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
              </div>
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">City</label>
                <select id="profileCity" class="w-full mt-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  ${['Karachi','Lahore','Islamabad','Rawalpindi','Faisalabad','Multan','Peshawar','Quetta','Sialkot','Gujranwala','Hyderabad','Other'].map(c => '<option value="' + c + '">' + c + '</option>').join('')}
                </select>
              </div>
              <div id="profileMsg" class="text-xs hidden"></div>
              <button onclick="saveProfile()" class="w-full bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 transition-colors text-sm">Save Changes</button>
            </div>
          </div>

          <!-- Change Password -->
          <div class="bg-white rounded-xl border border-gray-100 p-5">
            <h2 class="font-bold text-gray-900 mb-4">🔒 Change Password</h2>
            <div class="space-y-3">
              <!-- Hidden email field for Google Password Manager -->
              <input type="email" autocomplete="username" value="" style="display:none" id="pwEmailHidden" readonly>
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Current Password</label>
                <div class="relative mt-1">
                  <input id="pwCurrent" type="password" autocomplete="current-password" class="w-full border border-gray-200 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <button type="button" onclick="togglePw('pwCurrent',this)" class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg">👁</button>
                </div>
              </div>
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">New Password</label>
                <div class="relative mt-1">
                  <input id="pwNew" type="password" autocomplete="new-password" class="w-full border border-gray-200 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <button type="button" onclick="togglePw('pwNew',this)" class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg">👁</button>
                </div>
              </div>
              <div>
                <label class="text-xs font-semibold text-gray-500 uppercase tracking-wide">Confirm New Password</label>
                <div class="relative mt-1">
                  <input id="pwConfirm" type="password" autocomplete="new-password" class="w-full border border-gray-200 rounded-lg px-3 py-2 pr-10 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <button type="button" onclick="togglePw('pwConfirm',this)" class="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg">👁</button>
                </div>
              </div>
              <p class="text-xs text-gray-400">Min 8 characters, must include a capital letter and a number</p>
              <div id="pwMsg" class="text-xs hidden"></div>
              <button onclick="changePassword()" class="w-full bg-blue-600 text-white font-semibold py-2.5 rounded-xl hover:bg-blue-700 transition-colors text-sm">Update Password</button>
              <div class="text-center">
                <a href="/forgot-password" class="text-xs text-green-600 hover:underline">Forgot your password?</a>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
    <script>
    var _token = localStorage.getItem('bazaarpk_token') || '';
    var _userId = 0;
    var _userData = null;
    try {
      _userData = JSON.parse(localStorage.getItem('bazaarpk_user') || 'null');
      if (_userData) _userId = _userData.id || _userData.user_id || 0;
    } catch(e) {}

    // Redirect to login if no token at all
    if (!_token) {
      window.location.href = '/login?redirect=/dashboard';
    } else {
      loadDashboard();
    }
    function formatPrice(p) {
      if (p >= 10000000) return 'Rs ' + (p/10000000).toFixed(1) + ' Cr';
      if (p >= 100000) return 'Rs ' + (p/100000).toFixed(1) + ' Lac';
      return 'Rs ' + p.toLocaleString('en-PK');
    }
    function togglePw(id, btn) {
      var inp = document.getElementById(id);
      if (!inp) return;
      inp.type = inp.type === 'password' ? 'text' : 'password';
      btn.textContent = inp.type === 'password' ? '👁' : '🙈';
    }
    function logout() {
      fetch('/api/auth/logout', { method: 'POST', headers: { 'Authorization': 'Bearer ' + _token } });
      localStorage.removeItem('bazaarpk_token');
      localStorage.removeItem('bazaarpk_user');
      document.cookie = 'user_token=; path=/; max-age=0';
      window.location.href = '/';
    }
    async function saveProfile() {
      var name = document.getElementById('profileName').value.trim();
      var phone = document.getElementById('profilePhone').value.trim();
      var city = document.getElementById('profileCity').value;
      var msg = document.getElementById('profileMsg');
      if (!name) { msg.textContent = 'Name is required'; msg.className = 'text-xs text-red-500'; msg.classList.remove('hidden'); return; }
      var parts = name.split(' ');
      var first_name = parts[0];
      var last_name = parts.slice(1).join(' ') || '';
      msg.textContent = 'Saving...'; msg.className = 'text-xs text-gray-500'; msg.classList.remove('hidden');
      try {
        var res = await fetch('/api/users/profile', {
          method: 'PUT',
          headers: { 'Authorization': 'Bearer ' + _token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ first_name: first_name, last_name: last_name, phone: phone, city: city })
        });
        var d = await res.json();
        if (res.ok) {
          msg.textContent = '✅ Profile updated!';
          msg.className = 'text-xs text-green-600';
          setTimeout(function(){ msg.classList.add('hidden'); }, 3000);
        } else {
          msg.textContent = '❌ ' + (d.error || 'Failed');
          msg.className = 'text-xs text-red-500';
        }
      } catch(e) {
        msg.textContent = '❌ Network error';
        msg.className = 'text-xs text-red-500';
      }
    }
    async function changePassword() {
      var current = document.getElementById('pwCurrent').value;
      var newPw = document.getElementById('pwNew').value;
      var confirm = document.getElementById('pwConfirm').value;
      var msg = document.getElementById('pwMsg');
      if (!current || !newPw || !confirm) { msg.textContent = 'All fields required'; msg.className = 'text-xs text-red-500'; msg.classList.remove('hidden'); return; }
      if (newPw !== confirm) { msg.textContent = 'Passwords do not match'; msg.className = 'text-xs text-red-500'; msg.classList.remove('hidden'); return; }
      if (newPw.length < 8) { msg.textContent = 'Min 8 characters required'; msg.className = 'text-xs text-red-500'; msg.classList.remove('hidden'); return; }
      msg.textContent = 'Updating...'; msg.className = 'text-xs text-gray-500'; msg.classList.remove('hidden');
      try {
        var res = await fetch('/api/users/change-password', {
          method: 'POST',
          headers: { 'Authorization': 'Bearer ' + _token, 'Content-Type': 'application/json' },
          body: JSON.stringify({ current_password: current, new_password: newPw })
        });
        var d = await res.json();
        if (res.ok) {
          msg.textContent = '✅ Password changed! Signing you out...';
          msg.className = 'text-xs text-green-600';
          document.getElementById('pwCurrent').value = '';
          document.getElementById('pwNew').value = '';
          document.getElementById('pwConfirm').value = '';
          setTimeout(function(){
            localStorage.removeItem('bazaarpk_token');
            localStorage.removeItem('bazaarpk_user');
            document.cookie = 'user_token=; path=/; max-age=0';
            window.location.href = '/login';
          }, 2000);
        } else {
          msg.textContent = '❌ ' + (d.error || 'Failed');
          msg.className = 'text-xs text-red-500';
        }
      } catch(e) {
        msg.textContent = '❌ Network error';
        msg.className = 'text-xs text-red-500';
      }
    }
    async function loadDashboard() {
      try {
        var me = null;
        if (_token) {
          try {
            const meRes = await fetch('/api/users/me', { headers: { 'Authorization': 'Bearer ' + _token } });
            if (meRes.ok) {
              const meData = await meRes.json();
              me = meData.user || meData;
              _userData = me; _userId = me.id;
              localStorage.setItem('bazaarpk_user', JSON.stringify(me));
            } else if (meRes.status === 401) {
              localStorage.removeItem('bazaarpk_token');
              localStorage.removeItem('bazaarpk_user');
              window.location.href = '/login?redirect=/dashboard'; return;
            }
          } catch(e) {}
        }
        if (!me && _userData) { me = _userData; _userId = me.id || me.user_id || 0; }
        if (!me) { window.location.href = '/login?redirect=/dashboard'; return; }

        var displayName = me.name || ((me.first_name||'') + ' ' + (me.last_name||'')).trim() || me.email || 'there';
        document.getElementById('welcomeMsg').textContent = 'Welcome back, ' + displayName + '!';
        var pn = document.getElementById('profileName'); if (pn) pn.value = me.name || ((me.first_name||'') + ' ' + (me.last_name||'')).trim() || '';
        var pp = document.getElementById('profilePhone'); if (pp) pp.value = me.phone || '';
        var pe = document.getElementById('profileEmailVal'); if (pe) pe.value = me.email || '';
        var pwh = document.getElementById('pwEmailHidden'); if (pwh) pwh.value = me.email || '';
        var pc = document.getElementById('profileCity');
        if (pc && me.city) { for(var ci=0;ci<pc.options.length;ci++){ if(pc.options[ci].value===me.city){pc.selectedIndex=ci;break;} } }

        if (!_userId) {
          document.getElementById('myListings').innerHTML = '<p class="text-center text-gray-500 py-8 text-sm">Sign out and sign in again to load your listings.</p>';
          return;
        }
        const listRes = await fetch('/api/users/' + _userId + '/listings', { headers: { 'Authorization': 'Bearer ' + _token } });
        const data = await listRes.json();
        const items = data.items || [];
        const totalViews = items.reduce((s, i) => s + (i.views || 0), 0);
        const totalSaves = items.reduce((s, i) => s + (i.saves || 0), 0);
        document.getElementById('statAds').textContent = items.length;
        document.getElementById('statViews').textContent = totalViews;
        document.getElementById('statSaves').textContent = totalSaves;
        document.getElementById('statRating').textContent = 'New';

        if (items.length === 0) {
          document.getElementById('myListings').innerHTML = '<div class="text-center py-10"><p class="text-4xl mb-3">📋</p><p class="text-gray-500 mb-4">You have not posted any ads yet</p><a href="/post-ad" class="inline-block bg-green-600 text-white font-semibold px-5 py-2.5 rounded-xl hover:bg-green-700 text-sm">Post Your First Ad</a></div>';
          return;
        }

        // Show popup for expired listings (only once per session)
        const expiredReactivatable = items.filter(l => l.status === 'expired' && (l.repost_count||0) < 1);
        const expiredPermanent = items.filter(l => l.status === 'expired' && (l.repost_count||0) >= 1);
        if ((expiredReactivatable.length > 0 || expiredPermanent.length > 0) && !sessionStorage.getItem('expiry_notified')) {
          sessionStorage.setItem('expiry_notified', '1');
          const modal = document.createElement('div');
          modal.id = 'expiry-modal';
          modal.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.5);z-index:9999;display:flex;align-items:center;justify-content:center;padding:16px;';
          modal.innerHTML = '<div style="background:white;border-radius:16px;padding:28px;max-width:480px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,0.2);">' +
            '<div style="font-size:36px;text-align:center;margin-bottom:12px;">⏰</div>' +
            '<h2 style="font-size:18px;font-weight:700;color:#111;text-align:center;margin-bottom:8px;">Your Listing' + (expiredReactivatable.length + expiredPermanent.length > 1 ? 's Have' : ' Has') + ' Expired</h2>' +
            (expiredReactivatable.length > 0 ?
              '<p style="color:#555;font-size:14px;text-align:center;margin-bottom:16px;">The following ad' + (expiredReactivatable.length > 1 ? 's were' : ' was') + ' displayed for 30 days and can be reactivated once for another 30 days:</p>' +
              '<div style="background:#f0fdf4;border:1px solid #bbf7d0;border-radius:10px;padding:12px;margin-bottom:16px;">' +
              expiredReactivatable.map(l => '<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid #dcfce7;">' +
                '<div><p style="font-size:13px;font-weight:600;color:#111;">' + l.title + '</p><p style="font-size:11px;color:#666;">Rs ' + (l.price||0).toLocaleString() + '</p></div>' +
                '<button onclick="reactivateFromPopup(' + l.id + ')" style="background:#16a34a;color:white;border:none;padding:6px 14px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;">♻ Reactivate</button>' +
              '</div>').join('') + '</div>' : '') +
            (expiredPermanent.length > 0 ?
              '<p style="color:#888;font-size:13px;text-align:center;margin-bottom:12px;">The following ad' + (expiredPermanent.length > 1 ? 's have' : ' has') + ' been displayed for 60 days total and cannot be reactivated. Please post a new listing:</p>' +
              '<div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px;margin-bottom:16px;">' +
              expiredPermanent.map(l => '<p style="font-size:13px;color:#dc2626;padding:4px 0;">🚫 ' + l.title + '</p>').join('') + '</div>' : '') +
            '<div style="display:flex;gap:8px;justify-content:center;">' +
            '<button onclick="closeExpiryModal()" style="background:#f3f4f6;color:#374151;border:none;padding:10px 20px;border-radius:10px;font-size:14px;font-weight:600;cursor:pointer;">Close</button>' +
            '<a href="/post-ad" style="background:#16a34a;color:white;text-decoration:none;padding:10px 20px;border-radius:10px;font-size:14px;font-weight:600;">+ Post New Ad</a>' +
            '</div></div>';
          document.body.appendChild(modal);
        }
        const statusBadge = (s) => {
          if (s === 'active') return '<span class="bg-green-100 text-green-700 text-xs font-semibold px-2 py-0.5 rounded-full">✓ Active</span>';
          if (s === 'pending') return '<span class="bg-amber-100 text-amber-700 text-xs font-semibold px-2 py-0.5 rounded-full">⏳ Pending Review</span>';
          if (s === 'rejected') return '<span class="bg-red-100 text-red-700 text-xs font-semibold px-2 py-0.5 rounded-full">✗ Rejected</span>';
          if (s === 'sold') return '<span class="bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-full">✓ Sold</span>';
          if (s === 'expired') return '<span class="bg-gray-100 text-gray-500 text-xs font-semibold px-2 py-0.5 rounded-full">Expired</span>';
          return '<span class="bg-gray-100 text-gray-600 text-xs font-semibold px-2 py-0.5 rounded-full">' + s + '</span>';
        };
        const catIcons = {"Mobile & Computers":"📱","Cars":"🚗","Property":"🏠","Furniture":"🛋️","Fashion":"👗","Bikes":"🏍️","Jobs":"💼","Kids":"🧸","Services":"🔧","Animals":"🐾","Sports":"⚽","Books":"📚","Other":"📦"};
        document.getElementById('myListings').innerHTML = items.map(function(l) {
          var photo = l.photos && l.photos[0] ? '<img src="' + l.photos[0] + '" class="w-12 h-12 object-cover rounded-lg">' : '<span class="text-xl">' + (catIcons[l.category]||'📦') + '</span>';
          var expiry = l.status === 'active' && l.expires_at ? ' <span class="text-xs text-gray-400">· Exp ' + new Date(l.expires_at).toLocaleDateString('en-PK',{day:'numeric',month:'short'}) + '</span>' : '';
          var permExp = l.status === 'expired' && l.repost_count >= 1 ? '<span class="text-xs text-red-500">Permanently expired</span>' : '';
          var reactBtn = l.status === 'expired' && (l.repost_count||0) < 1 ? '<button onclick="reactivateListing(' + l.id + ')" class="text-xs bg-blue-600 text-white px-3 py-1.5 rounded-lg hover:bg-blue-700 font-medium">♻ Reactivate</button>' : '';
          var viewLink = l.status === 'active' ? '<a href="/listings/' + l.id + '" class="text-xs text-green-600 hover:underline font-medium">View →</a>' : '';
          return '<div class="flex items-center gap-4 py-3 border-b border-gray-50 last:border-0">' +
            '<div class="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">' + photo + '</div>' +
            '<div class="flex-1 min-w-0">' +
              '<p class="font-semibold text-gray-900 text-sm truncate">' + l.title + '</p>' +
              '<div class="flex items-center gap-3 mt-1 flex-wrap">' +
                '<span class="font-semibold text-green-600 text-xs">' + formatPrice(l.price) + '</span>' +
                '<span class="text-xs text-gray-400">👁 ' + (l.views||0) + '</span>' +
                statusBadge(l.status) + expiry + permExp +
              '</div>' +
            '</div>' +
            '<div class="flex gap-2 items-center flex-shrink-0">' + reactBtn + viewLink + '</div>' +
          '</div>';
        }).join('');
      } catch(e) {
        document.getElementById('myListings').innerHTML = '<p class="text-center text-red-500 py-8 text-sm">Error loading your listings</p>';
      }
    }
    async function reactivateFromPopup(id) {
      const res = await fetch('/api/listings/' + id + '/reactivate', { method: 'POST', headers: { 'Authorization': 'Bearer ' + _token, 'Content-Type': 'application/json' } });
      const d = await res.json();
      if (res.ok) {
        const expDate = new Date(d.expires_at).toLocaleDateString('en-PK', {day:'numeric',month:'long',year:'numeric'});
        document.getElementById('expiry-modal').remove();
        alert('Listing reactivated! Active until ' + expDate + '. This was your one allowed repost - after expiry you must create a new ad.');
        loadDashboard();
      } else {
        alert('Error: ' + (d.message || d.error || 'Failed to reactivate'));
      }
    }
    // Fix loadMyListings ref
    function loadMyListings() { loadDashboard(); }
    function closeExpiryModal() { var m = document.getElementById('expiry-modal'); if(m) m.remove(); }
    async function reactivateListing(id) {
      if (!confirm('Reactivate for another 30 days? Note: each listing can only be reposted ONCE.')) return;
      const res = await fetch('/api/listings/' + id + '/reactivate', { method: 'POST', headers: { 'Authorization': 'Bearer ' + _token, 'Content-Type': 'application/json' } });
      const d = await res.json();
      if (res.ok) {
        const expDate = new Date(d.expires_at).toLocaleDateString('en-PK', {day:'numeric',month:'long',year:'numeric'});
        alert('Listing reactivated! Active until ' + expDate + '. This was your one allowed repost - after expiry you must create a new ad.');
        loadMyListings();
      } else if (d.error === 'permanently_expired') {
        alert('This listing has expired permanently (60 days total shown). Please create a new listing to continue selling.');
      } else {
        alert('Error: ' + (d.message || d.error || 'Failed to reactivate'));
      }
    }
    // Init
    if (_token || _userId) { loadDashboard(); }
    </script>
    ${footerHtml}
  `))
})

// ─── ABOUT PAGE ───────────────────────────────────────────────────────────────
app.get('/about', (c) => {
  return c.html(baseHtml('About Us', `
    ${navHtml('about')}

    <section class="bg-gradient-to-br from-green-600 to-emerald-800 text-white py-16 px-4 text-center">
      <h1 class="text-4xl font-extrabold mb-3">About BazaarPK</h1>
      <p class="text-green-100 text-lg max-w-xl mx-auto">Pakistan's online marketplace — built for Pakistanis, by Pakistanis.</p>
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
            ['🛡️', 'Trust & Safety', 'Manually reviewed listings & AI fraud detection'],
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

// ─── ADMIN MIDDLEWARE HELPER ─────────────────────────────────────────────────
async function requireAdmin(c: any): Promise<{ userId: number } | null> {
  const auth = c.req.header('Authorization')
  const token = auth?.replace('Bearer ', '')
  if (!token) return null
  const { DB } = c.env
  const session = await DB.prepare(`
    SELECT s.user_id FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token = ? AND s.expires_at > datetime('now') AND u.is_admin = 1
  `).bind(token).first<any>()
  return session ? { userId: session.user_id } : null
}

// ─── API: ADMIN ───────────────────────────────────────────────────────────────

// GET /api/admin/verify — lightweight admin auth check for the dashboard
app.get('/api/admin/verify', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    // Sanitize token: only allow UUID format (36 chars, hex + dashes)
    const raw = auth?.replace('Bearer ', '').trim() || ''
    const token = /^[0-9a-f-]{36}$/.test(raw) ? raw : null
    if (!token) return c.json({ ok: false, error: 'No token provided' }, 401)

    const row = await DB.prepare(`
      SELECT u.id, (u.first_name || ' ' || u.last_name) as name, u.email, u.is_admin
      FROM sessions s JOIN users u ON s.user_id = u.id
      WHERE s.token = ? AND s.expires_at > datetime('now')
    `).bind(token).first<any>()

    if (!row) return c.json({ ok: false, error: 'Session expired. Please sign in again.' }, 401)
    if (!row.is_admin) return c.json({ ok: false, error: 'This account does not have admin access.' }, 403)

    return c.json({ ok: true, user: { id: row.id, name: row.name, email: row.email, is_admin: 1 } })
  } catch (e: any) {
    return c.json({ ok: false, error: 'Server error: ' + (e?.message || 'unknown') }, 500)
  }
})

// GET /api/admin/stats
app.get('/api/admin/stats', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    // Auto-expire any listings past their expiry date
    await DB.prepare(`
      UPDATE listings SET status='expired', updated_at=CURRENT_TIMESTAMP
      WHERE status='active' AND expires_at IS NOT NULL AND expires_at < datetime('now')
    `).run()
    const [users, listings, pending, active, rejected, expired] = await Promise.all([
      DB.prepare(`SELECT COUNT(*) as c FROM users`).first<any>(),
      DB.prepare(`SELECT COUNT(*) as c FROM listings`).first<any>(),
      DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE photo_status='pending_review'`).first<any>(),
      DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE status='active' AND photo_status='approved'`).first<any>(),
      DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE photo_status='rejected'`).first<any>(),
      DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE status='expired'`).first<any>(),
    ])
    return c.json({
      users: users?.c || 0,
      listings: listings?.c || 0,
      pending_review: pending?.c || 0,
      active_listings: active?.c || 0,
      rejected: rejected?.c || 0,
      expired: expired?.c || 0,
    })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// GET /api/admin/users
app.get('/api/admin/users', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const page = Math.max(1, parseInt(c.req.query('page') || '1'))
    const limit = 20
    const offset = (page - 1) * limit
    const search = c.req.query('search') || ''
    let where = '1=1'
    const params: any[] = []
    if (search) {
      where += ` AND ((first_name || ' ' || last_name) LIKE ? OR email LIKE ? OR phone LIKE ?)`
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    const total = await DB.prepare(`SELECT COUNT(*) as c FROM users WHERE ${where}`).bind(...params).first<any>()
    const rows = await DB.prepare(`
      SELECT id, (first_name || ' ' || last_name) as name, email, phone, city,
             cnic_verified, is_admin, created_at,
             (SELECT COUNT(*) FROM listings WHERE user_id=users.id) as total_ads,
             (SELECT COUNT(*) FROM listings WHERE user_id=users.id AND status='active') as active_ads
      FROM users WHERE ${where}
      ORDER BY created_at DESC LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all()
    return c.json({ users: rows.results || [], total: total?.c || 0, page, pages: Math.ceil((total?.c || 0) / limit) })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// PUT /api/admin/users/:id
app.put('/api/admin/users/:id', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    const { cnic_verified, is_admin, action } = await c.req.json()
    if (action === 'ban') {
      await DB.prepare(`UPDATE listings SET status='banned' WHERE user_id=?`).bind(id).run()
      return c.json({ success: true, message: 'User listings banned' })
    }
    if (typeof cnic_verified !== 'undefined') {
      await DB.prepare(`UPDATE users SET cnic_verified=? WHERE id=?`).bind(cnic_verified ? 1 : 0, id).run()
    }
    if (typeof is_admin !== 'undefined') {
      await DB.prepare(`UPDATE users SET is_admin=? WHERE id=?`).bind(is_admin ? 1 : 0, id).run()
    }
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// GET /api/admin/listings
app.get('/api/admin/listings', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const page = Math.max(1, parseInt(c.req.query('page') || '1'))
    const limit = 20
    const offset = (page - 1) * limit
    const filter = c.req.query('filter') || 'all'
    const search = c.req.query('search') || ''
    let where = '1=1'
    const params: any[] = []
    if (filter === 'pending') { where += ` AND l.photo_status='pending_review'`; }
    else if (filter === 'approved') { where += ` AND l.photo_status='approved'`; }
    else if (filter === 'rejected') { where += ` AND l.photo_status='rejected'`; }
    else if (filter === 'active') { where += ` AND l.status='active'`; }
    else if (filter === 'expired') { where += ` AND l.status='expired'`; }
    if (search) {
      where += ` AND (l.title LIKE ? OR l.category LIKE ?)`
      params.push(`%${search}%`, `%${search}%`)
    }
    const total = await DB.prepare(`SELECT COUNT(*) as c FROM listings l WHERE ${where}`).bind(...params).first<any>()
    const rows = await DB.prepare(`
      SELECT l.id, l.title, l.price, l.category, l.city, l.condition, l.photos,
             l.status, l.photo_status, l.admin_note, l.rejection_reason, l.approved_at, l.expires_at, l.active_days, l.repost_count,
             l.featured, l.views, l.saves, l.created_at,
             (u.first_name || ' ' || u.last_name) as seller_name,
             u.email as seller_email, u.id as seller_id, u.cnic_verified as seller_verified
      FROM listings l JOIN users u ON l.user_id = u.id
      WHERE ${where}
      ORDER BY CASE l.photo_status WHEN 'pending_review' THEN 0 ELSE 1 END, l.created_at DESC
      LIMIT ? OFFSET ?
    `).bind(...params, limit, offset).all()
    const items = (rows.results || []).map((r: any) => ({
      ...r, photos: parsePhotos(r.photos)
    }))
    return c.json({ items, total: total?.c || 0, page, pages: Math.ceil((total?.c || 0) / limit) })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})


// POST /api/listings/:id/reactivate — user reactivates expired listing once
app.post('/api/listings/:id/reactivate', async (c) => {
  try {
    const { DB } = c.env
    const auth = c.req.header('Authorization')
    const token = auth?.replace('Bearer ', '')
    if (!token) return c.json({ error: 'Login required' }, 401)
    const session = await DB.prepare(`SELECT user_id FROM sessions WHERE token=? AND expires_at > datetime('now')`).bind(token).first<any>()
    if (!session) return c.json({ error: 'Session expired' }, 401)
    const id = parseInt(c.req.param('id'))
    const listing = await DB.prepare(`
      SELECT id, user_id, status, repost_count, expires_at, active_days FROM listings WHERE id=?
    `).bind(id).first<any>()
    if (!listing) return c.json({ error: 'Listing not found' }, 404)
    if (listing.user_id !== session.user_id) return c.json({ error: 'Unauthorized' }, 403)
    if (listing.repost_count >= 1) {
      return c.json({ error: 'permanently_expired', message: 'This ad has already been reposted once. Please create a new listing.' }, 400)
    }
    if (listing.status === 'active') return c.json({ error: 'Listing is already active' }, 400)
    const days = listing.active_days || 30
    const newExpiry = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
    await DB.prepare(`
      UPDATE listings SET status='active', repost_count=1, expires_at=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).bind(newExpiry, id).run()
    return c.json({ success: true, expires_at: newExpiry, message: 'Listing reactivated for another 30 days. After this it will expire permanently.' })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// PUT /api/admin/listings/:id/approve
app.put('/api/admin/listings/:id/approve', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    const body = await c.req.json().catch(() => ({ note: '', active_days: 30 }))
    const note = body.note || ''
    const days = parseInt(body.active_days) || 30
    // Enforce photo requirement: cannot approve without photos
    const listing = await DB.prepare(`SELECT photos FROM listings WHERE id=?`).bind(id).first() as any
    if (!listing) return c.json({ error: 'Listing not found' }, 404)
    const photos = JSON.parse(listing.photos || '[]')
    if (!photos || photos.length === 0) {
      return c.json({ error: 'Cannot approve: this listing has no photos. Ask the seller to add photos before approving.' }, 400)
    }
    const approvedAt = new Date().toISOString()
    const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString()
    await DB.prepare(`
      UPDATE listings SET photo_status='approved', status='active', admin_note=?,
        rejection_reason=NULL, approved_at=?, expires_at=?, active_days=?,
        repost_count=0, updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).bind(note || null, approvedAt, expiresAt, days, id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// PUT /api/admin/listings/:id/reject
app.put('/api/admin/listings/:id/reject', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    const { reason } = await c.req.json()
    if (!reason) return c.json({ error: 'Rejection reason required' }, 400)
    await DB.prepare(`
      UPDATE listings SET photo_status='rejected', status='pending', rejection_reason=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
    `).bind(reason, id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// PUT /api/admin/listings/:id
app.put('/api/admin/listings/:id', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    const { status, featured, title, price, description, expires_at } = await c.req.json()
    const updates: string[] = []
    const params: any[] = []
    if (typeof status !== 'undefined') { updates.push('status=?'); params.push(status) }
    if (typeof featured !== 'undefined') { updates.push('featured=?'); params.push(featured ? 1 : 0) }
    if (typeof title !== 'undefined') { updates.push('title=?'); params.push(title) }
    if (typeof price !== 'undefined') { updates.push('price=?'); params.push(price) }
    if (typeof description !== 'undefined') { updates.push('description=?'); params.push(description) }
    if (typeof expires_at !== 'undefined') { updates.push('expires_at=?'); params.push(expires_at) }
    if (updates.length === 0) return c.json({ error: 'Nothing to update' }, 400)
    updates.push('updated_at=CURRENT_TIMESTAMP')
    params.push(id)
    await DB.prepare(`UPDATE listings SET ${updates.join(', ')} WHERE id=?`).bind(...params).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// DELETE /api/admin/listings/:id
app.delete('/api/admin/listings/:id', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const id = parseInt(c.req.param('id'))
    await DB.prepare(`DELETE FROM listings WHERE id=?`).bind(id).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// GET /api/admin/settings
app.get('/api/admin/settings', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const rows = await DB.prepare(`SELECT key, value, label FROM site_settings ORDER BY key`).all()
    return c.json({ settings: rows.results || [] })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// PUT /api/admin/settings
app.put('/api/admin/settings', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const { key, value } = await c.req.json()
    if (!key || typeof value === 'undefined') return c.json({ error: 'key and value required' }, 400)
    await DB.prepare(`UPDATE site_settings SET value=?, updated_at=CURRENT_TIMESTAMP WHERE key=?`).bind(value, key).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/admin/change-password
app.post('/api/admin/change-password', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const { current_password, new_password } = await c.req.json()
    if (!current_password || !new_password) return c.json({ error: 'Both fields required' }, 400)
    if (new_password.length < 8) return c.json({ error: 'New password must be at least 8 characters' }, 400)
    // Get current password hash
    const user = await DB.prepare(`SELECT password_hash FROM users WHERE id=?`).bind(admin.userId).first() as any
    if (!user) return c.json({ error: 'User not found' }, 404)
    // Compare current password (base64 encoded with salt as per existing auth)
    const expectedHash = await hashPassword(current_password)
    if (user.password_hash !== expectedHash) return c.json({ error: 'Current password is incorrect' }, 400)
    // Check new password strength
    if (!/[A-Z]/.test(new_password)) return c.json({ error: 'New password must contain at least one uppercase letter' }, 400)
    if (!/[0-9]/.test(new_password)) return c.json({ error: 'New password must contain at least one number' }, 400)
    const newHash = await hashPassword(new_password)
    await DB.prepare(`UPDATE users SET password_hash=? WHERE id=?`).bind(newHash, admin.userId).run()
    // Revoke all sessions for security
    await DB.prepare(`DELETE FROM sessions WHERE user_id=?`).bind(admin.userId).run()
    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/admin/revoke-sessions
app.post('/api/admin/revoke-sessions', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    // Get current token from header to preserve it
    const authHeader = c.req.header('Authorization') || ''
    const currentToken = authHeader.replace('Bearer ', '').trim()
    // Delete all sessions except current
    const result = await DB.prepare(`DELETE FROM sessions WHERE user_id=? AND token!=?`)
      .bind(admin.userId, currentToken).run()
    return c.json({ success: true, revoked: result.meta?.changes || 0 })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// ─── 2FA: Status check (read-only, no secret regeneration) ──────────────────
app.get('/api/admin/2fa/status', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const user = await DB.prepare(`SELECT email, totp_secret, totp_enabled FROM users WHERE id=?`)
      .bind(admin.userId).first<any>()
    if (!user) return c.json({ error: 'User not found' }, 404)
    return c.json({ enabled: user.totp_enabled === 1, hasSecret: !!user.totp_secret })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// ─── 2FA: Generate TOTP secret & QR code for admin setup ─────────────────────
app.post('/api/admin/2fa/setup', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const user = await DB.prepare(`SELECT email, totp_secret, totp_enabled FROM users WHERE id=?`)
      .bind(admin.userId).first<any>()
    if (!user) return c.json({ error: 'User not found' }, 404)
    if (user.totp_enabled) return c.json({ enabled: true, secret: user.totp_secret, qrUrl: getTOTPQRUrl(user.totp_secret, user.email) })

    // Generate a fresh secret only if not already set
    const secret = user.totp_secret || generateTOTPSecret()
    if (!user.totp_secret) {
      await DB.prepare(`UPDATE users SET totp_secret=? WHERE id=?`).bind(secret, admin.userId).run()
    }

    return c.json({
      secret,
      qrUrl: getTOTPQRUrl(secret, user.email),
      enabled: false
    })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/admin/2fa/verify — enable 2FA after user scans QR and enters first code
app.post('/api/admin/2fa/verify', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const { token } = await c.req.json()
    if (!token) return c.json({ error: 'OTP token required' }, 400)

    const user = await DB.prepare(`SELECT email, totp_secret FROM users WHERE id=?`)
      .bind(admin.userId).first<any>()
    if (!user?.totp_secret) return c.json({ error: '2FA not set up yet' }, 400)

    const valid = await verifyTOTP(String(token).trim(), user.totp_secret)
    if (!valid) return c.json({ error: 'Invalid code. Please try again.' }, 400)

    await DB.prepare(`UPDATE users SET totp_enabled=1, totp_verified_at=datetime('now') WHERE id=?`)
      .bind(admin.userId).run()
    await auditLog(DB, c, '2fa_enabled', admin.userId, user.email, '2FA successfully enabled')

    return c.json({ success: true, message: '2FA enabled successfully!' })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/admin/2fa/disable
app.post('/api/admin/2fa/disable', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const { token, password } = await c.req.json()

    const user = await DB.prepare(`SELECT email, totp_secret, password_hash FROM users WHERE id=?`)
      .bind(admin.userId).first<any>()
    if (!user) return c.json({ error: 'User not found' }, 404)

    // Require BOTH password and OTP to disable 2FA
    const pwHash = await hashPassword(password || '')
    if (pwHash !== user.password_hash) return c.json({ error: 'Incorrect password' }, 401)
    const otpValid = await verifyTOTP(String(token || '').trim(), user.totp_secret)
    if (!otpValid) return c.json({ error: 'Invalid 2FA code' }, 401)

    await DB.prepare(`UPDATE users SET totp_enabled=0, totp_secret=NULL, totp_verified_at=NULL WHERE id=?`)
      .bind(admin.userId).run()
    await auditLog(DB, c, '2fa_disabled', admin.userId, user.email, '2FA disabled')

    return c.json({ success: true })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// POST /api/admin/2fa/check — verify OTP during admin login (step 2)
app.post('/api/admin/2fa/check', async (c) => {
  try {
    const { DB } = c.env
    const body = await c.req.json()
    const { otp_token } = body

    // Accept temp_token from either Authorization header or body
    const authHeader = c.req.header('Authorization')
    const temp_token = authHeader?.replace('Bearer ', '').trim() || body.temp_token

    if (!temp_token || !otp_token) return c.json({ error: 'Missing fields' }, 400)

    // temp_token is a short-lived pre-2FA session token
    const session = await DB.prepare(`
      SELECT s.user_id, u.email, u.totp_secret, u.totp_enabled, u.is_admin,
             (u.first_name || ' ' || u.last_name) as name
      FROM sessions s JOIN users u ON s.user_id = u.id
      WHERE s.token=? AND s.expires_at > datetime('now') AND u.is_admin=1
    `).bind(temp_token).first<any>()

    if (!session) return c.json({ error: 'Session expired. Please log in again.' }, 401)
    if (!session.totp_enabled) return c.json({ error: '2FA not enabled' }, 400)

    const valid = await verifyTOTP(String(otp_token).trim(), session.totp_secret)
    if (!valid) {
      await auditLog(DB, c, '2fa_failed', session.user_id, session.email, 'Wrong OTP on admin login')
      return c.json({ error: 'Invalid authenticator code. Please try again.' }, 401)
    }

    // Extend session to full 7-day expiry now that 2FA is verified
    const fullExpiry = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    await DB.prepare(`UPDATE sessions SET expires_at=?, last_used_at=datetime('now') WHERE token=?`)
      .bind(fullExpiry, temp_token).run()
    await auditLog(DB, c, '2fa_success', session.user_id, session.email, 'Admin 2FA login successful')

    const user = { id: session.user_id, name: session.name, email: session.email, is_admin: session.is_admin }
    return c.json({ success: true, token: temp_token, user })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})

// GET /api/admin/login-audit — last 50 login events
// GET /api/admin/otp-lookup — admin can see recent OTPs (for when email delivery fails)
app.get('/api/admin/otp-lookup', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const email = c.req.query('email')
    let rows
    if (email) {
      rows = await DB.prepare(`
        SELECT email, code, purpose, expires_at, used, created_at FROM otp_codes
        WHERE email=? ORDER BY created_at DESC LIMIT 10
      `).bind(email).all()
    } else {
      rows = await DB.prepare(`
        SELECT email, code, purpose, expires_at, used, created_at FROM otp_codes
        WHERE used=0 AND expires_at > datetime('now')
        ORDER BY created_at DESC LIMIT 20
      `).all()
    }
    return c.json({ otps: rows.results || [] })
  } catch (e: any) {
    return c.json({ error: 'Failed', detail: e?.message }, 500)
  }
})

app.get('/api/admin/login-audit', async (c) => {
  const admin = await requireAdmin(c)
  if (!admin) return c.json({ error: 'Unauthorized' }, 401)
  try {
    const { DB } = c.env
    const rows = await DB.prepare(`
      SELECT id, email, ip_address, action, detail, created_at
      FROM login_audit ORDER BY created_at DESC LIMIT 50
    `).all()
    return c.json({ items: rows.results })
  } catch (e: any) {
    return c.json({ error: e?.message }, 500)
  }
})


// ─── ADMIN LOGIN PAGE ─────────────────────────────────────────────────────────
app.get('/admin/login', (c) => {
  c.header('Cache-Control', 'no-store, no-cache, must-revalidate')
  c.header('Pragma', 'no-cache')
  return c.html(baseHtml('Admin Login', `
    <div class="min-h-screen bg-gray-900 flex items-center justify-center px-4">
      <div class="w-full max-w-sm">
        <div class="text-center mb-8">
          <div class="inline-flex items-center justify-center w-16 h-16 bg-red-600 rounded-2xl mb-4 shadow-lg">
            <svg class="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"/>
            </svg>
          </div>
          <h1 class="text-2xl font-bold text-white">BazaarPK Admin</h1>
          <p class="text-gray-400 text-sm mt-1">Administrator access only</p>
        </div>

        <div class="bg-white rounded-2xl p-8 shadow-2xl">
          <div id="errorMsg" class="hidden bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm mb-4"></div>
          <div class="space-y-4">
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Email</label>
              <input id="email" type="email"
                class="w-full border border-gray-200 rounded-xl px-4 py-3 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                placeholder="admin@bazaarpk.com" autocomplete="username">
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1.5 uppercase tracking-wide">Password</label>
              <div class="relative">
                <input id="password" type="password"
                  class="w-full border border-gray-200 rounded-xl px-4 py-3 pr-10 text-sm focus:ring-2 focus:ring-red-500 outline-none"
                  placeholder="Enter admin password" autocomplete="current-password">
                <button type="button" onclick="togglePwd()" class="absolute right-3 top-3 text-gray-400 hover:text-gray-600">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                  </svg>
                </button>
              </div>
            </div>
            <button id="submitBtn" onclick="doAdminLogin()"
              class="w-full bg-red-600 text-white font-semibold py-3 rounded-xl hover:bg-red-700 transition-colors text-sm mt-2 flex items-center justify-center gap-2">
              <span id="btnText">Sign In</span>
            </button>
          </div>
          <p class="text-center text-xs text-gray-400 mt-4">
            <a href="/" class="hover:text-gray-600">← Back to BazaarPK</a>
          </p>
        </div>
      </div>
    </div>

    <script>
    localStorage.clear();
    sessionStorage.clear();

    var _failCount = 0;
    var _blockedUntil = 0;

    function showErr(msg) {
      var d = document.getElementById('errorMsg');
      d.textContent = msg; d.classList.remove('hidden');
    }
    function togglePwd() {
      var inp = document.getElementById('password');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    }

    async function doAdminLogin() {
      var now = Date.now();
      if (_blockedUntil > now) {
        showErr('Too many failed attempts. Please wait ' + Math.ceil((_blockedUntil - now) / 1000) + ' seconds.');
        return;
      }
      const btn = document.getElementById('submitBtn');
      const btnText = document.getElementById('btnText');
      const errDiv = document.getElementById('errorMsg');
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      if (!email || !password) { showErr('Please enter email and password.'); return; }
      btn.disabled = true;
      btnText.textContent = 'Signing in...';
      errDiv.classList.add('hidden');
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: {'Content-Type':'application/json'},
          body: JSON.stringify({ email, password })
        });
        const data = await res.json();
        if (!res.ok) {
          _failCount++;
          if (_failCount >= 5) { _blockedUntil = Date.now() + 15 * 60 * 1000; _failCount = 0; }
          showErr(data.error || 'Login failed. Check your credentials.');
          btn.disabled = false; btnText.textContent = 'Sign In'; return;
        }
        if (!data.user || !data.user.is_admin) {
          _failCount++;
          showErr('This account does not have admin access.');
          btn.disabled = false; btnText.textContent = 'Sign In'; return;
        }
        _failCount = 0;
        // Direct login — store token and redirect
        localStorage.setItem('bazaarpk_token', data.token);
        localStorage.setItem('bazaarpk_user', JSON.stringify(data.user));
        document.cookie = 'admin_token=' + data.token + '; path=/; max-age=604800; SameSite=Strict; Secure';
        window.location.href = '/admin';
      } catch(e) {
        showErr('Network error. Please try again.');
        btn.disabled = false; btnText.textContent = 'Sign In';
      }
    }

    // Allow Enter key to submit
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') doAdminLogin();
    });
    </script>
  `))
})

app.get('/admin', async (c) => {
  // Server-side auth check using cookie — no JS fetch needed
  const { DB } = c.env
  const cookieHeader = c.req.header('Cookie') || ''
  const tokenMatch = cookieHeader.match(/admin_token=([^;]+)/)
  const cookieToken = tokenMatch ? tokenMatch[1].trim() : null

  if (cookieToken) {
    try {
      const row = await DB.prepare(`
        SELECT u.id, u.is_admin, (u.first_name || ' ' || u.last_name) as name, u.email
        FROM sessions s JOIN users u ON s.user_id = u.id
        WHERE s.token = ? AND s.expires_at > datetime('now')
      `).bind(cookieToken).first<any>()
      if (!row || !row.is_admin) return c.redirect('/admin/login', 302)

      // Pre-load stats server-side — no JS API call needed
      const [usersR, listingsR, pendingR, activeR, rejectedR] = await Promise.all([
        DB.prepare(`SELECT COUNT(*) as c FROM users`).first<any>(),
        DB.prepare(`SELECT COUNT(*) as c FROM listings`).first<any>(),
        DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE photo_status='pending_review'`).first<any>(),
        DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE status='active' AND photo_status='approved'`).first<any>(),
        DB.prepare(`SELECT COUNT(*) as c FROM listings WHERE photo_status='rejected'`).first<any>(),
      ])
      const stats = {
        users: usersR?.c || 0,
        listings: listingsR?.c || 0,
        pending: pendingR?.c || 0,
        active: activeR?.c || 0,
        rejected: rejectedR?.c || 0,
      }

      // Pre-load pending listings server-side
      const pendingItems = await DB.prepare(`
        SELECT l.id, l.title, l.price, l.category, l.photos,
               (u.first_name || ' ' || u.last_name) as seller_name
        FROM listings l JOIN users u ON l.user_id = u.id
        WHERE l.photo_status='pending_review'
        ORDER BY l.created_at DESC LIMIT 5
      `).bind().all()

      return c.html(adminDashboardHtml(row.name, cookieToken, stats, pendingItems.results || []))
    } catch(e) {
      return c.redirect('/admin/login', 302)
    }
  }
  // No cookie — redirect to login
  return c.redirect('/admin/login', 302)
})

function adminDashboardHtml(adminName: string, adminToken: string, stats: any, pendingItems: any[]) {
  // Build pending list HTML server-side
  const pendingHtml = pendingItems.length === 0
    ? '<p class="text-sm text-gray-400 text-center py-4">🎉 No pending reviews — all caught up!</p>'
    : pendingItems.map((l: any) => {
        const photos = typeof l.photos === 'string' ? JSON.parse(l.photos || '[]') : (l.photos || [])
        const priceFormatted = l.price >= 100000
          ? 'Rs ' + (l.price/100000).toFixed(1) + ' Lac'
          : 'Rs ' + Number(l.price).toLocaleString('en-PK')
        return `<div class="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
          <div class="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center text-lg flex-shrink-0">
            ${photos[0] ? `<img src="${photos[0]}" class="w-full h-full object-cover rounded-lg">` : '📦'}
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-sm text-gray-900 truncate">${l.title}</p>
            <p class="text-xs text-gray-400">${l.seller_name} • ${l.category} • ${priceFormatted}</p>
          </div>
          <div class="flex gap-1.5">
            <button onclick="approveListing(${l.id})" class="bg-green-600 text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-green-700 font-medium">✓ Approve</button>
            <button onclick="openRejectModal(${l.id})" class="bg-red-500 text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-red-600 font-medium">✕ Reject</button>
          </div>
        </div>`
      }).join('')

  return baseHtml('Admin Dashboard', `
    ${navHtml()}
    <div class="min-h-screen bg-gray-50">
      <!-- NO loading spinner needed — server already verified -->  
      <div id="adminLoading" style="display:none">
        <div class="text-center">
          <div class="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
          <p class="text-sm text-gray-500">Checking admin access...</p>
        </div>
      </div>

      <!-- Admin Auth Gate -->
      <div id="adminAuthGate" style="display:none" class="flex items-center justify-center min-h-screen">
        <div class="text-center bg-white rounded-2xl p-10 shadow border border-gray-100 max-w-sm w-full mx-4">
          <div class="text-5xl mb-4">🔐</div>
          <h2 class="text-xl font-bold text-gray-900 mb-2">Admin Access Only</h2>
          <p class="text-gray-500 text-sm mb-5">You must be signed in as an administrator.</p>
          <a href="/admin/login" class="inline-block bg-red-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-red-700 w-full text-center">Sign In to Admin</a>
        </div>
      </div>

      <!-- Admin Dashboard Content — visible immediately, server already verified -->
      <div id="adminContent" style="display:block">
        <!-- Top Bar -->
        <div class="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-16 z-40">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
              <span class="text-white text-sm font-bold">A</span>
            </div>
            <div>
              <h1 class="font-bold text-gray-900 text-sm">BazaarPK Admin</h1>
              <p class="text-xs text-gray-500" id="adminWelcome">Logged in as ${adminName}</p>
            </div>
          </div>
          <div class="flex items-center gap-2">
            <a href="/" target="_blank" class="text-xs border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50 text-gray-600">View Site ↗</a>
            <button onclick="adminLogout()" class="text-xs border border-red-200 text-red-600 px-3 py-1.5 rounded-lg hover:bg-red-50">Sign Out</button>
          </div>
        </div>

        <!-- Tab Navigation -->
        <div class="bg-white border-b border-gray-200 px-6">
          <div class="flex gap-0 overflow-x-auto">
            ${[
              ['overview', '📊', 'Overview'],
              ['pending', '⏳', 'Pending Review'],
              ['listings', '📋', 'All Listings'],
              ['users', '👥', 'Users'],
              ['settings', '⚙️', 'Site Settings'],
              ['security', '🔐', 'Security'],
            ].map(([tab, icon, label]) => `
              <button onclick="switchTab('${tab}')" id="tab-${tab}"
                class="tab-btn flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium border-b-2 border-transparent text-gray-500 hover:text-gray-700 whitespace-nowrap transition-colors">
                ${icon} ${label}
              </button>`).join('')}
          </div>
        </div>

        <div class="max-w-7xl mx-auto px-4 py-6">

          <!-- OVERVIEW TAB -->
          <div id="tab-content-overview" class="tab-content">
            <div class="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
              <div class="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
                <div id="stat-users" class="text-3xl font-extrabold text-blue-600">${stats.users}</div>
                <div class="text-xs text-gray-500 mt-1">Total Users</div>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
                <div id="stat-listings" class="text-3xl font-extrabold text-green-600">${stats.listings}</div>
                <div class="text-xs text-gray-500 mt-1">Total Listings</div>
              </div>
              <div class="bg-white rounded-xl border border-orange-100 p-4 text-center shadow-sm border-2">
                <div id="stat-pending" class="text-3xl font-extrabold text-orange-500">${stats.pending}</div>
                <div class="text-xs text-gray-500 mt-1">Pending Review</div>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
                <div id="stat-active" class="text-3xl font-extrabold text-emerald-600">${stats.active}</div>
                <div class="text-xs text-gray-500 mt-1">Active Listings</div>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
                <div id="stat-rejected" class="text-3xl font-extrabold text-red-500">${stats.rejected}</div>
                <div class="text-xs text-gray-500 mt-1">Rejected</div>
              </div>
              <div class="bg-white rounded-xl border border-gray-100 p-4 text-center shadow-sm">
                <div id="stat-expired" class="text-3xl font-extrabold text-gray-400">${stats.expired || 0}</div>
                <div class="text-xs text-gray-500 mt-1">Expired</div>
              </div>
            </div>
            <div class="bg-white rounded-xl border border-orange-200 p-5 mb-4">
              <h3 class="font-bold text-gray-900 mb-1 flex items-center gap-2">⏳ Latest Pending Photo Reviews</h3>
              <p class="text-xs text-gray-500 mb-4">These listings are waiting for your photo approval before going live.</p>
              <div id="overview-pending-list">
                ${pendingHtml}
              </div>
              <button onclick="switchTab('pending')" class="mt-3 text-sm text-orange-600 font-semibold hover:underline">View all pending →</button>
            </div>
          </div>

          <!-- PENDING REVIEW TAB -->
          <div id="tab-content-pending" class="tab-content hidden">
            <div class="flex items-center justify-between mb-4">
              <h2 class="font-bold text-gray-900">📸 Photo Approval Queue</h2>
              <button onclick="loadPendingListings()" class="text-sm text-green-600 font-semibold hover:underline">↺ Refresh</button>
            </div>
            <div id="pending-listings-container">
              <div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-orange-400 border-t-transparent rounded-full animate-spin"></div></div>
            </div>
          </div>

          <!-- ALL LISTINGS TAB -->
          <div id="tab-content-listings" class="tab-content hidden">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <h2 class="font-bold text-gray-900">📋 All Listings</h2>
              <div class="flex gap-2">
                <input id="listings-search" type="text" placeholder="Search..." class="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-green-500 outline-none w-40">
                <select id="listings-filter" class="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                  <option value="all">All</option>
                  <option value="pending">Pending</option>
                  <option value="approved">Approved</option>
                  <option value="rejected">Rejected</option>
                  <option value="active">Active</option>
                  <option value="expired">Expired</option>
                </select>
                <button onclick="loadAllListings()" class="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700">Search</button>
              </div>
            </div>
            <div id="all-listings-container">
              <div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div></div>
            </div>
            <div id="listings-pagination" class="flex justify-center gap-2 mt-4"></div>
          </div>

          <!-- USERS TAB -->
          <div id="tab-content-users" class="tab-content hidden">
            <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <h2 class="font-bold text-gray-900">👥 All Users</h2>
              <div class="flex gap-2">
                <input id="users-search" type="text" placeholder="Search users..." class="border border-gray-200 rounded-lg px-3 py-1.5 text-sm focus:ring-2 focus:ring-green-500 outline-none w-48">
                <button onclick="loadUsers()" class="bg-green-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700">Search</button>
              </div>
            </div>
            <div id="users-container">
              <div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>
            </div>
            <div id="users-pagination" class="flex justify-center gap-2 mt-4"></div>
          </div>

          <!-- SETTINGS TAB -->
          <div id="tab-content-settings" class="tab-content hidden">
            <div class="flex items-center justify-between mb-4">
              <h2 class="font-bold text-gray-900">⚙️ Site Settings & Content Editor</h2>
              <span class="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">Changes apply immediately after save</span>
            </div>
            <div id="settings-container">
              <div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div></div>
            </div>
          </div>

          <!-- SECURITY TAB -->
          <div id="tab-content-security" class="tab-content hidden">
            <h2 class="font-bold text-gray-900 mb-6">🔐 Security Settings</h2>
            <div class="max-w-lg space-y-4">

              <!-- Two-Factor Authentication -->
              <div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm" id="twoFaCard">
                <div class="flex items-start justify-between mb-1">
                  <div>
                    <h3 class="font-bold text-gray-800">📱 Two-Factor Authentication (2FA)</h3>
                    <p class="text-xs text-gray-500 mt-0.5">Protect your admin account with Google Authenticator or any TOTP app.</p>
                  </div>
                  <span id="twoFaBadge" class="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-500">Loading…</span>
                </div>

                <!-- When 2FA is NOT enabled: setup flow -->
                <div id="twoFaSetup" class="hidden mt-4">
                  <div id="twoFaStep1" class="">
                    <p class="text-sm text-gray-600 mb-3">Click the button below to generate your QR code, then scan it with your Authenticator app.</p>
                    <button onclick="start2FASetup()" class="bg-green-600 hover:bg-green-700 text-white font-semibold py-2.5 px-5 rounded-xl text-sm transition-colors">
                      🔑 Set Up 2FA Now
                    </button>
                  </div>
                  <div id="twoFaStep2" class="hidden">
                    <p class="text-sm text-gray-700 font-semibold mb-2">Step 1 — Scan this QR code with your Authenticator app:</p>
                    <div class="flex flex-col items-center gap-3 bg-gray-50 rounded-xl p-4 mb-4">
                      <img id="twoFaQR" src="" alt="QR Code" class="w-44 h-44 border border-gray-200 rounded-lg">
                      <div>
                        <p class="text-xs text-gray-500 mb-1 text-center">Or enter manually:</p>
                        <div class="flex items-center gap-2 bg-white border border-gray-200 rounded-lg px-3 py-2">
                          <code id="twoFaSecret" class="text-xs font-mono text-gray-800 tracking-widest break-all"></code>
                          <button onclick="copySecret()" class="text-blue-500 hover:text-blue-700 text-xs font-semibold shrink-0">Copy</button>
                        </div>
                      </div>
                    </div>
                    <p class="text-sm text-gray-700 font-semibold mb-2">Step 2 — Enter the 6-digit code to confirm:</p>
                    <div class="flex gap-2">
                      <input id="twoFaConfirmCode" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6"
                        class="flex-1 border-2 border-gray-200 rounded-xl px-3 py-2.5 text-center text-xl font-mono font-bold tracking-widest focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                        placeholder="000000">
                      <button onclick="confirm2FASetup()" class="bg-green-600 hover:bg-green-700 text-white font-semibold px-5 rounded-xl text-sm transition-colors">Activate</button>
                    </div>
                    <div id="twoFaSetupMsg" class="text-sm mt-2 hidden"></div>
                  </div>
                </div>

                <!-- When 2FA IS enabled: disable flow -->
                <div id="twoFaDisable" class="hidden mt-4">
                  <div class="bg-green-50 border border-green-200 rounded-xl px-4 py-3 mb-4 flex items-center gap-3">
                    <svg class="w-5 h-5 text-green-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                    </svg>
                    <span class="text-sm text-green-700 font-medium">Your account is protected with 2FA ✓</span>
                  </div>
                  <p class="text-xs text-gray-500 mb-3">To disable 2FA, enter your current password and a valid authenticator code.</p>
                  <div class="space-y-2">
                    <input id="twoFaDisablePwd" type="password" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-red-500 outline-none" placeholder="Current password">
                    <input id="twoFaDisableCode" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="6"
                      class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-center text-lg font-mono font-bold tracking-widest focus:ring-2 focus:ring-red-500 outline-none"
                      placeholder="000000 (Authenticator code)">
                    <button onclick="disable2FA()" class="w-full bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-2.5 rounded-xl text-sm border border-red-200 transition-colors">
                      Disable 2FA
                    </button>
                    <div id="twoFaDisableMsg" class="text-sm hidden"></div>
                  </div>
                </div>
              </div>

              <!-- Change Password -->
              <div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
                <h3 class="font-bold text-gray-800 mb-1">🔑 Change Admin Password</h3>
                <p class="text-xs text-gray-500 mb-4">Use a strong password with uppercase, numbers and symbols.</p>
                <div class="space-y-3">
                  <div>
                    <label class="block text-xs font-semibold text-gray-600 mb-1">Current Password</label>
                    <input id="pwCurrent" type="password" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Enter current password">
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-gray-600 mb-1">New Password</label>
                    <input id="pwNew" type="password" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Min 8 chars, include uppercase & numbers">
                  </div>
                  <div>
                    <label class="block text-xs font-semibold text-gray-600 mb-1">Confirm New Password</label>
                    <input id="pwConfirm" type="password" class="w-full border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-blue-500 outline-none" placeholder="Repeat new password">
                  </div>
                  <div id="pwMsg" class="text-sm hidden"></div>
                  <button onclick="changeAdminPassword()" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl text-sm transition-colors">Update Password</button>
                </div>
              </div>

              <!-- Active Sessions -->
              <div class="bg-white rounded-xl border border-gray-100 p-6 shadow-sm">
                <h3 class="font-bold text-gray-800 mb-1">🖥️ Active Sessions</h3>
                <p class="text-xs text-gray-500 mb-4">Sign out of all other devices for security.</p>
                <button onclick="revokeAllSessions()" class="bg-red-50 hover:bg-red-100 text-red-600 font-semibold py-2.5 px-5 rounded-xl text-sm border border-red-200 transition-colors">Sign Out All Other Sessions</button>
                <div id="sessionMsg" class="text-sm mt-3 hidden"></div>
              </div>
            </div>
          </div>

        </div><!-- end max-w-7xl -->
      </div><!-- end adminContent -->
    </div>

    <!-- Reject Modal -->
    <div id="rejectModal" style="display:none" class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <h3 class="font-bold text-gray-900 mb-3">❌ Reject Listing</h3>
        <p class="text-sm text-gray-500 mb-3">Please provide a reason — it will be shown to the seller.</p>
        <textarea id="rejectReason" rows="3" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-red-500 outline-none resize-none mb-4" placeholder="e.g. Image contains inappropriate content, please resubmit with proper photos."></textarea>
        <div class="flex gap-3">
          <button onclick="confirmReject()" class="flex-1 bg-red-600 text-white font-semibold py-2.5 rounded-xl hover:bg-red-700 text-sm">Confirm Reject</button>
          <button onclick="closeRejectModal()" class="flex-1 border border-gray-200 text-gray-700 font-medium py-2.5 rounded-xl hover:bg-gray-50 text-sm">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Edit Listing Modal -->
    <div id="editModal" style="display:none" class="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div class="bg-white rounded-2xl p-6 w-full max-w-lg shadow-2xl max-h-[90vh] overflow-y-auto">
        <h3 class="font-bold text-gray-900 mb-4">✏️ Edit Listing</h3>
        <input type="hidden" id="editListingId">
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1">Title</label>
            <input id="editTitle" type="text" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1">Price (Rs)</label>
            <input id="editPrice" type="number" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
          </div>
          <div>
            <label class="block text-xs font-semibold text-gray-600 mb-1">Description</label>
            <textarea id="editDescription" rows="4" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none resize-none"></textarea>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Status</label>
              <select id="editStatus" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="sold">Sold</option>
                <option value="expired">Expired</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-semibold text-gray-600 mb-1">Featured</label>
              <select id="editFeatured" class="w-full border border-gray-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">
                <option value="0">No</option>
                <option value="1">Yes ⭐</option>
              </select>
            </div>
          </div>
        </div>
        <div class="flex gap-3 mt-5">
          <button onclick="confirmEdit()" class="flex-1 bg-green-600 text-white font-semibold py-2.5 rounded-xl hover:bg-green-700 text-sm">Save Changes</button>
          <button onclick="closeEditModal()" class="flex-1 border border-gray-200 text-gray-700 font-medium py-2.5 rounded-xl hover:bg-gray-50 text-sm">Cancel</button>
        </div>
      </div>
    </div>

    <script>
    // Token injected by server — no localStorage lookup needed
    const token = '${adminToken}';
    let rejectListingId = null;

    function authHeaders() { return { 'Authorization': 'Bearer ' + token, 'Content-Type': 'application/json' }; }

    function switchTab(tab) {
      document.querySelectorAll('.tab-content').forEach(el => el.classList.add('hidden'));
      document.querySelectorAll('.tab-btn').forEach(el => {
        el.classList.remove('border-green-600', 'text-green-600');
        el.classList.add('border-transparent', 'text-gray-500');
      });
      document.getElementById('tab-content-' + tab).classList.remove('hidden');
      const btn = document.getElementById('tab-' + tab);
      btn.classList.remove('border-transparent', 'text-gray-500');
      btn.classList.add('border-green-600', 'text-green-600');
      if (tab === 'pending') loadPendingListings();
      else if (tab === 'listings') loadAllListings();
      else if (tab === 'users') loadUsers();
      else if (tab === 'settings') loadSettings();
      else if (tab === 'security') load2FAStatus();
      // 'overview' needs no loader
    }

    function formatPrice(p) {
      if (p >= 10000000) return 'Rs ' + (p/10000000).toFixed(1) + ' Cr';
      if (p >= 100000) return 'Rs ' + (p/100000).toFixed(1) + ' Lac';
      return 'Rs ' + p.toLocaleString('en-PK');
    }

    function statusBadge(status, photoStatus) {
      if (status === 'expired') return '<span class="bg-gray-100 text-gray-500 text-xs px-2 py-0.5 rounded-full font-medium">⏰ Expired</span>';
      if (status === 'active') return '<span class="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">✅ Active</span>';
      const badges = {
        'approved': '<span class="bg-green-100 text-green-700 text-xs px-2 py-0.5 rounded-full font-medium">✅ Approved</span>',
        'pending_review': '<span class="bg-orange-100 text-orange-700 text-xs px-2 py-0.5 rounded-full font-medium animate-pulse">⏳ Pending Review</span>',
        'rejected': '<span class="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-medium">❌ Rejected</span>',
      };
      return badges[photoStatus] || badges['approved'];
    }

    // OVERVIEW
    async function loadOverview() {
      const res = await fetch('/api/admin/stats', { headers: authHeaders() });
      const data = await res.json();
      document.getElementById('stat-users').textContent = data.users;
      document.getElementById('stat-listings').textContent = data.listings;
      document.getElementById('stat-pending').textContent = data.pending_review;
      document.getElementById('stat-active').textContent = data.active_listings;
      document.getElementById('stat-rejected').textContent = data.rejected;
      document.getElementById('stat-expired').textContent = data.expired || 0;

      // Load latest 5 pending
      const pRes = await fetch('/api/admin/listings?filter=pending&page=1', { headers: authHeaders() });
      const pData = await pRes.json();
      const container = document.getElementById('overview-pending-list');
      if (!pData.items || pData.items.length === 0) {
        container.innerHTML = '<p class="text-sm text-gray-400 text-center py-4">🎉 No pending reviews — all caught up!</p>';
        return;
      }
      container.innerHTML = pData.items.slice(0,5).map(l => \`
        <div class="flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
          <div class="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center text-lg flex-shrink-0">
            \${l.photos && l.photos[0] ? \`<img src="\${l.photos[0]}" class="w-full h-full object-cover rounded-lg">\` : '📦'}
          </div>
          <div class="flex-1 min-w-0">
            <p class="font-semibold text-sm text-gray-900 truncate">\${l.title}</p>
            <p class="text-xs text-gray-400">\${l.seller_name} • \${l.category} • \${formatPrice(l.price)}</p>
          </div>
          <div class="flex gap-1.5">
            <button onclick="approveListing(\${l.id})" class="bg-green-600 text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-green-700 font-medium">✓ Approve</button>
            <button onclick="openRejectModal(\${l.id})" class="bg-red-500 text-white text-xs px-2.5 py-1.5 rounded-lg hover:bg-red-600 font-medium">✕ Reject</button>
          </div>
        </div>\`).join('');
    }

    // PENDING LISTINGS
    async function loadPendingListings() {
      const container = document.getElementById('pending-listings-container');
      container.innerHTML = '<div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-orange-400 border-t-transparent rounded-full animate-spin"></div></div>';
      try {
        const res = await fetch('/api/admin/listings?filter=pending&page=1', { headers: authHeaders() });
        const data = await res.json();
        if (!data.items || data.items.length === 0) {
          container.innerHTML = '<div class="text-center py-16 bg-white rounded-xl border border-gray-100"><p class="text-4xl mb-3">🎉</p><p class="text-gray-600 font-semibold">No listings pending review</p><p class="text-gray-400 text-sm mt-1">All listings have been reviewed!</p></div>';
          return;
        }
        container.innerHTML = data.items.map(l => \`
          <div class="bg-white rounded-xl border-2 border-orange-100 p-5 mb-4 shadow-sm">
            <div class="flex flex-col lg:flex-row gap-5">
              <div class="flex gap-2 flex-shrink-0">
                \${l.photos && l.photos.length > 0
                  ? l.photos.slice(0,4).map((p,i) => '<img src="'+p+'" class="w-20 h-20 object-cover rounded-lg border border-gray-200" alt="Photo '+(i+1)+'">').join('')
                  : '<div class="w-20 h-20 bg-gray-100 rounded-lg flex items-center justify-center text-3xl">📦</div>'}
              </div>
              <div class="flex-1">
                <div class="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <h3 class="font-bold text-gray-900">\${l.title}</h3>
                    <div class="flex flex-wrap gap-2 mt-1 text-xs text-gray-500">
                      <span class="bg-gray-100 px-2 py-0.5 rounded">\${l.category}</span>
                      <span class="bg-gray-100 px-2 py-0.5 rounded">📍 \${l.city}</span>
                      <span class="bg-green-50 text-green-700 px-2 py-0.5 rounded font-semibold">\${formatPrice(l.price)}</span>
                    </div>
                  </div>
                  \${statusBadge(l.status, l.photo_status)}
                </div>
                <div class="flex items-center gap-2 mb-3 text-sm">
                  <div class="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-xs">\${(l.seller_name||'?').charAt(0)}</div>
                  <span class="font-medium text-gray-800">\${l.seller_name}</span>
                  <span class="text-gray-400">·</span>
                  <span class="text-gray-500 text-xs">\${l.seller_email||''}</span>
                </div>
                <div class="flex flex-wrap gap-2">
                  <button onclick="approveListing(\${l.id})" class="bg-green-600 text-white text-sm px-4 py-2 rounded-xl hover:bg-green-700 font-semibold">✅ Approve</button>
                  <button onclick="openRejectModal(\${l.id})" class="bg-red-500 text-white text-sm px-4 py-2 rounded-xl hover:bg-red-600 font-semibold">❌ Reject</button>
                  <a href="/listings/\${l.id}" target="_blank" class="border border-gray-200 text-gray-700 text-sm px-4 py-2 rounded-xl hover:bg-gray-50 font-medium">👁 View</a>
                </div>
              </div>
            </div>
          </div>\`).join('');
      } catch(e) {
        container.innerHTML = '<p class="text-red-500 text-center py-8">Error loading listings: ' + e.message + '</p>';
      }
    }

    // ALL LISTINGS
    let allListingsPage = 1;
    async function loadAllListings(page) {
      allListingsPage = page || 1;
      const container = document.getElementById('all-listings-container');
      const filter = document.getElementById('listings-filter').value;
      const search = document.getElementById('listings-search').value;
      container.innerHTML = '<div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-green-500 border-t-transparent rounded-full animate-spin"></div></div>';
      try {
        const res = await fetch('/api/admin/listings?filter='+encodeURIComponent(filter)+'&search='+encodeURIComponent(search)+'&page='+allListingsPage, { headers: authHeaders() });
        const data = await res.json();
        if (!data.items || data.items.length === 0) {
          container.innerHTML = '<div class="text-center py-12 bg-white rounded-xl border border-gray-100"><p class="text-gray-500">No listings found</p></div>';
          document.getElementById('listings-pagination').innerHTML = '';
          return;
        }
        container.innerHTML = '<div class="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm"><table class="w-full text-sm"><thead class="bg-gray-50 border-b border-gray-100"><tr><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs">Listing</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs hidden md:table-cell">Seller</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs hidden lg:table-cell">Price</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs hidden lg:table-cell">Approved / Expiry</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs">Status</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs">Actions</th></tr></thead><tbody>' +
          data.items.map(l => {
            const photoImg = (l.photos && l.photos[0]) ? '<img src="'+l.photos[0]+'" class="w-full h-full object-cover">' : '📦';
            const approveBtn = l.photo_status === 'pending_review' ?
              '<div class="flex items-center gap-1"><input type="number" id="days-'+l.id+'" value="30" min="7" max="90" class="w-12 text-xs border border-gray-300 rounded px-1 py-0.5 text-center" title="Active days"><span class="text-xs text-gray-400">d</span>' +
              '<button onclick="approveListing('+l.id+')" class="bg-green-600 text-white text-xs px-2 py-1 rounded-lg hover:bg-green-700" title="Approve">✓</button>' +
              '<button onclick="openRejectModal('+l.id+')" class="bg-red-500 text-white text-xs px-2 py-1 rounded-lg hover:bg-red-600" title="Reject">✕</button></div>' : '';
            const approvedCell = l.approved_at ?
              '<p class="text-xs text-gray-500">✅ ' + new Date(l.approved_at).toLocaleDateString('en-PK',{day:'numeric',month:'short',year:'numeric'}) + '</p>' +
              (l.expires_at ?
                '<div class="flex items-center gap-1 mt-0.5">' +
                '<input type="date" id="expiry-'+l.id+'" value="' + l.expires_at.substring(0,10) + '" class="text-xs border border-gray-200 rounded px-1 py-0.5 text-orange-600 w-28">' +
                '<button onclick="updateExpiry(' + l.id + ')" class="text-xs bg-orange-500 text-white px-1.5 py-0.5 rounded hover:bg-orange-600">💾</button>' +
                '</div>' : '') +
              (l.repost_count >= 1 ? '<p class="text-xs text-purple-500 mt-0.5">♻ Reposted once</p>' : '') :
              '<p class="text-xs text-gray-300">Not yet approved</p>';
            const featuredBadge = l.featured ? '<span class="ml-1 text-xs bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">⭐</span>' : '';
            return '<tr class="border-b border-gray-50 hover:bg-gray-50">' +
              '<td class="px-4 py-3"><div class="flex items-center gap-2"><div class="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center text-base flex-shrink-0 overflow-hidden">'+photoImg+'</div><div class="min-w-0"><p class="font-medium text-gray-900 truncate max-w-[180px]">'+l.title+'</p><p class="text-xs text-gray-400">'+l.category+' · '+l.city+'</p></div></div></td>' +
              '<td class="px-4 py-3 hidden md:table-cell"><p class="font-medium text-gray-700 text-xs">'+(l.seller_name||'')+'</p><p class="text-gray-400 text-xs">'+(l.seller_email||'')+'</p></td>' +
              '<td class="px-4 py-3 hidden lg:table-cell"><span class="font-semibold text-green-700">'+formatPrice(l.price)+'</span></td>' +
              '<td class="px-4 py-3 hidden lg:table-cell">'+approvedCell+'</td>' +
              '<td class="px-4 py-3">'+statusBadge(l.status, l.photo_status)+featuredBadge+'</td>' +
              '<td class="px-4 py-3"><div class="flex gap-1">'+approveBtn+
                '<button class="edit-btn border border-blue-200 text-blue-700 text-xs px-2 py-1 rounded-lg hover:bg-blue-50" title="Edit" data-id="'+l.id+'" data-title="'+encodeURIComponent(l.title||'')+'" data-price="'+l.price+'" data-desc="'+encodeURIComponent(l.description||'')+'" data-status="'+l.status+'" data-featured="'+(l.featured?1:0)+'">✏️</button>' +
                '<button onclick="deleteListing('+l.id+')" class="border border-red-200 text-red-500 text-xs px-2 py-1 rounded-lg hover:bg-red-50" title="Delete">🗑</button>' +
              '</div></td></tr>';
          }).join('') + '</tbody></table></div>';
        const pag = document.getElementById('listings-pagination');
        pag.innerHTML = data.pages > 1 ? Array.from({length: data.pages}, (_,i) => i+1).map(p =>
          '<button onclick="loadAllListings('+p+')" class="w-8 h-8 rounded-lg text-xs font-medium '+(p===allListingsPage?'bg-green-600 text-white':'bg-white border border-gray-200 text-gray-700 hover:bg-green-50')+'">'+p+'</button>'
        ).join('') : '';
      } catch(e) {
        container.innerHTML = '<p class="text-red-500 text-center py-8">Error: ' + e.message + '</p>';
      }
    }

    document.getElementById('listings-search').addEventListener('keyup', e => { if(e.key==='Enter') loadAllListings(); });
    document.getElementById('all-listings-container').addEventListener('click', function(e) {
      const btn = e.target.closest('.edit-btn');
      if (!btn) return;
      const id = btn.dataset.id;
      const title = decodeURIComponent(btn.dataset.title || '');
      const price = btn.dataset.price;
      const desc = decodeURIComponent(btn.dataset.desc || '');
      const status = btn.dataset.status;
      const featured = btn.dataset.featured;
      openEditModal(id, title, price, desc, status, featured);
    });

    // USERS
    let usersPage = 1;
    async function loadUsers(page) {
      usersPage = page || 1;
      const container = document.getElementById('users-container');
      const search = document.getElementById('users-search').value;
      container.innerHTML = '<div class="flex items-center justify-center py-12"><div class="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div></div>';
      const res = await fetch(\`/api/admin/users?search=\${encodeURIComponent(search)}&page=\${usersPage}\`, { headers: authHeaders() });
      const data = await res.json();
      if (!data.users || data.users.length === 0) {
        container.innerHTML = '<div class="text-center py-12 bg-white rounded-xl border border-gray-100"><p class="text-gray-500">No users found</p></div>';
        return;
      }
      container.innerHTML = '<div class="bg-white rounded-xl border border-gray-100 overflow-hidden shadow-sm"><table class="w-full text-sm"><thead class="bg-gray-50 border-b border-gray-100"><tr><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs">User</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs hidden md:table-cell">Contact</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs hidden lg:table-cell">Ads</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs">Status</th><th class="text-left px-4 py-3 font-semibold text-gray-600 text-xs">Actions</th></tr></thead><tbody>' +
        data.users.map(u => \`
          <tr class="border-b border-gray-50 hover:bg-gray-50">
            <td class="px-4 py-3">
              <div class="flex items-center gap-2">
                <div class="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-700 font-bold text-sm flex-shrink-0">\${u.name?.charAt(0)||'?'}</div>
                <div>
                  <p class="font-semibold text-gray-900 text-xs">\${u.name}</p>
                  <p class="text-gray-400 text-xs">\${u.city || 'N/A'}</p>
                </div>
              </div>
            </td>
            <td class="px-4 py-3 hidden md:table-cell">
              <p class="text-xs text-gray-600">\${u.email}</p>
              <p class="text-xs text-gray-400">\${u.phone||'–'}</p>
            </td>
            <td class="px-4 py-3 hidden lg:table-cell text-xs">
              <span class="font-semibold">\${u.total_ads||0}</span> total · <span class="text-green-600 font-semibold">\${u.active_ads||0}</span> active
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-col gap-1">
                \${u.cnic_verified ? '<span class="text-xs bg-green-100 text-green-700 px-1.5 py-0.5 rounded-full">✅ Verified</span>' : '<span class="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">⏳ Unverified</span>'}
                \${u.is_admin ? '<span class="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full mt-0.5">👑 Admin</span>' : ''}
              </div>
            </td>
            <td class="px-4 py-3">
              <div class="flex gap-1">
                <button onclick="toggleVerify(\${u.id}, \${u.cnic_verified})" class="border text-xs px-2 py-1 rounded-lg \${u.cnic_verified?'border-gray-200 text-gray-500 hover:bg-gray-50':'border-green-200 text-green-600 hover:bg-green-50'}" title="\${u.cnic_verified?'Remove verification':'Verify seller'}">\${u.cnic_verified?'Unverify':'✅ Verify'}</button>
              </div>
            </td>
          </tr>\`).join('') + '</tbody></table></div>';

      const pag = document.getElementById('users-pagination');
      pag.innerHTML = data.pages > 1 ? Array.from({length: data.pages}, (_,i) => i+1).map(p =>
        \`<button onclick="loadUsers(\${p})" class="w-8 h-8 rounded-lg text-xs font-medium \${p===usersPage?'bg-blue-600 text-white':'bg-white border border-gray-200 text-gray-700 hover:bg-blue-50'}">\${p}</button>\`
      ).join('') : '';
    }

    document.getElementById('users-search').addEventListener('keyup', e => { if(e.key==='Enter') loadUsers(); });

    // SETTINGS
    async function loadSettings() {
      const container = document.getElementById('settings-container');
      const res = await fetch('/api/admin/settings', { headers: authHeaders() });
      const data = await res.json();
      if (!data.settings) { container.innerHTML = '<p class="text-red-500 text-sm">Failed to load settings</p>'; return; }
      container.innerHTML = '<div class="grid grid-cols-1 md:grid-cols-2 gap-4">' +
        data.settings.map(s => \`
          <div class="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
            <label class="block text-xs font-bold text-gray-600 mb-1.5">\${s.label}</label>
            \${s.value.length > 80
              ? \`<textarea id="setting-\${s.key}" rows="3" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none resize-none">\${s.value}</textarea>\`
              : \`<input id="setting-\${s.key}" type="text" value="\${s.value.replace(/"/g,'&quot;')}" class="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-green-500 outline-none">\`
            }
            <button onclick="saveSetting('\${s.key}')" class="mt-2 bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg hover:bg-green-700 font-medium">Save</button>
            <span id="setting-\${s.key}-status" class="ml-2 text-xs text-gray-400"></span>
          </div>\`).join('') + '</div>';
    }

    async function saveSetting(key) {
      const el = document.getElementById('setting-' + key);
      const status = document.getElementById('setting-' + key + '-status');
      const value = el.value || el.textContent;
      status.textContent = 'Saving...';
      status.className = 'ml-2 text-xs text-gray-400';
      const res = await fetch('/api/admin/settings', {
        method: 'PUT', headers: authHeaders(),
        body: JSON.stringify({ key, value })
      });
      if (res.ok) { status.textContent = '✅ Saved!'; status.className = 'ml-2 text-xs text-green-600'; }
      else { status.textContent = '❌ Failed'; status.className = 'ml-2 text-xs text-red-500'; }
      setTimeout(() => { status.textContent = ''; }, 3000);
    }

    // APPROVE / REJECT ACTIONS
    async function updateExpiry(id) {
      const input = document.getElementById('expiry-' + id);
      const dateVal = input ? input.value : null;
      if (!dateVal) return;
      const expiresAt = new Date(dateVal).toISOString();
      const isActive = new Date(dateVal) > new Date();
      const body = { expires_at: expiresAt };
      if (isActive) body.status = 'active';
      const res = await fetch('/api/admin/listings/' + id, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(body) });
      if (res.ok) showToast(isActive ? '✅ Listing reactivated with new expiry!' : '⏱ Expiry date updated', 'green');
      else showToast('❌ Failed to update expiry', 'red');
      loadAllListings(allListingsPage);
    }
    async function approveListing(id) {
      const daysInput = document.getElementById('days-' + id);
      const days = daysInput ? (parseInt(daysInput.value) || 30) : 30;
      const res = await fetch(\`/api/admin/listings/\${id}/approve\`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ active_days: days }) });
      if (res.ok) { showToast('✅ Listing approved — active for ' + days + ' days!', 'green'); loadOverview(); loadPendingListings(); if (!document.getElementById('tab-content-listings').classList.contains('hidden')) loadAllListings(); }
      else { const d = await res.json(); showToast('❌ ' + (d.error || 'Failed to approve'), 'red'); }
    }

    function openRejectModal(id) {
      rejectListingId = id;
      document.getElementById('rejectReason').value = '';
      document.getElementById('rejectModal').style.display = 'flex';
    }
    function closeRejectModal() { document.getElementById('rejectModal').style.display = 'none'; rejectListingId = null; }

    async function confirmReject() {
      const reason = document.getElementById('rejectReason').value.trim();
      if (!reason) { alert('Please enter a rejection reason.'); return; }
      const res = await fetch(\`/api/admin/listings/\${rejectListingId}/reject\`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ reason }) });
      if (res.ok) { closeRejectModal(); showToast('Listing rejected — seller will be notified.', 'red'); loadOverview(); loadPendingListings(); if (!document.getElementById('tab-content-listings').classList.contains('hidden')) loadAllListings(); }
      else showToast('❌ Failed to reject', 'red');
    }

    // EDIT LISTING
    function openEditModal(id, title, price, description, status, featured) {
      document.getElementById('editListingId').value = id;
      document.getElementById('editTitle').value = title;
      document.getElementById('editPrice').value = price;
      document.getElementById('editDescription').value = description;
      document.getElementById('editStatus').value = status;
      document.getElementById('editFeatured').value = featured;
      document.getElementById('editModal').style.display = 'flex';
    }
    function closeEditModal() { document.getElementById('editModal').style.display = 'none'; }

    async function confirmEdit() {
      const id = document.getElementById('editListingId').value;
      const body = {
        title: document.getElementById('editTitle').value,
        price: parseInt(document.getElementById('editPrice').value),
        description: document.getElementById('editDescription').value,
        status: document.getElementById('editStatus').value,
        featured: parseInt(document.getElementById('editFeatured').value),
      };
      const res = await fetch(\`/api/admin/listings/\${id}\`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify(body) });
      if (res.ok) { closeEditModal(); showToast('✅ Listing updated!', 'green'); loadAllListings(); loadOverview(); }
      else showToast('❌ Failed to update listing', 'red');
    }

    // DELETE LISTING
    async function deleteListing(id) {
      if (!confirm('Delete this listing permanently? This cannot be undone.')) return;
      const res = await fetch(\`/api/admin/listings/\${id}\`, { method: 'DELETE', headers: authHeaders() });
      if (res.ok) { showToast('🗑 Listing deleted.', 'red'); loadAllListings(); loadOverview(); }
      else showToast('❌ Failed to delete', 'red');
    }

    // VERIFY USER
    async function toggleVerify(id, current) {
      const res = await fetch(\`/api/admin/users/\${id}\`, { method: 'PUT', headers: authHeaders(), body: JSON.stringify({ cnic_verified: !current }) });
      if (res.ok) { showToast(current ? 'Verification removed' : '✅ User verified!', current ? 'red' : 'green'); loadUsers(usersPage); }
      else showToast('❌ Failed', 'red');
    }

    // TOAST
    function showToast(msg, color) {
      const t = document.createElement('div');
      const colors = { green: 'bg-green-600', red: 'bg-red-600', blue: 'bg-blue-600' };
      t.className = \`fixed bottom-5 right-5 \${colors[color]||'bg-gray-800'} text-white px-5 py-3 rounded-xl shadow-lg text-sm font-medium z-50 transition-all\`;
      t.textContent = msg;
      document.body.appendChild(t);
      setTimeout(() => t.remove(), 3000);
    }

    function adminLogout() {
      fetch('/api/auth/logout', { method: 'POST', headers: authHeaders() });
      localStorage.clear();
      sessionStorage.clear();
      // Clear admin cookie
      document.cookie = 'admin_token=; path=/; max-age=0';
      window.location.href = '/admin/login';
    }

    // CHANGE ADMIN PASSWORD
    async function changeAdminPassword() {
      const current = document.getElementById('pwCurrent').value.trim();
      const newPw = document.getElementById('pwNew').value.trim();
      const confirm = document.getElementById('pwConfirm').value.trim();
      const msg = document.getElementById('pwMsg');
      msg.className = 'text-sm mt-2';
      if (!current || !newPw || !confirm) {
        msg.textContent = '⚠️ All fields are required.';
        msg.className = 'text-sm mt-2 text-orange-500';
        msg.classList.remove('hidden');
        return;
      }
      if (newPw.length < 8) {
        msg.textContent = '⚠️ New password must be at least 8 characters.';
        msg.className = 'text-sm mt-2 text-orange-500';
        msg.classList.remove('hidden');
        return;
      }
      if (newPw !== confirm) {
        msg.textContent = '❌ New passwords do not match.';
        msg.className = 'text-sm mt-2 text-red-500';
        msg.classList.remove('hidden');
        return;
      }
      msg.textContent = 'Updating...';
      msg.className = 'text-sm mt-2 text-gray-400';
      msg.classList.remove('hidden');
      try {
        const res = await fetch('/api/admin/change-password', {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ current_password: current, new_password: newPw })
        });
        const data = await res.json();
        if (res.ok) {
          msg.textContent = '✅ Password updated successfully! Please sign in again.';
          msg.className = 'text-sm mt-2 text-green-600';
          document.getElementById('pwCurrent').value = '';
          document.getElementById('pwNew').value = '';
          document.getElementById('pwConfirm').value = '';
          setTimeout(() => adminLogout(), 2500);
        } else {
          msg.textContent = '❌ ' + (data.error || 'Failed to update password');
          msg.className = 'text-sm mt-2 text-red-500';
        }
      } catch(e) {
        msg.textContent = '❌ Network error. Please try again.';
        msg.className = 'text-sm mt-2 text-red-500';
      }
    }

    // ── 2FA SETUP / MANAGEMENT ───────────────────────────────────────────────
    var _twoFaSecret = '';

    async function load2FAStatus() {
      try {
        // Use GET status endpoint — read-only, never regenerates the secret
        const res = await fetch('/api/admin/2fa/status', { headers: authHeaders() });
        const data = await res.json();
        const badge = document.getElementById('twoFaBadge');
        const setupDiv = document.getElementById('twoFaSetup');
        const disableDiv = document.getElementById('twoFaDisable');
        if (data.enabled) {
          badge.textContent = '✅ Enabled';
          badge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-green-100 text-green-700';
          setupDiv.classList.add('hidden');
          disableDiv.classList.remove('hidden');
        } else {
          badge.textContent = '⚠️ Not Enabled';
          badge.className = 'text-xs font-semibold px-2.5 py-1 rounded-full bg-yellow-100 text-yellow-700';
          setupDiv.classList.remove('hidden');
          disableDiv.classList.add('hidden');
          // Reset setup to step 1 — user must click "Set Up 2FA Now" to get QR
          document.getElementById('twoFaStep1').classList.remove('hidden');
          document.getElementById('twoFaStep2').classList.add('hidden');
        }
      } catch(e) {
        console.error('load2FAStatus error', e);
      }
    }

    async function start2FASetup() {
      const btn = event.target;
      btn.disabled = true; btn.textContent = '⏳ Generating…';
      try {
        const res = await fetch('/api/admin/2fa/setup', { method: 'POST', headers: authHeaders() });
        const data = await res.json();
        if (!res.ok) { alert(data.error || 'Failed to start 2FA setup'); btn.disabled = false; btn.textContent = '🔑 Set Up 2FA Now'; return; }
        _twoFaSecret = data.secret;
        // Use qrserver.com for reliable QR rendering
        const qrImg = document.getElementById('twoFaQR');
        qrImg.src = data.qrUrl;
        qrImg.onerror = function() {
          // Fallback: generate QR link as text
          qrImg.style.display = 'none';
          var fb = document.createElement('p');
          fb.className = 'text-xs text-red-500 text-center';
          fb.textContent = 'QR failed to load — use the secret key below to add manually.';
          qrImg.parentNode.insertBefore(fb, qrImg.nextSibling);
        };
        document.getElementById('twoFaSecret').textContent = data.secret;
        document.getElementById('twoFaStep1').classList.add('hidden');
        document.getElementById('twoFaStep2').classList.remove('hidden');
        setTimeout(function(){ document.getElementById('twoFaConfirmCode').focus(); }, 100);
      } catch(e) {
        alert('Network error. Please try again.');
        btn.disabled = false; btn.textContent = '🔑 Set Up 2FA Now';
      }
    }

    function copySecret() {
      navigator.clipboard.writeText(_twoFaSecret).then(function() {
        var btn = event.target; btn.textContent = 'Copied!';
        setTimeout(function(){ btn.textContent = 'Copy'; }, 2000);
      });
    }

    async function confirm2FASetup() {
      const code = document.getElementById('twoFaConfirmCode').value.trim().replace(/\D/g,'');
      const msg = document.getElementById('twoFaSetupMsg');
      if (!code || code.length !== 6) {
        msg.textContent = '⚠️ Please enter the 6-digit code from your app.';
        msg.className = 'text-sm mt-2 text-orange-500'; msg.classList.remove('hidden'); return;
      }
      msg.textContent = 'Verifying...'; msg.className = 'text-sm mt-2 text-gray-400'; msg.classList.remove('hidden');
      try {
        const res = await fetch('/api/admin/2fa/verify', {
          method: 'POST', headers: authHeaders(),
          body: JSON.stringify({ token: code })
        });
        const data = await res.json();
        if (res.ok) {
          msg.textContent = '✅ 2FA enabled! You will need this code on every admin login.';
          msg.className = 'text-sm mt-2 text-green-600';
          setTimeout(function(){ load2FAStatus(); }, 1800);
        } else {
          msg.textContent = '❌ ' + (data.error || 'Invalid code');
          msg.className = 'text-sm mt-2 text-red-500';
          document.getElementById('twoFaConfirmCode').value = '';
        }
      } catch(e) {
        msg.textContent = '❌ Network error.'; msg.className = 'text-sm mt-2 text-red-500';
      }
    }

    async function disable2FA() {
      const pwd = document.getElementById('twoFaDisablePwd').value;
      const code = document.getElementById('twoFaDisableCode').value.trim().replace(/\D/g,'');
      const msg = document.getElementById('twoFaDisableMsg');
      if (!pwd || !code || code.length !== 6) {
        msg.textContent = '⚠️ Enter your current password and authenticator code.';
        msg.className = 'text-sm text-orange-500'; msg.classList.remove('hidden'); return;
      }
      if (!confirm('Are you sure you want to disable 2FA? Your account will be less secure.')) return;
      msg.textContent = 'Disabling...'; msg.className = 'text-sm text-gray-400'; msg.classList.remove('hidden');
      try {
        const res = await fetch('/api/admin/2fa/disable', {
          method: 'POST', headers: authHeaders(),
          body: JSON.stringify({ password: pwd, token: code })
        });
        const data = await res.json();
        if (res.ok) {
          msg.textContent = '✅ 2FA disabled.'; msg.className = 'text-sm text-green-600';
          setTimeout(function(){ load2FAStatus(); }, 1500);
        } else {
          msg.textContent = '❌ ' + (data.error || 'Failed');
          msg.className = 'text-sm text-red-500';
        }
      } catch(e) {
        msg.textContent = '❌ Network error.'; msg.className = 'text-sm text-red-500';
      }
    }

    // Auto-submit 2FA confirm when 6 digits typed
    document.addEventListener('DOMContentLoaded', function() {
      var c1 = document.getElementById('twoFaConfirmCode');
      if (c1) c1.addEventListener('input', function(){ this.value=this.value.replace(/\D/g,'').slice(0,6); if(this.value.length===6) setTimeout(confirm2FASetup,200); });
      var c2 = document.getElementById('twoFaDisableCode');
      if (c2) c2.addEventListener('input', function(){ this.value=this.value.replace(/\D/g,'').slice(0,6); });
    });

    // REVOKE ALL SESSIONS
    async function revokeAllSessions() {
      if (!confirm('Sign out of all other active sessions?')) return;
      const msg = document.getElementById('sessionMsg');
      msg.textContent = 'Revoking sessions...';
      msg.className = 'text-sm mt-3 text-gray-400';
      msg.classList.remove('hidden');
      try {
        const res = await fetch('/api/admin/revoke-sessions', { method: 'POST', headers: authHeaders() });
        const data = await res.json();
        if (res.ok) {
          msg.textContent = '✅ All other sessions have been revoked (' + (data.revoked || 0) + ' sessions).';
          msg.className = 'text-sm mt-3 text-green-600';
        } else {
          msg.textContent = '❌ ' + (data.error || 'Failed');
          msg.className = 'text-sm mt-3 text-red-500';
        }
      } catch(e) {
        msg.textContent = '❌ Network error.';
        msg.className = 'text-sm mt-3 text-red-500';
      }
    }

    // Close modals on backdrop click
    document.getElementById('rejectModal').addEventListener('click', e => { if(e.target===e.currentTarget) closeRejectModal(); });
    document.getElementById('editModal').addEventListener('click', e => { if(e.target===e.currentTarget) closeEditModal(); });

    // Server already rendered stats and pending — just activate the overview tab
    switchTab('overview');
    </script>
  `)
}

// ─── PRIVACY POLICY ──────────────────────────────────────────────────────────
app.get('/privacy', (c) => {
  return c.html(baseHtml('Privacy Policy', `
    ${navHtml()}
    <div class="max-w-3xl mx-auto px-4 py-12">
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
        <h1 class="text-3xl font-extrabold text-gray-900 mb-2">Privacy Policy</h1>
        <p class="text-sm text-gray-400 mb-8">Last updated: April 2026</p>

        <div class="space-y-7 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">1. Information We Collect</h2>
            <p>When you register or use BazaarPK.com, we collect the following information:</p>
            <ul class="list-disc list-inside mt-2 space-y-1 text-gray-600">
              <li>Full name, email address, phone number, and city</li>
              <li>Listings you post including photos, descriptions, and pricing</li>
              <li>Device information and IP address for security purposes</li>
              <li>Communications via our platform's messaging features</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">2. How We Use Your Information</h2>
            <ul class="list-disc list-inside space-y-1 text-gray-600">
              <li>To create and manage your account</li>
              <li>To display your listings to potential buyers</li>
              <li>To verify your identity when needed</li>
              <li>To detect and prevent fraud and spam</li>
              <li>To send important service notifications</li>
              <li>To improve the platform based on usage patterns</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">3. Data Sharing</h2>
            <p>We do <strong>not</strong> sell your personal data to third parties. We may share limited information with:</p>
            <ul class="list-disc list-inside mt-2 space-y-1 text-gray-600">
              <li>Our hosting and infrastructure providers, for security and service delivery</li>
              <li>Law enforcement agencies when legally required</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">4. Data Security</h2>
            <p>Your data is encrypted in transit via HTTPS/TLS. Passwords are stored as salted hashes — never in plain text. Access to user data is restricted to authorised administrators only.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">5. Cookies</h2>
            <p>We use essential session cookies to keep you logged in. We do not use advertising or tracking cookies. You can clear cookies at any time via your browser settings.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">6. Your Rights</h2>
            <ul class="list-disc list-inside space-y-1 text-gray-600">
              <li>Request a copy of the data we hold about you</li>
              <li>Request deletion of your account and data</li>
              <li>Correct inaccurate personal information</li>
            </ul>
            <p class="mt-2">Contact us at <a href="mailto:hello@bazaarpk.com" class="text-green-600 hover:underline">hello@bazaarpk.com</a> for any data requests.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">7. Changes to This Policy</h2>
            <p>We may update this policy from time to time. Continued use of the platform after changes constitutes acceptance of the updated policy.</p>
          </section>
        </div>
      </div>
    </div>
    ${footerHtml}
  `))
})

// ─── TERMS OF SERVICE ────────────────────────────────────────────────────────
app.get('/terms', (c) => {
  return c.html(baseHtml('Terms of Service', `
    ${navHtml()}
    <div class="max-w-3xl mx-auto px-4 py-12">
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
        <h1 class="text-3xl font-extrabold text-gray-900 mb-2">Terms of Service</h1>
        <p class="text-sm text-gray-400 mb-8">Last updated: April 2026</p>

        <div class="space-y-7 text-gray-700 text-sm leading-relaxed">
          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">1. Acceptance of Terms</h2>
            <p>By accessing or using BazaarPK.com, you agree to be bound by these Terms of Service. If you do not agree, please do not use the platform.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">2. Eligibility</h2>
            <ul class="list-disc list-inside space-y-1 text-gray-600">
              <li>You must be at least 18 years old to use this platform</li>
              <li>You must provide accurate and truthful registration information</li>
              <li>One account per person — multiple accounts are not permitted</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">3. Listing Rules</h2>
            <ul class="list-disc list-inside space-y-1 text-gray-600">
              <li>All listings must include at least one real photo of the actual item</li>
              <li>Listings must be accurate — misleading descriptions are prohibited</li>
              <li>Prohibited items: weapons, drugs, counterfeit goods, stolen property, adult content</li>
              <li>Each user may post up to 4 free ads per category per month</li>
              <li>Listings expire after 30 days and must be renewed</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">4. User Conduct</h2>
            <ul class="list-disc list-inside space-y-1 text-gray-600">
              <li>Do not harass, threaten, or abuse other users</li>
              <li>Do not post spam or duplicate listings</li>
              <li>Do not attempt to hack, scrape, or disrupt the platform</li>
              <li>Report suspicious activity to our support team</li>
            </ul>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">5. Transactions</h2>
            <p>BazaarPK.com is a listing platform only. We are not party to any transaction between buyers and sellers. We strongly recommend meeting in person, inspecting items before paying, and following the guidance on our <a href="/safety" class="text-green-600 hover:underline">Safety Tips</a> page. We are not liable for losses arising from private transactions.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">6. Account Termination</h2>
            <p>We reserve the right to suspend or permanently ban accounts that violate these terms, post fraudulent listings, or engage in harmful behaviour — without prior notice.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">7. Limitation of Liability</h2>
            <p>BazaarPK.com provides the platform "as is". We are not responsible for the accuracy of listings, conduct of users, or outcomes of transactions. Use at your own risk.</p>
          </section>

          <section>
            <h2 class="text-lg font-bold text-gray-900 mb-2">8. Contact</h2>
            <p>Questions about these terms? Email us at <a href="mailto:hello@bazaarpk.com" class="text-green-600 hover:underline">hello@bazaarpk.com</a></p>
          </section>
        </div>
      </div>
    </div>
    ${footerHtml}
  `))
})

// ─── SAFETY TIPS ─────────────────────────────────────────────────────────────
app.get('/safety', (c) => {
  return c.html(baseHtml('Safety Tips', `
    ${navHtml()}
    <div class="max-w-3xl mx-auto px-4 py-12">
      <div class="bg-white rounded-2xl border border-gray-100 shadow-sm p-8">
        <h1 class="text-3xl font-extrabold text-gray-900 mb-2">🛡️ Safety Tips</h1>
        <p class="text-gray-500 mb-8">Stay safe when buying and selling on BazaarPK.com</p>

        <div class="space-y-6">

          <div class="bg-blue-50 border border-blue-100 rounded-xl p-5">
            <h2 class="text-base font-bold text-blue-800 mb-3">🛒 For Buyers</h2>
            <ul class="space-y-2 text-sm text-blue-700">
              <li class="flex items-start gap-2"><span class="text-blue-500 font-bold mt-0.5">✓</span> Always view the item in person before paying</li>
              <li class="flex items-start gap-2"><span class="text-blue-500 font-bold mt-0.5">✓</span> Meet in a public, well-lit location (e.g. a busy café or shopping mall)</li>
              <li class="flex items-start gap-2"><span class="text-blue-500 font-bold mt-0.5">✓</span> For high-value items, bring a friend and meet in a busy, public place</li>
              <li class="flex items-start gap-2"><span class="text-blue-500 font-bold mt-0.5">✓</span> Check the seller's verified badge and rating before sending any payment</li>
              <li class="flex items-start gap-2"><span class="text-red-500 font-bold mt-0.5">✗</span> Never pay in advance for something you haven't seen</li>
              <li class="flex items-start gap-2"><span class="text-red-500 font-bold mt-0.5">✗</span> Never send money via Western Union, Easypaisa to strangers without verification</li>
              <li class="flex items-start gap-2"><span class="text-red-500 font-bold mt-0.5">✗</span> Ignore deals that seem too good to be true — they usually are</li>
            </ul>
          </div>

          <div class="bg-green-50 border border-green-100 rounded-xl p-5">
            <h2 class="text-base font-bold text-green-800 mb-3">📦 For Sellers</h2>
            <ul class="space-y-2 text-sm text-green-700">
              <li class="flex items-start gap-2"><span class="text-green-600 font-bold mt-0.5">✓</span> Upload real, clear photos of your actual item</li>
              <li class="flex items-start gap-2"><span class="text-green-600 font-bold mt-0.5">✓</span> Write an honest, detailed description</li>
              <li class="flex items-start gap-2"><span class="text-green-600 font-bold mt-0.5">✓</span> Meet buyers in public places — never invite strangers to your home</li>
              <li class="flex items-start gap-2"><span class="text-green-600 font-bold mt-0.5">✓</span> Verify payment has cleared before handing over the item</li>
              <li class="flex items-start gap-2"><span class="text-red-500 font-bold mt-0.5">✗</span> Do not share your bank PIN, OTP, or password with anyone</li>
              <li class="flex items-start gap-2"><span class="text-red-500 font-bold mt-0.5">✗</span> Do not accept overpayment cheques — this is a common scam</li>
            </ul>
          </div>

          <div class="bg-orange-50 border border-orange-100 rounded-xl p-5">
            <h2 class="text-base font-bold text-orange-800 mb-3">🚨 Common Scams to Watch Out For</h2>
            <ul class="space-y-2 text-sm text-orange-700">
              <li class="flex items-start gap-2"><span class="font-bold mt-0.5">⚠️</span> <strong>Advance payment scam:</strong> Buyer/seller asks for money before the deal is complete</li>
              <li class="flex items-start gap-2"><span class="font-bold mt-0.5">⚠️</span> <strong>Overpayment scam:</strong> Sends more than agreed and asks for a refund</li>
              <li class="flex items-start gap-2"><span class="font-bold mt-0.5">⚠️</span> <strong>Fake safety fees:</strong> Someone claiming to be BazaarPK asking for a payment or deposit — we never do this</li>
              <li class="flex items-start gap-2"><span class="font-bold mt-0.5">⚠️</span> <strong>Counterfeit goods:</strong> Items claimed to be brand-name but are fake</li>
              <li class="flex items-start gap-2"><span class="font-bold mt-0.5">⚠️</span> <strong>Phishing:</strong> Fake emails or SMS claiming to be BazaarPK — always check the URL</li>
            </ul>
          </div>

          <div class="bg-gray-50 border border-gray-200 rounded-xl p-5 text-center">
            <p class="text-gray-600 text-sm mb-3">Encountered something suspicious? Report it to us immediately.</p>
            <a href="mailto:support@bazaarpk.com" class="inline-block bg-green-600 text-white font-semibold px-6 py-2.5 rounded-xl hover:bg-green-700 transition-colors text-sm">📧 Report to Support</a>
          </div>

        </div>
      </div>
    </div>
    ${footerHtml}
  `))
})

// ─── SITEMAP.XML ─────────────────────────────────────────────────────────────
app.get('/sitemap.xml', async (c) => {
  const baseUrl = 'https://bazaarpk.com'
  const today = new Date().toISOString().split('T')[0]

  // Static pages
  const staticPages = [
    { url: '/', priority: '1.0', changefreq: 'daily' },
    { url: '/listings', priority: '0.9', changefreq: 'hourly' },
    { url: '/post-ad', priority: '0.8', changefreq: 'monthly' },
    { url: '/about', priority: '0.5', changefreq: 'monthly' },
    { url: '/safety', priority: '0.5', changefreq: 'monthly' },
    { url: '/privacy', priority: '0.4', changefreq: 'yearly' },
    { url: '/terms', priority: '0.4', changefreq: 'yearly' },
    { url: '/login', priority: '0.3', changefreq: 'monthly' },
    { url: '/register', priority: '0.3', changefreq: 'monthly' },
  ]

  // Category pages
  const categories = [
    'Mobile & Computers', 'Cars', 'Bikes', 'Property',
    'Furniture', 'Fashion', 'Kids', 'Services', 'Jobs',
    'Animals', 'Books', 'Sports', 'Other'
  ]

  // Helper: extract YYYY-MM-DD safely from any date string
  const toYMD = (val: any): string => {
    if (!val) return today
    const s = String(val).trim()
    // Match YYYY-MM-DD at the start (handles both "2026-04-26" and "2026-04-26 14:32:00" and ISO)
    const m = s.match(/^(\d{4}-\d{2}-\d{2})/)
    if (m) return m[1]
    // Fallback: try parsing as Date
    try {
      const d = new Date(s)
      if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
    } catch (_) {}
    return today
  }

  // Fetch active listings from DB
  let listingUrls: string[] = []
  try {
    const { env } = c
    const DB = (env as any).DB as D1Database
    const rows = await DB.prepare(`
      SELECT id, updated_at FROM listings
      WHERE status='active'
      ORDER BY updated_at DESC
      LIMIT 1000
    `).all()
    listingUrls = (rows.results || []).map((r: any) => {
      const lastmod = toYMD(r.updated_at)
      return `  <url>\n    <loc>${baseUrl}/listings/${r.id}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.6</priority>\n  </url>`
    })
  } catch (_) {}

  const staticEntries = staticPages.map(p =>
    `  <url>\n    <loc>${baseUrl}${p.url}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${p.changefreq}</changefreq>\n    <priority>${p.priority}</priority>\n  </url>`
  ).join('\n')

  const categoryEntries = categories.map(cat =>
    `  <url>\n    <loc>${baseUrl}/listings?category=${encodeURIComponent(cat)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>hourly</changefreq>\n    <priority>0.8</priority>\n  </url>`
  ).join('\n')

  const listingEntries = listingUrls.join('\n')

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticEntries}
${categoryEntries}
${listingEntries}
</urlset>`

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  })
})

// ─── ROBOTS.TXT ──────────────────────────────────────────────────────────────
app.get('/robots.txt', (c) => {
  const txt = `User-agent: *
Allow: /
Allow: /listings
Allow: /listings/
Allow: /about
Allow: /safety
Allow: /privacy
Allow: /terms
Allow: /sitemap.xml

Disallow: /admin
Disallow: /dashboard
Disallow: /api/
Disallow: /verify-email
Disallow: /post-ad

Sitemap: https://bazaarpk.com/sitemap.xml
`
  return new Response(txt, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=86400'
    }
  })
})

// ─── ERROR & 404 HANDLING ────────────────────────────────────────────────────
const notFoundPageHtml = () => baseHtml('Page Not Found', `
  ${navHtml()}
  <div class="min-h-screen flex items-center justify-center px-4">
    <div class="text-center">
      <div class="text-8xl mb-5">\u{1F615}</div>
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
`)

app.onError((err, c) => {
  console.error('Unhandled error on', c.req.path, '-', err.message, err.stack)
  return c.html(baseHtml('Something Went Wrong', `
    ${navHtml()}
    <div class="min-h-screen flex items-center justify-center px-4">
      <div class="text-center">
        <div class="text-8xl mb-5">\u26A0\uFE0F</div>
        <h1 class="text-4xl font-extrabold text-gray-900 mb-2">500</h1>
        <p class="text-xl text-gray-600 mb-2">Something went wrong</p>
        <p class="text-gray-400 mb-7 text-sm">An unexpected error occurred. Please try again.</p>
        <a href="/" class="bg-green-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-green-700 transition-colors">Go Home</a>
      </div>
    </div>
    ${footerHtml}
  `), 500)
})

// Old WordPress-era URLs: respond 410 Gone so search engines drop them quickly.
const WP_LEGACY_PATTERNS = [
  /^\/\d{4}\/\d{2}(\/|$)/,
  /^\/author\//,
  /^\/wp-admin(\/|$)/,
  /^\/wp-content(\/|$)/,
  /^\/wp-includes(\/|$)/,
  /^\/wp-login\.php$/,
  /^\/wp-json(\/|$)/,
  /^\/xmlrpc\.php$/,
  /^\/feed(\/|$)/,
  /^\/comments\/feed(\/|$)/,
  /^\/tag\//,
  /^\/category\//,
]

// Catch-all — MUST stay the last route. Ensures every request matches a route,
// because the @hono/vite-cloudflare-pages wrapper copies `app.notFoundHandler`,
// which no longer exists publicly in hono >= 4.8, leaving the wrapper's 404
// handler undefined and crashing any unmatched request with a 500.
app.all('*', (c) => {
  const path = c.req.path
  if (path.startsWith('/api/')) return c.json({ error: 'Not found' }, 404)
  if (WP_LEGACY_PATTERNS.some((re) => re.test(path))) {
    return c.html(baseHtml('Page Removed', `
      ${navHtml()}
      <div class="min-h-screen flex items-center justify-center px-4">
        <div class="text-center">
          <div class="text-8xl mb-5">\u{1F5D1}\uFE0F</div>
          <h1 class="text-4xl font-extrabold text-gray-900 mb-2">410</h1>
          <p class="text-xl text-gray-600 mb-2">This page has been permanently removed</p>
          <p class="text-gray-400 mb-7 text-sm">BazaarPK has moved to a new platform. This old page no longer exists.</p>
          <div class="flex gap-3 justify-center">
            <a href="/" class="bg-green-600 text-white font-semibold px-6 py-3 rounded-xl hover:bg-green-700 transition-colors">Go Home</a>
            <a href="/listings" class="border border-gray-200 text-gray-700 font-medium px-6 py-3 rounded-xl hover:bg-gray-50 transition-colors">Browse Ads</a>
          </div>
        </div>
      </div>
      ${footerHtml}
    `), 410)
  }
  return c.html(notFoundPageHtml(), 404)
})

app.notFound((c) => c.html(notFoundPageHtml(), 404))

export default app
