export interface MenuItem {
  id: string;
  category: string;
  categoryKey: 'starters_veg' | 'starters_nonveg' | 'mains_veg' | 'mains_nonveg' | 'breads_rice' | 'pizzas' | 'pastas' | 'desserts' | 'soft_beverages' | 'bar_cocktails';
  name: string;
  description: string;
  price: number; // in INR
  isVeg: boolean;
  isSpicy?: boolean;
}

export const RESORT_DINING_CATALOG: MenuItem[] = [
  // Starters (Veg)
  { id: 'item_1', category: 'Starters (Veg)', categoryKey: 'starters_veg', name: 'Malai Paneer Tikka', description: 'Cottage cheese marinated in cream, cardamom, and cooked in a tandoor.', price: 450, isVeg: true },
  { id: 'item_2', category: 'Starters (Veg)', categoryKey: 'starters_veg', name: 'Crispy Lotus Stem', description: 'Honey chili glazed lotus stem tossed with bell peppers.', price: 400, isVeg: true, isSpicy: true },
  { id: 'item_3', category: 'Starters (Veg)', categoryKey: 'starters_veg', name: 'Hara Bhara Kebab', description: 'Spiced spinach, peas, and potato patties, pan-fried.', price: 350, isVeg: true },

  // Starters (Non-Veg)
  { id: 'item_4', category: 'Starters (Non-Veg)', categoryKey: 'starters_nonveg', name: 'Tandoori Prawns', description: 'Jumbo coastal prawns marinated in yogurt and coastal spices.', price: 750, isVeg: false, isSpicy: true },
  { id: 'item_5', category: 'Starters (Non-Veg)', categoryKey: 'starters_nonveg', name: 'Rava Fried Fish', description: 'Catch of the day coated in semolina and pan-fried, coastal style.', price: 650, isVeg: false },
  { id: 'item_6', category: 'Starters (Non-Veg)', categoryKey: 'starters_nonveg', name: 'Chicken Ghee Roast', description: 'Mangalorean style spicy, tangy chicken roasted in pure ghee.', price: 550, isVeg: false, isSpicy: true },

  // Main Course (Veg)
  { id: 'item_7', category: 'Main Course (Veg)', categoryKey: 'mains_veg', name: 'Paneer Butter Masala', description: 'Cottage cheese cubes in a rich, creamy tomato gravy.', price: 500, isVeg: true },
  { id: 'item_8', category: 'Main Course (Veg)', categoryKey: 'mains_veg', name: 'Dal Makhani', description: 'Slow-cooked black lentils finished with butter and cream.', price: 450, isVeg: true },
  { id: 'item_9', category: 'Main Course (Veg)', categoryKey: 'mains_veg', name: 'Veg Kolhapuri', description: 'Mixed vegetables in a fiery, spicy Maharashtrian gravy.', price: 400, isVeg: true, isSpicy: true },

  // Main Course (Non-Veg)
  { id: 'item_10', category: 'Main Course (Non-Veg)', categoryKey: 'mains_nonveg', name: 'Coastal Fish Curry', description: 'Kingfish simmered in a coconut, tamarind, and red chili broth.', price: 700, isVeg: false, isSpicy: true },
  { id: 'item_11', category: 'Main Course (Non-Veg)', categoryKey: 'mains_nonveg', name: 'Mutton Rogan Josh', description: 'Traditional Kashmiri style slow-cooked lamb curry.', price: 800, isVeg: false },
  { id: 'item_12', category: 'Main Course (Non-Veg)', categoryKey: 'mains_nonveg', name: 'Butter Chicken', description: 'Tandoori chicken cooked in a rich tomato and fenugreek gravy.', price: 600, isVeg: false },

  // Breads & Rice
  { id: 'item_13', category: 'Breads & Rice', categoryKey: 'breads_rice', name: 'Assorted Bread Basket', description: 'Mix of Butter Naan, Garlic Naan, and Tandoori Roti.', price: 250, isVeg: true },
  { id: 'item_14', category: 'Breads & Rice', categoryKey: 'breads_rice', name: 'Seafood Pulao', description: 'Spiced rice cooked with fresh coastal shrimp and calamari.', price: 650, isVeg: false },

  // Pizzas (12" Thin)
  { id: 'item_15', category: 'Pizzas (12" Thin)', categoryKey: 'pizzas', name: 'Margherita Pizza', description: 'San Marzano tomato sauce, fresh mozzarella, and basil.', price: 600, isVeg: true },
  { id: 'item_16', category: 'Pizzas (12" Thin)', categoryKey: 'pizzas', name: 'Pepperoni Pizza', description: 'Classic Italian pepperoni and mozzarella.', price: 850, isVeg: false },

  // Pastas
  { id: 'item_17', category: 'Pastas', categoryKey: 'pastas', name: 'Penne Arrabbiata', description: 'Spicy tomato sauce, garlic, olive oil, and parmesan.', price: 550, isVeg: true, isSpicy: true },
  { id: 'item_18', category: 'Pastas', categoryKey: 'pastas', name: 'Fettuccine Alfredo', description: 'Rich cream, butter, and parmesan (Add Chicken +₹150).', price: 600, isVeg: true },

  // Desserts
  { id: 'item_19', category: 'Desserts', categoryKey: 'desserts', name: 'Tender Coconut Payasam', description: 'Traditional South Indian pudding made with coconut milk.', price: 300, isVeg: true },
  { id: 'item_20', category: 'Desserts', categoryKey: 'desserts', name: 'Classic Tiramisu', description: 'Coffee-soaked ladyfingers with mascarpone cream.', price: 450, isVeg: true },

  // Beverages (Soft)
  { id: 'item_21', category: 'Beverages (Soft)', categoryKey: 'soft_beverages', name: 'Fresh Tender Coconut', description: 'Freshly chopped beachside coconut water.', price: 150, isVeg: true },
  { id: 'item_22', category: 'Beverages (Soft)', categoryKey: 'soft_beverages', name: 'Kokum Sherbet', description: 'Refreshing coastal cooler made from kokum and cumin.', price: 200, isVeg: true },
  { id: 'item_23', category: 'Beverages (Soft)', categoryKey: 'soft_beverages', name: 'Packaged Mineral Water (1L)', description: '1L Premium Mineral Water.', price: 100, isVeg: true },

  // Bar & Cocktails
  { id: 'item_24', category: 'Bar & Cocktails', categoryKey: 'bar_cocktails', name: 'Beachside Margarita', description: 'Tequila, triple sec, lime, sea salt rim.', price: 650, isVeg: true },
  { id: 'item_25', category: 'Bar & Cocktails', categoryKey: 'bar_cocktails', name: 'Goan Sunrise', description: 'Local cashew feni, orange juice, grenadine.', price: 550, isVeg: true },
  { id: 'item_26', category: 'Bar & Cocktails', categoryKey: 'bar_cocktails', name: 'Classic Mojito', description: 'White rum, fresh mint, lime, soda.', price: 600, isVeg: true },
  { id: 'item_27', category: 'Bar & Cocktails', categoryKey: 'bar_cocktails', name: 'Premium Scotch (30ml)', description: 'Selection of 12-year single malts (30ml).', price: 850, isVeg: true },
  { id: 'item_28', category: 'Bar & Cocktails', categoryKey: 'bar_cocktails', name: 'Domestic Beer (330ml)', description: 'Kingfisher Ultra or Bira 91 (330ml Pint).', price: 350, isVeg: true },
];

export interface TransportOption {
  id: string;
  category: string;
  vehicleOption: string;
  description: string;
  priceText: string;
  priceVal: number; // INR
}

export const RESORT_TRANSPORT_CATALOG: TransportOption[] = [
  { id: 'tr_1', category: 'Airport Transfers', vehicleOption: 'Sedan (up to 4 pax)', description: 'Pre-booked direct transfer from the arrival terminal to the resort lobby.', priceText: '₹2,500', priceVal: 2500 },
  { id: 'tr_2', category: 'Airport Transfers', vehicleOption: 'SUV (up to 6 pax)', description: 'Pre-booked direct transfer from the arrival terminal to the resort lobby.', priceText: '₹3,500', priceVal: 3500 },
  { id: 'tr_3', category: 'Railway Transfers', vehicleOption: 'Sedan / SUV', description: 'Direct shuttle services coordinated with major train arrival/departure timings.', priceText: '₹1,500', priceVal: 1500 },
  { id: 'tr_4', category: 'Local Sightseeing', vehicleOption: 'SUV / Luxury Van', description: '8-hour / 80km package for beach hopping, temple tours, and local markets.', priceText: '₹4,500', priceVal: 4500 },
  { id: 'tr_5', category: 'Self-Drive Rentals', vehicleOption: 'Scooter / Scooty', description: 'Daily rental for exploring coastal roads independently (valid license required).', priceText: '₹500 / day', priceVal: 500 },
  { id: 'tr_6', category: 'Self-Drive Rentals', vehicleOption: 'Royal Enfield Motorcycle', description: 'Daily motorcycle rental (valid license required).', priceText: '₹1,200 / day', priceVal: 1200 },
  { id: 'tr_7', category: 'Chauffeur on Call', vehicleOption: 'Sedan', description: 'Hourly on-demand cab service for nearby dinner reservations or quick trips.', priceText: '₹600 / hour', priceVal: 600 },
  { id: 'tr_8', category: 'Beach Buggy', vehicleOption: 'Electric Cart', description: 'Intra-resort drops from rooms directly to the private beach access point.', priceText: 'Complimentary / Provider rate', priceVal: 0 },
];
