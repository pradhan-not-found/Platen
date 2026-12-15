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
          Some things deserve more than a text. Platen gives you one quiet page and a machine that keeps every keystroke,
          so the person you write to sees each word arrive, one letter at a time.
        </p>
        <div className="intro-links">
          <a href="/write" className="engrave" aria-label="Write a letter" style={{ ["--wm" as string]: "url(/write-a-letter.png)", width: 151.8, height: 19.3 }}>
                <span className="engrave-ink" />
              </a>
          <a href="/app" className="engrave" aria-label="Get the app" style={{ ["--wm" as string]: "url(/get-the-app.png)", width: 109.6, height: 22.1 }}>
                <span className="engrave-ink" />
              </a>
        </div>
      </section>


    </main>
  );
}
