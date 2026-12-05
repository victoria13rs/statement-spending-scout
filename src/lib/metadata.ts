export const pageHead = (title: string, description: string) => ({
  meta: [
    { title: `${title} — Финансовый помощник` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Финансовый помощник` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ],
});
