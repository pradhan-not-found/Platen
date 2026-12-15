/** Platen mark: the pen-and-ink typewriter drawing, on a transparent background. */
export const LOGO_SRC = "/typewriter.png";
export const LOGO_RATIO = 387 / 450;

export default function Logo({ size = 150 }: { size?: number }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="logo"
      src={LOGO_SRC}
      width={size}
      height={Math.round(size * LOGO_RATIO)}
      alt="Platen"
      draggable={false}
    />
  );
}
