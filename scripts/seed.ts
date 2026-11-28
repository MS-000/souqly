/**
 * Development seed. Resets the Souqly database and fills it with realistic demo data.
 * Usage: npm run seed   (reads MONGODB_URI from .env.local)
 */
import { readFileSync, existsSync } from "fs";
import path from "path";
import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";
import {
  Cart,
  Category,
  Comment,
  Conversation,
  Follow,
  Message,
  Like,
  Notification,
  Order,
  Post,
  Product,
  Review,
  SavedPost,
  Shop,
  Transaction,
  User,
  Wallet,
} from "../src/models";

function loadEnv() {
  for (const file of [".env.local", ".env"]) {
    const p = path.join(process.cwd(), file);
    if (!existsSync(p)) continue;
    for (const line of readFileSync(p, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"]*)"?\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
    }
  }
}

const DEMO_PASSWORD = "demo1234";
const img = (id: string, w = 900) => `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
const vid = (id: string) => `https://res.cloudinary.com/demo/video/upload/c_fill,h_1280,w_720,q_auto/${id}.mp4`;
const daysAgo = (d: number, h = 0) => new Date(Date.now() - d * 86_400_000 - h * 3_600_000);

let seed = 42;
const rand = () => {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
};
const pick = <T,>(arr: T[], n: number) => [...arr].sort(() => rand() - 0.5).slice(0, n);

const CATEGORIES = [
  { name: "Mode", nameAr: "موضة", slug: "mode", icon: "shirt" },
  { name: "Chaussures", nameAr: "أحذية", slug: "chaussures", icon: "footprints" },
  { name: "Beauté & soins", nameAr: "جمال وعناية", slug: "beaute", icon: "sparkles" },
  { name: "Électronique", nameAr: "إلكترونيات", slug: "electronique", icon: "smartphone" },
  { name: "Bijoux & montres", nameAr: "مجوهرات وساعات", slug: "bijoux", icon: "gem" },
  { name: "Sacs & accessoires", nameAr: "حقائب وإكسسوارات", slug: "sacs", icon: "shopping-bag" },
  { name: "Épicerie & café", nameAr: "بقالة وقهوة", slug: "epicerie", icon: "coffee" },
  { name: "Maison", nameAr: "المنزل", slug: "maison", icon: "sofa" },
];

const SELLERS = [
  {
    username: "darelmoda", email: "seller@souqly.dz", displayName: "Dar El Moda", avatar: img("1515886657613-9f3515b0c78f", 300),
    bio: "Prêt-à-porter femme · Alger centre · Livraison 58 wilayas", wilaya: "Alger",
    shop: { name: "Dar El Moda", category: "mode", cover: img("1490481651871-ab68de25d43d", 1400), description: "Collections femme sélectionnées chaque semaine. Tailles S à XXL, échange sous 7 jours.", deliveryFeeHome: 600, deliveryFeeDesk: 400, freeDeliveryThreshold: 15000 },
  },
  {
    username: "sneakers.dz", email: "sneakers@souqly.dz", displayName: "Sneakers DZ", avatar: img("1600185365483-26d7a4cc7519", 300),
    bio: "Sneakers originales · Oran 🇩🇿", wilaya: "Oran",
    shop: { name: "Sneakers DZ", category: "chaussures", cover: img("1491553895911-0055eca6402d", 1400), description: "Les modèles les plus demandés, 100% authentiques. Essayage possible en point relais.", deliveryFeeHome: 700, deliveryFeeDesk: 450, freeDeliveryThreshold: 0 },
  },
  {
    username: "zahra.beauty", email: "zahra@souqly.dz", displayName: "Zahra Beauty", avatar: img("1494790108377-be9c29b29330", 300),
    bio: "Soins & maquillage · Constantine", wilaya: "Constantine",
    shop: { name: "Zahra Beauty", category: "beaute", cover: img("1522335789203-aabd1fc54bc9", 1400), description: "Cosmétiques et soins de la peau, conseils personnalisés en vidéo.", deliveryFeeHome: 500, deliveryFeeDesk: 350, freeDeliveryThreshold: 8000 },
  },
  {
    username: "techzone.dz", email: "techzone@souqly.dz", displayName: "TechZone Algérie", avatar: img("1507003211169-0a1dd7228f2d", 300),
    bio: "Smartphones, audio, accessoires · Sétif · Garantie 6 mois", wilaya: "Sétif",
    shop: { name: "TechZone Algérie", category: "electronique", cover: img("1517336714731-489689fd1ca8", 1400), description: "High-tech garanti, testé avant expédition.", deliveryFeeHome: 800, deliveryFeeDesk: 500, freeDeliveryThreshold: 50000 },
  },
  {
    username: "bijoux.tlemcen", email: "bijoux@souqly.dz", displayName: "Bijoux de Tlemcen", avatar: img("1438761681033-6461ffad8d80", 300),
    bio: "Bijoux et montres · Tlemcen", wilaya: "Tlemcen",
    shop: { name: "Bijoux de Tlemcen", category: "bijoux", cover: img("1515562141207-7a88fb7ce338", 1400), description: "Bijoux fantaisie et montres, emballage cadeau offert.", deliveryFeeHome: 500, deliveryFeeDesk: 300, freeDeliveryThreshold: 6000 },
  },
  {
    username: "cafe.delices", email: "cafe@souqly.dz", displayName: "Café & Délices", avatar: img("1472099645785-5658abf4ff4e", 300),
    bio: "Torréfaction artisanale · Blida", wilaya: "Blida",
    shop: { name: "Café & Délices", category: "epicerie", cover: img("1509042239860-f550ce710b93", 1400), description: "Café fraîchement torréfié et douceurs, préparés le jour de l'envoi.", deliveryFeeHome: 450, deliveryFeeDesk: 300, freeDeliveryThreshold: 5000 },
  },
];

const CREATORS = [
  { username: "demo", email: "demo@souqly.dz", displayName: "Client Démo", avatar: "", bio: "Compte de démonstration", wilaya: "Alger" },
  { username: "amina.b", email: "amina@souqly.dz", displayName: "Amina Belkacem", avatar: img("1534528741775-53994a69daeb", 300), bio: "Mode & lifestyle · Alger ✨", wilaya: "Alger" },
  { username: "yacine.dz", email: "yacine@souqly.dz", displayName: "Yacine", avatar: img("1500648767791-00dcc994a43e", 300), bio: "Sneakerhead · Oran", wilaya: "Oran" },
  { username: "sara.lifestyle", email: "sara@souqly.dz", displayName: "Sara M.", avatar: img("1544005313-94ddf0286df2", 300), bio: "Beauté, voyages, bonnes adresses", wilaya: "Annaba" },
  { username: "karim_tech", email: "karim@souqly.dz", displayName: "Karim Tech", avatar: img("1506794778202-cad84cf45f1d", 300), bio: "Tests et avis high-tech 📱", wilaya: "Blida" },
];

type P = { shop: string; cat: string; title: string; price: number; compare?: number; stock: number; images: string[]; desc: string; variants?: { name: string; options: string[] }[]; tags: string[]; video?: string };

const PRODUCTS: P[] = [
  { shop: "darelmoda", cat: "mode", title: "Ensemble lin beige deux pièces", price: 6900, compare: 8500, stock: 24, images: [img("1515886657613-9f3515b0c78f"), img("1434389677669-e08b4cac3105")], desc: "Ensemble chemise + pantalon en lin respirant, coupe ample. Parfait pour l'été.", variants: [{ name: "Taille", options: ["S", "M", "L", "XL"] }], tags: ["lin", "ete", "ensemble"] },
  { shop: "darelmoda", cat: "mode", title: "T-shirt oversize coton bio", price: 2400, stock: 60, images: [img("1521572163474-6864f9cf17ab"), img("1503341455253-b2e723bb3dbb")], desc: "Coton biologique 240 g/m², coupe oversize unisexe.", variants: [{ name: "Taille", options: ["S", "M", "L", "XL"] }, { name: "Couleur", options: ["Blanc", "Noir"] }], tags: ["tshirt", "basique"] },
  { shop: "darelmoda", cat: "mode", title: "Hoodie molleton premium", price: 4800, compare: 5900, stock: 18, images: [img("1556821840-3a63f95609a7")], desc: "Molleton gratté intérieur, capuche doublée, poche kangourou.", variants: [{ name: "Taille", options: ["M", "L", "XL"] }], tags: ["hoodie", "hiver"] },
  { shop: "darelmoda", cat: "sacs", title: "Sac à main cuir camel", price: 7500, compare: 9800, stock: 9, images: [img("1584917865442-de89df76afd3"), img("1548036328-c9fa89d128fa")], desc: "Cuir synthétique haut de gamme, bandoulière amovible, 3 compartiments.", tags: ["sac", "cuir"] },
  { shop: "darelmoda", cat: "mode", title: "Robe portefeuille fluide", price: 5600, stock: 14, images: [img("1490481651871-ab68de25d43d")], desc: "Robe mi-longue cache-cœur, tissu fluide qui ne se froisse pas.", variants: [{ name: "Taille", options: ["S", "M", "L"] }], tags: ["robe"] },

  { shop: "sneakers.dz", cat: "chaussures", title: "Sneakers Air rouge édition", price: 18500, compare: 22000, stock: 7, images: [img("1542291026-7eec264c27ff"), img("1608231387042-66d1773070a5")], desc: "Modèle iconique, semelle à amorti visible. Livré avec boîte d'origine.", variants: [{ name: "Pointure", options: ["40", "41", "42", "43", "44"] }], tags: ["sneakers", "rouge"] },
  { shop: "sneakers.dz", cat: "chaussures", title: "Running légères blanches", price: 12900, stock: 15, images: [img("1600185365483-26d7a4cc7519"), img("1606107557195-0e29a4b5b4aa")], desc: "Mesh respirant, semelle réactive pour la course et la ville.", variants: [{ name: "Pointure", options: ["39", "40", "41", "42", "43"] }], tags: ["running", "blanc"] },
  { shop: "sneakers.dz", cat: "chaussures", title: "Baskets classiques duo", price: 9900, compare: 11500, stock: 20, images: [img("1491553895911-0055eca6402d")], desc: "Un classique intemporel, cuir et daim.", variants: [{ name: "Pointure", options: ["38", "39", "40", "41", "42", "43", "44"] }], tags: ["baskets"] },
  { shop: "sneakers.dz", cat: "chaussures", title: "Chaussures de ville daim", price: 8400, stock: 0, images: [img("1560343090-f0409e92791a")], desc: "Daim souple, semelle gomme. Réassort prévu bientôt.", variants: [{ name: "Pointure", options: ["41", "42", "43"] }], tags: ["ville"] },
  { shop: "sneakers.dz", cat: "sacs", title: "Sac à dos urbain 22L", price: 5200, stock: 30, images: [img("1553062407-98eeb64c6a62")], desc: "Compartiment laptop 15\", tissu déperlant.", tags: ["sac", "laptop"] },

  { shop: "zahra.beauty", cat: "beaute", title: "Sérum éclat vitamine C", price: 3200, compare: 3900, stock: 45, images: [img("1620916566398-39f1143ab7be"), img("1612817288484-6f916006741a")], desc: "Sérum 15% vitamine C, unifie le teint en 4 semaines.", tags: ["serum", "skincare"] },
  { shop: "zahra.beauty", cat: "beaute", title: "Coffret maquillage essentiels", price: 5900, stock: 20, images: [img("1596462502278-27bfdc403348"), img("1522335789203-aabd1fc54bc9")], desc: "Palette, mascara, rouge à lèvres et pinceaux dans une trousse.", tags: ["maquillage", "coffret"] },
  { shop: "zahra.beauty", cat: "beaute", title: "Routine hydratante 3 étapes", price: 4500, stock: 33, images: [img("1556228578-8c89e6adf883"), img("1571781926291-c477ebfd024b")], desc: "Nettoyant, tonique et crème — pour peaux normales à sèches.", tags: ["routine", "hydratation"] },
  { shop: "zahra.beauty", cat: "beaute", title: "Eau de parfum Ambre 50 ml", price: 6800, compare: 8000, stock: 12, images: [img("1594035910387-fea47794261f"), img("1585386959984-a4155224a1ad")], desc: "Notes d'ambre, vanille et bois de santal. Tenue 8 h.", tags: ["parfum"] },
  { shop: "zahra.beauty", cat: "beaute", title: "Parfum Fleur Blanche 100 ml", price: 7900, stock: 10, images: [img("1541643600914-78b084683601")], desc: "Floral et frais, jasmin et fleur d'oranger.", tags: ["parfum", "floral"] },

  { shop: "techzone.dz", cat: "electronique", title: "Casque sans fil réduction de bruit", price: 15900, compare: 19900, stock: 11, images: [img("1505740420928-5e560c06d30e"), img("1484704849700-f032a568e944")], desc: "Réduction active du bruit, 30 h d'autonomie, charge rapide USB-C.", variants: [{ name: "Couleur", options: ["Jaune", "Noir"] }], tags: ["casque", "audio"] },
  { shop: "techzone.dz", cat: "electronique", title: "Écouteurs true wireless", price: 6900, stock: 40, images: [img("1610945265064-0e34e5519bbf")], desc: "Bluetooth 5.3, étui de charge, résistants à la transpiration.", tags: ["ecouteurs", "bluetooth"] },
  { shop: "techzone.dz", cat: "electronique", title: "Smartphone 128 Go reconditionné", price: 58000, compare: 69000, stock: 5, images: [img("1592899677977-9c10ca588bbd"), img("1511707171634-5f897ff02aa9")], desc: "Reconditionné grade A, batterie > 90 %, garantie 6 mois.", variants: [{ name: "Couleur", options: ["Noir", "Blanc"] }], tags: ["smartphone"] },
  { shop: "techzone.dz", cat: "electronique", title: "Montre connectée sport", price: 9500, stock: 22, images: [img("1546868871-7041f2a55e12")], desc: "Suivi cardio, GPS, notifications, 7 jours d'autonomie.", tags: ["montre", "sport"] },
  { shop: "techzone.dz", cat: "electronique", title: "Tablette 10\" Full HD", price: 32000, stock: 6, images: [img("1544244015-0df4b3ffc6b0")], desc: "Écran 10 pouces, 64 Go, idéale études et streaming.", tags: ["tablette"] },
  { shop: "techzone.dz", cat: "electronique", title: "Appareil photo instantané", price: 14500, stock: 8, images: [img("1526170375885-4d8ecf77b99f")], desc: "Photos imprimées en quelques secondes, style rétro.", tags: ["photo", "retro"] },

  { shop: "bijoux.tlemcen", cat: "bijoux", title: "Boucles d'oreilles dorées", price: 1900, stock: 50, images: [img("1535632066927-ab7c9ab60908")], desc: "Acier inoxydable doré à l'or fin, hypoallergénique.", tags: ["boucles", "dore"] },
  { shop: "bijoux.tlemcen", cat: "bijoux", title: "Parure collier & bracelet", price: 4200, compare: 5200, stock: 16, images: [img("1515562141207-7a88fb7ce338")], desc: "Parure fine, livrée en écrin cadeau.", tags: ["parure", "cadeau"] },
  { shop: "bijoux.tlemcen", cat: "bijoux", title: "Montre classique cadran blanc", price: 7800, stock: 13, images: [img("1523275335684-37898b6baf30")], desc: "Bracelet cuir, mouvement quartz, étanche 3 ATM.", tags: ["montre"] },
  { shop: "bijoux.tlemcen", cat: "sacs", title: "Lunettes de soleil polarisées", price: 3500, compare: 4500, stock: 25, images: [img("1572635196237-14b3f281503f")], desc: "Verres polarisés UV400, monture légère.", tags: ["lunettes", "ete"], video: vid("docs/sunglasses") },

  { shop: "cafe.delices", cat: "epicerie", title: "Café grains torréfaction maison 500 g", price: 1600, stock: 80, images: [img("1509042239860-f550ce710b93"), img("1495474472287-4d71bcdd2085")], desc: "Arabica d'Éthiopie et du Brésil, torréfié à Blida.", variants: [{ name: "Mouture", options: ["Grains", "Moulu espresso", "Moulu filtre"] }], tags: ["cafe"] },
  { shop: "cafe.delices", cat: "epicerie", title: "Tablettes chocolat noir 70% (x3)", price: 1350, stock: 60, images: [img("1511381939415-e44015466834")], desc: "Trois tablettes de 100 g, cacao 70 %.", tags: ["chocolat"] },
  { shop: "cafe.delices", cat: "maison", title: "Coffret ustensiles cuisine", price: 4900, stock: 12, images: [img("1556909114-f6e7ad7d3136")], desc: "Set de 8 ustensiles en bois et silicone.", tags: ["cuisine"] },
];

/**
 * `--if-empty` (used by the Vercel build when SEED_DEMO_DATA=true): only seeds a database that has
 * no users yet, so it never wipes real data, and never fails the build.
 */
const IF_EMPTY = process.argv.includes("--if-empty");

async function main() {
  loadEnv();
  if (IF_EMPTY && process.env.SEED_DEMO_DATA !== "true") return;
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    if (IF_EMPTY) return console.warn("[seed] MONGODB_URI not set, skipping demo data.");
    throw new Error("MONGODB_URI missing (copy .env.example to .env.local)");
  }
  const isLocal = /^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(uri);
  if (!IF_EMPTY && !isLocal && process.env.SEED_ALLOW_REMOTE !== "true") {
    throw new Error("Refusing to reset a remote database. Re-run with SEED_ALLOW_REMOTE=true if you really mean to wipe it.");
  }
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  if (IF_EMPTY && (await User.estimatedDocumentCount()) > 0) {
    console.log("[seed] Database already has data, skipping demo data.");
    return mongoose.disconnect();
  }
  console.log(`Seeding ${mongoose.connection.name}…`);

  const models = [Cart, Category, Comment, Conversation, Follow, Like, Message, Notification, Order, Post, Product, Review, SavedPost, Shop, Transaction, User, Wallet] as unknown as mongoose.Model<unknown>[];
  await Promise.all(models.map((m) => m.deleteMany({})));
  await Promise.all(models.map((m) => m.syncIndexes()));

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const categories = await Category.insertMany(CATEGORIES.map((c, i) => ({ ...c, order: i })));
  const catId = (slug: string) => categories.find((c) => c.slug === slug)!._id;

  const sellerUsers = await User.insertMany(
    SELLERS.map((s) => ({ username: s.username, email: s.email, displayName: s.displayName, avatar: s.avatar, bio: s.bio, wilaya: s.wilaya, role: "seller", passwordHash })),
  );
  const creatorUsers = await User.insertMany(CREATORS.map((c) => ({ ...c, role: "customer", passwordHash })));
  const allUsers = [...sellerUsers, ...creatorUsers];
  const userBy = (u: string) => allUsers.find((x) => x.username === u)!;
  await Wallet.insertMany(allUsers.map((u) => ({ user: u._id })));

  const shops = await Shop.insertMany(
    SELLERS.map((s) => ({
      owner: userBy(s.username)._id,
      name: s.shop.name,
      slug: s.username.replace(/\./g, "-"),
      logo: s.avatar,
      cover: s.shop.cover,
      description: s.shop.description,
      category: catId(s.shop.category),
      phone: "0555" + String(100000 + Math.floor(rand() * 899999)),
      email: s.email,
      wilaya: s.wilaya,
      address: `Centre-ville, ${s.wilaya}`,
      deliveryFeeHome: s.shop.deliveryFeeHome,
      deliveryFeeDesk: s.shop.deliveryFeeDesk,
      freeDeliveryThreshold: s.shop.freeDeliveryThreshold,
    })),
  );
  const shopBy = (username: string) => shops.find((s) => String(s.owner) === String(userBy(username)._id))!;

  const products = await Product.insertMany(
    PRODUCTS.map((p, i) => ({
      shop: shopBy(p.shop)._id,
      seller: userBy(p.shop)._id,
      title: p.title,
      slug: `${p.title.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}-${(1000 + i).toString(36)}`,
      description: p.desc,
      price: p.price,
      compareAtPrice: p.compare,
      images: p.images,
      video: p.video ?? "",
      category: catId(p.cat),
      variants: p.variants ?? [],
      stock: p.stock,
      tags: p.tags,
      salesCount: Math.floor(rand() * 140),
    })),
  );
  await Promise.all(shops.map((s) => Shop.updateOne({ _id: s._id }, { productsCount: products.filter((p) => String(p.shop) === String(s._id)).length })));
  const prod = (title: string) => products.find((p) => p.title === title)!;

  // ---- Posts ----
  type SeedPost = { author: string; caption: string; video?: string; images?: string[]; products: string[]; d: number };
  const POSTS: SeedPost[] = [
    { author: "bijoux.tlemcen", caption: "Les polarisées sont de retour 😎 Livraison 58 wilayas #lunettes #ete #algerie", video: vid("docs/sunglasses"), products: ["Lunettes de soleil polarisées"], d: 0 },
    { author: "amina.b", caption: "Mon look de la semaine, tout vient de chez @darelmoda 🤍 #ootd #mode #alger", images: [img("1515886657613-9f3515b0c78f", 1080), img("1434389677669-e08b4cac3105", 1080)], products: ["Ensemble lin beige deux pièces"], d: 0 },
    { author: "karim_tech", caption: "Test du casque à réduction de bruit : bluffant pour le prix 🎧 #tech #audio #avis", video: vid("docs/walking_talking"), products: ["Casque sans fil réduction de bruit", "Écouteurs true wireless"], d: 1 },
    { author: "sneakers.dz", caption: "Nouvel arrivage 🔥 Pointures 40 à 44, stock limité ! #sneakers #oran", images: [img("1542291026-7eec264c27ff", 1080), img("1608231387042-66d1773070a5", 1080)], products: ["Sneakers Air rouge édition"], d: 1 },
    { author: "zahra.beauty", caption: "Routine glow en 3 étapes ✨ Résultat après 2 semaines #skincare #beaute", images: [img("1620916566398-39f1143ab7be", 1080), img("1556228578-8c89e6adf883", 1080)], products: ["Sérum éclat vitamine C", "Routine hydratante 3 étapes"], d: 2 },
    { author: "sara.lifestyle", caption: "Petite danse avant le week-end 💃 #weekend #vibes", video: vid("samples/dance-2"), products: [], d: 2 },
    { author: "cafe.delices", caption: "Torréfié ce matin, expédié cet après-midi ☕ #cafe #blida #artisanal", images: [img("1509042239860-f550ce710b93", 1080), img("1495474472287-4d71bcdd2085", 1080)], products: ["Café grains torréfaction maison 500 g"], d: 3 },
    { author: "techzone.dz", caption: "Smartphone reconditionné grade A, garanti 6 mois 📱 #smartphone #promo", images: [img("1592899677977-9c10ca588bbd", 1080)], products: ["Smartphone 128 Go reconditionné"], d: 3 },
    { author: "yacine.dz", caption: "Ma rotation de la semaine 👟 Laquelle vous préférez ? #sneakers #sneakerhead", images: [img("1600185365483-26d7a4cc7519", 1080), img("1491553895911-0055eca6402d", 1080), img("1606107557195-0e29a4b5b4aa", 1080)], products: ["Running légères blanches", "Baskets classiques duo"], d: 4 },
    { author: "darelmoda", caption: "Nouvelle collection en boutique 🛍️ Livraison offerte dès 15 000 DA #mode #nouveaute", video: vid("samples/cld-sample-video"), products: ["Robe portefeuille fluide", "Hoodie molleton premium"], d: 4 },
    { author: "bijoux.tlemcen", caption: "Idée cadeau : parure dorée en écrin 🎁 #bijoux #cadeau", images: [img("1515562141207-7a88fb7ce338", 1080), img("1535632066927-ab7c9ab60908", 1080)], products: ["Parure collier & bracelet", "Boucles d'oreilles dorées"], d: 5 },
    { author: "zahra.beauty", caption: "Notre parfum Ambre, une signature chaude pour l'hiver 🖤 #parfum", images: [img("1594035910387-fea47794261f", 1080)], products: ["Eau de parfum Ambre 50 ml"], d: 6 },
    { author: "karim_tech", caption: "La montre connectée à moins de 10 000 DA, ça vaut le coup ? Mon avis 👇 #tech #montre", images: [img("1546868871-7041f2a55e12", 1080)], products: ["Montre connectée sport"], d: 6 },
    { author: "amina.b", caption: "Le sac camel qui va avec tout 🤎 #sac #mode", images: [img("1584917865442-de89df76afd3", 1080)], products: ["Sac à main cuir camel"], d: 7 },
    { author: "techzone.dz", caption: "Souvenirs imprimés en 10 secondes 📸 #photo #retro", images: [img("1526170375885-4d8ecf77b99f", 1080)], products: ["Appareil photo instantané"], d: 8 },
    { author: "sara.lifestyle", caption: "Coffret maquillage testé et approuvé 💄 #beaute #maquillage", images: [img("1596462502278-27bfdc403348", 1080), img("1522335789203-aabd1fc54bc9", 1080)], products: ["Coffret maquillage essentiels"], d: 9 },
    { author: "yacine.dz", caption: "Road trip vers Oran 🚗 #roadtrip #algerie", video: vid("race_road_car"), products: [], d: 10 },
    { author: "cafe.delices", caption: "Pause chocolat 🍫 70% cacao #chocolat", images: [img("1511381939415-e44015466834", 1080)], products: ["Tablettes chocolat noir 70% (x3)"], d: 11 },
  ];

  const posts = await Post.insertMany(
    POSTS.map((p) => ({
      author: userBy(p.author)._id,
      type: p.video ? "video" : "image",
      media: p.video ? [{ url: p.video, kind: "video" }] : p.images!.map((url) => ({ url, kind: "image" })),
      caption: p.caption,
      hashtags: [...new Set((p.caption.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((t) => t.slice(1).toLowerCase()))],
      products: p.products.map((t) => prod(t)._id),
      viewsCount: 200 + Math.floor(rand() * 5000),
      sharesCount: Math.floor(rand() * 40),
    })),
  );
  await Post.collection.bulkWrite(posts.map((p, i) => ({ updateOne: { filter: { _id: p._id }, update: { $set: { createdAt: daysAgo(POSTS[i].d, Math.floor(rand() * 20)) } } } })));

  // ---- Follows ----
  const followPairs: [Types.ObjectId, Types.ObjectId][] = [];
  for (const u of allUsers) {
    for (const target of pick(allUsers.filter((x) => x._id !== u._id), 2 + Math.floor(rand() * 5))) followPairs.push([u._id, target._id]);
  }
  const demo = userBy("demo");
  for (const s of ["darelmoda", "zahra.beauty", "amina.b"]) {
    if (!followPairs.some(([a, b]) => a.equals(demo._id) && b.equals(userBy(s)._id))) followPairs.push([demo._id, userBy(s)._id]);
  }
  await Follow.insertMany(followPairs.map(([follower, following]) => ({ follower, following })));

  // ---- Likes, saves, comments ----
  const likes: { user: Types.ObjectId; post: Types.ObjectId }[] = [];
  const saves: { user: Types.ObjectId; post: Types.ObjectId }[] = [];
  for (const post of posts) {
    for (const u of pick(allUsers, 2 + Math.floor(rand() * 8))) likes.push({ user: u._id, post: post._id });
    for (const u of pick(allUsers, Math.floor(rand() * 3))) saves.push({ user: u._id, post: post._id });
  }
  await Like.insertMany(likes);
  await SavedPost.insertMany(saves);

  const COMMENTS = ["Trop beau 😍", "C'est dispo à Constantine ?", "Prix svp ?", "Commandé hier, reçu aujourd'hui 👌", "La qualité est top", "Vous livrez à Ouargla ?", "Magnifique 🔥", "J'adore la couleur", "Merci pour le conseil !", "Bsahtek 👏"];
  const REPLIES = ["Oui, livraison dans les 58 wilayas 🙏", "Le prix est indiqué sur la fiche produit", "Merci beaucoup !", "Disponible en point relais aussi"];
  for (const post of posts) {
    const n = Math.floor(rand() * 4);
    for (let i = 0; i < n; i++) {
      const author = pick(creatorUsers, 1)[0];
      const c = await Comment.create({ post: post._id, author: author._id, body: COMMENTS[Math.floor(rand() * COMMENTS.length)] });
      if (rand() > 0.5) {
        await Comment.create({ post: post._id, author: post.author, parent: c._id, body: REPLIES[Math.floor(rand() * REPLIES.length)] });
        await Comment.updateOne({ _id: c._id }, { repliesCount: 1 });
      }
    }
  }

  // ---- Orders for the demo customer (various statuses) ----
  const shipping = { fullName: "Client Démo", phone: "0555123456", wilaya: "Alger", commune: "Hydra", address: "12 rue des Oliviers", deliveryType: "home", note: "" };
  const ORDERS: { product: string; variant: string; qty: number; status: string; d: number; payment: "cod" | "wallet" }[] = [
    { product: "Ensemble lin beige deux pièces", variant: "Taille: M", qty: 1, status: "completed", d: 12, payment: "cod" },
    { product: "Sérum éclat vitamine C", variant: "", qty: 2, status: "completed", d: 9, payment: "cod" },
    { product: "Casque sans fil réduction de bruit", variant: "Couleur: Noir", qty: 1, status: "shipped", d: 3, payment: "cod" },
    { product: "T-shirt oversize coton bio", variant: "Taille: L / Couleur: Noir", qty: 2, status: "pending", d: 0, payment: "cod" },
    { product: "Robe portefeuille fluide", variant: "Taille: S", qty: 1, status: "confirmed", d: 1, payment: "cod" },
    { product: "Hoodie molleton premium", variant: "Taille: XL", qty: 1, status: "delivered", d: 2, payment: "cod" },
  ];
  const flow = ["pending", "confirmed", "shipped", "delivered", "completed"];
  for (const [i, o] of ORDERS.entries()) {
    const p = prod(o.product);
    const shop = shops.find((s) => s._id.equals(p.shop))!;
    const subtotal = p.price * o.qty;
    const fee = shop.freeDeliveryThreshold > 0 && subtotal >= shop.freeDeliveryThreshold ? 0 : shop.deliveryFeeHome;
    const createdAt = daysAgo(o.d, 2);
    const steps = flow.slice(0, flow.indexOf(o.status) + 1);
    const order = await Order.create({
      number: `SQ-SEED-${String(1001 + i)}`,
      customer: demo._id,
      shop: shop._id,
      items: [{ product: p._id, title: p.title, image: p.images[0], price: p.price, variant: o.variant, quantity: o.qty }],
      subtotal,
      deliveryFee: fee,
      total: subtotal + fee,
      commission: Math.round(subtotal * 0.05),
      paymentMethod: o.payment,
      shipping,
      status: o.status,
      history: steps.map((s, k) => ({ status: s, by: k === 0 || s === "completed" ? demo._id : shop.owner, note: "", at: new Date(createdAt.getTime() + k * 7 * 3_600_000) })),
    });
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt } });
    if (o.status !== "completed") await Product.updateOne({ _id: p._id }, { $inc: { stock: -o.qty } });
  }

  // Extra orders from other customers so seller dashboards show activity.
  for (let i = 0; i < 26; i++) {
    const customer = pick(creatorUsers.filter((u) => u.username !== "demo"), 1)[0];
    const p = pick(products.filter((x) => x.stock > 0), 1)[0];
    const shop = shops.find((s) => s._id.equals(p.shop))!;
    const status = pick(["completed", "completed", "completed", "shipped", "pending", "confirmed", "cancelled"], 1)[0];
    const qty = 1 + Math.floor(rand() * 2);
    const createdAt = daysAgo(Math.floor(rand() * 13), Math.floor(rand() * 20));
    const order = await Order.create({
      number: `SQ-SEED-${String(2001 + i)}`,
      customer: customer._id,
      shop: shop._id,
      items: [{ product: p._id, title: p.title, image: p.images[0], price: p.price, variant: p.variants[0] ? `${p.variants[0].name}: ${p.variants[0].options[0]}` + (p.variants[1] ? ` / ${p.variants[1].name}: ${p.variants[1].options[0]}` : "") : "", quantity: qty }],
      subtotal: p.price * qty,
      deliveryFee: shop.deliveryFeeDesk,
      total: p.price * qty + shop.deliveryFeeDesk,
      commission: Math.round(p.price * qty * 0.05),
      paymentMethod: "cod",
      shipping: { ...shipping, fullName: customer.displayName, wilaya: customer.wilaya || "Alger", commune: "Centre", deliveryType: "desk" },
      status,
      history: [{ status: "pending", by: customer._id, note: "", at: createdAt }, ...(status !== "pending" ? [{ status, by: shop.owner, note: "", at: createdAt }] : [])],
    });
    await Order.collection.updateOne({ _id: order._id }, { $set: { createdAt } });
  }

  // ---- Reviews (only on products from completed orders) ----
  const REVIEW_TEXT = ["Conforme à la description, livraison rapide.", "Très bonne qualité, je recommande !", "Bon produit, emballage soigné.", "Parfait, vendeur sérieux.", "Un peu long à arriver mais très satisfaite."];
  const completed = await Order.find({ status: "completed" }).lean();
  const reviewed = new Set<string>();
  for (const o of completed) {
    const key = `${o.customer}-${o.items[0].product}`;
    if (reviewed.has(key)) continue;
    reviewed.add(key);
    await Review.create({ product: o.items[0].product, shop: o.shop, user: o.customer, order: o._id, rating: 4 + Math.round(rand()), comment: REVIEW_TEXT[Math.floor(rand() * REVIEW_TEXT.length)] });
  }

  // ---- Recompute denormalized counters from the source collections ----
  for (const u of allUsers) {
    const [followers, following, postsCount] = await Promise.all([
      Follow.countDocuments({ following: u._id }),
      Follow.countDocuments({ follower: u._id }),
      Post.countDocuments({ author: u._id }),
    ]);
    await User.updateOne({ _id: u._id }, { followersCount: followers * 37 + Math.floor(rand() * 300), followingCount: following, postsCount });
  }
  // Follower counts above are inflated for a realistic look; real follow/unfollow keeps them in sync from here on.
  for (const p of posts) {
    const [l, c, s] = await Promise.all([Like.countDocuments({ post: p._id }), Comment.countDocuments({ post: p._id }), SavedPost.countDocuments({ post: p._id })]);
    await Post.updateOne({ _id: p._id }, { likesCount: l * 23 + Math.floor(rand() * 50) + l, commentsCount: c, savesCount: s }, { timestamps: false });
  }
  for (const p of products) {
    const agg = await Review.aggregate([{ $match: { product: p._id } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
    if (agg[0]) await Product.updateOne({ _id: p._id }, { ratingAvg: Math.round(agg[0].avg * 10) / 10, ratingCount: agg[0].n });
  }
  for (const s of shops) {
    const agg = await Review.aggregate([{ $match: { shop: s._id } }, { $group: { _id: null, avg: { $avg: "$rating" }, n: { $sum: 1 } } }]);
    const sales = await Order.aggregate([{ $match: { shop: s._id, status: "completed" } }, { $unwind: "$items" }, { $group: { _id: null, n: { $sum: "$items.quantity" } } }]);
    await Shop.updateOne({ _id: s._id }, { ratingAvg: agg[0] ? Math.round(agg[0].avg * 10) / 10 : 0, ratingCount: agg[0]?.n ?? 0, salesCount: (sales[0]?.n ?? 0) + Math.floor(rand() * 200) });
  }

  // ---- Wallet (development mode: mock top-up only) ----
  await Transaction.create({ user: demo._id, type: "topup", direction: "credit", amount: 20000, method: "edahabia", status: "completed", reference: "TOP-SEED-0001", note: "", mode: "mock" });
  await Wallet.updateOne({ user: demo._id }, { balance: 20000 });

  // ---- Direct messages ----
  const THREADS: { with: string; product?: string; lines: [string, string, number][] }[] = [
    {
      with: "darelmoda",
      product: "Robe portefeuille fluide",
      lines: [
        ["demo", "Bonjour, la robe taille comment ? Je fais du 38 habituellement.", 26],
        ["darelmoda", "Bonjour ! Elle taille normalement, prenez un M pour du 38 🙂", 25],
        ["demo", "Parfait, je viens de commander. Vous expédiez quand ?", 24],
        ["darelmoda", "Commande confirmée, elle part demain matin avec Yalidine.", 3],
      ],
    },
    {
      with: "zahra.beauty",
      lines: [
        ["demo", "Le sérum vitamine C convient aux peaux sensibles ?", 50],
        ["zahra.beauty", "Oui, commencez un jour sur deux la première semaine 👍", 48],
        ["zahra.beauty", "Je vous conseille aussi la crème de la routine hydratante en complément.", 2],
      ],
    },
  ];
  for (const t of THREADS) {
    const a = demo._id.toString();
    const b = userBy(t.with)._id.toString();
    const conv = await Conversation.create({ key: [a, b].sort().join(":"), participants: [a, b].sort() });
    const msgs = await Message.insertMany(
      t.lines.map(([from, body], i) => ({
        conversation: conv._id,
        sender: userBy(from)._id,
        body,
        product: i === 0 && t.product ? prod(t.product)._id : undefined,
      })),
    );
    // Earlier messages are read; the seller's latest reply stays unread for the demo customer.
    await Message.collection.bulkWrite(
      msgs.map((m, i) => {
        const at = daysAgo(0, t.lines[i][2]);
        const unread = i === msgs.length - 1 && t.lines[i][0] !== "demo";
        return { updateOne: { filter: { _id: m._id }, update: { $set: { createdAt: at, readAt: unread ? null : at } } } };
      }),
    );
    const last = t.lines[t.lines.length - 1];
    await Conversation.updateOne({ _id: conv._id }, { lastMessage: { body: last[1], sender: userBy(last[0])._id }, lastMessageAt: daysAgo(0, last[2]) });
  }

  // ---- Notifications ----
  const seller = userBy("darelmoda");
  await Notification.insertMany([
    { recipient: demo._id, actor: seller._id, type: "order_update", key: "orderUpdate", params: { number: "SQ-SEED-1005", status: "@order.status.confirmed" }, text: "Commande SQ-SEED-1005 : Confirmée", link: "/orders", read: false },
    { recipient: demo._id, actor: userBy("amina.b")._id, type: "follow", key: "follow", params: { actor: "Amina Belkacem" }, text: "Amina Belkacem a commencé à vous suivre", link: "/u/amina.b", read: false },
    { recipient: demo._id, type: "wallet", key: "walletTopup", params: { amount: 20000 }, text: "Recharge simulée de 20 000 DA ajoutée", link: "/wallet", read: true },
    { recipient: seller._id, actor: demo._id, type: "order_new", key: "orderNew", params: { number: "SQ-SEED-1004", actor: "Client Démo", amount: 4800 }, text: "Nouvelle commande SQ-SEED-1004 de Client Démo", link: "/dashboard/orders", read: false },
    { recipient: seller._id, actor: userBy("amina.b")._id, type: "comment", key: "comment", params: { actor: "Amina Belkacem", excerpt: "Trop beau 😍" }, text: "Amina Belkacem a commenté : « Trop beau 😍 »", link: "/", read: false },
  ]);

  console.log(`✔ ${allUsers.length} users, ${shops.length} shops, ${products.length} products, ${posts.length} posts`);
  console.log(`  Demo customer: demo@souqly.dz / ${DEMO_PASSWORD}`);
  console.log(`  Demo seller:   seller@souqly.dz / ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  // A seeding problem must not block a deployment.
  process.exit(IF_EMPTY ? 0 : 1);
});
