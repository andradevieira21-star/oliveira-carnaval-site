/*
 * Oliveira Carnaval Advocacia — rastreamento + consentimento (LGPD)
 * Carregar no <head> de TODAS as páginas, de forma síncrona (sem async/defer):
 *   <script src="/assets/site-tracking.js"></script>
 *
 * - Consent Mode v2: tudo negado até o visitante aceitar.
 * - GA4 (G-YT5KMSVLJC): carrega sempre; só grava cookies com consentimento.
 * - Meta Pixel (3345577602299846): eventos só são enviados com consentimento.
 * - Banner + modal de política injetados automaticamente.
 * - Cliques em qualquer link do WhatsApp viram evento (GA4: generate_lead / Meta: Contact).
 */
(function () {
  var GA4_ID = 'G-YT5KMSVLJC';
  var ADS_ID = 'AW-18585072306';
  var ADS_CONVERSION_WA = 'AW-18585072306/rcV0CN-y4MMdELLlhp5F';
  var META_PIXEL_ID = '3345577602299846';
  var CONSENT_KEY = 'lgpd_consent';

  function storedConsent() {
    try { return localStorage.getItem(CONSENT_KEY); } catch (e) { return null; }
  }
  var alreadyAccepted = storedConsent() === 'accepted';

  /* ---------- Google: Consent Mode v2 + GA4 ---------- */
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { dataLayer.push(arguments); };
  gtag('consent', 'default', {
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
    analytics_storage: 'denied',
    functionality_storage: 'granted',
    security_storage: 'granted',
    wait_for_update: 500
  });
  if (alreadyAccepted) {
    gtag('consent', 'update', {
      ad_storage: 'granted',
      ad_user_data: 'granted',
      ad_personalization: 'granted',
      analytics_storage: 'granted'
    });
  }
  var ga = document.createElement('script');
  ga.async = true;
  ga.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA4_ID;
  document.head.appendChild(ga);
  gtag('js', new Date());
  gtag('config', GA4_ID, { anonymize_ip: true });
  gtag('config', ADS_ID);

  /* ---------- Meta Pixel ---------- */
  !function (f, b, e, v, n, t, s) {
    if (f.fbq) return; n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
    };
    if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
    n.queue = []; t = b.createElement(e); t.async = !0;
    t.src = v; s = b.getElementsByTagName(e)[0];
    s.parentNode.insertBefore(t, s);
  }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
  fbq('consent', alreadyAccepted ? 'grant' : 'revoke');
  fbq('init', META_PIXEL_ID);
  fbq('track', 'PageView');

  /* ---------- Resposta do banner ---------- */
  window.lgpdResponse = function (decision) {
    try {
      localStorage.setItem(CONSENT_KEY, decision);
      localStorage.setItem('lgpd_consent_date', new Date().toISOString());
    } catch (e) {}
    if (decision === 'accepted') {
      gtag('consent', 'update', {
        ad_storage: 'granted',
        ad_user_data: 'granted',
        ad_personalization: 'granted',
        analytics_storage: 'granted'
      });
      // A visualização desta página foi enviada antes do aceite (sem cookies).
      // Reenvia agora para o GA4 registrar a visita completa.
      gtag('event', 'page_view', {
        page_location: location.href,
        page_title: document.title
      });
      fbq('consent', 'grant');
    } else {
      gtag('consent', 'update', {
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        analytics_storage: 'denied'
      });
      fbq('consent', 'revoke');
    }
    var banner = document.getElementById('lgpd-banner');
    if (banner) banner.style.display = 'none';
  };

  /* ---------- Origem do lead (primeiro toque da sessão) ---------- */
  var ORIGEM_KEY = 'oc_lead_origem';
  function detectOrigem() {
    var q = new URLSearchParams(location.search);
    var src = (q.get('utm_source') || '').toLowerCase();
    var med = (q.get('utm_medium') || '').toLowerCase();
    if (q.get('gclid') || q.get('gbraid') || q.get('wbraid') || (src === 'google' && med === 'cpc')) return 'Google';
    if (src === 'instagram') return 'Instagram';
    if (src === 'youtube') return 'YouTube';
    if (src === 'facebook' || q.get('fbclid')) return 'Facebook';
    return 'site';
  }
  var leadOrigem = null;
  try { leadOrigem = sessionStorage.getItem(ORIGEM_KEY); } catch (e) {}
  if (!leadOrigem) {
    leadOrigem = detectOrigem();
    try { sessionStorage.setItem(ORIGEM_KEY, leadOrigem); } catch (e) {}
  }
  window.ocLeadOrigem = function () { return leadOrigem; };
  window.ocWhatsAppMessage = function () {
    return 'Olá, vim pelo ' + leadOrigem + ' e quero uma análise do meu caso';
  };
  var WA_SELECTOR = 'a[href*="wa.me"], a[href*="api.whatsapp.com"], a[href*="web.whatsapp.com"]';
  function setWhatsAppText(a) {
    try {
      var u = new URL(a.href);
      u.searchParams.delete('text');
      var base = u.toString();
      a.href = base + (base.indexOf('?') === -1 ? '?' : '&') + 'text=' + encodeURIComponent(window.ocWhatsAppMessage());
    } catch (e) {}
  }

  /* ---------- Evento de clique no WhatsApp ---------- */
  window.ocTrackWhatsApp = function (location_label) {
    var label = location_label || 'link';
    gtag('event', 'generate_lead', {
      method: 'whatsapp',
      link_location: label,
      page_path: window.location.pathname
    });
    gtag('event', 'clique_whatsapp', {
      link_location: label,
      page_path: window.location.pathname,
      lead_origem: leadOrigem
    });
    gtag('event', 'conversion', {
      send_to: ADS_CONVERSION_WA,
      value: 1.0,
      currency: 'BRL',
      transport_type: 'beacon'
    });
    fbq('track', 'Contact', { content_name: label });
  };
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest(WA_SELECTOR);
    if (!a) return;
    setWhatsAppText(a);
    window.ocTrackWhatsApp(a.getAttribute('data-wa-location') || 'link');
  }, true);

  /* ---------- Banner + modal de política ---------- */
  var css = '' +
    '#lgpd-banner{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#2A2B2D;color:#EFE6D7;padding:1.25rem 2rem;font-family:"Inter Tight",-apple-system,sans-serif;font-size:.9rem;line-height:1.5;box-shadow:0 -8px 30px rgba(0,0,0,.15)}' +
    '#lgpd-banner .lgpd-content{max-width:1280px;margin:0 auto;display:flex;align-items:center;justify-content:space-between;gap:2rem;flex-wrap:wrap}' +
    '#lgpd-banner .lgpd-text{flex:1;min-width:260px}' +
    '#lgpd-banner a{color:#C8856A;text-decoration:underline}' +
    '#lgpd-banner .lgpd-actions{display:flex;gap:.75rem}' +
    '.lgpd-btn{font-family:inherit;font-size:.85rem;padding:.7rem 1.4rem;border-radius:2px;cursor:pointer;border:1px solid #EFE6D7;letter-spacing:.02em}' +
    '.lgpd-btn-secondary{background:transparent;color:#EFE6D7}' +
    '.lgpd-btn-primary{background:#B05D3C;border-color:#B05D3C;color:#fff}' +
    '#lgpd-policy{position:fixed;inset:0;z-index:10000;background:rgba(42,43,45,.6);display:none;align-items:center;justify-content:center;padding:1.5rem}' +
    '.lgpd-policy-content{background:#FAF6EF;color:#2A2B2D;max-width:640px;width:100%;max-height:85vh;overflow:auto;padding:2.5rem;border-radius:2px;position:relative;font-family:"Inter Tight",-apple-system,sans-serif;font-size:.92rem;line-height:1.6}' +
    '.lgpd-policy-content h3{font-family:"Cormorant Garamond",Georgia,serif;font-size:1.8rem;font-weight:500;margin-bottom:1rem}' +
    '.lgpd-policy-content p{margin-bottom:.9rem}' +
    '.lgpd-policy-close{position:absolute;top:1rem;right:1.25rem;background:none;border:none;font-size:1.8rem;cursor:pointer;color:#74787B}' +
    '.lgpd-policy-ok{margin-top:.5rem;background:#B05D3C;color:#fff;border:none;padding:.75rem 1.6rem;cursor:pointer;font-family:inherit}' +
    '@media (max-width:640px){#lgpd-banner{padding:1rem 1.25rem}#lgpd-banner .lgpd-actions{width:100%}.lgpd-btn{flex:1}.lgpd-policy-content{padding:2rem 1.5rem}}';

  var html = '' +
    '<div id="lgpd-banner" style="display:none;"><div class="lgpd-content"><div class="lgpd-text">' +
    '<strong>Aviso de Privacidade.</strong> Usamos cookies de análise e de publicidade (Google e Meta) para entender o uso do site e medir nossos anúncios. Você pode aceitar ou recusar. ' +
    '<a href="#" onclick="event.preventDefault();document.getElementById(\'lgpd-policy\').style.display=\'flex\';">Saiba mais.</a>' +
    '</div><div class="lgpd-actions">' +
    '<button class="lgpd-btn lgpd-btn-secondary" onclick="lgpdResponse(\'denied\')">Recusar</button>' +
    '<button class="lgpd-btn lgpd-btn-primary" onclick="lgpdResponse(\'accepted\')">Aceitar</button>' +
    '</div></div></div>' +
    '<div id="lgpd-policy"><div class="lgpd-policy-content">' +
    '<button class="lgpd-policy-close" onclick="document.getElementById(\'lgpd-policy\').style.display=\'none\';" aria-label="Fechar">&times;</button>' +
    '<h3>Política de Privacidade e Cookies</h3>' +
    '<p><strong>Quem somos.</strong> Oliveira Carnaval Advocacia (Sociedade Individual de Advocacia), Londrina/PR. Responsável: Dra. Kézia Carnaval, OAB/PR 122.168. Contato: kezia@oliveiracarnavaladvocacia.com.br.</p>' +
    '<p><strong>Cookies de análise (Google Analytics 4).</strong> Com o seu consentimento, coletamos dados de navegação, como páginas visitadas, tempo no site, origem do acesso e tipo de dispositivo, para melhorar o conteúdo.</p>' +
    '<p><strong>Cookies de publicidade (Google Ads e Meta Pixel, do Facebook e Instagram).</strong> Com o seu consentimento, registramos visitas e cliques no botão do WhatsApp para medir o resultado dos nossos anúncios e exibir conteúdo informativo a quem já visitou o site. Esses serviços podem tratar dados de navegação conforme as políticas do Google e da Meta.</p>' +
    '<p><strong>Atendimento pelo WhatsApp.</strong> As informações e documentos que você enviar pelo WhatsApp, inclusive dados de saúde, são usados somente para analisar o seu caso e prestar o serviço jurídico. Eles ficam protegidos pelo sigilo profissional e não são compartilhados com plataformas de anúncio.</p>' +
    '<p><strong>Base legal.</strong> Cookies de análise e de publicidade: consentimento (LGPD, art. 7º, I). Dados enviados para análise do caso: execução de contrato ou procedimentos preliminares e exercício regular de direitos (LGPD, arts. 7º e 11).</p>' +
    '<p><strong>Seus direitos.</strong> Você pode recusar os cookies, revogar o consentimento a qualquer momento limpando os dados do navegador, e pedir acesso, correção ou exclusão dos seus dados pelo e-mail acima.</p>' +
    '<button class="lgpd-policy-ok" onclick="document.getElementById(\'lgpd-policy\').style.display=\'none\';">Entendi</button>' +
    '</div></div>';

  function mountBanner() {
    var style = document.createElement('style');
    style.textContent = css;
    document.head.appendChild(style);
    var wrap = document.createElement('div');
    wrap.innerHTML = html;
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    if (!storedConsent()) {
      setTimeout(function () {
        var b = document.getElementById('lgpd-banner');
        if (b) b.style.display = 'block';
      }, 1500);
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountBanner);
  } else {
    mountBanner();
  }
})();
