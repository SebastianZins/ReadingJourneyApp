import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { routes } from "../../app.routes";
import { AuthService } from "../../core/services/auth/auth.service";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { ReadingOverviewComponent } from "./readingOverview";
import { describe, expect, beforeEach, it } from "vitest";

describe("ReadingOverviewComponent", () => {
  let component: ReadingOverviewComponent;
  let fixture: ComponentFixture<ReadingOverviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReadingOverviewComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(ReadingOverviewComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it("should create", () => {
    expect(component).toBeTruthy();
    expect(fixture.nativeElement.querySelector("p")?.textContent).toContain(
      "reading-overview",
    );
  });
});

it("opens the signed-in reading placeholder at /read", async () => {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      { provide: AuthService, useValue: { isAuthenticated: () => true } },
    ],
  });
  const harness = await RouterTestingHarness.create("/read");
  expect(harness.routeNativeElement?.querySelector("h1")?.textContent).toBe(
    "Lesen",
  );
  expect(harness.routeNativeElement?.textContent).toContain("Lesesitzungen");
});
