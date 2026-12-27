// tpl.cjs — قوالب مشتركة لكل الصفحات (هيدر، فوتر، شات n8n، SEO، Schema)
// الأيقونات مستوردة من tpl-icons.cjs

const { SITE, NAV } = require('./data-site.cjs');
const { PROJECTS } = require('./data-projects.cjs');
const { esc, I, icon } = require('./tpl-icons.cjs');

// ─── الـ Schema (مطابقة للمحتوى المرئي بالحرف) ───────
function ld(obj) {
  return '<script type="application/ld+json">' + JSON.stringify(obj).replace(/</g, '\\u003c') + '</' + 'script>';
}

function schemaOrg() {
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
    description: 'وكالة متخصصة في بناء منظومات ذكاء اصطناعي متكاملة للشركات والعيادات والمطاعم في مصر والوطن العربي: AI Agents وأتمتة n8n وأنظمة إدارة وقواعد بيانات. أكثر من 30 نظام منفذ فعليا لعملاء حقيقيين.',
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
    image: SITE.heroPhoto,
    telephone: SITE.phoneIntl,
    worksFor: { '@id': SITE.url + '/#business' },
    sameAs: [SITE.linkedin],
    knowsAbout: ['AI Automation', 'n8n', 'AI Agents', 'WhatsApp Automation', 'Business Systems'],
    knowsLanguage: ['ar', 'en'],
  };
}

function schemaWebsite() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': SITE.url + '/#website',
    url: SITE.url + '/',
    name: 'A⁴ — Ahmed AI Automation Agency',
    inLanguage: 'ar',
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

function schemaService(service) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: service.h1,
    serviceType: service.navLabel,
    provider: { '@id': SITE.url + '/#business' },
    areaServed: { '@type': 'Country', name: 'Egypt' },
    url: SITE.url + '/' + service.slug,
    description: service.desc,
  };
}

function schemaBreadcrumb(items) {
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
function head(page) {
  const path = page.path || '/' + (page.slug || '');
  const canonical = SITE.url + (path === '/' ? '/' : path);
  const cssFiles = page.css || ['base', 'layout', 'components', 'page', 'animations'];
  return [
    '<!DOCTYPE html>',
    '<html lang="ar" dir="rtl">',
    '<head>',
    '<meta charset="UTF-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0">',
    '<title>' + esc(page.title) + '</title>',
    '<meta name="description" content="' + esc(page.desc) + '">',
    page.keywords ? '<meta name="keywords" content="' + esc(page.keywords) + '">' : '',
    '<meta name="author" content="' + SITE.personEn + '">',
    '<meta name="robots" content="index, follow, max-image-preview:large">',
    '<link rel="canonical" href="' + canonical + '">',
    '<link rel="alternate" hreflang="ar" href="' + canonical + '">',
    '<link rel="alternate" hreflang="x-default" href="' + canonical + '">',
    '<meta property="og:type" content="website">',
    '<meta property="og:url" content="' + canonical + '">',
    '<meta property="og:title" content="' + esc(page.ogTitle || page.title) + '">',
    '<meta property="og:description" content="' + esc(page.desc) + '">',
    '<meta property="og:image" content="' + SITE.ogImage + '">',
    '<meta property="og:image:width" content="320">',
    '<meta property="og:image:height" content="320">',
    '<meta property="og:locale" content="ar_AR">',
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
function header(activePath) {
  const navItems = NAV.map((item) => {
    const isActive = item.href === activePath || (item.href !== '/' && activePath.startsWith(item.href));
    if (item.dropdown) {
      const drop = item.dropdown
        .map((d) => '<li><a href="' + d.href + '">' + d.label + '</a></li>')
        .join('');
      return (
        '<li class="nav-has-drop">' +
        '<button type="button" class="nav-link nav-drop-btn" aria-expanded="false">' + item.label + icon('chevron', 'chev') + '</button>' +
        '<ul class="nav-dropdown">' + drop + '</ul>' +
        '</li>'
      );
    }
    return '<li><a class="nav-link' + (isActive ? ' active' : '') + '" href="' + item.href + '">' + item.label + '</a></li>';
  }).join('');

  const mobileItems = NAV.map((item) => {
    let inner = '<a href="' + item.href + '">' + item.label + '</a>';
    if (item.dropdown) {
      inner += '<ul class="mobile-sub">' + item.dropdown.map((d) => '<li><a href="' + d.href + '">' + d.label + '</a></li>').join('') + '</ul>';
    }
    return '<li>' + inner + '</li>';
  }).join('');

  return [
    '<a class="skip-link" href="#main">تخطى للمحتوى</a>',
    '<header class="site-header" id="siteHeader">',
    '<div class="header-inner container">',
    '<a href="/" class="brand" aria-label="A4 Agency — الرئيسية">',
    '<span class="brand-mark">A<sup>4</sup></span>',
    '<span class="brand-text"><strong>A⁴</strong><small>منظومات ذكاء اصطناعي — ' + SITE.person + '</small></span>',
    '</a>',
    '<nav class="main-nav" aria-label="القائمة الرئيسية"><ul class="nav-list">' + navItems + '</ul></nav>',
    '<div class="header-actions">',
    '<a href="' + SITE.whatsappUrl + '" target="_blank" rel="noopener" class="btn btn-wa btn-sm">' + icon('whatsapp', 'wa-ic') + '<span>كلمنا واتساب</span></a>',
    '<button class="nav-toggle" id="navToggle" aria-label="فتح القائمة" aria-expanded="false" aria-controls="mobileNav"><span></span><span></span><span></span></button>',
    '</div>',
    '</div>',
    '<nav class="mobile-nav" id="mobileNav" aria-label="القائمة للموبايل"><ul>' + mobileItems + '</ul>' +
    '<a href="' + SITE.whatsappUrl + '" target="_blank" rel="noopener" class="btn btn-wa mobile-wa">' + icon('whatsapp', 'wa-ic') + '<span>كلمنا واتساب</span></a></nav>',
    '</header>',
  ].join('\n');
}

// ─── الفوتر ──────────────────────────
function footer() {
  const svc = require('./data-services.cjs').SERVICES;
  return [
    '<footer class="site-footer">',
    '<div class="container">',
    '<div class="footer-grid">',
    '<div class="footer-brand">',
    '<div class="brand" aria-hidden="true"><span class="brand-mark">A<sup>4</sup></span><span class="brand-text"><strong>A⁴</strong><small>منظومات ذكاء اصطناعي</small></span></div>',
    '<p>' + SITE.person + ' — ' + SITE.role + '. أكتر من 30 نظام منفذ في مصر والوطن العربي.</p>',
    '<div class="footer-contact">',
    '<a href="' + SITE.whatsappUrl + '" target="_blank" rel="noopener">' + icon('whatsapp', 'wa-ic') + 'واتساب: ' + SITE.phoneDisplay + '</a>',
    '<a href="tel:' + SITE.phoneIntl + '">' + icon('phone') + SITE.phoneDisplay + '</a>',
    '<a href="' + SITE.linkedin + '" target="_blank" rel="noopener">' + icon('linkedin') + 'LinkedIn</a>',
    '</div>',
    '</div>',
    '<div class="footer-col"><h4>الخدمات</h4><ul>' +
    svc.map((s) => '<li><a href="/' + s.slug + '">' + s.navLabel + '</a></li>').join('') +
    '<li><a href="/#faq">أسئلة شائعة</a></li></ul></div>',
    '<div class="footer-col"><h4>المشاريع</h4><ul>' +
    '<li><a href="/projects">كل المشاريع</a></li>' +
    PROJECTS.map((p) => '<li><a href="/projects/' + p.slug + '">' + p.titleAr + '</a></li>').join('') +
    '</ul></div>',
    '<div class="footer-col"><h4>أحمد</h4><ul>' +
    '<li><a href="/#about">من أنا</a></li>',
    '<li><a href="/#process">منهجية الشغل</a></li>',
    '<li><a href="/#contact">تواصل معايا</a></li>',
    '</ul></div>',
    '</div>',
    '<div class="footer-bottom">',
    '<p>© 2026 ' + SITE.brandFull + ' — ' + SITE.lastmodLabel + '</p>',
    '</div>',
    '</div>',
    '</footer>',
  ].join('\n');
}

// ─── شات n8n (نفس بنية الموقع الأصلي بالحرف) ─────
function chatWidget() {
  return [
    '<div class="chat-backdrop" id="chatBackdrop"></div>',
    '<div class="chat-widget" id="chatWidget">',
    '<button class="chat-floating-btn" id="chatFloatingBtn" aria-label="افتح المساعد الذكي">',
    I.chat,
    '<span class="chat-tooltip">جرب المساعد الذكي بنفسك</span>',
    '</button>',
    '<div class="chat-window" id="chatWindow" role="dialog" aria-label="المساعد الذكي">',
    '<div class="chat-header">',
    '<div class="chat-header-info">',
    '<h4>المساعد الذكي</h4>',
    '<span>بيشتغل بذكاء اصطناعي حقيقي</span>',
    '</div>',
    '<button class="chat-close-btn" id="chatCloseBtn" aria-label="إغلاق الشات">' + I.close + '</button>',
    '</div>',
    '<div class="chat-messages" id="chatMessages"></div>',
    '<div class="chat-input-area">',
    '<input type="text" id="chatInput" placeholder="اكتب سؤالك هنا..." autocomplete="off">',
    '<button class="chat-send-btn" id="chatSendBtn" aria-label="إرسال">' + I.send + '</button>',
    '</div>',
    '</div>',
    '</div>',
    '<a href="' + SITE.whatsappCta + '" target="_blank" rel="noopener" class="wa-float" aria-label="تواصل على واتساب">' + I.whatsapp + '<span class="wa-tip">ابعتلي رسالة</span></a>',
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

function ctaBand(cta) {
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
    '<nav class="breadcrumbs" aria-label="مسار الصفحة"><ol>' +
    items.map((it, i) => (i === items.length - 1 ? '<li aria-current="page">' + it.name + '</li>' : '<li><a href="' + it.item + '">' + it.name + '</a></li>')).join('') +
    '</ol></nav>'
  );
}

function pageShell(page, bodyHtml, schemas) {
  return [
    head(page),
    '<body>',
    header(page.path || '/'),
    '<main id="main">',
    bodyHtml,
    '</main>',
    footer(),
    chatWidget(),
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
