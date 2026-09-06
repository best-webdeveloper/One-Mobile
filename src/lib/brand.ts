// ONE Mobile brand constants
export const BRAND = {
  name: "ONE Mobile",
  legal: "ONE Mobile",
  city: "Addis Ababa, Ethiopia",
  promise: "100% Trusted",
  tiktok: "https://tiktok.com/@onemobile77",
  tiktokHandle: "@onemobile77",
  instagram: "https://instagram.com/onemobileth",
  instagramHandle: "@onemobileth",
  facebook: "https://facebook.com/onemobilethio",
  youtube: "https://youtube.com/@onemobileth",
  website: "https://onemobileth.com",
  email: "info@onemobileth.com",
  phone: "+251 91 973 3358",
  phoneAlt: "0911 95 67 91",
  address: "Alemnesh Plaza, Bole Medhanialem, Bole, Addis Ababa, Ethiopia",
  landmark: "In front of Bole High School, near Edna Mall",
  hours: "Mon–Sat · 8:30 — 20:00",
  logo: "/one-logo.png",
} as const;

export const NAV_LINKS = [
  { label: "Products", href: "#products" },
  { label: "Exchange", href: "#exchange" },
  { label: "Videos", href: "#videos" },
  { label: "Gallery", href: "#gallery" },
  { label: "Collections", href: "#sub-brands" },
  { label: "Visit", href: "#contact" },
] as const;

export const formatETB = (n: number) =>
  new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(n) + " ETB";
