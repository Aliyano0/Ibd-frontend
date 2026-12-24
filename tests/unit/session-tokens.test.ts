/** Spec 072 §4.8: the backend's tokens stay on the server; the browser's session says only who is signed in */
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import authConfig from "@/auth.config";

vi.mock("@/lib/backend-fetch", () => ({ backendFetch: vi.fn() }));

describe("the session the browser receives", () => {
  it("has the person and their role, and no token", async () => {
    const session = await authConfig.callbacks.session({
      session: { user: {}, expires: "2026-12-31" },
      token: {
        sub: "u1",
        email: "a@example.test",
        name: "Aisha",
        role: "USER",
        accessToken: "ACCESS-SECRET",
        refreshToken: "REFRESH-SECRET",
      },
    } as never);
    expect(session.user).toMatchObject({ id: "u1", name: "Aisha", role: "USER" });
    expect(JSON.stringify(session)).not.toMatch(/SECRET/);
  });

  it("no code for the browser asks for the session with the token", () => {
    const files = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
        entry.isDirectory()
          ? files(join(dir, entry.name))
          : /\.tsx?$/.test(entry.name)
            ? [join(dir, entry.name)]
            : [],
      );
    const users = ["app", "components", "hooks", "lib", "store"]
      .flatMap(files)
      .filter((file) => readFileSync(file, "utf8").includes("authWithToken"))
      .map((file) => file.replaceAll("\\", "/"))
      .sort();
    expect(users).toEqual([
      "app/actions/admin.ts",
      "app/actions/adminDeals.ts",
      "app/actions/payment.ts",
      "app/actions/quote.ts",
      "lib/api-client.ts",
    ]);
  });
});
