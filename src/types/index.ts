import type { OrderStatus } from "@/lib/order-status";

export type Role = "customer" | "seller" | "admin";

export type SellerShopRef = { id: string; slug: string; name: string };

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  avatar: string;
  email: string;
  role: Role;
  shop: SellerShopRef | null;
};

export type UserSummary = {
  _id: string;
  username: string;
  displayName: string;
  avatar: string;
  role: Role;
};

export type UserProfile = UserSummary & {
  bio: string;
  followersCount: number;
  followingCount: number;
  postsCount: number;
  createdAt: string;
  isFollowing: boolean;
  isSelf: boolean;
  shop: { slug: string; name: string; logo: string } | null;
};

export type Category = { _id: string; name: string; nameAr: string; slug: string; icon: string; image: string };

export type ShopSummary = {
  _id: string;
  name: string;
  slug: string;
  logo: string;
  wilaya: string;
  ratingAvg: number;
  ratingCount: number;
  owner: string;
};

export type Shop = ShopSummary & {
  cover: string;
  description: string;
  phone: string;
  email: string;
  address: string;
  category?: string | null;
  deliveryFeeHome: number;
  deliveryFeeDesk: number;
  freeDeliveryThreshold: number;
  productsCount: number;
  salesCount: number;
  createdAt: string;
};

export type ShopPublic = Shop & {
  ownerUser: UserSummary;
  followersCount: number;
  isFollowing: boolean;
  isOwner: boolean;
};

export type Variant = { name: string; options: string[] };

export type ProductCard = {
  _id: string;
  title: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  images: string[];
  ratingAvg: number;
  ratingCount: number;
  salesCount: number;
  stock: number;
  status: "active" | "draft" | "archived";
  shop: ShopSummary;
};

export type Product = ProductCard & {
  description: string;
  video: string;
  category: Category | null;
  variants: Variant[];
  tags: string[];
  createdAt: string;
};

export type Media = { url: string; kind: "image" | "video"; poster?: string };

export type Post = {
  _id: string;
  author: UserSummary;
  type: "image" | "video";
  media: Media[];
  caption: string;
  hashtags: string[];
  products: ProductCard[];
  likesCount: number;
  commentsCount: number;
  savesCount: number;
  sharesCount: number;
  viewsCount: number;
  createdAt: string;
  liked: boolean;
  saved: boolean;
  followingAuthor: boolean;
};

export type Comment = {
  _id: string;
  post: string;
  author: UserSummary;
  parent: string | null;
  body: string;
  repliesCount: number;
  createdAt: string;
};

export type CartLine = {
  _id: string;
  variant: string;
  quantity: number;
  product: ProductCard;
  available: boolean;
};

export type CartShop = ShopSummary & { deliveryFeeHome: number; deliveryFeeDesk: number; freeDeliveryThreshold: number };

export type CartGroup = { shop: CartShop; items: CartLine[]; subtotal: number };

export type Cart = { groups: CartGroup[]; count: number; subtotal: number };

export type OrderItem = { product: string; title: string; image: string; price: number; variant: string; quantity: number };

export type Order = {
  _id: string;
  number: string;
  customer: UserSummary;
  shop: ShopSummary & { phone?: string };
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  commission: number;
  paymentMethod: "cod" | "wallet";
  shipping: {
    fullName: string;
    phone: string;
    wilaya: string;
    commune: string;
    address: string;
    deliveryType: "home" | "desk";
    note: string;
  };
  status: OrderStatus;
  history: { status: OrderStatus; by?: string; note: string; at: string }[];
  createdAt: string;
  updatedAt: string;
};

export type Review = {
  _id: string;
  user: UserSummary;
  rating: number;
  comment: string;
  createdAt: string;
};

export type Notification = {
  _id: string;
  type: string;
  /** Translation key under `notif.*` (empty for legacy notifications) and its parameters. */
  key: string;
  params: Record<string, string | number>;
  text: string;
  link: string;
  read: boolean;
  createdAt: string;
  actor?: UserSummary | null;
};

export type Transaction = {
  _id: string;
  type: "topup" | "withdrawal" | "payment" | "refund" | "earning";
  direction: "credit" | "debit";
  amount: number;
  status: "pending" | "completed" | "cancelled" | "failed";
  reference: string;
  method: string;
  account: string;
  note: string;
  mode: "mock" | "live";
  createdAt: string;
};

export type Wallet = { balance: number; held: number; currency: string };

export type Paginated<T> = { items: T[]; page: number; hasMore: boolean };

export type ConversationSummary = {
  _id: string;
  other: UserSummary;
  lastMessage: { body: string; sender: string } | null;
  lastMessageAt: string | null;
  unread: number;
};

export type SharedProduct = { _id: string; title: string; slug: string; price: number; images: string[] };

export type ChatMessage = {
  _id: string;
  conversation: string;
  sender: string;
  body: string;
  product: SharedProduct | null;
  readAt: string | null;
  createdAt: string;
};
