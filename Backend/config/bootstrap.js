const crypto = require('node:crypto');
const {
  Counter,
  nextSequence,
  Category,
  Restaurant,
  AdminUser,
  SystemSetting,
} = require('../models/mongoSchemas');

const BASE_CATEGORIES = [
  {
    name: 'Biryani',
    slug: 'biryani',
    icon: '🍲',
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    description: 'Slow-cooked dum biryanis & royal kebabs',
    sortOrder: 1,
  },
  {
    name: 'Pizza',
    slug: 'pizza',
    icon: '🍕',
    imageUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
    description: 'Hand-tossed sourdough & wood-fired pizzas',
    sortOrder: 2,
  },
  {
    name: 'Burgers',
    slug: 'burgers',
    icon: '🍔',
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    description: 'Brioche smash burgers & crispy sides',
    sortOrder: 3,
  },
  {
    name: 'North Indian',
    slug: 'north-indian',
    icon: '🍛',
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
    description: 'Tandoori breads, rich curries & dals',
    sortOrder: 4,
  },
  {
    name: 'Chinese & Asian',
    slug: 'chinese',
    icon: '🥡',
    imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80',
    description: 'Wok noodles, dim sums & ramen bowls',
    sortOrder: 5,
  },
  {
    name: 'South Indian',
    slug: 'south-indian',
    icon: '🥞',
    imageUrl: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80',
    description: 'Ghee roast dosas, idlis & filter coffee',
    sortOrder: 6,
  },
  {
    name: 'Healthy Bowls',
    slug: 'healthy',
    icon: '🥗',
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    description: 'Fresh grain bowls, salads & smoothies',
    sortOrder: 7,
  },
  {
    name: 'Desserts',
    slug: 'desserts',
    icon: '🍰',
    imageUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=600&q=80',
    description: 'Artisanal cheesecakes, tarts & gelato',
    sortOrder: 8,
  },
];

// Preserved customer restaurants per user confirmation; zero fake ratings/reviews/food products
const BASE_RESTAURANTS = [
  {
    name: 'Crimson Spice Kitchen',
    slug: 'crimson-spice-kitchen',
    cuisine: 'Biryani, Mughlai, Kebabs',
    description: 'Signature Hyderabadi dum biryanis slow-cooked in clay handis with saffron and charcoal-smoked kebabs.',
    deliveryTimeMin: 22,
    deliveryTimeMax: 28,
    priceForTwo: 550,
    distanceKm: 1.8,
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1200&q=80',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
    isPopular: true,
    isVegOnly: false,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Napoli Woodfire Co.',
    slug: 'napoli-woodfire-co',
    cuisine: 'Pizza, Italian, Pasta',
    description: '48-hour fermented Neapolitan sourdough crusts baked in a 450C oak-fired brick oven.',
    deliveryTimeMin: 24,
    deliveryTimeMax: 32,
    priceForTwo: 750,
    distanceKm: 2.3,
    imageUrl: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
    address: 'Church Street, Shanthala Nagar, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9752,
    lng: 77.6045,
    isPopular: true,
    isVegOnly: false,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Smash & Brioche',
    slug: 'smash-and-brioche',
    cuisine: 'Burgers, American, Shakes',
    description: 'Crispy smashed patties tucked inside butter-toasted brioche buns.',
    deliveryTimeMin: 18,
    deliveryTimeMax: 25,
    priceForTwo: 480,
    distanceKm: 1.4,
    imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80',
    address: 'Koramangala 4th Block, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9352,
    lng: 77.6245,
    isPopular: true,
    isVegOnly: false,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Royal Tandoor Haveli',
    slug: 'royal-tandoor-haveli',
    cuisine: 'North Indian, Tandoor, Curries',
    description: 'Velvety makhani gravies, slow-simmered black lentils, and flaky garlic naans.',
    deliveryTimeMin: 28,
    deliveryTimeMax: 36,
    priceForTwo: 650,
    distanceKm: 3.1,
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80',
    address: 'Lavelle Road, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9701,
    lng: 77.5969,
    isPopular: true,
    isVegOnly: false,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Wok & Lantern',
    slug: 'wok-and-lantern',
    cuisine: 'Chinese & Asian, Ramen, Sushi',
    description: 'High-flame Sichuan wok tosses, crystal dim sums, and simmered ramen broths.',
    deliveryTimeMin: 25,
    deliveryTimeMax: 35,
    priceForTwo: 600,
    distanceKm: 2.7,
    imageUrl: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80',
    address: 'HSR Layout Sector 2, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9121,
    lng: 77.6446,
    isPopular: false,
    isVegOnly: false,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Saffron Dakshin',
    slug: 'saffron-dakshin',
    cuisine: 'South Indian, Dosa, Coffee',
    description: 'Pure vegetarian heritage tiffin house crafting golden Mysore ghee roasts and filter kaapi.',
    deliveryTimeMin: 16,
    deliveryTimeMax: 22,
    priceForTwo: 300,
    distanceKm: 1.1,
    imageUrl: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=1200&q=80',
    address: 'Jayanagar 4th Block, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9299,
    lng: 77.5838,
    isPopular: true,
    isVegOnly: true,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Verdant Bowl Studio',
    slug: 'verdant-bowl-studio',
    cuisine: 'Healthy Bowls, Salads, Smoothies',
    description: 'Farm-to-bowl macro-balanced salads, quinoa harvest bowls, and cold-pressed wellness blends.',
    deliveryTimeMin: 20,
    deliveryTimeMax: 27,
    priceForTwo: 520,
    distanceKm: 2.0,
    imageUrl: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80',
    address: 'Sadashivanagar, Bengaluru',
    city: 'Bengaluru',
    lat: 13.0068,
    lng: 77.5813,
    isPopular: false,
    isVegOnly: true,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
  {
    name: 'Velvet Crumb Patisserie',
    slug: 'velvet-crumb-patisserie',
    cuisine: 'Desserts, Bakery, Gelato',
    description: 'Small-batch Belgian chocolate tarts, burnt Basque cheesecakes, and Madagascar vanilla gelato.',
    deliveryTimeMin: 19,
    deliveryTimeMax: 26,
    priceForTwo: 420,
    distanceKm: 1.6,
    imageUrl: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80',
    bannerUrl: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=80',
    address: 'MG Road, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9756,
    lng: 77.6066,
    isPopular: true,
    isVegOnly: true,
    approvalStatus: 'APPROVED',
    isOpen: true,
    offerBadge: '',
  },
];

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

async function bootstrapPlatform() {
  // 1. Ensure system settings singleton
  const existingSetting = await SystemSetting.findOne({ id: 1 }).lean();
  if (!existingSetting) {
    await SystemSetting.create({ id: 1 });
  }

  // 2. Ensure admin accounts exist for Admin Panel RBAC
  const adminCount = await AdminUser.countDocuments();
  if (adminCount === 0) {
    await AdminUser.create({
      id: await nextSequence('adminUsers'),
      email: (process.env.BOOTSTRAP_ADMIN_EMAIL || 'admin@crimsonbite.in').toLowerCase(),
      passwordHash: hashPassword(process.env.BOOTSTRAP_ADMIN_PASSWORD || 'Admin@123'),
      name: 'Platform Super Admin',
      role: 'SUPER_ADMIN',
      phone: '',
      isActive: true,
    });
    await AdminUser.create({
      id: await nextSequence('adminUsers'),
      email: (process.env.BOOTSTRAP_STAFF_EMAIL || 'staff@crimsonbite.in').toLowerCase(),
      passwordHash: hashPassword(process.env.BOOTSTRAP_STAFF_PASSWORD || 'Staff@123'),
      name: 'Operations Staff',
      role: 'STAFF',
      phone: '',
      isActive: true,
    });
  }

  // 3. Ensure base categories exist
  const catCount = await Category.countDocuments();
  if (catCount === 0) {
    for (const c of BASE_CATEGORIES) {
      await Category.create({
        id: await nextSequence('categories'),
        ...c,
      });
    }
  }

  // 4. Preserve Customer-App base restaurants (updatable in Admin Panel), zero dummy food items/users/orders/drivers
  const restCount = await Restaurant.countDocuments();
  if (restCount === 0) {
    for (const r of BASE_RESTAURANTS) {
      await Restaurant.create({
        id: await nextSequence('restaurants'),
        ...r,
        rating: 0,
        reviewCount: 0,
      });
    }
  }

  // Ensure counter exists cleanly
  await Counter.updateOne({ _id: 'orders' }, { $setOnInsert: { seq: 1000 } }, { upsert: true });
}

module.exports = {
  bootstrapPlatform,
  hashPassword,
};

