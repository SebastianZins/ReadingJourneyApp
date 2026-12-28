import { it, expect, vi } from "vitest";
import { TestBed } from "@angular/core/testing";
import {
  BarcodeScanner,
  googleScanQuery,
  publicationCode,
} from "./barcodeScanner";
it("validates publication prefixes and EAN and computes the ISSN check digit", () => {
  expect(publicationCode("9780441172719")).toEqual({ isbn: "9780441172719" });
  expect(publicationCode("9771234567003")).toEqual({ issn: "12345679" });
  expect(publicationCode("9780441172718")).toBeNull();
  expect(publicationCode("4006381333931")).toBeNull();
  expect(publicationCode("978")).toBeNull();
});
it("releases a camera granted after closing the dialog", async () => {
  const stop = vi.fn();
  const fixture = TestBed.createComponent(BarcodeScanner);
  const original = Object.getOwnPropertyDescriptor(navigator, "mediaDevices");
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: { getUserMedia: async () => ({ getTracks: () => [{ stop }] }) },
  });
  try {
    const start = fixture.componentInstance.start();
    fixture.componentInstance.close();
    await start;
    expect(stop).toHaveBeenCalledOnce();
  } finally {
    if (original) Object.defineProperty(navigator, "mediaDevices", original);
    else Reflect.deleteProperty(navigator, "mediaDevices");
  }
});

it("uses the publisher ranges for ISBN-13 and keeps the ISSN filter", async () => {
  expect(await googleScanQuery({ isbn: "9791091146135" })).toEqual({
    search: "979-10-91146-13-5",
  });
  expect(await googleScanQuery({ issn: "12345679" })).toEqual({
    issn: "12345679",
  });
});
