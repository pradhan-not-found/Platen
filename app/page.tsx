import InstallButton from "@/components/InstallButton";
import Logo from "@/components/Logo";

export default function Home() {
  return (
    <main className="site">
      <header className="site-head">
        <a href="/" className="wordmark" aria-label="Platen">
          <span className="wordmark-type" />
        </a>
        <nav className="site-nav">
          <InstallButton />
        </nav>
      </header>

      <section className="intro">
        <Logo />
        <p className="intro-text">
          Platen is a typewriter for letters that matter. Write slowly, on a sheet that keeps every keystroke, then send it
          to someone who will watch it type itself out, the way it was written.
        </p>
        <div className="intro-links">
          <a href="/write" className="engrave" aria-label="Write a letter" style={{ ["--wm" as string]: "url(/write-a-letter.png)", width: 150, height: 16.1 }}>
                <span className="engrave-ink" />
              </a>
          <a href="/app" className="engrave" aria-label="Get the app" style={{ ["--wm" as string]: "url(/get-the-app.png)", width: 108, height: 18.3 }}>
                <span className="engrave-ink" />
              </a>
        </div>
      </section>


    </main>
  );
}
