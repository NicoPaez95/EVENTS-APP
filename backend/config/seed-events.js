/**
 * @file seed-events.js
 * @description Database seeding script.
 * Populates the MongoDB collection with rich event data across time filters
 * (next 24h, this week, this month, upcoming), categories, and flags while
 * blocking destructive wipes in production and avoiding duplicates.
 * @module seed
 * @author Nico Paez
 */

import mongoose from 'mongoose';
import Event from '../models/event.js';
import User from '../models/user.js';
import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_SEED_CREATOR_ID = '6a6ca294baa2efaf21f78085';
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

/**
 * Builds a Date offset relative to a reference timestamp.
 *
 * @param {number} days - Day offset (can be fractional or negative).
 * @param {number} [hoursOffset=0] - Additional hour offset.
 * @param {Date} [base=new Date()] - Reference instant.
 * @returns {Date} Computed Date instance.
 */
const offsetDate = (days, hoursOffset = 0, base = new Date()) =>
  new Date(base.getTime() + days * DAY_MS + hoursOffset * HOUR_MS);

/**
 * Builds the seed dataset distributed across all filter buckets:
 * - Next 24h: +3h, +9h, +19h
 * - This week: +2d, +4d, +6d
 * - This month: +9d, +12d, +16d, +20d, +24d
 * - Later / beyond 28d rolling check: +30d, +37d, +45d, +52d, +60d
 *
 * @param {Date} [now=new Date()]
 * @returns {Object[]}
 */
const buildEvents = (now = new Date()) => [
  // --- PRÓXIMAS 24 HS ---
  {
    title: { en: 'Late Night Synth Jam', es: 'Jam de sintetizadores nocturna' },
    date: offsetDate(0, 3, now),
    venue: { name: { en: 'Club Paraguay', es: 'Club Paraguay' }, city: 'Córdoba', lat: -31.4198, lng: -64.1886 },
    category: { en: 'Music', es: 'Musica' },
    price: 4000,
    isFeatured: true,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?q=80&w=800',
    description: {
      en: 'Live modular synth and electronic sets starting tonight.',
      es: 'Sets en vivo de sintetizadores modulares y electrónica esta noche.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'DevOps Lightning Talks', es: 'Charlas relámpago de DevOps' },
    date: offsetDate(0, 9, now),
    venue: { name: { en: 'Güemes Tech Hub', es: 'Polo Tech Güemes' }, city: 'Córdoba', lat: -31.4251, lng: -64.1912 },
    category: { en: 'Tech', es: 'Tecnología' },
    price: 0,
    isFeatured: false,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=800',
    description: {
      en: 'Short talks on Linux servers, reverse proxies, and observability.',
      es: 'Charlas cortas sobre servidores Linux, reverse proxies y observabilidad.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Morning Specialty Coffee Cupping', es: 'Cata matinal de café de especialidad' },
    date: offsetDate(0, 19, now),
    venue: { name: { en: 'Puerto Norte Roasters', es: 'Tostadores Puerto Norte' }, city: 'Rosario', lat: -32.9278, lng: -60.6634 },
    category: { en: 'Food', es: 'Comidas' },
    price: 3200,
    isFeatured: false,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800',
    description: {
      en: 'Guided tasting of single-origin pour-overs and espresso profiles.',
      es: 'Degustación guiada de filtrados de origen único y perfiles de espresso.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },

  // --- ESTA SEMANA (2 a 6 días) ---
  {
    title: { en: 'React Conference', es: 'Conferencia de React' },
    date: offsetDate(2, 4, now),
    venue: { name: { en: 'Konex Cultural Center', es: 'Centro Cultural Konex' }, city: 'Buenos Aires', lat: -34.6063, lng: -58.4103 },
    category: { en: 'Tech', es: 'Tecnología' },
    price: 4500,
    isFeatured: true,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=800',
    description: {
      en: 'The premier gathering for React enthusiasts in Latin America.',
      es: 'El principal encuentro para los entusiastas de React en Latinoamérica.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Sunset Trail Run 10K', es: 'Carrera de trail al atardecer 10K' },
    date: offsetDate(4, 2, now),
    venue: { name: { en: 'San Martín Park', es: 'Parque General San Martín' }, city: 'Mendoza', lat: -32.8908, lng: -68.8644 },
    category: { en: 'Sports', es: 'Deportes' },
    price: 6000,
    isFeatured: true,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1552674605-db6ffd4facb5?q=80&w=800',
    description: {
      en: 'Guided mountain circuit with hydration stations and finisher medals.',
      es: 'Circuito serrano guiado con puestos de hidratación y medalla finisher.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Indie Film & Poster Night', es: 'Noche de cine indie y afiches' },
    date: offsetDate(6, 5, now),
    venue: { name: { en: 'Cineclub Hugo del Carril', es: 'Cineclub Hugo del Carril' }, city: 'Córdoba', lat: -31.4224, lng: -64.1859 },
    category: { en: 'Art', es: 'Arte' },
    price: 2800,
    isFeatured: false,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?q=80&w=800',
    description: {
      en: 'Double feature screening followed by a screen-printed poster swap.',
      es: 'Función doble seguida de intercambio de afiches serigrafiados.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },

  // --- ESTE MES (9 a 24 días) ---
  {
    title: { en: 'Music Festival', es: 'Festival de música' },
    date: offsetDate(9, 3, now),
    venue: { name: { en: 'Music Square', es: 'Plaza de la Música' }, city: 'Córdoba', lat: -31.4055, lng: -64.1974 },
    category: { en: 'Music', es: 'Musica' },
    price: 8000,
    isFeatured: false,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?q=80&w=800',
    description: {
      en: 'A vibrant music festival in Cordoba, Argentina.',
      es: 'Un vibrante festival de música en Córdoba, Argentina.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Art Exhibition', es: 'Exposición de arte' },
    date: offsetDate(12, 1, now),
    venue: { name: { en: 'Museum of Modern Art', es: 'Museo de Arte Moderno' }, city: 'Mendoza', lat: -32.8894, lng: -68.8458 },
    category: { en: 'Art', es: 'Arte' },
    price: 2500,
    isFeatured: true,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1492037766660-2a56f9eb3fcb?q=80&w=800',
    description: {
      en: 'A showcase of contemporary art from around the world.',
      es: 'Una muestra de arte contemporáneo de todo el mundo.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Food Festival', es: 'Festival Gastronómico' },
    date: offsetDate(16, 2, now),
    venue: { name: { en: 'Belgrano Station', es: 'Estación Belgrano' }, city: 'Santa Fe', lat: -31.6375, lng: -60.6923 },
    category: { en: 'Food', es: 'Comidas' },
    price: 3500,
    isFeatured: false,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=800',
    description: {
      en: 'A celebration of local cuisine from around the world.',
      es: 'Una celebración de la gastronomía local de todo el mundo.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Node.js & Security Workshop', es: 'Taller de Node.js y seguridad' },
    date: offsetDate(20, 4, now),
    venue: { name: { en: 'Palermo Cowork', es: 'Cowork Palermo' }, city: 'Buenos Aires', lat: -34.5875, lng: -58.4305 },
    category: { en: 'Tech', es: 'Tecnología' },
    price: 5500,
    isFeatured: true,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?q=80&w=800',
    description: {
      en: 'Hands-on lab covering rate limiting, JWT rotation, and API hardening.',
      es: 'Laboratorio práctico sobre rate limiting, rotación de JWT y hardening de APIs.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Freelance & SaaS Founders Meetup', es: 'Meetup de founders freelance y SaaS' },
    date: offsetDate(24, 6, now),
    venue: { name: { en: 'Nueva Córdoba Loft', es: 'Loft Nueva Córdoba' }, city: 'Córdoba', lat: -31.4289, lng: -64.1867 },
    category: { en: 'Business', es: 'Negocios' },
    price: 1500,
    isFeatured: false,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?q=80&w=800',
    description: {
      en: 'Roundtable on retainers, VPS infrastructure, and client acquisition.',
      es: 'Mesa redonda sobre abonos mensuales, infraestructura VPS y captación.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },

  // --- PRÓXIMOS MESES / FUERA DE VENTANA INMEDIATA ---
  {
    title: { en: 'Acoustic Sessions in the Hills', es: 'Sesiones acústicas en las sierras' },
    date: offsetDate(30, 3, now),
    venue: { name: { en: 'La Cumbre Amphitheater', es: 'Anfiteatro La Cumbre' }, city: 'La Falda', lat: -31.0972, lng: -64.4926 },
    category: { en: 'Music', es: 'Musica' },
    price: 5000,
    isFeatured: false,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1501612780327-45045538702b?q=80&w=800',
    description: {
      en: 'Intimate folk and jazz performances overlooking the Punilla valley.',
      es: 'Presentaciones íntimas de folk y jazz con vista al valle de Punilla.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Ceramic & Print Fair', es: 'Feria de cerámica y grabado' },
    date: offsetDate(37, 1, now),
    venue: { name: { en: 'Mercado del Patio', es: 'Mercado del Patio' }, city: 'Rosario', lat: -32.9428, lng: -60.6641 },
    category: { en: 'Art', es: 'Arte' },
    price: 0,
    isFeatured: false,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?q=80&w=800',
    description: {
      en: 'Independent ceramicists, risograph zines, and live demonstrations.',
      es: 'Ceramistas independientes, fanzines en risografía y demostraciones en vivo.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Amateur Football Cup', es: 'Copa de fútbol amateur' },
    date: offsetDate(45, 2, now),
    venue: { name: { en: 'Kempes Annex Fields', es: 'Canchas Anexo Kempes' }, city: 'Córdoba', lat: -31.3688, lng: -64.2462 },
    category: { en: 'Sports', es: 'Deportes' },
    price: 7000,
    isFeatured: true,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?q=80&w=800',
    description: {
      en: 'Seven-a-side tournament with group stage and weekend finals.',
      es: 'Torneo de fútbol 7 con fase de grupos y finales de fin de semana.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Autumn Wine & Tapas Walk', es: 'Recorrido de vinos y tapas' },
    date: offsetDate(52, 4, now),
    venue: { name: { en: 'Chacras Bodega', es: 'Bodega Chacras' }, city: 'Mendoza', lat: -32.9822, lng: -68.8764 },
    category: { en: 'Food', es: 'Comidas' },
    price: 9500,
    isFeatured: false,
    isRecommended: false,
    image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?q=80&w=800',
    description: {
      en: 'Malbec flights paired with regional empanadas and cured cheeses.',
      es: 'Degustación de Malbec maridada con empanadas regionales y quesos.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  },
  {
    title: { en: 'Cloud & AI Architecture Summit', es: 'Cumbre de arquitectura Cloud e IA' },
    date: offsetDate(60, 2, now),
    venue: { name: { en: 'Usina del Arte', es: 'Usina del Arte' }, city: 'Buenos Aires', lat: -34.6285, lng: -58.3646 },
    category: { en: 'Business', es: 'Negocios' },
    price: 12000,
    isFeatured: true,
    isRecommended: true,
    image: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?q=80&w=800',
    description: {
      en: 'Executive and engineering tracks on cost control and applied AI.',
      es: 'Tracks ejecutivos y técnicos sobre control de costos e IA aplicada.'
    },
    creator: DEFAULT_SEED_CREATOR_ID
  }
];

/**
 * Validates that a creator ID is a valid ObjectId and exists in the users collection.
 *
 * @async
 * @function resolveCreatorId
 * @param {string|import('mongoose').Types.ObjectId} candidate
 * @returns {Promise<import('mongoose').Types.ObjectId>}
 */
const resolveCreatorId = async (candidate) => {
  if (!candidate || !mongoose.Types.ObjectId.isValid(candidate)) {
    throw new Error(`Invalid seed creator ObjectId: ${String(candidate)}`);
  }

  const exists = await User.exists({ _id: candidate });
  if (!exists) {
    throw new Error(`Seed creator user not found in database: ${String(candidate)}`);
  }

  return new mongoose.Types.ObjectId(candidate);
};

/**
 * Executes idempotent seeding and optional date refresh for demo filters.
 *
 * @async
 * @function seedDB
 * @returns {Promise<void>}
 */
const seedDB = async () => {
  const isProduction = process.env.NODE_ENV === 'production';
  const allowReset = process.argv.includes('--reset');
  const refreshDates = process.argv.includes('--refresh-dates');

  if (!process.env.MONGODB_URI) {
    console.error('❌ Seeding failure: MONGODB_URI is not defined.');
    process.exit(1);
  }

  if (allowReset && isProduction) {
    console.error('❌ Seeding failure: Destructive deleteMany is blocked in production.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('🛠️ Database connected for seeding...');

    if (allowReset) {
      await Event.deleteMany({});
      console.log('🗑️ Old events cleared.');
    } else {
      console.log('ℹ️ Skipping deleteMany (pass --reset in non-production to wipe first).');
    }

    const now = new Date();
    const events = buildEvents(now);
    const creatorCache = new Map();
    const operations = [];

    for (const item of events) {
      const candidateKey = String(process.env.SEED_CREATOR_ID || item.creator);

      if (!creatorCache.has(candidateKey)) {
        creatorCache.set(candidateKey, await resolveCreatorId(candidateKey));
      }

      const creatorId = creatorCache.get(candidateKey);
      const { date, ...restWithoutDate } = item;

      const updateDoc = refreshDates
        ? {
          $set: { date },
          $setOnInsert: { ...restWithoutDate, creator: creatorId }
        }
        : {
          $setOnInsert: { ...item, creator: creatorId }
        };

      operations.push({
        updateOne: {
          filter: { 'title.en': item.title.en },
          update: updateDoc,
          upsert: true
        }
      });
    }

    const result = await Event.bulkWrite(operations, { ordered: false });
    console.log(
      `✅ Seed completed! Inserted: ${result.upsertedCount}, Matched/Existing: ${result.matchedCount}`
    );

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failure:', err.message);
    await mongoose.disconnect().catch(() => { });
    process.exit(1);
  }
};

seedDB();