import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { GET, HEAD } from "@/app/api/github-audio/[slug]/route";

describe("GitHub audio proxy route (/api/github-audio/[slug])", () => {
  it("rejects invalid / path-traversal slugs with 400", async () => {
    const req = new NextRequest("http://localhost:3000/api/github-audio/..%2Fsecret");
    const res = await GET(req, { params: Promise.resolve({ slug: "../secret" }) });
    expect(res.status).toBe(400);
  });

  it("returns 404 for unknown track slugs", async () => {
    const req = new NextRequest("http://localhost:3000/api/github-audio/non-existent-track");
    const res = await GET(req, { params: Promise.resolve({ slug: "non-existent-track" }) });
    expect(res.status).toBe(404);
  });

  it("supports HTTP byte-range 206 Partial Content against local fallback MP3", async () => {
    const req = new NextRequest("http://localhost:3000/api/github-audio/innalekalil", {
      headers: { range: "bytes=0-1023" },
    });
    const res = await GET(req, { params: Promise.resolve({ slug: "innalekalil" }) });
    expect(res.status).toBe(206);
    expect(res.headers.get("accept-ranges")).toBe("bytes");
    expect(res.headers.get("content-type")).toBe("audio/mpeg");
    expect(res.headers.get("content-range")).toMatch(/^bytes 0-1023\//);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    const buf = await res.arrayBuffer();
    expect(buf.byteLength).toBe(1024);
  });

  it("supports HEAD requests with proper Accept-Ranges and Content-Length headers", async () => {
    const req = new NextRequest("http://localhost:3000/api/github-audio/innalekalil", {
      method: "HEAD",
      headers: { range: "bytes=0-511" },
    });
    const res = await HEAD(req, { params: Promise.resolve({ slug: "innalekalil" }) });
    expect(res.status).toBe(206);
    expect(res.headers.get("content-length")).toBe("512");
    expect(res.headers.get("accept-ranges")).toBe("bytes");
  });

  it("returns 416 for unsatisfiable byte ranges", async () => {
    const req = new NextRequest("http://localhost:3000/api/github-audio/innalekalil", {
      headers: { range: "bytes=999999999-1000000000" },
    });
    const res = await GET(req, { params: Promise.resolve({ slug: "innalekalil" }) });
    expect(res.status).toBe(416);
  });
});
