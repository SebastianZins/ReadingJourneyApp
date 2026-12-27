import { TestBed } from "@angular/core/testing";
import { expect, it, vi } from "vitest";
import { BookPreviewComponent } from "./bookOverviewItem";
const book = {
  id: "G::dune",
  title: "Dune",
  subtitle: "Roman",
  authors: ["A", "B"],
  totalPages: 300,
  categories: [],
  thumbnail: "http://books.google.com/a",
};
it("renders the book and emits its provider ID only when present", () => {
  const fixture = TestBed.createComponent(BookPreviewComponent);
  const root: HTMLElement = fixture.nativeElement;
  const clicked = vi.fn();
  fixture.componentInstance.itemClick.subscribe(clicked);
  fixture.detectChanges();
  expect(root.textContent).toContain("[Kein Titel]");
  root.querySelector<HTMLElement>(".card")!.click();
  expect(clicked).not.toHaveBeenCalled();
  fixture.componentRef.setInput("bookData", book);
  fixture.detectChanges();
  expect(root.querySelector("h2")?.textContent).toBe("Dune");
  expect(root.querySelector("h3")?.textContent).toBe("Roman");
  expect(root.querySelector("small")?.textContent?.replace(/\s/g, "")).toBe(
    "A,B",
  );
  root.querySelector<HTMLElement>(".card")!.click();
  expect(clicked).toHaveBeenCalledExactlyOnceWith(book.id);
});
it("recovers from a broken thumbnail when another book replaces it", () => {
  const fixture = TestBed.createComponent(BookPreviewComponent);
  const root: HTMLElement = fixture.nativeElement;
  fixture.componentRef.setInput("bookData", book);
  fixture.detectChanges();
  expect(root.querySelector("img")?.src).toBe("https://books.google.com/a");
  root.querySelector("img")!.dispatchEvent(new Event("error"));
  fixture.detectChanges();
  expect(root.querySelector(".cover-placeholder")).toBeTruthy();
  fixture.componentRef.setInput("bookData", {
    ...book,
    id: "G::b",
    thumbnail: "https://example.org/b",
  });
  fixture.detectChanges();
  expect(root.querySelector("img")?.src).toBe("https://example.org/b");
});
