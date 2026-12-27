import { UserService } from "./user.service";
import { it, expect } from "vitest";
it("publishes profile changes and clears the previous user on sign-out", () => {
  const service = new UserService();
  const current = service.currentUser;
  expect(current()).toBeNull();
  const profile = {
    id: "a",
    name: "Alex",
    mail: "alex@example.org",
    mfaActive: false,
  };
  service.set(profile);
  expect(current()).toEqual(profile);
  service.set({ ...profile, mfaActive: true });
  expect(current()?.mfaActive).toBe(true);
  service.set(null);
  expect(current()).toBeNull();
});
