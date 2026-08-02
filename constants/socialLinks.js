// Preset link types for a place's social/website links. "website" is the
// catch-all default for anything that isn't one of the named platforms.
export const LINK_TYPES = [
  {key: "website", label: "Website", icon: "globe-outline", color: "#5B8DEF"},
  {key: "instagram", label: "Instagram", icon: "logo-instagram", color: "#E1306C"},
  {key: "youtube", label: "YouTube", icon: "logo-youtube", color: "#FF0000"},
  {key: "facebook", label: "Facebook", icon: "logo-facebook", color: "#1877F2"},
  {key: "tiktok", label: "TikTok", icon: "logo-tiktok", color: "#25F4EE"},
  {key: "x", label: "X", icon: "logo-x", color: "#71767B"},
];

export const DEFAULT_LINK_TYPE = LINK_TYPES[0];

export const getLinkTypeInfo = (key) =>
  LINK_TYPES.find((t) => t.key === key) || DEFAULT_LINK_TYPE;
