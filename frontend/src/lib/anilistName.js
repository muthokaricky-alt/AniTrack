// Accepts what people really paste for an AniList account: "name", "@name", or a profile link like https://anilist.co/user/name/
export function cleanAniListName(input) {
  const text = String(input ?? '').trim();
  const link = /anilist\.co\/user\/([A-Za-z0-9_]+)/i.exec(text);
  return (link ? link[1] : text).replace(/^@/, '').trim();
}
