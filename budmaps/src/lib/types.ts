

import type { ElementType } from 'react';

export type Category = {
  id: string;
  name: string;
  imageId: string;
  icon: ElementType;
};

export type User = {
  id: string;
  email: string;
  createdAt: any;
  role: 'user' | 'vendor' | 'admin' | 'driver';
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  fcmTokens?: string[];
  phoneNumber?: string;
};

export type Driver = {
  id: string;
  userId: string;
  vehicleDetails?: string;
  availabilityStatus: 'online' | 'offline' | 'on-delivery';
  city: string;
  state: string;
  createdAt: any;
};

export type DailyHours = {
  day: 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
  open: string;
  close: string;
  isOpen: boolean;
};

export type Dispensary = {
  id?: string;
  vendorId?: string;
  name: string;
  slug?: string;
  imageId?: string;
  location?: string;
  coordinates?: {
    top: string;
    left: string;
  };
  rating?: number;
  reviews?: number;
  type?: string;
  offers?: string[];
  address?: string;
  suburb?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  phone?: string;
  website?: string;
  hours?: DailyHours[];
  imageUrl?: string;
  bannerUrl?: string;
  description?: string;
  social?: {
    fb?: string;
    twitter?: string;
    instagram?: string;
    youtube?: string;
    linkedin?: string;
  };
  categoryIds?: string[];
  isFeatured?: boolean;
  status?: string; // e.g., 'enabled', 'disabled', 'pending'
  updatedAt?: string | null;
  createdAt?: any;
};

export type Region = {
  state: string;
  slug: string;
  cities: string[];
};

export type ProductPrice = {
  weight: string;
  price: number;
  stock: number;
}

export type EdibleProductPrice = {
  strength: string;
  price: number;
  salePrice?: number;
  stock: number;
}

export type SodaProductPrice = {
  flavour: string;
  price: number;
  salePrice?: number;
  stock: number;
}

export type Product = {
  id: string;
  dispensaryId?: string;
  dispensarySlug?: string;
  name: string;
  slug?: string;
  description?: string;
  type: 'Flower' | 'Edible' | 'Vape' | 'Concentrate' | 'Pre-roll' | 'Soda';
  strain?: 'Indica' | 'Sativa' | 'Hybrid';
  thc?: number;
  cbd?: number;
  price?: number; // For non-flower, non-edible
  weight?: string; // For non-flower, non-edible
  pricing?: ProductPrice[]; // For flower
  ediblePricing?: EdibleProductPrice[]; // For edibles
  sodaPricing?: SodaProductPrice[]; // For sodas
  imageId: string;
  imageUrl?: string;
  additionalImageUrls?: string[];
  stock: number; // For non-tiered products
  createdAt: string | null;
  updatedAt?: any;
  isFeatured?: boolean;
  // Edible-specific fields
  effectsLength?: string;
  benefits?: string;
  flavour?: string;
  ingredients?: string;
  // Sale fields
  salePrice?: number;
  isHotDeal?: boolean;
  brand?: string;
};

export type CartItem = {
  product: Product;
  dispensary: Dispensary;
  quantity: number;
  weight?: string;
  price?: number;
};

export type OrderItem = {
  productId: string;
  name: string;
  weight: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  imageHint?: string;
}

export type Order = {
  id: string;
  dispensaryId: string;
  dispensaryName: string;
  dispensarySlug?: string;
  dispensaryState?: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  driverId?: string;
  items: OrderItem[];
  subtotal: number;
  taxes: number;
  deliveryFee: number;
  commission: number;
  vendorPayout: number;
  total: number;
  paymentMethod: 'cash';
  status: 'pending' | 'placed' | 'confirmed' | 'ready-for-pickup' | 'out-for-delivery' | 'on-route' | 'arrived' | 'completed' | 'cancelled';
  createdAt: any; // serverTimestamp will be used here
  updatedAt?: any;
  confirmedAt?: any;
  pickedUpAt?: any;
  completedAt?: any;
  arrivedAt?: any;
  // Add address fields to the order for the driver
  address?: string;
  city?: string;
  state?: string;
  zipCode?: string;
};

export type ProductWithDispensary = Product & { dispensary: Dispensary };
