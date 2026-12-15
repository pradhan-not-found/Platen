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
          <a href="/write">Write a letter</a>
          <a href="/app">Get the app</a>
        </div>
      </section>


    </main>
  );
}
