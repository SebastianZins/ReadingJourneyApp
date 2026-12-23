export function normalizeCoverUrl(
  url: string | null | undefined,
): string | undefined {
  const source = url?.trim();
  if (!source || !/^https?:\/\//i.test(source)) return undefined;
  return source.replace(
    /^http:\/\/books\.google\.com\//i,
    "https://books.google.com/",
  );
}
