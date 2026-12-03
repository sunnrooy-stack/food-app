const crypto = require('node:crypto');
const { get, run, transaction } = require('./db');

const CATEGORIES = [
  {
    name: 'Biryani',
    slug: 'biryani',
    icon: '🍲',
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=600&q=80',
    description: 'Aromatic slow-cooked royal biryanis & kebabs',
    sort_order: 1,
  },
  {
    name: 'Pizza',
    slug: 'pizza',
    icon: '🍕',
    image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=600&q=80',
    description: 'Hand-tossed sourdough & wood-fired pizzas',
    sort_order: 2,
  },
  {
    name: 'Burgers',
    slug: 'burgers',
    icon: '🍔',
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80',
    description: 'Double-smashed brioche burgers & loaded fries',
    sort_order: 3,
  },
  {
    name: 'North Indian',
    slug: 'north-indian',
    icon: '🍛',
    image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=600&q=80',
    description: 'Rich curries, tandoori rotis & buttery dal',
    sort_order: 4,
  },
  {
    name: 'Chinese & Asian',
    slug: 'chinese',
    icon: '🥡',
    image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80',
    description: 'Wok-tossed noodles, dim sums & ramen bowls',
    sort_order: 5,
  },
  {
    name: 'South Indian',
    slug: 'south-indian',
    icon: '🥞',
    image_url: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=600&q=80',
    description: 'Crispy ghee dosas, fluffy idlis & filter coffee',
    sort_order: 6,
  },
  {
    name: 'Healthy Bowls',
    slug: 'healthy',
    icon: '🥗',
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80',
    description: 'Protein-packed salads, poke & millet bowls',
    sort_order: 7,
  },
  {
    name: 'Desserts',
    slug: 'desserts',
    icon: '🍰',
    image_url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=600&q=80',
    description: 'Belgian waffles, cheesecakes & artisanal gelato',
    sort_order: 8,
  },
];

const RESTAURANTS = [
  {
    name: 'Crimson Spice Kitchen',
    slug: 'crimson-spice-kitchen',
    cuisine: 'Biryani, Mughlai, Kebabs',
    description: 'Signature Hyderabadi dum biryanis slow-cooked in clay handis with saffron and charcoal-smoked kebabs.',
    rating: 4.8,
    review_count: 2480,
    delivery_time_min: 22,
    delivery_time_max: 28,
    price_for_two: 550,
    distance_km: 1.8,
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=1200&q=80',
    address: '100 Feet Road, Indiranagar, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9784,
    lng: 77.6408,
    is_popular: 1,
    is_veg_only: 0,
    offer_badge: '50% OFF up to ₹120',
  },
  {
    name: 'Napoli Woodfire Co.',
    slug: 'napoli-woodfire-co',
    cuisine: 'Pizza, Italian, Pasta',
    description: '48-hour fermented Neapolitan sourdough crusts baked in a 450°C oak-fired brick oven with San Marzano tomatoes.',
    rating: 4.7,
    review_count: 1840,
    delivery_time_min: 24,
    delivery_time_max: 32,
    price_for_two: 750,
    distance_km: 2.3,
    image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1200&q=80',
    address: 'Church Street, Shanthala Nagar, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9752,
    lng: 77.6045,
    is_popular: 1,
    is_veg_only: 0,
    offer_badge: 'FLAT ₹100 OFF',
  },
  {
    name: 'Smash & Brioche',
    slug: 'smash-and-brioche',
    cuisine: 'Burgers, American, Shakes',
    description: 'Crispy lacy-edge smashed patties tucked inside butter-toasted brioche buns with house truffle mayo.',
    rating: 4.6,
    review_count: 1390,
    delivery_time_min: 18,
    delivery_time_max: 25,
    price_for_two: 480,
    distance_km: 1.4,
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=1200&q=80',
    address: 'Koramangala 4th Block, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9352,
    lng: 77.6245,
    is_popular: 1,
    is_veg_only: 0,
    offer_badge: '20% OFF + Free Fries',
  },
  {
    name: 'Royal Tandoor Haveli',
    slug: 'royal-tandoor-haveli',
    cuisine: 'North Indian, Tandoor, Curries',
    description: 'Velvety makhani gravies, slow-simmered black lentils, and flaky garlic naans straight from the clay tandoor.',
    rating: 4.7,
    review_count: 3120,
    delivery_time_min: 28,
    delivery_time_max: 36,
    price_for_two: 650,
    distance_km: 3.1,
    image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80',
    address: 'Lavelle Road, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9701,
    lng: 77.5969,
    is_popular: 1,
    is_veg_only: 0,
    offer_badge: '40% OFF up to ₹80',
  },
  {
    name: 'Wok & Lantern',
    slug: 'wok-and-lantern',
    cuisine: 'Chinese & Asian, Ramen, Sushi',
    description: 'High-flame Sichuan wok tosses, handmade crystal dim sums, and rich 12-hour simmered ramen broths.',
    rating: 4.5,
    review_count: 980,
    delivery_time_min: 25,
    delivery_time_max: 35,
    price_for_two: 600,
    distance_km: 2.7,
    image_url: 'https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=1200&q=80',
    address: 'HSR Layout Sector 2, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9121,
    lng: 77.6446,
    is_popular: 0,
    is_veg_only: 0,
    offer_badge: 'FREE Delivery',
  },
  {
    name: 'Saffron Dakshin',
    slug: 'saffron-dakshin',
    cuisine: 'South Indian, Dosa, Coffee',
    description: 'Pure vegetarian heritage tiffin house crafting golden Mysore ghee roasts, fluffy podi idlis, and brass-cup filter kaapi.',
    rating: 4.9,
    review_count: 4210,
    delivery_time_min: 16,
    delivery_time_max: 22,
    price_for_two: 300,
    distance_km: 1.1,
    image_url: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=1200&q=80',
    address: 'Jayanagar 4th Block, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9299,
    lng: 77.5838,
    is_popular: 1,
    is_veg_only: 1,
    offer_badge: '30% OFF up to ₹75',
  },
  {
    name: 'Verdant Bowl Studio',
    slug: 'verdant-bowl-studio',
    cuisine: 'Healthy Bowls, Salads, Smoothies',
    description: 'Farm-to-bowl macro-balanced salads, quinoa harvest bowls, and cold-pressed wellness blends.',
    rating: 4.6,
    review_count: 760,
    delivery_time_min: 20,
    delivery_time_max: 27,
    price_for_two: 520,
    distance_km: 2.0,
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=1200&q=80',
    address: 'Sadashivanagar, Bengaluru',
    city: 'Bengaluru',
    lat: 13.0068,
    lng: 77.5813,
    is_popular: 0,
    is_veg_only: 1,
    offer_badge: 'FLAT ₹75 OFF',
  },
  {
    name: 'Velvet Crumb Patisserie',
    slug: 'velvet-crumb-patisserie',
    cuisine: 'Desserts, Bakery, Gelato',
    description: 'Small-batch Belgian chocolate tarts, burnt Basque cheesecakes, and freshly churned Madagascar vanilla gelato.',
    rating: 4.8,
    review_count: 1650,
    delivery_time_min: 19,
    delivery_time_max: 26,
    price_for_two: 420,
    distance_km: 1.6,
    image_url: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=800&q=80',
    banner_url: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1200&q=80',
    address: 'MG Road, Bengaluru',
    city: 'Bengaluru',
    lat: 12.9756,
    lng: 77.6066,
    is_popular: 1,
    is_veg_only: 1,
    offer_badge: 'BUY 1 GET 1',
  },
];

const MENU_ITEMS = [
  // Crimson Spice Kitchen (biryani)
  {
    restaurant_slug: 'crimson-spice-kitchen',
    category_slug: 'biryani',
    section_name: 'Signature Dum Biryanis',
    name: 'Hyderabadi Royal Chicken Dum Biryani',
    description: 'Long-grain aged basmati layered with spiced chicken, caramelized onions, mint, and Kashmiri saffron. Served with mirchi ka salan & raita.',
    price: 349,
    original_price: 420,
    image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
    is_veg: 0,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.9,
    review_count: 840,
    prep_time_min: 18,
    calories: 640,
    spice_level: 'Medium-Spicy',
    customizations: [
      { title: 'Portion Size', required: true, type: 'single', options: [{ name: 'Single Serve (500g)', price: 0 }, { name: 'Jumbo Handi (850g)', price: 140 }] },
      { title: 'Add-ons', required: false, type: 'multi', options: [{ name: 'Extra Roasted Egg', price: 30 }, { name: 'Double Chicken Piece', price: 90 }, { name: 'Extra Burhani Raita', price: 35 }] },
    ],
  },
  {
    restaurant_slug: 'crimson-spice-kitchen',
    category_slug: 'biryani',
    section_name: 'Signature Dum Biryanis',
    name: 'Subz Zafrani Paneer Dum Biryani',
    description: 'Chargrilled malai paneer cubes and seasonal vegetables slow-steamed with fragrant rose water, saffron & whole spices.',
    price: 299,
    original_price: 350,
    image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 0,
    is_recommended: 1,
    rating: 4.7,
    review_count: 410,
    prep_time_min: 16,
    calories: 540,
    spice_level: 'Medium',
    customizations: [
      { title: 'Portion Size', required: true, type: 'single', options: [{ name: 'Regular (500g)', price: 0 }, { name: 'Family Pack (900g)', price: 160 }] },
    ],
  },
  {
    restaurant_slug: 'crimson-spice-kitchen',
    category_slug: 'north-indian',
    section_name: 'Charcoal Kebabs',
    name: 'Murgh Malai Seekh Kebab (6 Pcs)',
    description: 'Juicy minced chicken skewers marinated in cream cheese, crushed cardamom, and charred over glowing coals.',
    price: 289,
    original_price: 330,
    image_url: 'https://images.unsplash.com/photo-1599487488170-d11ec9c172f0?auto=format&fit=crop&w=800&q=80',
    is_veg: 0,
    is_bestseller: 1,
    is_recommended: 0,
    rating: 4.8,
    review_count: 320,
    prep_time_min: 15,
    calories: 410,
    spice_level: 'Mild',
    customizations: [
      { title: 'Dip Choice', required: false, type: 'multi', options: [{ name: 'Extra Mint Chutney', price: 20 }, { name: 'Garlic Toum Dip', price: 30 }] },
    ],
  },

  // Napoli Woodfire Co. (pizza)
  {
    restaurant_slug: 'napoli-woodfire-co',
    category_slug: 'pizza',
    section_name: 'Wood-Fired Sourdough Pizzas',
    name: 'Classic Margherita Buffala',
    description: 'Crushed San Marzano DOP tomatoes, fresh buffalo mozzarella, sweet basil leaves, and cold-pressed extra virgin olive oil.',
    price: 399,
    original_price: 460,
    image_url: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.8,
    review_count: 690,
    prep_time_min: 16,
    calories: 580,
    spice_level: 'Mild',
    customizations: [
      { title: 'Crust & Size', required: true, type: 'single', options: [{ name: '10" Classic Sourdough', price: 0 }, { name: '12" Large Hand-Tossed', price: 130 }] },
      { title: 'Extra Toppings', required: false, type: 'multi', options: [{ name: 'Extra Burrata Ball', price: 110 }, { name: 'Roasted Garlic & Chili Oil', price: 35 }, { name: 'Kalamata Olives', price: 45 }] },
    ],
  },
  {
    restaurant_slug: 'napoli-woodfire-co',
    category_slug: 'pizza',
    section_name: 'Wood-Fired Sourdough Pizzas',
    name: 'Fiery Pepperoni & Hot Honey',
    description: 'Crispy cupped pepperoni, fior di latte mozzarella, pickled jalapenos, finished with wildflower chili-infused honey.',
    price: 489,
    original_price: 549,
    image_url: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=800&q=80',
    is_veg: 0,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.9,
    review_count: 540,
    prep_time_min: 17,
    calories: 710,
    spice_level: 'Spicy',
    customizations: [
      { title: 'Crust & Size', required: true, type: 'single', options: [{ name: '10" Classic Sourdough', price: 0 }, { name: '12" Large Hand-Tossed', price: 150 }] },
      { title: 'Dips', required: false, type: 'multi', options: [{ name: 'Truffle Garlic Dip', price: 45 }, { name: 'Hot Honey Drizzle', price: 35 }] },
    ],
  },
  {
    restaurant_slug: 'napoli-woodfire-co',
    category_slug: 'pizza',
    section_name: 'Artisan Pastas',
    name: 'Truffle Wild Mushroom Penne',
    description: 'Al dente bronze-die penne tossed in roasted cremini & shiitake parmesan cream with black truffle aroma.',
    price: 379,
    original_price: 429,
    image_url: 'https://images.unsplash.com/photo-1621996346565-e3d6d56f3210?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 0,
    is_recommended: 1,
    rating: 4.6,
    review_count: 270,
    prep_time_min: 15,
    calories: 560,
    spice_level: 'Mild',
    customizations: [
      { title: 'Add Protein', required: false, type: 'multi', options: [{ name: 'Herb Grilled Chicken', price: 85 }, { name: '2x Garlic Breadsticks', price: 60 }] },
    ],
  },

  // Smash & Brioche (burgers)
  {
    restaurant_slug: 'smash-and-brioche',
    category_slug: 'burgers',
    section_name: 'Signature Smashed Burgers',
    name: 'Double Truffle Smash Burger',
    description: 'Double seared patties, melted aged cheddar, caramelized shallots, crispy pickles, and black truffle aioli on toasted brioche.',
    price: 279,
    original_price: 329,
    image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=800&q=80',
    is_veg: 0,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.8,
    review_count: 615,
    prep_time_min: 12,
    calories: 690,
    spice_level: 'Mild',
    customizations: [
      { title: 'Make It a Meal', required: false, type: 'single', options: [{ name: 'Burger Only', price: 0 }, { name: 'Combo: Peri-Peri Fries + Coke', price: 119 }] },
      { title: 'Extras', required: false, type: 'multi', options: [{ name: 'Extra Cheddar Slice', price: 35 }, { name: 'Sunny Side Egg', price: 40 }] },
    ],
  },
  {
    restaurant_slug: 'smash-and-brioche',
    category_slug: 'burgers',
    section_name: 'Signature Smashed Burgers',
    name: 'Nashville Hot Crispy Paneer Burger',
    description: 'Buttermilk-crusted crispy paneer glazed in Nashville chili oil with crunchy slaw & smoky chipotle ranch.',
    price: 239,
    original_price: 289,
    image_url: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.7,
    review_count: 420,
    prep_time_min: 12,
    calories: 590,
    spice_level: 'Spicy',
    customizations: [
      { title: 'Spice Level', required: true, type: 'single', options: [{ name: 'Classic Medium', price: 0 }, { name: 'Extra Fiery', price: 0 }] },
      { title: 'Sides', required: false, type: 'multi', options: [{ name: 'Truffle Parmesan Fries', price: 110 }] },
    ],
  },

  // Royal Tandoor Haveli (north-indian)
  {
    restaurant_slug: 'royal-tandoor-haveli',
    category_slug: 'north-indian',
    section_name: 'Royal Main Course',
    name: 'Old Delhi Butter Chicken',
    description: 'Charcoal-grilled chicken tikka simmered in velvety tomato-fenugreek makhani gravy finished with white butter & cream.',
    price: 389,
    original_price: 440,
    image_url: 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?auto=format&fit=crop&w=800&q=80',
    is_veg: 0,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.9,
    review_count: 1120,
    prep_time_min: 18,
    calories: 620,
    spice_level: 'Mild',
    customizations: [
      { title: 'Pair With Bread', required: false, type: 'multi', options: [{ name: '2x Butter Garlic Naan', price: 110 }, { name: 'Steamed Jeera Rice', price: 95 }] },
    ],
  },
  {
    restaurant_slug: 'royal-tandoor-haveli',
    category_slug: 'north-indian',
    section_name: 'Royal Main Course',
    name: '24-Hour Dal Makhani & Garlic Naan',
    description: 'Whole urad lentils slow-simmered overnight over charcoal, finished with cream & paired with two crisp butter garlic naans.',
    price: 319,
    original_price: 369,
    image_url: 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 0,
    rating: 4.8,
    review_count: 780,
    prep_time_min: 15,
    calories: 580,
    spice_level: 'Mild',
    customizations: [
      { title: 'Add-ons', required: false, type: 'multi', options: [{ name: 'Extra Garlic Naan', price: 55 }, { name: 'Sirka Pyaz & Papad', price: 25 }] },
    ],
  },

  // Wok & Lantern (chinese)
  {
    restaurant_slug: 'wok-and-lantern',
    category_slug: 'chinese',
    section_name: 'Wok & Ramen Bowls',
    name: 'Spicy Chili Garlic Ramen Bowl',
    description: 'Hand-pulled wheat noodles in spicy miso-chili broth topped with crispy tofu, charred bok choy, sweet corn & sesame oil.',
    price: 349,
    original_price: 399,
    image_url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.7,
    review_count: 390,
    prep_time_min: 16,
    calories: 510,
    spice_level: 'Spicy',
    customizations: [
      { title: 'Protein Choice', required: true, type: 'single', options: [{ name: 'Crispy Silken Tofu', price: 0 }, { name: 'Roasted Chicken Chashu', price: 70 }] },
    ],
  },
  {
    restaurant_slug: 'wok-and-lantern',
    category_slug: 'chinese',
    section_name: 'Dim Sums & Starters',
    name: 'Crystal Vegetable & Edamame Dim Sum (6 Pcs)',
    description: 'Translucent steamed dumplings stuffed with edamame, water chestnut, shiitake & truffle oil served with chili crisp.',
    price: 259,
    original_price: 299,
    image_url: 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 0,
    is_recommended: 1,
    rating: 4.6,
    review_count: 240,
    prep_time_min: 14,
    calories: 320,
    spice_level: 'Mild',
    customizations: [],
  },

  // Saffron Dakshin (south-indian)
  {
    restaurant_slug: 'saffron-dakshin',
    category_slug: 'south-indian',
    section_name: 'Golden Dosas',
    name: 'Mysore Ghee Roast Masala Dosa',
    description: 'Crackling golden dosa generously brushed with pure A2 cow ghee, spicy red garlic chutney & creamy potato palya.',
    price: 169,
    original_price: 199,
    image_url: 'https://images.unsplash.com/photo-1630383249896-424e482df921?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.9,
    review_count: 1480,
    prep_time_min: 10,
    calories: 440,
    spice_level: 'Medium',
    customizations: [
      { title: 'Add-ons', required: false, type: 'multi', options: [{ name: 'Filter Coffee Flask (250ml)', price: 75 }, { name: 'Extra Ghee Dip', price: 25 }] },
    ],
  },
  {
    restaurant_slug: 'saffron-dakshin',
    category_slug: 'south-indian',
    section_name: 'Idli & Vada',
    name: 'Ghee Podi Thatte Idli & Medu Vada',
    description: 'Steamed plate-sized soft rice cake tossed in roasted lentil gun-powder & ghee, paired with crisp medu vada & sambar.',
    price: 149,
    original_price: 179,
    image_url: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 0,
    rating: 4.8,
    review_count: 920,
    prep_time_min: 10,
    calories: 390,
    spice_level: 'Medium',
    customizations: [],
  },

  // Verdant Bowl Studio (healthy)
  {
    restaurant_slug: 'verdant-bowl-studio',
    category_slug: 'healthy',
    section_name: 'Protein Harvest Bowls',
    name: 'Mediterranean Avocado & Quinoa Bowl',
    description: 'Tri-color quinoa, Hass avocado, roasted chickpeas, cherry tomatoes, feta crumble & lemon-tahini dressing.',
    price: 319,
    original_price: 369,
    image_url: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.7,
    review_count: 350,
    prep_time_min: 12,
    calories: 420,
    spice_level: 'Mild',
    customizations: [
      { title: 'Dressing', required: true, type: 'single', options: [{ name: 'Lemon Herb Tahini', price: 0 }, { name: 'Balsamic Vinaigrette', price: 0 }] },
      { title: 'Boost Protein', required: false, type: 'multi', options: [{ name: 'Extra Avocado', price: 65 }, { name: 'Herb Tofu Cubes', price: 55 }] },
    ],
  },

  // Velvet Crumb Patisserie (desserts)
  {
    restaurant_slug: 'velvet-crumb-patisserie',
    category_slug: 'desserts',
    section_name: 'Artisanal Desserts',
    name: 'Belgian Dark Chocolate Lava Cake',
    description: 'Warm 70% Callebaut dark chocolate sponge with a molten fudge center, served with Madagascar vanilla bean gelato.',
    price: 219,
    original_price: 260,
    image_url: 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 1,
    is_recommended: 1,
    rating: 4.9,
    review_count: 740,
    prep_time_min: 10,
    calories: 460,
    spice_level: 'Sweet',
    customizations: [
      { title: 'Extra Scoop', required: false, type: 'multi', options: [{ name: 'Salted Caramel Drizzle', price: 30 }, { name: 'Extra Vanilla Gelato Scoop', price: 70 }] },
    ],
  },
  {
    restaurant_slug: 'velvet-crumb-patisserie',
    category_slug: 'desserts',
    section_name: 'Artisanal Desserts',
    name: 'Strawberry Mascarpone Cheesecake',
    description: 'Velvety baked New York cheesecake crowned with macerated Mahabaleshwar strawberries & crimson berry coulis.',
    price: 249,
    original_price: 299,
    image_url: 'https://images.unsplash.com/photo-1565958011703-44f9829ba187?auto=format&fit=crop&w=800&q=80',
    is_veg: 1,
    is_bestseller: 0,
    is_recommended: 1,
    rating: 4.8,
    review_count: 495,
    prep_time_min: 8,
    calories: 410,
    spice_level: 'Sweet',
    customizations: [],
  },
];

const COUPONS = [
  {
    code: 'CRAVE50',
    title: '50% OFF up to ₹120',
    description: 'Valid on your order above ₹249 across top restaurants.',
    discount_type: 'PERCENT',
    discount_value: 50,
    max_discount: 120,
    min_order_amount: 249,
    valid_until: '2027-12-31',
    badge_text: 'MOST POPULAR',
  },
  {
    code: 'WELCOME100',
    title: 'Flat ₹100 OFF',
    description: 'Flat ₹100 instant savings on orders ₹399 or above.',
    discount_type: 'FLAT',
    discount_value: 100,
    max_discount: 100,
    min_order_amount: 399,
    valid_until: '2027-12-31',
    badge_text: 'NEW USER',
  },
  {
    code: 'FEAST75',
    title: 'Flat ₹75 OFF',
    description: 'Save ₹75 on weekend feasts above ₹299.',
    discount_type: 'FLAT',
    discount_value: 75,
    max_discount: 75,
    min_order_amount: 299,
    valid_until: '2027-12-31',
    badge_text: 'WEEKEND',
  },
  {
    code: 'UPI20',
    title: '20% OFF up to ₹90',
    description: 'Extra 20% off on orders above ₹199 when paying via UPI or Card.',
    discount_type: 'PERCENT',
    discount_value: 20,
    max_discount: 90,
    min_order_amount: 199,
    valid_until: '2027-12-31',
    badge_text: 'INSTANT SAVE',
  },
];

function seedDriverData() {
  const incCount = get('SELECT COUNT(*) AS count FROM driver_incentives');
  if (incCount && incCount.count > 0) return;

  transaction(() => {
    const incentives = [
      {
        title: 'Lunch Rush Booster',
        description: 'Complete 5 deliveries between 12 PM - 3 PM',
        target_deliveries: 5,
        bonus_amount: 150,
        period_type: 'DAILY',
        badge_text: 'HOT BONUS',
      },
      {
        title: 'Daily 10-Trip Milestone',
        description: 'Complete 10 deliveries in a single day',
        target_deliveries: 10,
        bonus_amount: 350,
        period_type: 'DAILY',
        badge_text: 'POPULAR',
      },
      {
        title: 'Weekend Champion',
        description: 'Complete 35 deliveries across Friday - Sunday',
        target_deliveries: 35,
        bonus_amount: 1200,
        period_type: 'WEEKLY',
        badge_text: 'WEEKEND',
      },
      {
        title: 'Zero Cancellation Streak',
        description: 'Maintain 100% acceptance & 0 rejections for 15 trips',
        target_deliveries: 15,
        bonus_amount: 450,
        period_type: 'WEEKLY',
        badge_text: 'STREAK',
      },
    ];

    for (const inc of incentives) {
      run(
        `INSERT INTO driver_incentives (title, description, target_deliveries, bonus_amount, period_type, badge_text, is_active)
         VALUES (?, ?, ?, ?, ?, ?, 1)`,
        [inc.title, inc.description, inc.target_deliveries, inc.bonus_amount, inc.period_type, inc.badge_text]
      );
    }

    // Seed an approved demo driver (+91 9000011111) if not already present
    const demoDriver = get(`SELECT id FROM drivers WHERE phone = '9000011111'`);
    if (!demoDriver) {
      const res = run(
        `INSERT INTO drivers (
          phone, full_name, email, city, vehicle_type, vehicle_model, vehicle_number,
          rc_number, license_number, kyc_status, is_online, current_lat, current_lng, rating, total_deliveries
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'APPROVED', 0, 12.9716, 77.5946, 4.92, 18)`,
        [
          '9000011111',
          'Vikram Rathore',
          'vikram.partner@crimsonbite.in',
          'Bengaluru',
          'Two-Wheeler',
          'Honda Activa 6G',
          'KA 03 JF 4821',
          'KA03RC20248812',
          'KA0320200049123',
        ]
      );
      const driverId = Number(res.lastInsertRowid);

      const docs = [
        ['AADHAAR', 'XXXX-XXXX-4821', '', 'DIGILOCKER', 'DL-REF-90001'],
        ['PAN', 'ABCXXXX34K', '', 'PAN_SERVICE', 'PAN-VER-90002'],
        ['DRIVING_LICENSE', 'KA03-XXXX-9123', 'dl_photo.jpg', 'PHOTO_UPLOAD', 'DL-IMG-90003'],
        ['VEHICLE_RC', 'KA03-XXXX-8812', 'rc_photo.jpg', 'PHOTO_UPLOAD', 'RC-IMG-90004'],
      ];
      for (const [type, masked, fname, method, refId] of docs) {
        run(
          `INSERT INTO driver_documents (driver_id, doc_type, doc_number_masked, file_name, mime_type, status, verification_method, reference_id, verified_name, name_match, consent_given)
           VALUES (?, ?, ?, ?, 'image/jpeg', 'APPROVED', ?, ?, 'Vikram Rathore', 1, 1)`,
          [driverId, type, masked, fname, method, refId]
        );
      }

      run(
        `INSERT INTO driver_bank_accounts (driver_id, account_holder, bank_name, account_number_hash, account_last4, ifsc_code, upi_id, verified)
         VALUES (?, 'Vikram Rathore', 'HDFC Bank', 'demo_hash_4821', '4821', 'HDFC0001240', 'vikram@okhdfcbank', 1)`,
        [driverId]
      );

      run(
        `INSERT INTO driver_payouts (driver_id, payout_ref, amount, method, bank_last4, status, period_label)
         VALUES (?, 'PAY-CB-90812', 4280, 'IMPS Bank Transfer', '4821', 'SETTLED', 'Last Week Settlement')`,
        [driverId]
      );

      run(
        `INSERT INTO driver_settings (driver_id) VALUES (?)`,
        [driverId]
      );

      run(
        `INSERT INTO driver_notifications (driver_id, title, message, type)
         VALUES (?, 'KYC Approved!', 'Your CrimsonBite Partner account is verified. Go Online to start earning!', 'KYC')`,
        [driverId]
      );
    }
  });
}

function hashAdminPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function seedAdminData() {
  run(`INSERT OR IGNORE INTO system_settings (id) VALUES (1)`);

  const adminCount = get(`SELECT COUNT(*) AS count FROM admins`);
  if (!adminCount || adminCount.count === 0) {
    transaction(() => {
      run(
        `INSERT INTO admins (email, password_hash, name, role, phone, is_active)
         VALUES (?, ?, ?, 'SUPER_ADMIN', '+91 90000 00001', 1)`,
        ['admin@crimsonbite.in', hashAdminPassword('Admin@123'), 'Aarav Mehta (Super Admin)']
      );
      run(
        `INSERT INTO admins (email, password_hash, name, role, phone, is_active)
         VALUES (?, ?, ?, 'STAFF', '+91 90000 00002', 1)`,
        ['staff@crimsonbite.in', hashAdminPassword('Staff@123'), 'Priya Nair (Operations Staff)']
      );
      run(
        `INSERT INTO admin_audit_logs (admin_email, action, entity_type, entity_id, details_json)
         VALUES ('system@crimsonbite.in', 'SYSTEM_INITIALIZED', 'SYSTEM', '1', '{"note":"Enterprise Admin accounts seeded"}')`
      );
    });
  }

  // Ensure at least one pending restaurant application exists for Admin Review demo
  const pendingRest = get(`SELECT id FROM restaurants WHERE slug = 'spice-courtyard-express'`);
  if (!pendingRest) {
    run(
      `INSERT INTO restaurants (
        name, slug, cuisine, description, rating, review_count,
        delivery_time_min, delivery_time_max, price_for_two, distance_km,
        image_url, banner_url, address, city, lat, lng,
        is_popular, is_veg_only, offer_badge, is_open,
        approval_status, commission_pct, opening_hours, owner_name, owner_phone, documents_json
      ) VALUES (?, ?, ?, ?, 4.5, 42, 24, 32, 450, 2.6, ?, ?, ?, 'Bengaluru', 12.9611, 77.6387, 0, 0, 'NEW PARTNER', 1, 'PENDING', 18, '10:00 AM - 11:00 PM', 'Rajesh Khanna', '+91 98801 44556', ?)`,
      [
        'Spice Courtyard Express',
        'spice-courtyard-express',
        'North Indian, Rolls, Biryani',
        'Newly onboarded cloud kitchen awaiting final compliance & FSSAI approval.',
        'https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=1200&q=80',
        'Domlur 2nd Stage, Bengaluru',
        JSON.stringify({ fssai: 'FSSAI-11223344556677', gst: '29ABCDE1234F1Z5', pan: 'ABCDE1234F' }),
      ]
    );
  }
}

function seedDatabase() {
  seedDriverData();
  seedAdminData();
  const existing = get('SELECT COUNT(*) AS count FROM restaurants');
  if (existing && existing.count > 0) {
    return;
  }

  transaction(() => {
    const categoryIdBySlug = {};
    for (const cat of CATEGORIES) {
      const res = run(
        `INSERT INTO categories (name, slug, icon, image_url, description, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [cat.name, cat.slug, cat.icon, cat.image_url, cat.description, cat.sort_order]
      );
      categoryIdBySlug[cat.slug] = Number(res.lastInsertRowid);
    }

    const restaurantIdBySlug = {};
    for (const r of RESTAURANTS) {
      const res = run(
        `INSERT INTO restaurants (
          name, slug, cuisine, description, rating, review_count,
          delivery_time_min, delivery_time_max, price_for_two, distance_km,
          image_url, banner_url, address, city, lat, lng,
          is_popular, is_veg_only, offer_badge, is_open
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          r.name, r.slug, r.cuisine, r.description, r.rating, r.review_count,
          r.delivery_time_min, r.delivery_time_max, r.price_for_two, r.distance_km,
          r.image_url, r.banner_url, r.address, r.city, r.lat, r.lng,
          r.is_popular, r.is_veg_only, r.offer_badge,
        ]
      );
      restaurantIdBySlug[r.slug] = Number(res.lastInsertRowid);
    }

    for (const item of MENU_ITEMS) {
      run(
        `INSERT INTO menu_items (
          restaurant_id, category_id, section_name, name, description,
          price, original_price, image_url, is_veg, is_bestseller,
          is_recommended, rating, review_count, prep_time_min, calories,
          spice_level, customization_json, in_stock
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          restaurantIdBySlug[item.restaurant_slug],
          categoryIdBySlug[item.category_slug],
          item.section_name,
          item.name,
          item.description,
          item.price,
          item.original_price,
          item.image_url,
          item.is_veg,
          item.is_bestseller,
          item.is_recommended,
          item.rating,
          item.review_count,
          item.prep_time_min,
          item.calories,
          item.spice_level,
          JSON.stringify(item.customizations || []),
        ]
      );
    }

    for (const c of COUPONS) {
      run(
        `INSERT INTO coupons (
          code, title, description, discount_type, discount_value,
          max_discount, min_order_amount, valid_until, badge_text, is_active
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        [
          c.code, c.title, c.description, c.discount_type, c.discount_value,
          c.max_discount, c.min_order_amount, c.valid_until, c.badge_text,
        ]
      );
    }

    const banners = [
      {
        title: '50% OFF Royal Biryanis',
        subtitle: 'Use code CRAVE50 on orders above ₹249',
        badge: 'LIMITED DEAL',
        cta_text: 'Order Now',
        restaurant_id: restaurantIdBySlug['crimson-spice-kitchen'],
        coupon_code: 'CRAVE50',
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=900&q=80',
        sort_order: 1,
      },
      {
        title: 'Wood-Fired Cravings',
        subtitle: 'Flat ₹100 OFF with code WELCOME100',
        badge: 'CHEF SPECIAL',
        cta_text: 'Explore Pizzas',
        restaurant_id: restaurantIdBySlug['napoli-woodfire-co'],
        coupon_code: 'WELCOME100',
        image_url: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
        sort_order: 2,
      },
      {
        title: '20-Min Express Bites',
        subtitle: 'Hot smashed burgers & crispy fries fast',
        badge: 'FAST DELIVERY',
        cta_text: 'Grab Combo',
        restaurant_id: restaurantIdBySlug['smash-and-brioche'],
        coupon_code: 'FEAST75',
        image_url: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=900&q=80',
        sort_order: 3,
      },
    ];

    for (const b of banners) {
      run(
        `INSERT INTO banners (title, subtitle, badge, cta_text, restaurant_id, coupon_code, image_url, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [b.title, b.subtitle, b.badge, b.cta_text, b.restaurant_id, b.coupon_code, b.image_url, b.sort_order]
      );
    }
  });
}

module.exports = { seedDatabase };

