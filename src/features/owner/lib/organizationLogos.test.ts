import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { saveOrganizationLogo } from "./organizationLogos";

const mocks = vi.hoisted(() => ({
    mkdir: vi.fn(),
    writeFile: vi.fn(),
    put: vi.fn(),
}));
vi.mock("node:fs/promises", () => ({
    mkdir: mocks.mkdir,
    writeFile: mocks.writeFile,
}));
vi.mock("@vercel/blob", () => ({ put: mocks.put }));
const png = () =>
    new File(
        [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0])],
        "logo.png",
        { type: "image/png" },
    );

beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "");
});
afterEach(() => vi.unstubAllEnvs());

it("saves local development logos under the organization's own path", async () => {
    const url = await saveOrganizationLogo(png(), "resort-12345678");
    expect(url).toMatch(
        /^\/assets\/photo\/organizations\/resort-12345678\/logo-[a-f0-9-]+\.png$/,
    );
    expect(mocks.writeFile).toHaveBeenCalledWith(
        path.join(process.cwd(), "public", url),
        expect.any(Buffer),
        { flag: "wx" },
    );
});

it("uses persistent blob storage when configured", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BLOB_READ_WRITE_TOKEN", "test-token");
    mocks.put.mockResolvedValue({
        url: "https://storage.example.com/logo.png",
    });
    expect(await saveOrganizationLogo(png(), "resort")).toBe(
        "https://storage.example.com/logo.png",
    );
    expect(mocks.put).toHaveBeenCalledWith(
        expect.stringMatching(/^organizations\/resort\/logo-/),
        expect.any(Buffer),
        expect.objectContaining({ access: "public", contentType: "image/png" }),
    );
    expect(mocks.writeFile).not.toHaveBeenCalled();
});

it("rejects invalid image contents, types and oversized files before writing", async () => {
    for (const file of [
        new File(["bad"], "fake.png", { type: "image/png" }),
        new File(["bad"], "logo.svg", { type: "image/svg+xml" }),
        new File([new Uint8Array(5 * 1024 * 1024 + 1)], "big.png", {
            type: "image/png",
        }),
    ]) {
        await expect(
            saveOrganizationLogo(file, "resort"),
        ).rejects.toMatchObject({ code: "invalidLogo", status: 400 });
    }
    expect(mocks.writeFile).not.toHaveBeenCalled();
    expect(mocks.put).not.toHaveBeenCalled();
});

it("does not save logos to an ephemeral production filesystem", async () => {
    vi.stubEnv("NODE_ENV", "production");
    await expect(saveOrganizationLogo(png(), "resort")).rejects.toMatchObject({
        code: "logoStorageUnavailable",
        status: 503,
    });
    expect(mocks.writeFile).not.toHaveBeenCalled();
});
