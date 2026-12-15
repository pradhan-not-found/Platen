import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_RATIO } from "@/components/Logo";

export const dynamic = "force-static";
export function generateStaticParams() {
  return [{ size: "32" }, { size: "180" }, { size: "192" }, { size: "512" }];
}

/** App icon / favicon: the typewriter drawn in white on a rounded Platen-red tile, corners transparent. */
export async function GET(_req: Request, { params }: { params: Promise<{ size: string }> }) {
  const { size } = await params;
  const s = Math.min(1024, Math.max(16, Number(size) || 192));
  const png = await readFile(path.join(process.cwd(), "public", "typewriter-white.png"));
  const src = `data:image/png;base64,${png.toString("base64")}`;
  const w = Math.round(s * 0.78);
  return new ImageResponse(
    (
      <div
        style={{
          width: s,
          height: s,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#e80000",
          borderRadius: s * 0.225,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} width={w} height={Math.round(w * LOGO_RATIO)} alt="" />
      </div>
    ),
    { width: s, height: s },
  );
}
