'use client';

import { useRef, useState } from 'react';
import { ArrowRight, Check, Heart, Sparkles, Wallet, Compass, Fingerprint, ShieldCheck, Upload, X } from 'lucide-react';

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [cpfCnpj, setCpfCnpj] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function chooseFile(next?: File) {
    if (!next) return;
    if (!next.type.startsWith('image/')) return;
    if (next.size > 10 * 1024 * 1024) {
      alert('A imagem deve ter até 10 MB.');
      return;
    }
    setFile(next);
    setPreview(URL.createObjectURL(next));
  }

  async function handlePayment() {
  try {
    const response = await fetch("/api/asaas", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        email,
        cpfCnpj,
        value: 9.90,
      }),
    });

    const data = await response.json();

    if (!response.ok || !data.success || !data.invoiceUrl) {
      alert(data.error || "Erro ao iniciar pagamento");
      return;
    }

    window.location.href = data.invoiceUrl;
  } catch {
    alert("Não foi possível iniciar o pagamento.");
  }
}

  return <main>
    <nav className="nav wrap">
      <a className="brand" href="#inicio"><span className="brand-mark">✧</span><span>DESTINO <b>NAS MÃOS</b></span></a>
      <a className="nav-link" href="#como-funciona">Como funciona</a>
    </nav>

    <section className="hero wrap" id="inicio">
      <div className="hero-copy">
        <div className="eyebrow"><Sparkles size={15}/> UMA EXPERIÊNCIA DE AUTOCONHECIMENTO</div>
        <h1>O mapa da sua história <em>começa nas suas mãos.</em></h1>
        <p className="lead">Explore uma leitura simbólica e personalizada das linhas da sua palma, com interpretações sobre amor, prosperidade, personalidade e caminhos.</p>
        <div className="hero-actions"><a className="button primary" href="#enviar-foto">Fazer minha leitura <ArrowRight size={18}/></a><span className="price-note">A partir de <b>R$ 9,90</b></span></div>
        <div className="trust"><span><ShieldCheck size={16}/> Foto protegida</span><span><Sparkles size={16}/> Relatório digital</span></div>
      </div>
      <div className="hero-art" aria-label="Ilustração decorativa de uma mão com linhas douradas">
        <div className="orb orb-one"/><div className="orb orb-two"/>
        <div className="hand-illustration"><span className="palm-line line-one"/><span className="palm-line line-two"/><span className="palm-line line-three"/><span className="palm-star">✧</span></div>
        <div className="art-caption">CADA LINHA CONTA UMA HISTÓRIA</div>
      </div>
    </section>

    <section className="topics wrap">
      <div className="section-heading"><div className="eyebrow">SUA LEITURA</div><h2>Quatro temas para explorar</h2><p>Uma interpretação simbólica baseada nas características visíveis da palma da mão.</p></div>
      <div className="topic-grid">
        <article className="topic"><span className="topic-icon"><Heart/></span><h3>Amor & relações</h3><p>Uma leitura simbólica sobre vínculos, afeto e expressão emocional.</p></article>
        <article className="topic"><span className="topic-icon"><Wallet/></span><h3>Dinheiro & prosperidade</h3><p>Reflexões sobre ambições, escolhas e relação com a prosperidade.</p></article>
        <article className="topic"><span className="topic-icon"><Compass/></span><h3>Caminhos & escolhas</h3><p>Explore temas de mudança, propósito e possibilidades pessoais.</p></article>
        <article className="topic"><span className="topic-icon"><Fingerprint/></span><h3>Personalidade</h3><p>Uma interpretação recreativa dos símbolos tradicionais da quiromancia.</p></article>
      </div>
    </section>

    <section className="upload-section" id="enviar-foto"><div className="wrap upload-wrap">
      <div className="section-heading"><div className="eyebrow">COMECE AGORA</div><h2>Envie a foto da sua mão</h2><p>Fotografe a palma aberta, com boa iluminação e todos os dedos visíveis.</p></div>
      <div className="upload-card">
        <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={e=>chooseFile(e.target.files?.[0])}/>
        {preview ? <div className="preview-wrap"><img src={preview} alt="Prévia da palma da mão enviada"/><button className="remove-file" onClick={()=>{setFile(null);setPreview(null);if(inputRef.current)inputRef.current.value='';}} aria-label="Remover foto"><X/></button></div> : <button className="dropzone" onClick={()=>inputRef.current?.click()}><span className="upload-icon"><Upload/></span><b>Toque para enviar sua foto</b><span>JPG, PNG ou WEBP · até 10 MB</span></button>}
<div className="customer-fields">
  <input
    type="text"
    placeholder="Nome completo"
    value={name}
    onChange={(e) => setName(e.target.value)}
    required
  />
  <input
    type="email"
    placeholder="Seu melhor e-mail"
    value={email}
    onChange={(e) => setEmail(e.target.value)}
    required
  />
  <input
    type="text"
    placeholder="CPF ou CNPJ"
    value={cpfCnpj}
    onChange={(e) => setCpfCnpj(e.target.value)}
    required
  />
</div>

        <label className="consent"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Concordo com o uso da imagem da minha mão para gerar a leitura e li a política de privacidade.</span></label>
        <button className="button primary full" disabled={!file || !consent || !name.trim() || !email.trim() || !cpfCnpj.trim()} onClick={handlePayment}>Continuar para pagamento <ArrowRight size={18}/></button>
        <p className="secure-note"><ShieldCheck size={15}/> Sua imagem será tratada conforme a política de privacidade.</p>
      </div>
    </div></section>

    <section className="steps wrap" id="como-funciona"><div className="section-heading"><div className="eyebrow">SIMPLES E DIGITAL</div><h2>Como funciona</h2></div><div className="step-grid"><div><span>01</span><h3>Envie sua foto</h3><p>Uma imagem nítida da palma da mão.</p></div><div><span>02</span><h3>Faça o pagamento</h3><p>Checkout seguro com os meios disponíveis.</p></div><div><span>03</span><h3>Receba sua leitura</h3><p>Relatório digital com interpretações personalizadas.</p></div></div></section>

    <footer className="footer"><div className="wrap footer-inner"><a className="brand" href="#inicio"><span className="brand-mark">✧</span><span>DESTINO <b>NAS MÃOS</b></span></a><p>Uma experiência simbólica de autoconhecimento.</p><small>As leituras são recreativas e culturais. Não constituem previsão científica do futuro, aconselhamento financeiro, médico ou psicológico.</small><small>© {new Date().getFullYear()} Destino nas Mãos.</small></div></footer>
  </main>;
}
