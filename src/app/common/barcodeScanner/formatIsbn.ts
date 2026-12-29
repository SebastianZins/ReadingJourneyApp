import isbn from "isbn3";

export function formatIsbn(code: string): string {
  return isbn.parse(code)?.isbn13h ?? code;
}
