import Link from "next/link";

const faqs = [
  {
    q: "O Nexo é gratuito?",
    a: "Atualmente sim, você pode criar sua conta e personalizar seu perfil gratuitamente. No entanto, isso pode mudar no futuro: teremos planos que permitirão adicionar mais links e desbloquear outros recursos.",
  },
  {
    q: "Quais formatos de imagem são aceitos para foto de perfil e banner?",
    a: "Aceitamos imagens em JPEG, PNG ou WebP. Tanto a foto de perfil quanto o banner têm limite de 3 MB.",
  },
  {
    q: "Posso alterar meu nome de usuário ou meus links depois?",
    a: "Sim. No painel você pode editar sua bio, nome de exibição, tema, imagens e reorganizar ou remover links a qualquer momento.",
  },
  {
    q: "Meus dados estão seguros?",
    a: "Sim. As senhas e sessões são gerenciadas com autenticação segura e políticas de acesso restritas ao dono da conta.",
  },
];

export default function FaqPage() {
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
        <div className="eyebrow">DÚVIDAS FREQUENTES</div>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginBottom: "2rem" }}>Perguntas Frequentes (FAQ)</h1>

        <div style={{ display: "grid", gap: "1.5rem", lineHeight: 1.7 }}>
          {faqs.map((item) => (
            <article key={item.q} className="editor-card" style={{ padding: "1.5rem" }}>
              <h2 style={{ fontSize: "1.15rem", marginBottom: "0.5rem" }}>{item.q}</h2>
              <p style={{ opacity: 0.85 }}>{item.a}</p>
            </article>
          ))}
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
