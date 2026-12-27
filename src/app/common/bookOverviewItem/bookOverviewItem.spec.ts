import { EBookView } from "../../core/enums/bookView.enum";
import { EReadingStatus } from "../../core/enums/readingStatus.enum";
import { By } from "@angular/platform-browser";
import { Tooltip } from "primeng/tooltip";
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
it("keeps the complete book information available on compact card text", () => {
  const fixture = TestBed.createComponent(BookPreviewComponent);
  const title = "Ein sehr langer Titel ".repeat(8).trim();
  fixture.componentRef.setInput("bookData", { ...book, title });
  fixture.detectChanges();
  const details = fixture.debugElement.query(By.css(".book-card .details"));
  const tooltip = details.injector.get(Tooltip);
  expect(tooltip.content()).toBe(title + " · Roman · A, B");
  expect(details.nativeElement.querySelector("h2").textContent).toBe(title);
  fixture.componentRef.setInput("bookData", { ...book, subtitle: undefined });
  fixture.detectChanges();
  expect(tooltip.content()).toBe("Dune · A, B");
  fixture.componentRef.setInput("view", EBookView.List);
  fixture.detectChanges();
  expect(tooltip.tooltipDisabled()).toBe(true);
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

it("shows only the accessible cover and title tooltip in grid mode", () => {
  const fixture = TestBed.createComponent(BookPreviewComponent);
  const root: HTMLElement = fixture.nativeElement;
  fixture.componentRef.setInput("bookData", book);
  fixture.componentRef.setInput("view", EBookView.Grid);
  fixture.detectChanges();
  const tile = root.querySelector<HTMLElement>(".cover-only")!;
  const tooltip = fixture.debugElement
    .query(By.directive(Tooltip))
    .injector.get(Tooltip);
  expect(tile.hasAttribute("title")).toBe(false);
  expect(tooltip.content()).toBe(book.title);
  expect(tooltip.tooltipDisabled()).toBe(false);
  expect(tile.getAttribute("aria-label")).toBe(book.title);
  expect(tile.textContent?.trim()).toBe("");
  expect(tile.querySelector("img")).toBeTruthy();
  fixture.componentRef.setInput("bookData", { ...book, thumbnail: undefined });
  fixture.detectChanges();
  expect(tile.querySelector(".cover-placeholder")).toBeTruthy();
  expect(tooltip.content()).toBe(book.title);
  for (const view of [EBookView.Card, EBookView.List]) {
    fixture.componentRef.setInput("view", view);
    fixture.detectChanges();
    expect(tooltip.tooltipDisabled()).toBe(true);
    expect(tooltip.content()).toBeUndefined();
  }
});

it("switches thumbnail size and shows available metadata including zero values", () => {
  const fixture = TestBed.createComponent(BookPreviewComponent);
  const root: HTMLElement = fixture.nativeElement;
  fixture.componentRef.setInput("bookData", {
    ...book,
    publishedDate: "2020-03-04",
    smallThumbnail: "https://books.google.com/s",
    readPages: 0,
    rating: 0,
    status: EReadingStatus.Unread,
  });
  fixture.componentRef.setInput("view", EBookView.List);
  fixture.detectChanges();
  expect(root.querySelector("img")?.src).toBe("https://books.google.com/s");
  for (const value of [
    "A, B",
    "Dune",
    "Roman",
    "2020",
    "0 / 300 Seiten gelesen",
    "Ungelesen",
    "★ 0",
  ]) {
    expect(root.textContent).toContain(value);
  }
  fixture.componentRef.setInput("view", EBookView.Card);
  fixture.detectChanges();
  expect(root.querySelector("img")?.src).toBe("https://books.google.com/a");
  expect(root.querySelector(".metadata")).toBeNull();
  fixture.componentRef.setInput("view", EBookView.List);
  fixture.componentRef.setInput("bookData", book);
  fixture.detectChanges();
  expect(root.querySelector(".metadata")?.textContent).toContain("300 Seiten");
  expect(root.querySelector(".metadata")?.textContent).toContain("Ungelesen");
});
