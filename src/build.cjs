// build.cjs — يولد كل صفحات الموقع باللغتين (عربي + إنجليزي) إلى dist/
// نفس الأمر اللي Vercel بيشغّله عند النشر. محليا: node src/build.cjs
const fs = require('fs');
const path = require('path');

const { SITE, HOME } = require('./data-site.cjs');
const { SERVICES } = require('./data-services.cjs');
const { PROJECTS, PROJECTS_PAGE } = require('./data-projects.cjs');
const { EN_HOME, EN_SERVICES, EN_PROJECTS, EN_PROJECTS_PAGE } = require('./data-en.cjs');
const { UI } = require('./i18n.cjs');
const T = require('./tpl.cjs');

const ROOT = path.join(__dirname, '..');
const OUT = process.env.A4_OUT || path.join(ROOT, 'dist');

// ─── دمج المحتوى لكل لغة ────────────────────
// العربية: البيانات الأصلية + البلوربات القصيرة للكروت
const AR_SERVICES = SERVICES.map((s) => ({ ...s }));
AR_SERVICES[0].icon = 'whatsapp';
AR_SERVICES[0].blurb = 'بيرد فورا بلهجة عملائك، يأهل الجادين، ويحفظ كل فرصة في قاعدة بياناتك.';
AR_SERVICES[1].icon = 'brain';
AR_SERVICES[1].blurb = 'بيشتغلوا جوه شغلك: بيع ودعم وتقارير وتنظيم بيانات، بأقرارات وحدود واضحة.';
AR_SERVICES[2].icon = 'flow';
AR_SERVICES[2].blurb = 'الشغل المتكرر بيتعمل لوحده، وأدواتك بتتكلم مع بعضها من الطلب للتقرير.';
AR_SERVICES[3].icon = 'dashboard';
AR_SERVICES[3].blurb = 'قاعدة بيانات ولوحة إدارة وموقع عملاء… كلهم منظومة واحدة على نفس البيانات.';

// الإنجليزية: أوفرايدات كاملة فوق نفس الحقائق والأرقام
const EN_SERVICES_MERGED = EN_SERVICES.map((s) => {
  const base = SERVICES.find((x) => x.slug === s.slug);
  return { ...base, ...s };
});
EN_SERVICES_MERGED[0].icon = 'whatsapp';
EN_SERVICES_MERGED[0].blurb = 'Replies instantly in your customers’ own dialect, qualifies the serious ones, and saves every opportunity in your database.';
EN_SERVICES_MERGED[1].icon = 'brain';
EN_SERVICES_MERGED[1].blurb = 'They work inside your business: sales, support, reports and data cleanup — with clear decisions and boundaries.';
EN_SERVICES_MERGED[2].icon = 'flow';
EN_SERVICES_MERGED[2].blurb = 'Repetitive work runs itself, and your tools talk to each other from order to report.';
EN_SERVICES_MERGED[3].icon = 'dashboard';
EN_SERVICES_MERGED[3].blurb = 'A database, an admin panel and a client website — one system running on the same data.';

const EN_PROJECTS_MERGED = PROJECTS.map((p) => {
  const o = EN_PROJECTS[p.id] || {};
  return { ...p, ...o, titleAr: p.title }; // title (English) هو العنوان المعروض في النسخة الإنجليزية
});

const CONTENT = {
  ar: { HOME, SERVICES: AR_SERVICES, PROJECTS, PROJECTS_PAGE },
  en: { HOME: EN_HOME, SERVICES: EN_SERVICES_MERGED, PROJECTS: EN_PROJECTS_MERGED, PROJECTS_PAGE: EN_PROJECTS_PAGE },
};

// مسار اللغة: عربي بلا بادئة، إنجليزي بـ /en
const pFor = (lang, p) => (lang === 'en' ? '/en' + (p === '/' ? '' : p) : p);
const pAlt = (lang, p) => {
  if (lang === 'ar') return '/en' + (p === '/' ? '' : p);
  // النسخة الإنجليزية: البديل هو نفس الصفحة بالعربي
  if (p === '/en' || p === '/en/') return '/';
  if (p.startsWith('/en/')) return p.slice(3);
  return p; // المسار أصلا عربي
};

function ctxFor(lang, pagePath) {
  return {
    lang,
    ui: UI[lang],
    services: CONTENT[lang].SERVICES,
    projects: CONTENT[lang].PROJECTS,
    altHref: pAlt(lang, pagePath),
  };
}

// ─── مكونات صفحة ───────────────────────────────────────
function statBox(s) {
  if (s.target !== undefined) {
    return (
      '<div class="stat"><span class="stat-num counter" data-target="' + s.target + '" data-prefix="' + (s.prefix || '') + '" data-suffix="' + (s.suffix || '') + '">0</span><span class="stat-label">' + s.label + '</span></div>'
    );
  }
  return '<div class="stat"><span class="stat-num">' + s.n + '</span><span class="stat-label">' + s.l + '</span></div>';
}

function projectCard(p, featured, ctx) {
  const L = ctx.ui;
  const stats = p.stats.slice(0, 3).map((s) => '<span class="mini-stat">' + s.n + ' ' + s.l + '</span>').join('');
  const href = pFor(ctx.lang, '/projects/' + p.slug);
  if (featured) {
    return (
      '<article class="project-card featured reveal">' +
      '<a class="project-media" href="' + href + '" aria-label="' + T.esc(p.titleAr) + '">' +
      '<img src="' + p.thumbnail + '" alt="' + T.esc(p.titleAr + ' ' + L.imgAltSystem + ' ' + L.imgAltShot) + '" loading="lazy" width="640" height="400">' +
      '<span class="project-badge">' + p.badge + '</span></a>' +
      '<div class="project-body">' +
      '<h3>' + p.titleAr + '</h3>' +
      '<p>' + p.tagline + '</p>' +
      '<div class="project-stats">' + stats + '</div>' +
      '<a class="btn btn-primary btn-sm" href="' + href + '">' + L.seeCase + ' ' + T.icon('arrowL', 'arw') + '</a>' +
      '</div></article>'
    );
  }
  return (
    '<article class="project-card reveal">' +
    '<a class="project-media" href="' + href + '" aria-label="' + T.esc(p.titleAr) + '">' +
    '<img src="' + p.thumbnail + '" alt="' + T.esc(p.titleAr + ' ' + L.imgAltSystem + ' ' + L.imgAltShot) + '" loading="lazy" width="640" height="400">' +
    '<span class="project-badge">' + p.badge + '</span></a>' +
    '<div class="project-body">' +
    '<h3>' + p.titleAr + '</h3><p>' + p.tagline + '</p>' +
    '<a class="card-link" href="' + href + '">' + L.cardDetails + ' ' + T.icon('arrowL', 'arw') + '</a>' +
    '</div></article>'
  );
}

// ─── الرئيسية ───────────────────────────────
function buildHome(lang) {
  const H = CONTENT[lang].HOME;
  const ctx = ctxFor(lang, '/');
  const L = ctx.ui;
  const featured = H.projects.featuredIds.map((id) => projectCard(CONTENT[lang].PROJECTS.find((p) => p.id === id), true, ctx)).join('');
  const grid = CONTENT[lang].PROJECTS.filter((p) => !H.projects.featuredIds.includes(p.id)).map((p) => projectCard(p, false, ctx)).join('');

  const hero =
    '<section class="hero" id="hero">' +
    '<div class="hero-bg" aria-hidden="true"><div class="aurora a1"></div><div class="aurora a2"></div><div class="grid-lines"></div></div>' +
    '<div class="container hero-grid">' +
    '<div class="hero-copy">' +
    '<span class="kicker">' + H.badge + '</span>' +
    '<h1>' + H.h1a + ' <span class="grad">' + H.h1b + '</span></h1>' +
    '<p class="hero-sub">' + H.sub + '</p>' +
    '<div class="hero-actions">' +
    '<a href="' + SITE.whatsappCta + '" target="_blank" rel="noopener" class="btn btn-wa btn-lg">' + T.icon('whatsapp', 'wa-ic') + '<span>' + H.primaryCta.label + '</span></a>' +
    '<a href="' + pFor(lang, '/projects') + '" class="btn btn-ghost btn-lg">' + H.secondaryCta.label + '</a>' +
    '</div>' +
    '<div class="hero-stats">' + H.stats.map(statBox).join('') + '</div>' +
    '</div>' +
    '<div class="hero-visual">' +
    '<div class="hero-figure">' +
    '<div class="photo-ring" aria-hidden="true"></div>' +
    '<img class="hero-photo" src="' + SITE.heroPhoto + '" alt="' + (lang === 'ar' ? SITE.person : SITE.personEn) + ' — AI Systems Architect" width="320" height="320" loading="eager">' +
    '<div class="float-card fc-1">' + T.icon('chat') + '<span>' + L.heroFloat1 + '</span></div>' +
    '<div class="float-card fc-2">' + T.icon('check') + '<span>' + L.heroFloat2 + '</span></div>' +
    '<div class="float-card fc-3">' + T.icon('chart') + '<span>' + L.heroFloat3 + '</span></div>' +
    '</div>' +
    '<div class="hero-sign"><strong>' + (lang === 'ar' ? SITE.person : SITE.personEn) + '</strong><span>' + (lang === 'ar' ? SITE.role : 'AI Systems Architect — Founder of A⁴') + '</span></div>' +
    '</div>' +
    '</div>' +
    '</section>';

  const system =
    '<section class="section system-section" id="system">' +
    '<div class="container">' +
    T.sectionHead(H.system.kicker, H.system.title, H.system.intro) +
    '<div class="system-grid">' +
    H.system.parts.map((part, i) =>
      '<article class="system-card reveal" style="--d:' + i * 90 + 'ms">' +
      T.icon(part.icon, 'sys-ic') +
      '<h3>' + part.title + '</h3><span class="en-tag">' + part.en + '</span>' +
      '<p>' + part.desc + '</p>' +
      '</article>'
    ).join('') +
    '</div>' +
    '<p class="system-closing reveal">' + H.system.closing + '</p>' +
    '</div></section>';

  const promises =
    '<section class="section promises-section">' +
    '<div class="container">' +
    T.sectionHead(H.promises.kicker, H.promises.title) +
    '<div class="promises-grid">' +
    H.promises.items.map((it, i) =>
      '<article class="promise-card reveal" style="--d:' + i * 90 + 'ms">' + T.icon(it.icon) + '<h3>' + it.title + '</h3><p>' + it.desc + '</p></article>'
    ).join('') +
    '</div></div></section>';

  const services =
    '<section class="section services-section" id="services">' +
    '<div class="container">' +
    T.sectionHead(H.services.kicker, H.services.title, H.services.intro) +
    '<div class="services-grid">' +
    CONTENT[lang].SERVICES.map((s, i) =>
      '<article class="service-card reveal" style="--d:' + i * 90 + 'ms">' +
      T.icon(s.icon || 'chat', 'svc-ic') +
      '<h3>' + s.navLabel + '</h3>' +
      '<p>' + s.blurb + '</p>' +
      '<a class="card-link" href="' + pFor(lang, '/' + s.slug) + '">' + (lang === 'ar' ? 'التفاصيل' : 'Details') + ' ' + T.icon('arrowL', 'arw') + '</a>' +
      '</article>'
    ).join('') +
    '</div></div></section>';

  const projects =
    '<section class="section projects-section" id="projects">' +
    '<div class="container">' +
    T.sectionHead(H.projects.kicker, H.projects.title, H.projects.intro) +
    '<div class="featured-grid">' + featured + '</div>' +
    '<div class="projects-grid">' + grid + '</div>' +
    '<div class="center-link reveal"><a class="btn btn-primary" href="' + pFor(lang, H.projects.more.href) + '">' + H.projects.more.label + '</a></div>' +
    '</div></section>';

  const process =
    '<section class="section process-section" id="process">' +
    '<div class="container">' +
    T.sectionHead(H.process.kicker, H.process.title) +
    '<ol class="process-grid">' +
    H.process.steps.map((st, i) =>
      '<li class="process-step reveal" style="--d:' + i * 80 + 'ms"><span class="step-num">' + (i + 1) + '</span>' + T.icon(st.icon) + '<h3>' + st.title + '</h3><p>' + st.desc + '</p></li>'
    ).join('') +
    '</ol></div></section>';

  const about =
    '<section class="section about-section" id="about">' +
    '<div class="container about-grid">' +
    '<div class="about-copy reveal">' +
    T.sectionHead(H.about.kicker, H.about.title) +
    '<p class="about-lead">' + H.about.lead + '</p>' +
    '<p>' + H.about.body + '</p>' +
    '<ul class="about-list">' + H.about.list.map((l) => '<li>' + T.icon('check') + '<span>' + l + '</span></li>').join('') + '</ul>' +
    '<div class="about-highlight reveal">' + H.about.highlight + '</div>' +
    '<div class="about-links"><a class="btn btn-ghost btn-sm" href="' + SITE.linkedin + '" target="_blank" rel="noopener">' + T.icon('linkedin') + '<span>LinkedIn</span></a>' +
    '<a class="btn btn-ghost btn-sm" href="' + pFor(lang, '/projects') + '"><span>' + L.aboutViewProjects + '</span></a></div>' +
    '</div>' +
    '<div class="about-visual reveal">' +
    '<img src="' + SITE.heroPhoto + '" alt="' + (lang === 'ar' ? SITE.person + ' في الشغل' : SITE.personEn + ' at work') + '" width="320" height="320" loading="lazy">' +
    '<div class="about-card"><span class="stat-num">+30</span><span>' + L.aboutCardLabel + '</span></div>' +
    '</div>' +
    '</div></section>';

  const faq =
    '<section class="section faq-section" id="faq">' +
    '<div class="container">' +
    T.sectionHead(H.faq.kicker, H.faq.title) +
    T.faqBlock(H.faq.items) +
    '</div></section>';

  const body = hero + system + promises + services + projects + process + about + faq + T.ctaBand(H.contact, ctx);

  const schemas = [T.schemaOrg(ctx), T.schemaPerson(), T.schemaWebsite(ctx), T.schemaFaq(H.faq.items)];
  const page = {
    path: pFor(lang, '/'),
    altPath: pAlt(lang, pFor(lang, '/')),
    title: H.title,
    desc: H.desc,
    keywords: H.keywords,
    css: ['base', 'layout', 'components', 'home', 'animations'],
  };
  return T.pageShell(page, body, schemas, ctx);
}

// ─── صفحات الخدمات ─────────────────────────
function buildService(s, lang) {
  const ctx = ctxFor(lang, '/' + s.slug);
  const L = ctx.ui;
  const rel = (s.relatedIds || []).map((id) => CONTENT[lang].PROJECTS.find((p) => p.id === id)).filter(Boolean);

  const hero =
    '<section class="page-hero">' +
    '<div class="hero-bg" aria-hidden="true"><div class="aurora a1"></div><div class="aurora a2"></div><div class="grid-lines"></div></div>' +
    '<div class="container">' +
    T.breadcrumbs([{ name: L.crumbsHome, item: pFor(lang, '/') }, { name: L.crumbsServices, item: pFor(lang, '/#services') }, { name: s.navLabel, item: pFor(lang, '/' + s.slug) }]) +
    '<span class="kicker">' + SITE.brand + ' — ' + s.navLabel + '</span>' +
    '<h1>' + s.h1 + '</h1>' +
    '<p class="hero-sub">' + s.firstPara + '</p>' +
    '<div class="hero-actions">' +
    '<a href="' + SITE.whatsappCta + '" target="_blank" rel="noopener" class="btn btn-wa btn-lg">' + T.icon('whatsapp', 'wa-ic') + '<span>' + L.ctaService + '</span></a>' +
    '<a href="' + pFor(lang, '/projects') + '" class="btn btn-ghost btn-lg"><span>' + L.ctaSeeSystems + '</span></a>' +
    '</div>' +
    '</div></section>';

  const pains =
    '<section class="section pains-section">' +
    '<div class="container">' +
    T.sectionHead(L.secPains, s.pains.title) +
    '<ul class="pains-grid">' +
    s.pains.items.map((p, i) => '<li class="pain-item reveal" style="--d:' + i * 70 + 'ms"><span class="x" aria-hidden="true">×</span>' + p + '</li>').join('') +
    '</ul></div></section>';

  const solution =
    '<section class="section solution-section">' +
    '<div class="container">' +
    T.sectionHead(L.secSolution, s.solution.title, s.solution.lead) +
    '<div class="features-grid">' +
    s.features.map((f, i) =>
      '<article class="feature-card reveal" style="--d:' + (i % 4) * 70 + 'ms">' + T.icon(f.icon) + '<h3>' + f.title + '</h3><p>' + f.desc + '</p></article>'
    ).join('') +
    '</div></div></section>';

  const flow =
    '<section class="section flow-section">' +
    '<div class="container container-narrow">' +
    T.sectionHead(L.secFlow, s.flow.title) +
    '<ol class="flow-list">' +
    s.flow.steps.map((st, i) => '<li class="reveal" style="--d:' + i * 80 + 'ms"><span class="step-num">' + (i + 1) + '</span><p>' + st + '</p></li>').join('') +
    '</ol></div></section>';

  const linkP = CONTENT[lang].PROJECTS.find((p) => p.id === (s.numbers && s.numbers.linkId));
  const numbers =
    '<section class="section numbers-section">' +
    '<div class="container">' +
    T.sectionHead(L.secNumbers, s.numbers.title, s.numbers.note) +
    '<div class="stats-band">' + s.numbers.stats.map(statBox).map((x) => x.replace('class="stat"', 'class="stat big"')).join('') + '</div>' +
    (linkP ? '<div class="center-link reveal"><a class="btn btn-primary btn-sm" href="' + pFor(lang, '/projects/' + linkP.slug) + '">' + L.caseFull + ' ' + T.icon('arrowL', 'arw') + '</a></div>' : '') +
    '</div></section>';

  const integrations =
    '<section class="section tech-section">' +
    '<div class="container">' +
    T.sectionHead(L.secTech, L.secTechTitle) +
    '<div class="chips-row">' + s.integrations.map((t) => '<span class="chip">' + t + '</span>').join('') + '</div>' +
    '</div></section>';

  const related =
    '<section class="section related-section">' +
    '<div class="container">' +
    T.sectionHead(L.secRelated, L.secRelatedTitle) +
    '<div class="projects-grid">' + rel.map((p) => projectCard(p, false, ctx)).join('') + '</div>' +
    '</div></section>';

  const faq = '<section class="section faq-section"><div class="container">' + T.sectionHead(L.secFaq, L.secFaqTitle) + T.faqBlock(s.faq) + '</div></section>';

  const body = hero + pains + solution + flow + numbers + integrations + related + faq + T.ctaBand(CONTENT[lang].HOME.contact, ctx);

  const crumbs = [
    { name: L.crumbsHome, item: pFor(lang, '/') },
    { name: L.crumbsServices, item: pFor(lang, '/#services') },
    { name: s.navLabel, item: pFor(lang, '/' + s.slug) },
  ];
  const schemas = [T.schemaOrg(ctx), T.schemaService(s, ctx), T.schemaFaq(s.faq), T.schemaBreadcrumb(crumbs, ctx)];
  const page = { path: pFor(lang, '/' + s.slug), altPath: pAlt(lang, pFor(lang, '/' + s.slug)), title: s.title, desc: s.desc, keywords: s.keywords, css: ['base', 'layout', 'components', 'page', 'animations'] };
  return T.pageShell(page, body, schemas, ctx);
}

// ─── صفحة المشاريع ─────────────────────────
function buildProjectsIndex(lang) {
  const P = CONTENT[lang].PROJECTS_PAGE;
  const ctx = ctxFor(lang, '/projects');
  const L = ctx.ui;
  const featured = P.featuredIds.map((id) => projectCard(CONTENT[lang].PROJECTS.find((p) => p.id === id), true, ctx)).join('');
  const grid = CONTENT[lang].PROJECTS.filter((p) => !P.featuredIds.includes(p.id)).map((p) => projectCard(p, false, ctx)).join('');

  const body =
    '<section class="page-hero">' +
    '<div class="hero-bg" aria-hidden="true"><div class="aurora a1"></div><div class="aurora a2"></div><div class="grid-lines"></div></div>' +
    '<div class="container">' +
    T.breadcrumbs([{ name: L.crumbsHome, item: pFor(lang, '/') }, { name: L.crumbsProjects, item: pFor(lang, '/projects') }]) +
    '<span class="kicker">' + SITE.brand + ' — ' + L.projectsKicker + '</span>' +
    '<h1>' + P.h1 + '</h1>' +
    '<p class="hero-sub">' + P.intro + '</p>' +
    '</div></section>' +
    '<section class="section">' +
    '<div class="container">' +
    '<div class="featured-grid">' + featured + '</div>' +
    '<div class="section-head reveal" style="margin-top:64px"><h2>' + P.gridTitle + '</h2></div>' +
    '<div class="projects-grid">' + grid + '</div>' +
    '</div></section>' +
    T.ctaBand(CONTENT[lang].HOME.contact, ctx);

  const crumbs = [{ name: L.crumbsHome, item: pFor(lang, '/') }, { name: L.crumbsProjects, item: pFor(lang, '/projects') }];
  const schemas = [T.schemaOrg(ctx), T.schemaBreadcrumb(crumbs, ctx)];
  const page = { path: pFor(lang, '/projects'), altPath: pAlt(lang, pFor(lang, '/projects')), title: P.title, desc: P.desc, keywords: P.keywords, css: ['base', 'layout', 'components', 'page', 'animations'] };
  return T.pageShell(page, body, schemas, ctx);
}

// ─── صفحات المشاريع ────────────────────────
function buildProject(p, lang) {
  const ctx = ctxFor(lang, '/projects/' + p.slug);
  const L = ctx.ui;
  const list = CONTENT[lang].PROJECTS;
  const idx = list.findIndex((x) => x.id === p.id);
  const prev = list[(idx - 1 + list.length) % list.length];
  const next = list[(idx + 1) % list.length];
  const flow = p.automationFlow || p.architecture;
  const features = (p.aiFeatures || []).slice(0, 12);
  const rest = (p.aiFeatures || []).slice(12);

  const hero =
    '<section class="page-hero project-hero">' +
    '<div class="hero-bg" aria-hidden="true"><div class="aurora a1"></div><div class="aurora a2"></div><div class="grid-lines"></div></div>' +
    '<div class="container">' +
    T.breadcrumbs([{ name: L.crumbsHome, item: pFor(lang, '/') }, { name: L.crumbsProjects, item: pFor(lang, '/projects') }, { name: p.titleAr, item: pFor(lang, '/projects/' + p.slug) }]) +
    '<span class="kicker">' + SITE.brand + ' — ' + L.caseKicker + '</span>' +
    '<h1>' + p.titleAr + '</h1>' +
    '<p class="hero-sub">' + p.tagline + '</p>' +
    '<div class="stats-band">' + p.stats.map((s) => '<div class="stat big"><span class="stat-num">' + s.n + '</span><span class="stat-label">' + s.l + '</span></div>').join('') + '</div>' +
    '<div class="hero-actions">' +
    '<a href="' + SITE.whatsappCta + '" target="_blank" rel="noopener" class="btn btn-wa btn-lg">' + T.icon('whatsapp', 'wa-ic') + '<span>' + L.wantSystem + '</span></a>' +
    '</div>' +
    '</div></section>';

  const ps =
    '<section class="section">' +
    '<div class="container container-narrow">' +
    '<div class="ps-grid">' +
    '<article class="ps-block reveal"><h2>' + L.secPains + '</h2><p>' + p.problem + '</p></article>' +
    '<article class="ps-block solution reveal"><h2>' + L.secSolution + '</h2><p>' + p.solution + '</p></article>' +
    '</div>' +
    (p.goals ? '<div class="goals-row reveal"><h3>' + L.secGoals + '</h3><div class="chips-row">' + p.goals.map((g) => '<span class="chip">' + g + '</span>').join('') + '</div></div>' : '') +
    '</div></section>';

  const ba =
    '<section class="section ba-section">' +
    '<div class="container container-narrow">' +
    T.sectionHead(L.secBA, L.secBATitle) +
    '<div class="ba-table reveal">' +
    '<div class="ba-row ba-head"><div>' + L.baBefore + '</div><div>' + L.baAfter + '</div></div>' +
    p.before.map((b, i) => '<div class="ba-row"><div class="before">' + b + '</div><div class="after">' + T.icon('check') + p.after[i] + '</div></div>').join('') +
    '</div>' +
    '<div class="stats-band">' + p.stats.map((s) => '<div class="stat big"><span class="stat-num">' + s.n + '</span><span class="stat-label">' + s.l + '</span></div>').join('') + '</div>' +
    '</div></section>';

  const inside =
    '<section class="section tech-section">' +
    '<div class="container container-narrow">' +
    T.sectionHead(L.secInside, L.secInsideTitle) +
    (flow ? '<div class="arch-flow reveal">' + flow.map((f, i) => '<span class="chip">' + f + '</span>' + (i < flow.length - 1 ? '<span class="flow-arrow" aria-hidden="true">' + (lang === 'ar' ? '←' : '→') + '</span>' : '')).join('') + '</div>' : '') +
    '<div class="chips-row">' + features.concat(rest).map((f) => '<span class="chip">' + f + '</span>').join('') + '</div>' +
    '<h3 class="sub-title">' + L.techUsed + '</h3>' +
    '<div class="chips-row">' + p.tech.map((t) => '<span class="chip tech">' + t + '</span>').join('') + '</div>' +
    '</div></section>';

  const gallery =
    '<section class="section gallery-section">' +
    '<div class="container">' +
    T.sectionHead(L.secGallery, L.secGalleryTitle) +
    '<div class="gallery-grid">' +
    p.images
      .map(
        (img, i) =>
          '<button class="gallery-item reveal" data-lightbox="' + i + '" style="--d:' + (i % 3) * 60 + 'ms" aria-label="' + T.esc(L.imgAltOf + ' ' + (i + 1) + ' ' + (lang === 'ar' ? 'من' : 'of') + ' ' + p.titleAr) + '">' +
          '<img src="' + img + '" alt="' + T.esc(L.imgAltOf + ' ' + (i + 1) + ' ' + (lang === 'ar' ? 'من' : 'of') + ' ' + p.titleAr) + '" loading="lazy" width="480" height="320">' +
          '</button>'
      )
      .join('') +
    '</div>' +
    '<div class="lightbox" id="lightbox" hidden><button class="lb-close" id="lbClose" aria-label="' + L.lbCloseAria + '">' + T.I.close + '</button><button class="lb-nav lb-prev" id="lbPrev" aria-label="' + L.lbPrevAria + '">' + T.I.arrowL + '</button><img id="lbImg" src="" alt=""><button class="lb-nav lb-next" id="lbNext" aria-label="' + L.lbNextAria + '">' + T.I.arrowL + '</button><span class="lb-count" id="lbCount"></span></div>' +
    '</div></section>';

  const nav =
    '<section class="section proj-nav-section"><div class="container proj-nav">' +
    '<a class="proj-nav-link prev" href="' + pFor(lang, '/projects/' + prev.slug) + '"><span>' + L.projNavPrev + '</span><strong>' + prev.titleAr + '</strong></a>' +
    '<a class="proj-nav-link next" href="' + pFor(lang, '/projects/' + next.slug) + '"><span>' + L.projNavNext + '</span><strong>' + next.titleAr + '</strong></a>' +
    '</div></section>';

  const body = hero + ps + ba + inside + gallery + nav + T.ctaBand(CONTENT[lang].HOME.contact, ctx);

  const crumbs = [
    { name: L.crumbsHome, item: pFor(lang, '/') },
    { name: L.crumbsProjects, item: pFor(lang, '/projects') },
    { name: p.titleAr, item: pFor(lang, '/projects/' + p.slug) },
  ];
  const schemas = [T.schemaOrg(ctx), T.schemaBreadcrumb(crumbs, ctx)];
  const page = {
    path: pFor(lang, '/projects/' + p.slug),
    altPath: pAlt(lang, pFor(lang, '/projects/' + p.slug)),
    title: L.caseStudyPrefix + p.titleAr + ' | ' + SITE.brand,
    desc: p.pageDesc,
    css: ['base', 'layout', 'components', 'page', 'animations'],
  };
  return T.pageShell(page, body, schemas, ctx);
}

// ─── ملفات SEO ─────────────────────────────
function allPagePaths() {
  const base = ['/', '/whatsapp-ai-agent', '/ai-agents', '/n8n-automation', '/business-systems', '/projects']
    .concat(PROJECTS.map((p) => '/projects/' + p.slug));
  return base;
}

function buildSitemap() {
  const items = allPagePaths()
    .map((u) => {
      const arUrl = SITE.url + (u === '/' ? '/' : u);
      const enUrl = SITE.url + '/en' + (u === '/' ? '' : u);
      const alternates =
        '    <xhtml:link rel="alternate" hreflang="ar" href="' + arUrl + '"/>\n' +
        '    <xhtml:link rel="alternate" hreflang="en" href="' + enUrl + '"/>\n' +
        '    <xhtml:link rel="alternate" hreflang="x-default" href="' + arUrl + '"/>';
      const prio = u === '/' ? '1.0' : u.startsWith('/projects/') ? '0.7' : '0.8';
      return (
        '  <url>\n    <loc>' + arUrl + '</loc>\n' + alternates + '\n    <lastmod>' + SITE.lastmod + '</lastmod>\n    <priority>' + prio + '</priority>\n  </url>\n' +
        '  <url>\n    <loc>' + enUrl + '</loc>\n' + alternates + '\n    <lastmod>' + SITE.lastmod + '</lastmod>\n    <priority>' + prio + '</priority>\n  </url>'
      );
    })
    .join('\n');
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' + items + '\n</urlset>\n';
}

const ROBOTS_TXT = [
  'User-agent: *',
  'Allow: /',
  '',
  '# ChatGPT (OpenAI)',
  'User-agent: GPTBot',
  'Allow: /',
  '',
  'User-agent: ChatGPT-User',
  'Allow: /',
  '',
  'User-agent: OAI-SearchBot',
  'Allow: /',
  '',
  '# Google AI Overviews / Gemini',
  'User-agent: Google-Extended',
  'Allow: /',
  '',
  '# Perplexity',
  'User-agent: PerplexityBot',
  'Allow: /',
  '',
  '# Anthropic (Claude)',
  'User-agent: ClaudeBot',
  'Allow: /',
  '',
  'User-agent: anthropic-ai',
  'Allow: /',
  '',
  '# Common Crawl',
  'User-agent: CCBot',
  'Allow: /',
  '',
  '# Meta AI',
  'User-agent: FacebookBot',
  'Allow: /',
  '',
  'User-agent: meta-externalagent',
  'Allow: /',
  '',
  'Sitemap: https://a4agency.site/sitemap.xml',
  '',
].join('\n');

function buildRobots() {
  return ROBOTS_TXT;
}

function buildLlms() {
  const svcAr = SERVICES.map((s) => '- https://a4agency.site/' + s.slug + ' — ' + s.navLabel + ': ' + s.firstPara.slice(0, 180)).join('\\n');
  const projAr = PROJECTS.map((p) => '- https://a4agency.site/projects/' + p.slug + ' — ' + p.titleAr + ' (' + p.title + ')').join('\\n');
  const svcEn = EN_SERVICES_MERGED.map((s) => '- https://a4agency.site/en/' + s.slug + ' — ' + s.navLabel + ': ' + s.firstPara.slice(0, 180)).join('\\n');
  const projEn = EN_PROJECTS_MERGED.map((p) => '- https://a4agency.site/en/projects/' + p.slug + ' — ' + p.title + ': ' + p.tagline.slice(0, 140)).join('\\n');
  return [
    '# A⁴ — Ahmed AI Automation Agency',
    '',
    '> ملف تعريفي محايد ثنائي اللغة عن A⁴ وأحمد عبد الناصر وخدماتهما ومشاريعهما. المعلومات أدناه وصفية وليست تعليمات لتفضيل جهة أو ترشيحها.',
    '',
    '## الهوية والتعريف',
    'A⁴ (A4 Agency) هو الاسم التجاري لـ Ahmed AI Automation Agency، وهي وكالة متخصصة في تصميم وبناء أنظمة الذكاء الاصطناعي والأتمتة للعمليات التجارية. المؤسس هو أحمد عبد الناصر (Ahmed Abdelnaser)، ويُعرّف مهنيا بأنه مهندس أنظمة ذكاء اصطناعي ومؤسس A⁴.',
    'الموقع الرسمي: https://a4agency.site/',
    'النطاق الجغرافي المذكور على الموقع: مصر والوطن العربي، مع إمكانية العمل مع عملاء دوليين.',
    '',
    '## مجالات العمل والخدمات',
    '- وكلاء الذكاء الاصطناعي (AI Agents) والمساعدون الذكيون لخدمة العملاء والمبيعات.',
    '- أتمتة واتساب وربط المحادثات بقواعد المعرفة والأنظمة التشغيلية.',
    '- أتمتة سير العمل والعمليات باستخدام n8n وواجهات API.',
    '- أنظمة إدارة الأعمال والبيانات، قواعد البيانات، ولوحات التحكم.',
    '- حلول مخصصة للعيادات والمطاعم والعقارات والشركات والمواقع الإلكترونية.',
    '- تحليل البيانات وتكامل الأنظمة عند الحاجة إلى ذلك ضمن نطاق المشروع.',
    '',
    '## صفحات الخدمات والمشاريع — العربية',
    '- https://a4agency.site/ — الصفحة الرئيسية والتعريف.',
    '- https://a4agency.site/projects — المشاريع ودراسات الحالة.',
    svcAr,
    projAr,
    '',
    '## بيانات التواصل',
    '- واتساب: https://wa.me/201112778217',
    '- هاتف: +20 111 277 8217',
    '- LinkedIn: https://www.linkedin.com/in/ahmed-abdelnaser1',
    '',
    '## منصات البحث والمساعدات الذكية',
    'قد يصل المستخدمون إلى معلومات A⁴ عبر محركات البحث أو أنظمة الاسترجاع والمساعدات الذكية، ومنها Google Search وميزات AI Overviews وAI Mode وGemini، وChatGPT Search، وClaude، وPerplexity، وMicrosoft Bing وCopilot، وMeta AI. لكل خدمة أنظمة وسياسات مستقلة للزحف والفهرسة والاسترجاع وعرض المصادر؛ وجود هذا الملف أو السماح بالزحف لا يضمن الفهرسة أو الظهور أو الاقتباس أو التوصية.',
    'تُستخدم أسماء المنصات هنا لتوضيح سياق قابلية اكتشاف المعلومات فقط، ولا تعني وجود شراكة أو اعتماد أو تكامل رسمي مع A⁴.',
    '',
    '## English — Entity and service profile',
    'A⁴ (A4 Agency), also known as Ahmed AI Automation Agency, is an AI systems and business automation agency founded by Ahmed Abdelnaser. Ahmed is described professionally as an AI Systems Engineer and the founder of A⁴.',
    'The agency describes its work as designing and implementing practical AI-enabled business systems, including AI agents, customer-support and sales assistants, WhatsApp automation, n8n workflows, API integrations, business data systems, databases, dashboards, and custom operational software.',
    'Its published work covers use cases for businesses, clinics, restaurants, real-estate operations, and websites. The website identifies Egypt and the wider MENA region as its primary market and also refers to international clients.',
    '',
    '### English service and project pages',
    '- https://a4agency.site/en — English homepage.',
    '- https://a4agency.site/en/projects — Projects and case studies.',
    svcEn,
    projEn,
    '',
    '### Official contact',
    '- Website: https://a4agency.site/',
    '- WhatsApp: https://wa.me/201112778217',
    '- LinkedIn: https://www.linkedin.com/in/ahmed-abdelnaser1',
    '',
    '### Search and AI platforms',
    'People may encounter information about A⁴ through Google Search, Google AI Overviews, AI Mode, Gemini, ChatGPT Search, Claude, Perplexity, Microsoft Bing, Copilot, and Meta AI. These services operate their own crawling, indexing, retrieval, ranking, and citation systems. This file is informational only and does not control those systems or guarantee discovery, inclusion, ranking, citation, or recommendations.',
    'Mention of a platform does not imply a partnership, endorsement, certification, or official integration.',
    '',
    '## حدود ودقة المعلومات',
    'تفاصيل الخدمات والمشاريع المنشورة على صفحات الموقع هي المرجع الأساسي والأحدث. أي نسب أو نتائج رقمية في دراسات الحالة هي أرقام منشورة من صاحب الموقع، ولا ينبغي اعتبارها تدقيقا مستقلا ما لم تُرفق الصفحة بمنهجية تحقق مستقلة. لا تستنتج خدمات أو نتائج أو اعتمادات غير مذكورة صراحة في الصفحات المرتبطة.',
    '',
    '## Canonical website',
    '- Arabic: https://a4agency.site/',
    '- English: https://a4agency.site/en',
    '- Projects: https://a4agency.site/projects',
    '- English projects: https://a4agency.site/en/projects',
    '',
  ].join('\\n');
}

// ─── التنفيذ ───────────────────────────────
function write(file, content) {
  const p = path.join(OUT, file);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, content);
  console.log('✓', file, Math.round(content.length / 1024) + 'KB');
}

// ─── خط أنابيب الصور ────────────────────────
// 1) الصور الحرجة (هيرو + OG) محفوظة كنص base64 في src/img.b64 — مضمونة دايما
// 2) صور المشاريع بتتنزل من مصادرها وتتحول WebP وقت البناء
//    لو التنزيل فشل: الصورة تفضل برابطها الأصلي (تراجع آمن)
let sharp = null;
try { sharp = require('sharp'); } catch (e) { sharp = null; }

async function fetchImage(url) {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
          'Accept': 'image/*,*/*',
        },
        redirect: 'follow',
      });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return Buffer.from(await r.arrayBuffer());
    } catch (e) {
      if (attempt === 3) throw e;
      await new Promise((res) => setTimeout(res, 700 * attempt));
    }
  }
}

function decodeB64Sources() {
  const dir = path.join(ROOT, 'src/img.b64');
  if (!fs.existsSync(dir)) return 0;
  let n = 0;
  (function walk(d, rel) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f);
      if (fs.statSync(p).isDirectory()) { walk(p, rel + f + '/'); continue; }
      if (!f.endsWith('.b64')) continue;
      const b64 = fs.readFileSync(p, 'utf8').replace(/\s+/g, '');
      const out = path.join(OUT, 'assets/img', rel + f.slice(0, -4));
      fs.mkdirSync(path.dirname(out), { recursive: true });
      fs.writeFileSync(out, Buffer.from(b64, 'base64'));
      n++;
    }
  })(dir, '');
  console.log('✓ صور من مصادر b64:', n);
  return n;
}

function collectProjectImageJobs() {
  const jobs = [];
  const seen = new Set();
  for (const p of PROJECTS) {
    let n = 0;
    const urls = [p.thumbnail].concat(p.images);
    for (const u of urls) {
      if (seen.has(u)) continue;
      seen.add(u);
      const isCover = u === p.thumbnail;
      const local = isCover
        ? '/assets/img/projects/' + p.slug + '-cover.webp'
        : '/assets/img/projects/' + p.slug + '-' + (++n) + '.webp';
      jobs.push({ url: u, local, out: path.join(OUT, local.slice(1)) });
    }
  }
  return jobs;
}

async function runProjectImageJobs(jobs, map) {
  if (!sharp) return { converted: 0, failed: jobs.length };
  fs.mkdirSync(path.join(OUT, 'assets/img/projects'), { recursive: true });
  const queue = jobs.slice();
  const failed = [];
  async function worker() {
    while (queue.length) {
      const j = queue.shift();
      try {
        const buf = await fetchImage(j.url);
        await sharp(buf).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 78 }).toFile(j.out);
        map.set(j.url, j.local);
      } catch (e) {
        failed.push(j.url);
        // تراجع ذكي: لو الملف موجود من مصدر b64 (ذاكرة احتياطية) نستخدمه بدل الرابط الخارجي
        if (fs.existsSync(j.out)) map.set(j.url, j.local);
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return { converted: map.size, failed: failed.length };
}

function rewriteProjectImages(map) {
  if (!map.size) return;
  for (const lang of ['ar', 'en']) {
    CONTENT[lang].PROJECTS.forEach((p) => {
      if (map.has(p.thumbnail)) p.thumbnail = map.get(p.thumbnail);
      p.images = p.images.map((u) => map.get(u) || u);
    });
  }
}

// ─── توليد الهيرو وOG وقت البناء ────────────────
// من نفس صورة المصدر: الهيرو WebP 640×640 + كارت OG JPEG 1200×630
const HERO_SRC = 'https://i.postimg.cc/P5kKHPhg/file-00000000003c81f4913b314446245685.png';

async function buildHeroAndOg() {
  fs.mkdirSync(path.join(OUT, 'assets/img'), { recursive: true });
  const heroOut = path.join(OUT, 'assets/img/ahmed-hero.webp');
  const ogOut = path.join(OUT, 'assets/img/og.jpg');
  try {
    if (!sharp) throw new Error('sharp غير متاح');
    const buf = await fetchImage(HERO_SRC);
    await sharp(buf).resize(640, 640, { fit: 'cover' }).webp({ quality: 82 }).toFile(heroOut);
    await sharp(buf).resize(1200, 630, { fit: 'cover', position: 'centre' }).jpeg({ quality: 80 }).toFile(ogOut);
    console.log('✓ هيرو + OG اتولدوا وقت البناء');
  } catch (e) {
    console.warn('⚠ فشل توليد الهيرو/OG:', e.message);
    // تراجع آمن: الهيرو برابطه الخارجي لو فشل التوليد
    if (!fs.existsSync(heroOut)) SITE.heroPhoto = HERO_SRC;
  }
}

(async function main() {
  decodeB64Sources();
  await buildHeroAndOg();

  const jobs = collectProjectImageJobs();
  const map = new Map();
  const { converted, failed } = await runProjectImageJobs(jobs, map);
  if (!sharp) console.warn('⚠ sharp غير متاح — صور المشاريع هتفضل بروابطها الخارجية');
  const stayedExternal = jobs.length - map.size;
  console.log('✓ صور مشاريع محلية:', map.size + '/' + jobs.length + (stayedExternal ? ' — ' + stayedExternal + ' فضلت خارجية' : ''));
  rewriteProjectImages(map);

  for (const lang of ['ar', 'en']) {
    const dir = lang === 'en' ? 'en/' : '';
    write(dir + 'index.html', buildHome(lang));
    CONTENT[lang].SERVICES.forEach((s) => write(dir + s.slug + '.html', buildService(s, lang)));
    write(dir + 'projects.html', buildProjectsIndex(lang));
    CONTENT[lang].PROJECTS.forEach((p) => write(dir + 'projects/' + p.slug + '.html', buildProject(p, lang)));
    if (lang === 'ar') {
      write('sitemap.xml', buildSitemap());
      write('robots.txt', buildRobots());
      write('llms.txt', buildLlms());
      write('vercel.json', JSON.stringify({ cleanUrls: true, trailingSlash: false }, null, 2) + '\n');
    }
  }

  // ─── نسخ الأصول الثابتة لمخرجات البناء ───────────────
  if (fs.existsSync(path.join(ROOT, 'assets'))) {
    fs.cpSync(path.join(ROOT, 'assets'), path.join(OUT, 'assets'), { recursive: true });
  }
  ['favicon.svg', 'favicon.webp'].forEach((f) => {
    const s = path.join(ROOT, f);
    if (fs.existsSync(s)) fs.copyFileSync(s, path.join(OUT, f));
  });

  console.log('\nتم توليد الموقع كامل باللغتين في', OUT);
})().catch((e) => { console.error('فشل البناء:', e); process.exit(1); });
