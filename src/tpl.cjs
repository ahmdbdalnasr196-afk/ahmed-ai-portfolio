// tpl.cjs — القوالب المشتركة لكل الصفحات (هيدر، فوتر، شات n8n، SEO، Schema)
// دعم كامل للغتين: كل دالة بتاخد ctx = { lang, ui, services, altHref }
// الأيقونات مستوردة من tpl-icons.cjs

const { SITE, NAV } = require('./data-site.cjs');
const { UI } = require('./i18n.cjs');
const { esc, I, icon } = require('./tpl-icons.cjs');

// ─── الـ Schema (مطابقة للمحتوى المرئي بالحرف) ───────
function ld(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</' + 'script>';
}

function schemaOrg(ctx) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': SITE.url + '/#business',
    name: 'A⁴ — Ahmed AI Automation Agency',
    alternateName: SITE.person + ' — A4 Agency',
    url: SITE.url + '/',
    logo: SITE.ogImage,
    image: SITE.ogImage,
    telephone: SITE.phoneIntl,
    priceRange: '$$',
    description: ctx.ui.schemaDesc,
    areaServed: [
      { '@type': 'Country', name: 'Egypt' },
      { '@type': 'Place', name: 'Middle East' },
    ],
    knowsLanguage: ['ar', 'en'],
    knowsAbout: ['AI Automation', 'n8n Workflows', 'AI Agents Development', 'WhatsApp Business Automation', 'Business Process Automation', 'Chatbot Development'],
    sameAs: [SITE.linkedin],
    founder: { '@id': SITE.url + '/#person' },
  };
}

function schemaPerson() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': SITE.url + '/#person',
    name: SITE.person,
    alternateName: SITE.personEn,
    jobTitle: 'AI Systems Architect',
    url: SITE.url + '/',
    image: SITE.url + SITE.heroPhoto,
    telephone: SITE.phoneIntl,
    worksFor: { '@id': SITE.url + '/#business' },
    sameAs: [SITE.linkedin],
    knowsAbout: ['AI Automation', 'n8n', 'AI Agents', 'WhatsApp Automation', 'Business Systems'],
    knowsLanguage: ['ar', 'en'],
  };
}

function schemaWebsite(ctx) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE.url + '/#website',
    url: SITE.url + (ctx.lang === 'en' ? '/en' : '/'),
    name: 'A⁴ — Ahmed AI Automation Agency',
    inLanguage: ctx.lang,
    publisher: { '@id': SITE.url + '/#business' },
  };
}

function schemaFaq(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: { '@type': 'Answer', text: it.a },
    })),
  };
}

function schemaService(service, ctx) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.h1,
    serviceType: service.navLabel,
    provider: { '@id': SITE.url + '/#business' },
    areaServed: { '@type': 'Country', name: 'Egypt' },
    url: SITE.url + (ctx.lang === 'en' ? '/en/' : '/') + service.slug,
    description: service.desc,
  };
}

function schemaBreadcrumb(items, ctx) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: SITE.url + it.item,
    })),
  };
}

// ─── <head> ───────────────────────────────
function head(page, ctx) {
  const lang = ctx.lang;
  const path = page.path || '/' + (page.slug || '');
  const canonical = SITE.url + (path === '/' ? '/' : path);
  // نسخة الصفحة باللغة التانية (للتبديل في نفس الصفحة)
  const altPath = page.altPath || '/';
  const altCanonical = SITE.url + (altPath === '/' ? '/' : altPath);
  const arUrl = lang === 'ar' ? canonical : altCanonical;
  const enUrl = lang === 'en' ? canonical : altCanonical;
  const cssFiles = page.css || ['base', 'layout', 'components', 'page', 'animations'];
  return [
    '<!DOCTYPE html>',
    '<html lang="' + lang + '" dir="' + ctx.ui.dir + '">',
    '<head>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<title>' + esc(page.title) + '</title>',
    '<meta name="description" content="' + esc(page.desc) + '">',
    page.keywords ? '<meta name="keywords" content="' + esc(page.keywords) + '">' : '',
    '<meta name="author" content="' + SITE.personEn + '">',
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    '<link rel="canonical" href="' + canonical + '">',
    '<link rel="alternate" hreflang="ar" href="' + arUrl + '">',
    '<link rel="alternate" hreflang="en" href="' + enUrl + '">',
    '<link rel="alternate" hreflang="x-default" href="' + arUrl + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:url" content="' + canonical + '">',
    '<meta property="og:title" content="' + esc(page.ogTitle || page.title) + '">',
    '<meta property="og:description" content="' + esc(page.desc) + '">',
    '<meta property="og:image" content="' + SITE.ogImage + '">',
    '<meta property="og:image:width" content="1200">',
    '<meta property="og:image:height" content="630">',
    '<meta property="og:locale" content="' + ctx.ui.ogLocale + '">',
    '<meta property="og:locale:alternate" content="' + (lang === 'ar' ? 'en_US' : 'ar_AR') + '">',
    '<meta property="og:site_name" content="' + SITE.brandFull + '">',
    '<meta name="twitter:card" content="summary_large_image">',
    '<meta name="twitter:title" content="' + esc(page.title) + '">',
    '<meta name="twitter:description" content="' + esc(page.desc) + '">',
    '<meta name="twitter:image" content="' + SITE.ogImage + '">',
    '<meta name="theme-color" content="#0A1830">',
    '<link rel="icon" type="image/svg+xml" href="/favicon.svg">',
    '<link rel="alternate icon" type="image/webp" href="/favicon.webp">',
    '<link rel="preconnect" href="https://fonts.googleapis.com">',
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>',
    '<link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Inter:wght@400;600;800&display=swap" rel="stylesheet">',
    cssFiles.map((c) => '<link rel="stylesheet" href="/assets/css/' + c + '.css">').join(''),
    '</head>',
  ].filter(Boolean).join('\n');
}

// ─── الهيدر ──────────────────────────
function header(activePath, ctx) {
  const L = ctx.ui;
  // روابط القائمة حسب اللغة (الإنجليزية ببادئة /en والأنكورز بدون سلاش)
  const navHref = (h) => {
    if (ctx.lang !== 'en') return h;
    if (h === '/') return '/en';
    if (h.startsWith('/#')) return '/en' + h.slice(1); // /#services → /en#services
    return '/en' + h;
  };
  const navItems = NAV.map((item) => {
    const label = item.labelKey ? L.nav[item.labelKey] : item.label;
    const itemHref = navHref(item.href);
    const isActive = item.href === activePath || (item.href !== '/' && activePath.startsWith(item.href));
    if (item.dropdown) {
      const drop = item.dropdown
        .map((d) => {
          const svc = ctx.services.find((s) => s.slug === d.slug);
          return '<li><a href="' + (ctx.lang === 'en' ? '/en/' : '/') + d.slug + '">' + (svc ? svc.navLabel : d.label) + '</a></li>';
        })
        .join('');
      return (
        '<li class="nav-has-drop">' +
        '<button type="button" class="nav-link nav-drop-btn" aria-expanded="false">' + label + icon('chevron', 'chev') + '</button>' +
        '<ul class="nav-dropdown">' + drop + '</ul>' +
        '</li>'
      );
    }
    return '<li><a class="nav-link' + (isActive ? ' active' : '') + '" href="' + itemHref + '">' + label + '</a></li>';
  }).join('');

  const mobileItems = NAV.map((item) => {
    const label = item.labelKey ? L.nav[item.labelKey] : item.label;
    let inner = '<a href="' + navHref(item.href) + '">' + label + '</a>';
    if (item.dropdown) {
      inner += '<ul class="mobile-sub">' + item.dropdown.map((d) => {
        const svc = ctx.services.find((s) => s.slug === d.slug);
        return '<li><a href="' + (ctx.lang === 'en' ? '/en/' : '/') + d.slug + '">' + (svc ? svc.navLabel : d.label) + '</a></li>';
      }).join('') + '</ul>';
    }
    return '<li>' + inner + '</li>';
  }).join('');

  const langSwitch =
    '<a class="lang-switch" href="' + (ctx.altHref || (ctx.lang === 'ar' ? '/en' : '/')) + '" hreflang="' + (ctx.lang === 'ar' ? 'en' : 'ar') + '" aria-label="' + L.langSwitchAria + '">' +
    icon('globe', 'globe-ic') + '<span>' + L.langSwitchLabel + '</span></a>';

  return [
    '<a class="skip-link" href="#main">' + L.skipLink + '</a>',
    '<header class="site-header" id="siteHeader">',
    '<div class="header-inner container">',
    '<a href="' + (ctx.lang === 'en' ? '/en' : '/') + '" class="brand" aria-label="A4 Agency">',
    '<span class="brand-mark">A<sup>4</sup></span>',
    '<span class="brand-text"><strong>A⁴</strong><small>' + L.brandSmall + ' — ' + (ctx.lang === 'ar' ? SITE.person : SITE.personEn) + '</small></span>',
    '</a>',
    '<nav class="main-nav" aria-label="' + L.nav.home + '"><ul class="nav-list">' + navItems + '</ul></nav>',
    '<div class="header-actions">',
    langSwitch,
    '<a href="' + SITE.whatsappUrl + '" target="_blank" rel="noopener" class="btn btn-wa btn-sm">' + icon('whatsapp', 'wa-ic') + '<span>' + L.waBtn + '</span></a>',
    '<button class="nav-toggle" id="navToggle" aria-label="' + L.navToggleAria + '" aria-expanded="false" aria-controls="mobileNav"><span></span><span></span><span></span></button>',
    '</div>',
    '</div>',
    '<nav class="mobile-nav" id="mobileNav" aria-label="' + L.nav.home + '"><ul>' + mobileItems + '</ul>' +
    '<div class="mobile-extra">' + langSwitch + '</div>' +
    '<a href="' + SITE.whatsappUrl + '" target="_blank" rel="noopener" class="btn btn-wa mobile-wa">' + icon('whatsapp', 'wa-ic') + '<span>' + L.waBtn + '</span></a></nav>',
    '</header>',
  ].join('\n');
}

// ─── الفوتر ──────────────────────────
function footer(ctx) {
  const L = ctx.ui;
  const svc = ctx.services;
  return [
    '<footer class="site-footer">',
    '<div class="container">',
    '<div class="footer-grid">',
    '<div class="footer-brand">',
    '<div class="brand" aria-hidden="true"><span class="brand-mark">A<sup>4</sup></span><span class="brand-text"><strong>A⁴</strong><small>' + L.footerTagline + '</small></span></div>',
    '<p>' + L.footerAbout + '</p>',
    '<div class="footer-contact">',
    '<a href="' + SITE.whatsappUrl + '" target="_blank" rel="noopener">' + icon('whatsapp', 'wa-ic') + L.waLabel + SITE.phoneDisplay + '</a>',
    '<a href="tel:' + SITE.phoneIntl + '">' + icon('phone') + SITE.phoneDisplay + '</a>',
    '<a href="' + SITE.linkedin + '" target="_blank" rel="noopener">' + icon('linkedin') + 'LinkedIn</a>',
    '</div>',
    '</div>',
    '<div class="footer-col"><h4>' + L.colServices + '</h4><ul>' +
    svc.map((s) => '<li><a href="' + (ctx.lang === 'en' ? '/en/' : '/') + s.slug + '">' + s.navLabel + '</a></li>').join('') +
    '<li><a href="' + (ctx.lang === 'en' ? '/en#faq' : '/#faq') + '">' + L.faqLink + '</a></li></ul></div>',
    '<div class="footer-col"><h4>' + L.colProjects + '</h4><ul>' +
    '<li><a href="' + (ctx.lang === 'en' ? '/en/projects' : '/projects') + '">' + L.allProjects + '</a></li>' +
    ctx.projects.map((p) => '<li><a href="' + (ctx.lang === 'en' ? '/en/projects/' : '/projects/') + p.slug + '">' + p.titleAr + '</a></li>').join('') +
    '</ul></div>',
    '<div class="footer-col"><h4>' + L.colAhmed + '</h4><ul>' +
    '<li><a href="' + (ctx.lang === 'en' ? '/en#about' : '/#about') + '">' + L.aboutLink + '</a></li>',
    '<li><a href="' + (ctx.lang === 'en' ? '/en#process' : '/#process') + '">' + L.processLink + '</a></li>',
    '<li><a href="' + (ctx.lang === 'en' ? '/en#contact' : '/#contact') + '">' + L.contactLink + '</a></li>',
    '</ul></div>',
    '</div>',
    '<div class="footer-bottom">',
    '<p>' + L.rights + '</p>',
    '</div>',
    '</div>',
    '</footer>',
  ].join('\n');
}

// ─── شات n8n + واتساب العائم ─────
function chatWidget(ctx) {
  const L = ctx.ui;
  return [
    '<div class="chat-backdrop" id="chatBackdrop"></div>',
    '<div class="chat-widget" id="chatWidget" data-lang="' + ctx.lang + '" data-wa="' + SITE.whatsappCta + '">',
    '<button class="chat-floating-btn" id="chatFloatingBtn" aria-label="' + L.chatOpenAria + '">',
    I.chat,
    '<span class="chat-tooltip">' + L.chatTooltip + '</span>',
    '</button>',
    '<div class="chat-window" id="chatWindow" role="dialog" aria-label="' + L.chatTitle + '">',
    '<div class="chat-header">',
    '<div class="chat-header-info">',
    '<h4>' + L.chatTitle + '</h4>',
    '<span>' + L.chatSub + '</span>',
    '</div>',
    '<button class="chat-close-btn" id="chatCloseBtn" aria-label="' + L.chatCloseAria + '">' + I.close + '</button>',
    '</div>',
    '<div class="chat-messages" id="chatMessages"></div>',
    '<div class="chat-input-area">',
    '<input type="text" id="chatInput" placeholder="' + L.chatPlaceholder + '" autocomplete="off">',
    '<button class="chat-send-btn" id="chatSendBtn" aria-label="' + L.chatSendAria + '">' + I.send + '</button>',
    '</div>',
    '</div>',
    '</div>',
    '<a href="' + SITE.whatsappCta + '" target="_blank" rel="noopener" class="wa-float" aria-label="' + L.waFloatAria + '">' + I.whatsapp + '<span class="wa-tip">' + L.waTip + '</span></a>',
  ].join('\n');
}

// ─── مكونات مشتركة ─────────────────────
function sectionHead(kicker, title, intro) {
  return (
    '<div class="section-head reveal">' +
    (kicker ? '<span class="kicker">' + kicker + '</span>' : '') +
    '<h2>' + title + '</h2>' +
    (intro ? '<p class="section-intro">' + intro + '</p>' : '') +
    '</div>'
  );
}

function faqBlock(items) {
  return (
    '<div class="faq-list">' +
    items
      .map(
        (it, i) =>
          '<details class="faq-item reveal" id="faq-' + (i + 1) + '"' + (i === 0 ? ' open' : '') + '>' +
          '<summary><span>' + it.q + '</span>' + icon('chevron', 'chev') + '</summary>' +
          '<div class="faq-body"><p>' + it.a + '</p></div>' +
          '</details>'
      )
      .join('') +
    '</div>'
  );
}

function ctaBand(cta, ctx) {
  const L = ctx.ui;
  return (
    '<section class="cta-band" id="contact">' +
    '<div class="container reveal">' +
    '<span class="kicker">' + cta.kicker + '</span>' +
    '<h2>' + cta.title + '</h2>' +
    '<p>' + cta.text + '</p>' +
    '<div class="cta-actions">' +
    '<a href="' + SITE.whatsappCta + '" target="_blank" rel="noopener" class="btn btn-wa btn-lg">' + icon('whatsapp', 'wa-ic') + '<span>' + cta.ctaLabel + '</span></a>' +
    '<a href="tel:' + SITE.phoneIntl + '" class="btn btn-ghost btn-lg">' + icon('phone') + '<span>' + cta.altLabel + '</span></a>' +
    '</div>' +
    '</div>' +
    '</section>'
  );
}

function breadcrumbs(items) {
  return (
    '<nav class="breadcrumbs" aria-label="breadcrumb"><ol>' +
    items.map((it, i) => (i === items.length - 1 ? '<li aria-current="page">' + it.name + '</li>' : '<li><a href="' + it.item + '">' + it.name + '</a></li>')).join('') +
    '</ol></nav>'
  );
}

function pageShell(page, bodyHtml, schemas, ctx) {
  return [
    head(page, ctx),
    '<body>',
    header(page.path || '/', ctx),
    '<main id="main">',
    bodyHtml,
    '</main>',
    footer(ctx),
    chatWidget(ctx),
    (schemas || []).map(ld).join('\n'),
    '<script src="/assets/js/main.js" defer></script>',
    '<script src="/assets/js/chat-widget.js" defer></script>',
    '</body>',
    '</html>',
  ].join('\n');
}

module.exports = {
  esc, I, icon, head, header, footer, chatWidget, sectionHead, faqBlock, ctaBand, breadcrumbs, pageShell,
  schemaOrg, schemaPerson, schemaWebsite, schemaFaq, schemaService, schemaBreadcrumb,
};
