import { BadRequestException } from "@nestjs/common";
import { mkdtemp, readFile, rm } from "fs/promises";
import { readdir } from "fs/promises";
import { tmpdir } from "os";
import { join } from "path";
import { LocalFileService } from "./local-file.service";

describe("local file bytes", () => {
  it("stores a file the app can read by id", async () => {
    const dir = await mkdtemp(join(tmpdir(), "connection-file-"));
    const rows: Array<{ id: string; fileUrl: string; fileName: string; contentType: string }> = [];
    const repo = {
      save: async (row: { fileUrl: string; fileName: string; contentType: string }) => {
        const stored = { id: "11111111-1111-4111-8111-111111111111", ...row };
        rows.push(stored);
        return stored;
      },
      findOne: async ({ where }: { where: { id?: string; fileUrl?: string } }) =>
        rows.find((row) => row.id === where.id || row.fileUrl === where.fileUrl) || null,
    };
    const files = new LocalFileService(
      { get: (key: string) => (key === "FILE_STORAGE_DIR" ? dir : key === "API_PUBLIC_URL" ? "http://127.0.0.1:3004" : undefined) } as never,
      repo as never,
    );
    try {
      const png = Buffer.from([
        0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
        0x49, 0x48, 0x44, 0x52, 0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89, 0x00, 0x00, 0x00,
        0x0a, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00,
        0x05, 0x00, 0x01, 0x0d, 0x0a, 0x2d, 0xb4, 0x00, 0x00, 0x00, 0x00, 0x49,
        0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
      ]);
      const saved = await files.saveBytes("shot.png", png, "image/png");
      expect(saved).toMatchObject({
        fileId: "11111111-1111-4111-8111-111111111111",
        name: "shot.png",
        size: png.length,
        contentType: "image/png",
      });
      expect(saved.url).toContain("/files/");
      const read = await files.readStored(saved.fileId);
      expect(read?.buffer).toEqual(png);
      expect(await readFile(join(dir, rows[0].fileUrl))).toEqual(png);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("does not write when UploadPolicy refuses", async () => {
    const dir = await mkdtemp(join(tmpdir(), "upload-refuse-"));
    const repo = { save: jest.fn(), findOne: jest.fn() };
    const files = new LocalFileService(
      { get: (key: string) => (key === "FILE_STORAGE_DIR" ? dir : undefined) } as never,
      repo as never,
    );
    try {
      const exe = Buffer.from([0x4d, 0x5a, 0x90, 0x00]);
      await expect(
        files.saveBytes("photo.jpg", exe, "image/jpeg"),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(repo.save).not.toHaveBeenCalled();
      expect(await readdir(dir)).toHaveLength(0);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
