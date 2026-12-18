// Browsable grouping, shown as filter pills on /shop — distinct from `type`
// below, which drives presentation (placeholder copy) rather than browsing.
// Add more as the catalog grows (e.g. a future "kitchen-plans").
export type ShopProductCategory = "ebooks" | "plans" | "bundles";

// Labels live in messages/<locale>.json under shop.categories.
export const SHOP_CATEGORIES: ShopProductCategory[] = ["ebooks", "plans", "bundles"];

// Who the product is for: the filter buttons on /shop (labels under
// shop.audience in messages/<locale>.json) and the small label on a card.
export type ShopAudience = "home" | "shop" | "ai";

export const SHOP_AUDIENCES: ShopAudience[] = ["home", "shop", "ai"];

export type ProductInside = {
  pages: number | null;
  drawings: number | null;
  cutLists: number | null;
};

export type ShopProduct = {
  id: string;
  // The product name is a brand and stays English in every language.
  title: string;
  // English source copy. Localized copy (incl. a short card line and
  // whatYouLearn) lives in messages/<locale>.json under products.<id>.
  description: string;
  type: "plan" | "ebook" | "bundle";
  category: ShopProductCategory;
  audience: ShopAudience;
  priceEur: number;
  stripePriceId: string;
  storagePath: string;
  fileName: string;
  // "What's inside" on the /shop card: number of pages, dimensioned
  // drawings and cut lists in the PDF. null = not counted yet, the line is
  // then left out (and the whole block when all three are null). Never
  // guess: count them in the real file. A bundle left at null shows the
  // sum of the products it includes, once all of those are filled in.
  inside?: ProductInside;
  // Real product photo/cover, e.g. "/shop/zero-to-first-client-cover.png"
  // (served from public/). Optional — falls back to the ImageSlot
  // placeholder when unset.
  imageUrl?: string;
  // Outcome-focused bullets shown on the product page under the
  // description — "what you'll know how to do" after reading, not a table
  // of contents. Each string's lead-in phrase (before the em dash) is
  // rendered bold. Optional — omit for products that don't have this yet.
  whatYouLearn?: string[];
  // A single sample page image from the actual PDF (e.g.
  // "/shop/ebook-kitchen-from-scratch-sample.png"), shown on the product
  // page so buyers can see real inside pages before purchasing. Optional —
  // extracted from the real file per product, never a placeholder. Not
  // used for bundles — see `includes` instead.
  samplePageUrl?: string;
  // Other product ids (from this same catalog) included in a bundle.
  // Rendered as a "What's included" section linking to each item's own
  // /shop/{id} page, where its own description and sample page live.
  // Optional — only set for type: "bundle".
  includes?: string[];
  // False hides the product from /shop and refuses checkout for it — for a
  // product whose Stripe Price exists but whose file isn't uploaded to
  // shop-files yet. Flip to true once storagePath is actually in the bucket.
  available: boolean;
  // True keeps the product out of /shop, the cart, the sitemap and its own
  // /shop/{id} page: it is only sold through its own page and checkout
  // (the AI toolkit on /ai/thanks). Downloads on /shop/success still work.
  hidden?: boolean;
  // The same Price in Stripe test mode, for products whose own checkout
  // picks the Price by the mode of the secret key (src/lib/offers.ts).
  stripePriceIdTest?: string;
  // More files delivered with the product, next to storagePath/fileName.
  extraFiles?: { storagePath: string; fileName: string }[];
};

// Copy is still placeholder wording — edit freely. Prices are real, live
// Stripe Prices (EUR, one-time): product "Kids' Chair — Plan & Cut List"
// (prod_VJ43moKwPvMnfB) and "Zero to First Client" (prod_VJ43n66Hlmtmrf).
//
// Small standalone plans (as opposed to a larger/bundled product) belong
// under €5 — the kids' chair plan was repriced from €12 to €4.99 for this
// reason; its old price (price_1UIRv6Ca2aoiD18o8756Wuj8) is archived in
// Stripe, not deleted, for the order-history record.
export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: "plan-kids-chair",
    title: "Kids' Chair — Plan & Cut List",
    description:
      "Full dimensioned plan and cut list for a simple, sturdy kids' chair — beginner-friendly, no jigs required.",
    type: "plan",
    category: "plans",
    audience: "home",
    priceEur: 4.99,
    stripePriceId: "price_1UIS0OCa2aoiD18oHS8iwiTY",
    storagePath: "plans/kids-chair.pdf",
    fileName: "tallwoodmaker-kids-chair-plan.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    // Stripe product/price are real and live; the PDF isn't uploaded to
    // shop-files yet. Hidden until it is — see chat history.
    available: false,
  },
  {
    id: "ebook-zero-to-first-client",
    title: "Zero to First Client",
    description:
      "How I went from making things for myself to landing my first paying woodworking client — the exact steps, in order.",
    type: "ebook",
    category: "ebooks",
    audience: "shop",
    priceEur: 19,
    stripePriceId: "price_1UIRv7Ca2aoiD18osZlUAuYB",
    storagePath: "ebooks/zero-to-first-client-en.pdf",
    fileName: "zero-to-first-client.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/zero-to-first-client-cover.png",
    available: true,
  },
  // Stripe product prod_VKcaCwDe9xgKdV (live; replaces the old test-mode
  // product prod_VJUW7uQYLWl0Ce)
  {
    id: "plan-kitchen-cabinet-library",
    title: "Kitchen Cabinet Library",
    description:
      "Four kitchen cabinet types, one module system — dimensioned plans and cut lists for base, wall, tall/pantry, and corner cabinets that all fit together.",
    type: "plan",
    category: "plans",
    audience: "home",
    priceEur: 24,
    stripePriceId: "price_1UJxLVCa2aoiD18ooGWIzIcI",
    storagePath: "plans/kitchen-cabinet-library.pdf",
    fileName: "tallwoodmaker-kitchen-cabinet-library-plan.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/kitchen-cabinet-library-cover.png",
    samplePageUrl: "/shop/kitchen-cabinet-library-sample.png",
    whatYouLearn: [
      "Build all four core cabinet types — base, wall, tall/pantry, and corner cabinets — as one matched module system, not four separate one-off builds.",
      "Get a full cutting list and dimensioned drawing for every module — nothing guessed, nothing left to figure out on the workshop floor.",
      "Order the right hardware the first time — confirmat screws, cam locks, hinges, and adjustable feet, sized correctly for each cabinet type.",
      "Handle the corner cabinet with confidence — the one part of most kitchens that trips people up, planned and drawn like every other module.",
      "Finish cabinets that hold up to daily use — the surface and maintenance steps that keep a kitchen looking right for years.",
    ],
    // Stripe Price is live and verified (fixed 2026-09-26).
    available: true,
  },
  {
    id: "ebook-kitchen-from-scratch",
    title: "My First Kitchen — Built Without a Workshop",
    description:
      "Everything I wish I knew before building my first kitchen — measuring, cutting, installing, and finishing, start to end, without a professional workshop.",
    type: "ebook",
    category: "ebooks",
    audience: "home",
    priceEur: 19,
    // Stripe product prod_VKca8EX6yTJvYa (live)
    stripePriceId: "price_1UJxLWCa2aoiD18obo3YKlof",
    storagePath: "ebooks/kitchen-from-scratch-en.pdf",
    fileName: "kitchen-from-scratch.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/kitchen-from-scratch-cover.png",
    samplePageUrl: "/shop/kitchen-from-scratch-sample.png",
    whatYouLearn: [
      "Read any kitchen — measure a room, set a story pole, and lay out a work triangle that actually works before you cut a single board.",
      "Turn a layout into a real order — merge cut lists, count boards, and order the hardware you need, with nothing guessed and nothing wasted.",
      "Build and install cabinets that sit right — batch-build the boxes, then level, join, and scribe a run of base and wall cabinets so they sit solid and square.",
      "Template and fit a worktop yourself — including sink and hob cutouts, joins, and sealing, without paying a fabricator to do it for you.",
      "Finish it like a pro — doors hung straight in one pass, plinths fitted, lighting wired in, and a final checklist so nothing gets missed.",
    ],
    // Stripe Price is live and verified (fixed 2026-09-26).
    available: true,
  },
  {
    id: "ebook-wardrobes-closets",
    title: "Wardrobes & Closets",
    description:
      "Three wardrobe systems, one guide — built-in sliding-door, freestanding hinged, and walk-in open shelving, planned, built, and fitted.",
    type: "ebook",
    category: "ebooks",
    audience: "home",
    priceEur: 19,
    // Stripe product prod_VKca7yKGVqUi9U (live)
    stripePriceId: "price_1UJxLWCa2aoiD18o2Eul7ki9",
    storagePath: "ebooks/wardrobes-closets-en.pdf",
    fileName: "wardrobes-closets.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/wardrobes-closets-cover.png",
    samplePageUrl: "/shop/wardrobes-closets-sample.png",
    whatYouLearn: [
      "Choose the right system for your space — built-in sliding-door, freestanding hinged-door, or walk-in open shelving, compared by the depth and clearance each one actually needs.",
      "Build a built-in sliding wardrobe into an alcove — using the walls and ceiling as structure, with the header rail and track sized right.",
      "Build a freestanding hinged wardrobe from a full six-sided carcass — with the correct hinge count for the door height, not guessed.",
      "Lay out the inside properly — hanging heights, rail specs, and shelf spacing that actually fit clothes, not just look right on paper.",
      "Fit the hardware and finish the job — sliding door tracks, drawers, and accessories, through to a final install-day checklist.",
    ],
    // Stripe Price is live and verified (fixed 2026-09-26).
    available: true,
  },
  // Stripe product prod_VKfZAp4Ld63vr9 (live)
  {
    id: "plan-wardrobe-cabinet-library",
    title: "Wardrobe Cabinet Library",
    description:
      "Three wardrobe systems, one shared construction method — dimensioned plans and cut lists for built-in sliding-door, freestanding hinged-door, and walk-in open systems.",
    type: "plan",
    category: "plans",
    audience: "home",
    priceEur: 24,
    stripePriceId: "price_1UK0EYCa2aoiD18oKn7q7G2M",
    storagePath: "plans/wardrobe-cabinet-library.pdf",
    fileName: "tallwoodmaker-wardrobe-cabinet-library-plan.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/wardrobe-cabinet-library-cover.png",
    whatYouLearn: [
      "Choose the right wardrobe system for your space — built-in sliding-door, freestanding hinged-door, or walk-in open, compared by the depth, height, and clearance each one actually needs.",
      "Build any of the three from one shared carcass and hardware system — the construction logic stays the same whichever format fits your room.",
      "Follow a full cutting list and dimensioned drawing for each system — nothing guessed, nothing left to figure out on the workshop floor.",
      "Get hanging heights, shelf spacing, and door hardware specs that apply across all three systems — sized correctly the first time.",
      "Assemble step by step — from marking the first wall cleat or header rail through to the final trim and hardware fit.",
    ],
    // Verified end to end 2026-09-27: live price, PDF byte-verified,
    // checkout-session dry run passed. Reviewed and flipped live.
    available: true,
  },
  {
    id: "plan-kids-bunk-bed",
    title: "Kids' Bunk Bed",
    description:
      "A twin-over-full solid pine bunk bed, built safe from the start — fixed ladder, full-height guard rail, complete cut list, and step-by-step assembly.",
    type: "plan",
    category: "plans",
    audience: "home",
    priceEur: 4.9,
    // Stripe product prod_VKcakOindifAMb (live; replaces the old test-mode
    // product prod_VJXRX1r8w7gpze)
    stripePriceId: "price_1UJxLXCa2aoiD18ofeFoMjLt",
    storagePath: "plans/kids-bunk-bed-en.pdf",
    fileName: "tallwoodmaker-kids-bunk-bed-plan.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/kids-bunk-bed-cover.png",
    samplePageUrl: "/shop/kids-bunk-bed-sample.png",
    whatYouLearn: [
      "Build a complete twin-over-full bunk bed — a narrower single bed up top, a wider bed below, from one solid pine cutting list.",
      "Follow a full cutting list and dimensioned drawing — 13 rows, 50 parts, front and side views with every measurement called out.",
      "Assemble it in the right order — base frame, slats, upper frame, slats, guard rail and ladder, then a final check, step by step.",
      "Fit a fixed ladder and a full-height guard rail — built in from the start, not bolted on as an afterthought.",
      "Finish it safe for kids — the guard-rail spacing and age guidance to check against your local safety standard before it's used.",
    ],
    // Stripe Price is live and verified (fixed 2026-09-26).
    available: true,
  },
  // Stripe product prod_VKcm6JCiXseegN (live)
  {
    id: "bundle-kitchen-starter",
    title: "Kitchen Starter Bundle",
    description:
      "Everything you need to build your own kitchen — the complete how-to ebook plus the matching cabinet plans, together for less than buying them separately.",
    type: "bundle",
    category: "bundles",
    audience: "home",
    priceEur: 33,
    stripePriceId: "price_1UJxXMCa2aoiD18oiINDUZAU",
    storagePath: "bundles/kitchen-starter-bundle.zip",
    fileName: "tallwoodmaker-kitchen-starter-bundle.zip",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/kitchen-starter-bundle-cover.png",
    includes: ["ebook-kitchen-from-scratch", "plan-kitchen-cabinet-library"],
    whatYouLearn: [
      "Plan and build a complete kitchen from scratch — measuring the room, setting a work triangle, ordering materials, and installing cabinets, start to finish.",
      "Build every cabinet type you need from one matched system — base, wall, tall/pantry, and corner cabinets, all sharing the same construction, material, and hardware.",
      "Get every cutting list and dimensioned drawing in one package — nothing guessed, nothing left to figure out on the workshop floor.",
      "Fit and finish it like a pro — template and fit the worktop yourself, hang doors straight, and finish cabinets that hold up to daily use.",
      "Save €10 versus buying both separately — €33 instead of €43.",
    ],
    // Verified end to end 2026-09-26: live price, zip contents confirmed
    // readable, checkout-session dry run passed.
    available: true,
  },
  // Stripe product prod_VKfhiO6LEWRbwX (live)
  {
    id: "bundle-complete-builder",
    title: "The Complete Builder Bundle",
    description:
      "Business mindset + client-ready kitchen & wardrobe plans — everything to go from building for yourself to building for paying clients.",
    type: "bundle",
    category: "bundles",
    audience: "shop",
    priceEur: 63,
    stripePriceId: "price_1UK0LhCa2aoiD18ooWt0PCgs",
    storagePath: "bundles/complete-builder-bundle.zip",
    fileName: "tallwoodmaker-complete-builder-bundle.zip",
    inside: { pages: null, drawings: null, cutLists: null },
    imageUrl: "/shop/complete-builder-bundle-cover.png",
    includes: [
      "ebook-zero-to-first-client",
      "ebook-kitchen-from-scratch",
      "plan-kitchen-cabinet-library",
      "ebook-wardrobes-closets",
      "plan-wardrobe-cabinet-library",
    ],
    whatYouLearn: [
      "Go from building for yourself to building for paying clients — the exact steps, tools, and budget it actually takes to land your first paid job.",
      "Build a complete kitchen and both major wardrobe formats — plan the room, order material, and install cabinets and wardrobes to a professional standard.",
      "Work from one shared cabinet-construction system across kitchens and wardrobes — base, wall, tall/pantry, and corner kitchen modules, plus built-in sliding, freestanding hinged, and walk-in open wardrobe systems.",
      "Get every cutting list and dimensioned drawing across all four plans in one package — nothing guessed, nothing left to figure out on the workshop floor.",
      "Save €42 versus buying all five separately — €63 instead of €105.",
    ],
    // Verified end to end 2026-09-27: live price, zip byte-verified (all 5
    // PDFs current/readable), checkout-session dry run passed. Reviewed
    // and flipped live.
    available: true,
  },
  // Sold only on /ai/thanks, after the /ai waitlist signup
  // (src/lib/toolkitCheckout.ts). Stripe product prod_VlSxQLG0tmwqcB (live)
  // and prod_VlSwuHYSUWtaVZ (test). Both files are in shop-files/toolkit/.
  {
    id: "ai-toolkit",
    title: "AI Toolkit for Woodworkers",
    description:
      "50 prompts for the whole job (quotes, cut lists, client visuals, messages, content, admin) and a ready-to-use quote template in Word.",
    type: "ebook",
    category: "ebooks",
    audience: "ai",
    priceEur: 19,
    stripePriceId: "price_1Ujw19Ca2aoiD18o61evvTiy",
    stripePriceIdTest: "price_1Ujw10Ca2aoiD18oQH2Q1YlV",
    storagePath: "toolkit/ai-toolkit-50-prompts.pdf",
    fileName: "tallwoodmaker-ai-toolkit-50-prompts.pdf",
    inside: { pages: null, drawings: null, cutLists: null },
    extraFiles: [
      {
        storagePath: "toolkit/quote-template.docx",
        fileName: "tallwoodmaker-quote-template.docx",
      },
    ],
    available: true,
    hidden: true,
  },
];

export function getShopProduct(id: string): ShopProduct | undefined {
  return SHOP_PRODUCTS.find((product) => product.id === id);
}

export function getAvailableShopProducts(): ShopProduct[] {
  return SHOP_PRODUCTS.filter(
    (product) => product.available && !product.hidden
  );
}

/**
 * What a bundle saves against buying its contents one by one, in euros.
 * Null for non-bundles and when there is no saving. Every "Save €X" label
 * on the site comes from here, so it follows the prices automatically.
 */
export function bundleSaving(product: ShopProduct): number | null {
  const regular = bundleRegularPrice(product);
  if (regular === null || regular <= product.priceEur) return null;
  return Number((regular - product.priceEur).toFixed(2));
}

/**
 * "What's inside" numbers of a product. A bundle without its own numbers
 * gets the sum of its included products, per line, when all of them have
 * that number.
 */
export function productInside(product: ShopProduct): ProductInside {
  const own = product.inside ?? { pages: null, drawings: null, cutLists: null };
  if (!product.includes?.length) return own;
  const included = product.includes.map((id) => getShopProduct(id)?.inside);
  const sum = (key: keyof ProductInside): number | null => {
    if (own[key] !== null) return own[key];
    let total = 0;
    for (const inside of included) {
      const value = inside?.[key];
      if (value === null || value === undefined) return null;
      total += value;
    }
    return total;
  };
  return { pages: sum("pages"), drawings: sum("drawings"), cutLists: sum("cutLists") };
}

/** Every file a product delivers, the main one first. */
export function productFiles(
  product: ShopProduct
): { storagePath: string; fileName: string }[] {
  return [
    { storagePath: product.storagePath, fileName: product.fileName },
    ...(product.extraFiles ?? []),
  ];
}

/**
 * What a bundle's contents cost bought one by one (shown struck through
 * next to the bundle price). Null for non-bundles.
 */
export function bundleRegularPrice(product: ShopProduct): number | null {
  if (!product.includes?.length) return null;
  return product.includes.reduce(
    (sum, id) => sum + (getShopProduct(id)?.priceEur ?? 0),
    0
  );
}
