// Typography.
// Main font: Geist. Simple, precise and neutral, close in spirit to Apple's San Francisco,
// so the glass and the content carry the personality, not the UI type.
// Each project title gets its own display face that matches the project's world.
// Display faces are not preloaded: the browser only downloads one when that title is on screen.
// (next/font needs one const per loader with literal options.)
import {
  Geist, Fraunces, Kalam, Dela_Gothic_One, Cinzel, Racing_Sans_One, Amatic_SC, Rozha_One, Michroma, Unbounded, Big_Shoulders_Stencil,
} from "next/font/google";

export const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });

// Opaque ("print") style only: Kalam, a handwriting face from the Indian Type Foundry, for headings,
// buttons and labels. Body text stays in Geist so long reading stays easy.
const hand = Kalam({ subsets: ["latin"], weight: ["400", "700"], variable: "--ft-hand", display: "swap" });

// About page display face: Fraunces, a soft old-style serif with a hand-drawn warmth.
// Set at a medium weight and a calm size, it reads easily and feels crafted rather than shouty.
const about = Fraunces({ subsets: ["latin"], weight: ["400", "500", "600"], style: ["normal", "italic"], variable: "--ft-about", display: "swap" });

// Torii Clash: heavy, punchy, Japanese poster feel
const torii = Dela_Gothic_One({ subsets: ["latin"], weight: "400", variable: "--ft-torii", preload: false, display: "swap" });
// Sunken Refuge: letters carved in old stone
const sunken = Cinzel({ subsets: ["latin"], weight: ["500", "700"], variable: "--ft-sunken", preload: false, display: "swap" });
// Tiny Tracks: toy-race slant
const tracks = Racing_Sans_One({ subsets: ["latin"], weight: "400", variable: "--ft-tracks", preload: false, display: "swap" });
// Warli Seasons: thin hand-drawn strokes, like Warli lines
const warli = Amatic_SC({ subsets: ["latin"], weight: "700", variable: "--ft-warli", preload: false, display: "swap" });
// Samudra Manthan: high-contrast, Devanagari-inspired
const samudra = Rozha_One({ subsets: ["latin"], weight: "400", variable: "--ft-samudra", preload: false, display: "swap" });
// Stellar Exploration: wide, instrument-panel space type
const stellar = Michroma({ subsets: ["latin"], weight: "400", variable: "--ft-stellar", preload: false, display: "swap" });
// Nebula: soft, futuristic XR
const nebula = Unbounded({ subsets: ["latin"], weight: ["500", "700"], variable: "--ft-nebula", preload: false, display: "swap" });
// Asset vault: stencilled crates in a workshop
const vault = Big_Shoulders_Stencil({ subsets: ["latin"], weight: "800", variable: "--ft-vault", preload: false, display: "swap" });

export const fontVariables = [geist, about, hand, torii, sunken, tracks, warli, samudra, stellar, nebula, vault].map((f) => f.variable).join(" ");
