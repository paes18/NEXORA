// data/store.js
// "Database" NEXORA menggunakan Upstash Redis (via integrasi "Redis" di Vercel Marketplace).
// Env yang dibutuhkan: KV_REST_API_URL & KV_REST_API_TOKEN (nama variabel default
// yang dibuatkan Vercel saat Anda connect integrasi Redis dari Marketplace),
// ATAU UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN kalau connect langsung ke Upstash.

const { Redis } = require("@upstash/redis");
const seedData = require("./seed-data.json");

// Redis.fromEnv() otomatis membaca UPSTASH_REDIS_REST_URL/TOKEN.
// Kalau yang tersedia justru KV_REST_API_URL/TOKEN (default penamaan integrasi
// Vercel Marketplace), kita buat client manual dari env tersebut.
function createRedisClient() {
  if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
    return Redis.fromEnv();
  }
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    return new Redis({
      url: process.env.KV_REST_API_URL,
      token: process.env.KV_REST_API_TOKEN,
    });
  }
  throw new Error(
    "Env Redis tidak ditemukan. Set UPSTASH_REDIS_REST_URL/TOKEN atau KV_REST_API_URL/TOKEN " +
      "(lihat README.md bagian setup Redis)."
  );
}

const redis = createRedisClient();

const KEY_PROJECTS = "nexora:projects";
const KEY_ACTIVITIES = "nexora:activities";
const KEY_SEEDED = "nexora:seeded";

async function ensureSeeded() {
  const seeded = await redis.get(KEY_SEEDED);
  if (!seeded) {
    await redis.set(KEY_PROJECTS, seedData.projects);
    await redis.set(KEY_ACTIVITIES, seedData.activities);
    await redis.set(KEY_SEEDED, true);
  }
}

async function getProjects() {
  await ensureSeeded();
  const projects = await redis.get(KEY_PROJECTS);
  return projects || [];
}

async function saveProjects(projects) {
  await redis.set(KEY_PROJECTS, projects);
}

async function getProjectById(id) {
  const projects = await getProjects();
  return projects.find((p) => p.id === id) || null;
}

async function updateProject(id, updates) {
  const projects = await getProjects();
  const idx = projects.findIndex((p) => p.id === id);
  if (idx === -1) return null;
  projects[idx] = { ...projects[idx], ...updates };
  await saveProjects(projects);
  return projects[idx];
}

async function getActivities() {
  await ensureSeeded();
  const activities = await redis.get(KEY_ACTIVITIES);
  return activities || [];
}

async function addActivity(activity) {
  const activities = await getActivities();
  activities.unshift(activity);
  // Batasi maksimal 50 entri terbaru supaya key tidak membengkak
  await redis.set(KEY_ACTIVITIES, activities.slice(0, 50));
}

module.exports = {
  getProjects,
  saveProjects,
  getProjectById,
  updateProject,
  getActivities,
  addActivity,
};
