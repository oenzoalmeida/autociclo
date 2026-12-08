import Link from 'next/link';
import { Logo } from '@/components/brand/logo';

const features = [
  {
    icon: '🔧',
    title: 'Manutenções',
    desc: 'Controle preventivo de óleo, filtros, freios, pneus, correias e muito mais.',
  },
  {
    icon: '🔁',
    title: 'Revisões',
    desc: 'Acompanhe quando é hora da próxima revisão, sem depender apenas da memória.',
  },
  {
    icon: '📏',
    title: 'Quilometragem',
    desc: 'Atualize o km com um toque e mantenha as previsões sempre em dia.',
  },
  {
    icon: '💰',
    title: 'Gastos',
    desc: 'Saiba quanto você já investiu no seu carro em manutenção, pneus e mais.',
  },
  {
    icon: '📄',
    title: 'Documentos',
    desc: 'Notas, recibos, seguro e vencimentos guardados em um lugar seguro.',
  },
  {
    icon: '🔔',
    title: 'Alertas',
    desc: 'Receba avisos antes do vencimento dos prazos e saiba o que precisa de atenção.',
  },
  {
    icon: '📜',
    title: 'Histórico',
    desc: 'Toda a vida do veículo em uma linha do tempo organizada e fácil de entender.',
  },
];

const FAQ = [
  {
    q: 'O que é o AutoCiclo?',
    a: 'É o prontuário digital do seu carro: manutenções, revisões, quilometragem, gastos, documentos e alertas organizados em um só lugar, com histórico completo do veículo.',
  },
  {
    q: 'O AutoCiclo cobra algo?',
    a: 'Não. Você pode criar sua conta e cadastrar seus veículos sem cobrança.',
  },
  {
    q: 'Preciso entender de mecânica para usar?',
    a: 'Não. A plataforma usa linguagem simples e um catálogo inicial de itens (óleo, filtros, freios, pneus, correias e outros) para você registrar cada serviço sem jargão complicado.',
  },
  {
    q: 'Posso controlar mais de um veículo?',
    a: 'Sim. Sua conta possui uma garagem com espaço para múltiplos veículos, cada um com seu próprio histórico e painel.',
  },
  {
    q: 'Meus dados estão protegidos?',
    a: 'Sim. Os dados ficam isolados por conta no banco (Row Level Security) e os arquivos que você anexa são guardados em armazenamento privado. Consulte a Política de Privacidade para mais detalhes.',
  },
  {
    q: 'Funciona no celular?',
    a: 'Sim. O AutoCiclo é mobile first, com navegação inferior no celular, e também pode ser instalado como aplicativo (PWA).',
  },
];

export default function LandingPage() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'AutoCiclo',
    applicationCategory: 'AutomotiveApplication',
    operatingSystem: 'Web',
    url: 'https://autociclo.vercel.app',
    description:
      'Prontuário digital do seu carro: manutenções, revisões, gastos, documentos e histórico do veículo em um só lugar.',
    inLanguage: 'pt-BR',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
  };
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: FAQ.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  };
  return (
    <div className="lpa min-h-screen bg-white text-slate-900 dark:bg-[hsl(var(--background))] dark:text-slate-100">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <Header />

      <main id="conteudo">
      {/* Hero */}
      <section className="ac-hero relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-32 left-1/2 h-96 w-[60rem] -translate-x-1/2 rounded-full bg-brand-100/70 blur-3xl dark:bg-brand-900/20" />
        </div>
        <div className="container-page flex flex-col items-center pb-20 pt-16 text-center sm:pt-24">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 dark:border-brand-800 dark:bg-brand-900/30 dark:text-brand-300">
            O prontuário digital do seu carro
          </span>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-6xl">
            Seu carro em dia,{' '}
            <span className="bg-gradient-to-r from-brand-600 to-brand-400 bg-clip-text text-transparent">
              sempre.
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-slate-600 dark:text-slate-300">
            Manutenções, revisões, gastos, documentos e todo o histórico do seu veículo em um só
            lugar.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/cadastro"
              className="btn-primary"
            >
              Cadastrar meu carro
            </Link>
            <a
              href="#conhecer"
              className="btn-secondary"
            >
              Conhecer o AutoCiclo
            </a>
          </div>
          <Gauge />
          <div className="ac-stats mt-14 grid w-full max-w-3xl grid-cols-1 gap-4 text-center min-[420px]:grid-cols-3">
            {[
              { v: 'Manutenções', l: 'Histórico de revisões' },
              { v: 'Despesas', l: 'Controle de gastos' },
              { v: 'Documentos', l: 'Registros do veículo' },
            ].map((s) => (
              <div key={s.l} className="card p-4">
                <div className="text-lg sm:text-2xl font-extrabold text-brand-600 dark:text-brand-400">{s.v}</div>
                <div className="mt-1 text-xs text-muted-foreground">{s.l}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Faixa de itens acompanhados */}
      <div className="ac-marquee" aria-hidden="true">
        <div className="ac-marquee-track">
          {[0, 1].map((i) => (
            <span key={i}>
              <b>Óleo</b> · Filtros · <b>Freios</b> · Pneus · <b>Correias</b> · Revisão ·{' '}
              <b>Documentos</b> · Bateria · <b>Alinhamento</b> · Suspensão ·&nbsp;
            </span>
          ))}
        </div>
      </div>

      {/* Cuide antes que vire problema */}
      <section id="conhecer" className="border-t border-border bg-white py-20 dark:bg-[hsl(var(--card))]">
        <div className="container-page grid items-center gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Cuide antes que vire problema
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              O AutoCiclo acompanha revisões e manutenções para ajudar você a não depender apenas da
              memória. Sabe aquele prazo que a gente acha que lembra? Aqui ele nunca fica para
              trás.
            </p>
          </div>
          <div className="rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white shadow-xl">
            <p className="text-2xl font-bold">
              &ldquo;Trocar o óleo cedo demais não faz mal. Esquecer de trocar, faz.&rdquo;
            </p>
          </div>
        </div>
      </section>

      {/* Tudo sobre seu carro em um lugar */}
      <section className="py-20">
        <div className="container-page">
          <h2 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
            Tudo sobre seu carro em um lugar
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-center text-muted-foreground">
            Do óleo ao seguro, do primeiro km ao último gasto: a vida do seu veículo centralizada e
            organizada.
          </p>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div key={f.title} className="card p-6 transition-shadow hover:shadow-card-hover">
                <div className="text-3xl">{f.icon}</div>
                <h3 className="mt-3 text-lg font-bold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Seu carro cria uma história */}
      <section className="border-t border-border bg-white py-20 dark:bg-[hsl(var(--card))]">
        <div className="container-page grid items-center gap-10 md:grid-cols-2">
          <div className="order-2 md:order-1">
            <div className="card p-6">
              <TimelineExample />
            </div>
          </div>
          <div className="order-1 md:order-2">
            <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Seu carro cria uma história
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              O AutoCiclo é o prontuário digital do veículo. Cada manutenção, revisão e gasto vira
              um capítulo de uma linha do tempo que mostra, na hora, o que foi feito e o que ainda
              falta.
            </p>
          </div>
        </div>
      </section>

      {/* Simples para quem não entende de mecânica */}
      <section className="py-20">
        <div className="container-page text-center">
          <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
            Simples até para quem não entende de mecânica
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Nada de jargão complicado. A plataforma traduz informações técnicas para uma linguagem
            simples e mostra, na prática, por que cada cuidado importa.
          </p>
          <div className="mt-8">
            <Link href="/cadastro" className="btn-primary btn-lg">
              Começar agora
            </Link>
          </div>
        </div>
      </section>

      {/* Perguntas frequentes */}
      <section id="faq" className="border-t border-border bg-white py-20 dark:bg-[hsl(var(--card))]">
        <div className="container-page max-w-3xl">
          <h2 className="text-center text-3xl font-extrabold tracking-tight sm:text-4xl">
            Perguntas frequentes
          </h2>
          <div className="mt-10 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="card group p-5">
                <summary className="cursor-pointer list-none font-semibold marker:hidden">
                  <span className="flex items-center justify-between gap-4">
                    {item.q}
                    <span
                      aria-hidden="true"
                      className="text-brand-600 transition-transform group-open:rotate-45 dark:text-brand-400"
                    >
                      +
                    </span>
                  </span>
                </summary>
                <p className="mt-3 text-sm text-muted-foreground">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      </main>

      {/* Footer */}
      <footer className="border-t border-border py-10">
        <div className="container-page flex flex-col items-center justify-between gap-4 sm:flex-row">
          <Logo size={28} />
          <p className="text-sm text-muted-foreground">
            Seu carro em dia, sempre. © {new Date().getFullYear()} AutoCiclo
          </p>
          <div className="flex gap-4 text-sm">
            <Link href="/privacidade" className="text-muted-foreground hover:text-foreground">
              Privacidade
            </Link>
            <Link href="/termos" className="text-muted-foreground hover:text-foreground">
              Termos
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function Gauge() {
  const ticks = [
    { x1: 34, y1: 100, x2: 28, y2: 100 },
    { x1: 53.3, y1: 53.3, x2: 49.1, y2: 49.1 },
    { x1: 100, y1: 34, x2: 100, y2: 28 },
    { x1: 146.7, y1: 53.3, x2: 150.9, y2: 49.1 },
    { x1: 166, y1: 100, x2: 172, y2: 100 },
  ];
  return (
    <figure aria-hidden="true" className="ac-gauge">
      <svg viewBox="0 0 200 120" role="presentation">
        <defs>
          <linearGradient id="ac-gauge-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#C74500" />
            <stop offset="1" stopColor="#FFB25C" />
          </linearGradient>
        </defs>
        <path
          d="M 20 100 A 80 80 0 0 1 180 100"
          fill="none"
          stroke="#2A3238"
          strokeWidth="10"
          strokeLinecap="round"
        />
        <path
          d="M 20 100 A 80 80 0 0 1 156.6 43.4"
          fill="none"
          stroke="url(#ac-gauge-grad)"
          strokeWidth="10"
          strokeLinecap="round"
        />
        {ticks.map((t) => (
          <line
            key={`${t.x1}-${t.y1}`}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke="#9AA5AC"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ))}
        <line
          className="ac-needle"
          x1="100"
          y1="100"
          x2="44"
          y2="100"
          stroke="#F2F0EA"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle cx="100" cy="100" r="7" fill="#FF6B1A" stroke="#101417" strokeWidth="3" />
      </svg>
      <figcaption>
        Status: <b>em dia</b> · 38.450 km
      </figcaption>
    </figure>
  );
}

function TimelineExample() {
  const items = [
    { date: '30 AGO 2026', title: 'Troca de óleo + filtros', km: '38.450 km', meta: 'Auto Center Silva · R$ 420,00' },
    { date: '20 JUN 2026', title: 'Alinhamento e balanceamento', km: '35.720 km', meta: 'R$ 180,00' },
    { date: '03 MAR 2026', title: 'Troca das pastilhas dianteiras', km: '31.850 km', meta: 'R$ 490,00' },
  ];
  return (
    <ol className="relative ml-3 space-y-6 border-l-2 border-brand-100 pl-6 dark:border-brand-900">
      {items.map((it) => (
        <li key={it.title} className="relative">
          <span className="absolute -left-[31px] top-1 h-4 w-4 rounded-full border-2 border-brand-500 bg-white dark:bg-slate-900" />
          <div className="text-xs font-semibold text-brand-600 dark:text-brand-400">{it.date}</div>
          <div className="font-semibold">{it.title}</div>
          <div className="text-xs text-muted-foreground">
            {it.km} · {it.meta}
          </div>
        </li>
      ))}
    </ol>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-white/90 backdrop-blur dark:bg-[hsl(var(--background))]/90">
      <div className="container-page flex h-16 items-center justify-between">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-1 sm:flex">
          <a href="#conhecer" className="btn-ghost">
            Conhecer
          </a>
          <a href="#faq" className="btn-ghost">
            Dúvidas
          </a>
          <Link href="/login" className="btn-ghost">
            Entrar
          </Link>
          <Link href="/cadastro" className="btn-primary">
            Cadastrar meu carro
          </Link>
        </nav>
        <Link href="/login" className="btn-secondary sm:hidden">
          Entrar
        </Link>
      </div>
    </header>
  );
}
