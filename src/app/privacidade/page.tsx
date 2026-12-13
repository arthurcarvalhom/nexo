import Link from "next/link";

export default function PrivacidadePage() {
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
        <div className="eyebrow">PRIVACIDADE E SEGURANÇA</div>
        <h1 style={{ fontSize: "clamp(2rem, 4vw, 3rem)", marginBottom: "1rem" }}>Política de Privacidade</h1>
        <p style={{ opacity: 0.8, marginBottom: "2rem" }}>Última atualização: dezembro de 2026</p>

        <div style={{ display: "grid", gap: "1.5rem", lineHeight: 1.7 }}>
          <div>
            <h2>1. Dados coletados</h2>
            <p>
              Coletamos apenas as informações necessárias para o funcionamento da sua página no Nexo:
              endereço de e-mail para autenticação, nome de usuário, nome de exibição, biografia,
              links cadastrados e imagens enviadas por você (foto de perfil e banner).
            </p>
          </div>
          <div>
            <h2>2. Uso e armazenamento</h2>
            <p>
              Seus dados são armazenados com segurança e utilizados exclusivamente para exibir seu perfil
              público e permitir que você gerencie sua conta no painel. Não vendemos nem compartilhamos
              seus dados pessoais com terceiros para fins publicitários.
            </p>
          </div>
          <div>
            <h2>3. Seus direitos</h2>
            <p>
              Você pode editar, atualizar ou remover suas informações, links e imagens a qualquer momento
              diretamente pelo painel da sua conta.
            </p>
          </div>
          <div>
            <h2>4. Propriedade</h2>
            <p>
              Nexo é uma plataforma de propriedade de Arthur. Todos os direitos reservados.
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
