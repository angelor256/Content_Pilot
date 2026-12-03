/** Roadmap copy for modules that are not built yet (Phase 1 ships the shell only). */
export const MODULE_FEATURES: Record<string, { headline: string; features: string[] }> = {
  "/brand-studio": {
    headline: "Teach ContentPilot who you are — once.",
    features: [
      "Business profile, audience, products and services",
      "Logo, color palette and typography with a live brand preview",
      "Brand voice: Professional, Friendly, Playful, Elegant and more",
      "Asset library for logos, product photos and backgrounds",
      "Becomes the context for every caption, design and campaign",
    ],
  },
  "/content-studio": {
    headline: "Design like a pro, without design experience.",
    features: [
      "Hybrid template + canvas editor (text, images, shapes, layers)",
      "Every element stays editable — never a flattened image",
      "Undo/redo, zoom, alignment, duplicate and canvas resizing",
      "Export to PNG and JPG; save and reopen designs",
      "AI Copywriter and brand-aware image generation",
    ],
  },
  "/campaigns": {
    headline: "From a single idea to a complete campaign.",
    features: [
      "Describe the idea, pick an objective, audience and duration (7, 15 or 30 days)",
      "AI proposes the concept, themes, posts, captions and dates",
      "Edit every piece, then send it to the calendar",
      "Campaign pages with status, progress and associated designs",
    ],
  },
  "/calendar": {
    headline: "Your whole publishing plan in one view.",
    features: [
      "Month, week and list views",
      "Drag content between dates; clear draft / ready / scheduled states",
      "Filter by brand, campaign and platform",
      "Planning only for now — no automatic publishing in the MVP",
    ],
  },
  "/library": {
    headline: "Everything you’ve made, ready to reuse.",
    features: [
      "Saved designs, generated images, uploads and captions together",
      "Search, filters and categories",
      "Preview, edit, duplicate, delete and download",
    ],
  },
  "/templates": {
    headline: "Browse like a creative marketplace.",
    features: [
      "Filter by industry, platform, format, objective and visual style",
      "Full-size preview before opening in the editor",
      "Industry-aware layouts and content ideas",
      "Save your own customised versions",
    ],
  },
  "/settings": {
    headline: "Your account, your workspace, your plan.",
    features: [
      "Profile, language (English / Español) and account preferences",
      "Workspace and brand management",
      "Usage and plan limits",
      "Subscription — billing activates only once a provider is configured",
    ],
  },
};
