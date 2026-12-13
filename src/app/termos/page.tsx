import Link from "next/link";

export default function TermosPage() {
  return (
    <main className="landing">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Nexo, início">
          <span className="brand-mark">n.</span>
          <span>Nexo</span>
        </Link>
        <div className="header-actions">
          <Link className="login-link" href="/login">Entrar</Link>
          <Link className="button button-dark button-small" href="/signup">Criar meu espaço</Link>
        </div>
      </header>

      <section className="features-section" style={{ maxWidth: 820, margin: "0 auto", paddingTop: "3rem", paddingBottom: "4rem" }}>
        <div className="eyebrow">REGRAS DA PLATAFORMA</div>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginBottom: "1rem" }}>Termos de Uso</h1>
        <p style={{ opacity: 0.8, marginBottom: "2rem" }}>Última atualização: dezembro de 2026</p>

        <div style={{ display: "grid", gap: "1.5rem", lineHeight: 1.7 }}>
          <div>
            <h2>1. Aceitação</h2>
            <p>
              Ao criar uma conta ou utilizar o Nexo, você concorda com estes Termos de Uso e com a
              nossa Política de Privacidade.
            </p>
          </div>
          <div>
            <h2>2. Responsabilidade pelo conteúdo</h2>
            <p>
              Você é o único responsável pelos links, textos e imagens publicados no seu perfil.
              Não é permitido publicar conteúdo ilegal, enganoso, ofensivo ou que viole direitos
              autorais de terceiros.
            </p>
          </div>
          <div>
            <h2>3. Moderação e segurança</h2>
            <p>
              Reservamo-nos o direito de suspender ou remover contas que violem estes termos ou
              comprometam a segurança da plataforma e de seus usuários.
            </p>
          </div>
          <div>
            <h2>4. Propriedade intelectual</h2>
            <p>
              A marca Nexo, sua identidade visual e seu código são de propriedade exclusiva de Arthur.
              Todos os direitos reservados.
            </p>
          </div>
        </div>
      </section>

      <footer className="site-footer">
        <Link className="wordmark footer-mark" href="/"><span className="brand-mark">n.</span><span>Nexo</span></Link>
        <span>© 2026 Nexo — <Link href="/arthur">Arthur</Link>. Todos os direitos reservados.</span>
        <span style={{ display: "flex", gap: "1rem", flexWrap: "wrap" }}>
          <Link href="/privacidade">Privacidade</Link>
          <Link href="/termos">Termos de Uso</Link>
          <Link href="/faq">FAQ</Link>
        </span>
      </footer>
    </main>
  );
}
