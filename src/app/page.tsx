import Link from "next/link";

const ArrowUpRight = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" className="icon">
    <path d="M5 15 15 5M6 5h9v9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

function ProductPreview() {
  return (
    <div className="hero-visual" aria-label="Prévia do painel Nexo">
      <div className="preview-glow" />
      <div className="preview-window">
        <div className="preview-topbar">
          <div className="window-dots" aria-hidden="true"><i /><i /><i /></div>
          <span>seu espaço, do seu jeito</span>
          <span className="live-pill"><i /> AO VIVO</span>
        </div>
        <div className="preview-content">
          <div className="preview-sidebar">
            <div className="mini-brand"><span className="brand-mark">n.</span><span>Nexo</span></div>
            <div className="mini-nav active"><span className="nav-glyph">◫</span> Meu perfil</div>
            <div className="mini-nav"><span className="nav-glyph">↗</span> Aparência</div>
            <div className="mini-nav"><span className="nav-glyph">⌘</span> Estatísticas</div>
            <div className="mini-side-note">SUA PÁGINA<br /><span>/voce</span></div>
          </div>
          <div className="preview-editor">
            <div className="editor-heading"><div><small>ESPAÇO DE CRIAÇÃO</small><h3>Seu perfil</h3></div><span className="save-badge"><i /> Tudo salvo</span></div>
            <div className="editor-grid">
              <div className="editor-fields">
                <div className="field-label">NOME DE EXIBIÇÃO</div><div className="fake-input">Seu nome por aqui</div>
                <div className="field-label">SUA BIO</div><div className="fake-input fake-bio">O que você faz, o que você ama<br />e onde te encontrar.</div>
                <div className="field-label">SEUS LINKS <span>02</span></div>
                <div className="fake-link"><b>◎</b><span>Meu trabalho</span><i>⠿</i></div>
                <div className="fake-link"><b>◉</b><span>Instagram</span><i>⠿</i></div>
                <div className="fake-add">＋ &nbsp; Adicionar link</div>
              </div>
              <div className="phone-wrap">
                <div className="phone">
                  <div className="phone-notch" />
                  <div className="phone-avatar">M</div>
                  <strong>Marina Costa</strong>
                  <small>Design, ideias e vida real ✳</small>
                  <div className="phone-link">Meu trabalho <span>↗</span></div>
                  <div className="phone-link">Instagram <span>↗</span></div>
                  <div className="phone-link">Newsletter <span>↗</span></div>
                  <div className="phone-foot">feito com <b>Nexo</b></div>
                </div>
                <div className="preview-sticker"><span>✳</span> Um link.<br />Mil possibilidades.</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="floating-stat"><span className="stat-icon">↗</span><span><b>Seu mundo</b><small>em um só lugar</small></span><span className="stat-spark">↗</span></div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="landing">
      <header className="site-header">
        <Link className="wordmark" href="/" aria-label="Nexo, início"><span className="brand-mark">n.</span><span>Nexo</span></Link>
        <nav className="header-nav" aria-label="Navegação principal">
          <a href="#como-funciona">Como funciona</a>
          <a href="#feito-para-voce">Feito para você</a>
          <Link href="/planos">Planos</Link>
        </nav>
        <div className="header-actions">
          <Link className="login-link" href="/login">Entrar</Link>
          <Link className="button button-dark button-small" href="/signup">Criar meu espaço <ArrowUpRight /></Link>
        </div>
      </header>

      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-spark">✳</span> O SEU CANTO DA INTERNET</div>
          <h1>Um link só.<br />Tudo que é <span className="headline-mark">seu.</span></h1>
          <p className="hero-description">Seu trabalho, suas ideias, seus lugares favoritos. Reúna tudo em uma página com a sua cara — e compartilhe o que você é, não só onde está.</p>
          <div className="hero-actions">
            <Link className="button button-dark" href="/signup">Crie seu espaço grátis <ArrowUpRight /></Link>
            <a className="text-link" href="#como-funciona">Conheça a ideia <span>↓</span></a>
          </div>
          <div className="hero-proof"><div className="avatar-stack" aria-hidden="true"><i>M</i><i>A</i><i>J</i><i>+</i></div><span>Feito para quem tem<br /><b>mais de uma coisa pra mostrar.</b></span></div>
        </div>
        <ProductPreview />
        <div className="hero-index" aria-hidden="true"><span>01</span> / UM NOVO JEITO DE SE APRESENTAR</div>
      </section>

      <section className="intro-strip" id="como-funciona">
        <span className="strip-mark">✳</span>
        <p>Não é só uma lista de links.<br /><strong>É a sua presença digital, com intenção.</strong></p>
        <span className="strip-aside">SIMPLES DE CRIAR<br />LIVRE PRA SER SEU</span>
      </section>

      <section className="features-section" id="feito-para-voce">
        <div className="section-heading">
          <div><div className="eyebrow">MENOS ABAS. MAIS VOCÊ.</div><h2>Um lugar para<br /><span>todas as suas versões.</span></h2></div>
          <p>Um espaço leve e bonito para organizar o que você faz, cria e compartilha. Sem complicação — e sem precisar escolher só uma coisa.</p>
        </div>
        <div className="feature-grid">
          <article className="feature-card feature-card-lime"><span className="feature-number">01 — ORGANIZE</span><div className="feature-art art-stack"><i>↗ &nbsp; Portfólio</i><i>◎ &nbsp; Redes sociais</i><i>✳ &nbsp; O projeto novo</i></div><h3>Suas coisas,<br />em harmonia.</h3><p>Adicione, edite e reorganize seus links quando quiser. A página acompanha você.</p></article>
          <article className="feature-card feature-card-pink"><span className="feature-number">02 — PERSONALIZE</span><div className="feature-art art-orbit"><span className="orbit-center">você<br />aqui</span><i>✳</i><b>↗</b></div><h3>Com a sua<br />energia.</h3><p>Seu nome, sua bio, sua identidade. Um perfil que parece seu porque é mesmo.</p></article>
          <article className="feature-card feature-card-lilac"><span className="feature-number">03 — COMPARTILHE</span><div className="feature-art art-share"><span>/<b>seunome</b></span><i>↗</i></div><h3>Um endereço.<br />Muitas portas.</h3><p>Coloque seu link na bio, no cartão ou onde quiser. O próximo clique começa aqui.</p></article>
        </div>
      </section>

      <section className="closing-cta">
        <div className="closing-spark">✳</div>
        <div className="eyebrow">SEU PRÓXIMO CAPÍTULO COMEÇA AQUI</div>
        <h2>Pronto para caber<br />em um só link?</h2>
        <p>Crie seu espaço. É seu, desde o primeiro clique.</p>
        <Link className="button button-lime" href="/signup">Começar agora <ArrowUpRight /></Link>
        <span className="cta-login">Já tem um espaço? <Link href="/login">Entre na sua conta</Link></span>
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
