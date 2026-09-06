// Shared HEY Electronics types (mirror of prisma models)
export type Product = {
  id: string;
  name: string;
  brand: string | null;
  category: string;
  subBrand: string | null;
  price: number;
  oldPrice: number | null;
  currency: string;
  description: string | null;
  features: string | null;
  image: string | null;
  gallery: string | null;
  inStock: boolean;
  featured: boolean;
  tags: string | null;
  phone: string | null;
  telegram: string | null;
  order: number;
};

export type Video = {
  id: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  platform: string;
  externalUrl: string;
  duration: string | null;
  views: number;
  featured: boolean;
  order: number;
};

export type GalleryImage = {
  id: string;
  title: string | null;
  url: string;
  category: string | null;
  featured: boolean;
  order: number;
};

export type InfoCard = {
  id: string;
  type: string;
  title: string;
  subtitle: string | null;
  body: string;
  accent: string | null;
  icon: string | null;
  link: string | null;
  order: number;
  active: boolean;
};

export type Timeline = {
  id: string;
  year: string;
  title: string;
  description: string;
  highlight: string | null;
  icon: string | null;
  order: number;
};

export type Offer = {
  id: string;
  title: string;
  body: string | null;
  badge: string | null;
  curve: number;
  tilt: number;
  accent: string;
  active: boolean;
  order: number;
};

export type Branch = {
  id: string;
  name: string;
  kind: string;
  address: string;
  street: string | null;
  subCity: string | null;
  city: string;
  phones: string;
  emails: string | null;
  telegram: string | null;
  instagram: string | null;
  facebook: string | null;
  website: string | null;
  hours: string | null;
  landmark: string | null;
  services: string | null;
  mapLat: number | null;
  mapLng: number | null;
  mapEmbed: string | null;
  order: number;
};

export type SubBrand = {
  id: string;
  key: string;
  name: string;
  tagline: string | null;
  description: string;
  audience: string | null;
  catalog: string | null;
  accent: string;
  icon: string | null;
  order: number;
};

export type Faq = {
  id: string;
  question: string;
  answer: string;
  category: string;
  order: number;
};

export type Testimonial = {
  id: string;
  name: string;
  role: string | null;
  quote: string;
  rating: number;
  avatar: string | null;
  order: number;
};

export type ContactLink = {
  id: string;
  label: string;
  detail: string;
  href: string;
  kind: string; // phone | place | instagram | tiktok | facebook | youtube | email | web | telegram | whatsapp
  accent: string; // gold | emerald | garnet | rose | teal | plum | sapphire | amber
  active: boolean;
  order: number;
};
