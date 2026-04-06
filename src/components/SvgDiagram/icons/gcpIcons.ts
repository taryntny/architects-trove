/**
 * GCP product icon URLs.
 *
 * Sources (all verified 200 OK):
 *   logos/*      — Iconify "logos" set  (https://api.iconify.design/logos/)
 *   mdi/*        — Material Design Icons (colored with Google Blue #4285F4)
 *   simpleicons  — cdn.simpleicons.org
 *
 * Icons not yet in any CDN set (vertex-ai, armor, identity-platform, storage,
 * pubsub, compute-engine, load-balancing) use semantic MDI alternatives.
 */
const LOGOS = "https://api.iconify.design/logos";
const MDI   = "https://api.iconify.design/mdi";
const BLUE  = encodeURIComponent("#4285F4");
const SI    = "https://cdn.simpleicons.org";

export const GCP_ICONS = {
  cloud:         `${LOGOS}/google-cloud.svg`,                             // ✓ GCP rainbow logo
  run:           `${LOGOS}/google-cloud-run.svg`,                         // ✓ Cloud Run
  storage:       `${MDI}/cloud-upload.svg?color=${BLUE}`,                 // Cloud Storage (semantic)
  pubsub:        `${MDI}/message-processing.svg?color=${BLUE}`,           // Pub/Sub (semantic)
  sql:           `${MDI}/database.svg?color=${BLUE}`,                     // Cloud SQL (semantic)
  functions:     `${LOGOS}/google-cloud-functions.svg`,                   // ✓ Cloud Functions
  vertexai:      `${SI}/googlegemini/4285F4`,                             // Vertex AI → Gemini logo
  compute:       `${MDI}/memory.svg?color=${BLUE}`,                       // Compute Engine GPU (semantic)
  loadbalancing: `${MDI}/scale-balance.svg?color=${BLUE}`,                // Load Balancing (semantic)
  identity:      `${MDI}/account-key.svg?color=${BLUE}`,                  // Cloud Identity / IAP (semantic)
  armor:         `${MDI}/shield.svg?color=${BLUE}`,                       // Cloud Armor (semantic)
  gemini:        `${SI}/googlegemini/4285F4`,                             // ✓ Gemini
} as const;

export const GCP_COLORS = {
  compute:  "bg-blue-500",
  storage:  "bg-green-600",
  database: "bg-sky-600",
  network:  "bg-indigo-500",
  security: "bg-red-500",
  external: "bg-blue-400",
  user:     "bg-gray-700",
  ai:       "bg-violet-600",
} as const;
