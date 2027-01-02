import { readFileSync } from "node:fs";
import { Validator } from "@seriousme/openapi-schema-validator";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.ts";

const DOCS_ROUTES = ["GET /docs", "GET /docs/openapi.yaml"];
const HTTP_METHODS = [
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
];

const description = readFileSync("docs/openapi.yaml", "utf8");

// Express has no public API to list routes, so this reads its internals.
type Layer = {
  rawPath?: unknown;
  route?: { path: string; methods: Record<string, boolean> };
  handle: { stack?: Layer[] };
};

function listRoutes(stack: Layer[], prefix = ""): string[] {
  return stack.flatMap(({ rawPath, route, handle }) => {
    if (route !== undefined) {
      const path = `${prefix}${route.path}`
        .replace(/(.)\/$/, "$1")
        .replace(/:(\w+)/g, "{$1}");
      return Object.keys(route.methods).map(
        (method) => `${method.toUpperCase()} ${path}`,
      );
    }
    if (handle.stack === undefined) {
      return [];
    }
    if (typeof rawPath !== "string") {
      throw new Error("Cannot read the path of a mounted router from Express");
    }
    return listRoutes(
      handle.stack,
      rawPath === "/" ? prefix : prefix + rawPath,
    );
  });
}

async function listDescribedRoutes(): Promise<string[]> {
  const validator = new Validator();
  await validator.validate(description);
  const paths = validator.specification["paths"] as Record<string, object>;
  return Object.entries(paths).flatMap(([path, item]) =>
    Object.keys(item)
      .filter((key) => HTTP_METHODS.includes(key))
      .map((method) => `${method.toUpperCase()} ${path}`),
  );
}

describe("GET /docs", () => {
  it("opens the Swagger UI page without login", async () => {
    const res = await request(app).get("/docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.text).toContain("swagger-ui");
  });
});

describe("stock Swagger UI demo files", () => {
  it("redirects /docs/index.html to the page of this API", async () => {
    const res = await request(app).get("/docs/index.html");

    expect(res.status).toBe(302);
    expect(res.headers["location"]).toBe("/docs/");
  });

  it("does not serve /docs/swagger-initializer.js", async () => {
    const res = await request(app).get("/docs/swagger-initializer.js");

    expect(res.status).toBe(404);
  });
});

describe("GET /docs/openapi.yaml", () => {
  it("returns docs/openapi.yaml without login", async () => {
    const res = await request(app).get("/docs/openapi.yaml").buffer(true);

    expect(res.status).toBe(200);
    expect(res.text).toBe(description);
  });
});

describe("docs/openapi.yaml", () => {
  it("is a valid OpenAPI description", async () => {
    const validator = new Validator();

    expect(await validator.validate(description)).toEqual({ valid: true });
    // Throws if a $ref points to a missing component.
    expect(() => validator.resolveRefs()).not.toThrow();
  });

  it("describes the same endpoints as the code", async () => {
    const routes = listRoutes(app.router.stack as unknown as Layer[]).filter(
      (route) => !DOCS_ROUTES.includes(route),
    );

    expect((await listDescribedRoutes()).sort()).toEqual(routes.sort());
  });
});
