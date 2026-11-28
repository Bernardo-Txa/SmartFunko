import { z } from "zod";

const catalogCursorSchema = z.object({
  createdAt: z.string().datetime({ offset: true }),
  id: z.string().uuid(),
  version: z.literal(1),
});

export type CatalogV2Cursor = z.infer<typeof catalogCursorSchema>;

export function encodeCatalogV2Cursor(cursor: Omit<CatalogV2Cursor, "version">) {
  return Buffer.from(JSON.stringify({ ...cursor, version: 1 }), "utf8").toString("base64url");
}

export function decodeCatalogV2Cursor(value: string): CatalogV2Cursor {
  return catalogCursorSchema.parse(
    JSON.parse(Buffer.from(value, "base64url").toString("utf8")),
  );
}
