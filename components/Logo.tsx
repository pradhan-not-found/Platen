/** Platen mark: the pen-and-ink typewriter drawing, inked in Platen red. */
export const LOGO_SRC = "/typewriter.png";
export const LOGO_RATIO = 387 / 450;

export default function Logo({ size = 150 }: { size?: number }) {
  return (
    <span
      className="logo logo-red"
      role="img"
      aria-label="Platen"
      style={{ width: size, height: Math.round(size * LOGO_RATIO) }}
    />
  );
}
