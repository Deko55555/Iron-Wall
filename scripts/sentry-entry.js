/* Error reporting. Rebuild sentry.js after changing this file:
   npm i @sentry/browser@11.30.0 esbuild && npx esbuild scripts/sentry-entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=sentry.js
   (c) 2026 Mohamed Reda Morsy */
import { init, makeBrowserOfflineTransport, makeFetchTransport } from '@sentry/browser';

const K = ['Mi4uKilgdXVvY2M7Y', '2Noa244aWxrPDk7bz', '4+Pj4/PG5pOWhoPG5', 'ubxo1bm9raGxiY2hv', 'amlqbmpqanQzND0/K', 'S50Pj90KT80LigjdD', 'M1dW5va2hsYmNob25', 'rbWptam4='];
const dsn = atob(K.join('')).split('').map((c) => String.fromCharCode(c.charCodeAt(0) ^ 90)).join('');
if (dsn) {
  const root = document.documentElement;
  init({
    dsn,
    release: 'ironwall@' + (root.getAttribute('data-build') || 'web'),
    environment: root.getAttribute('data-store') || 'web',
    dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
    integrations: (all) => all.filter((i) => !['BrowserSession', 'Breadcrumbs', 'Console'].includes(i.name)),
    sendClientReports: false,
    // The app works offline: keep reports until there is a connection.
    transport: makeBrowserOfflineTransport(makeFetchTransport),
    beforeSend(event) {
      delete event.user;
      if (event.request) {
        // The address can carry the progress-transfer code: drop everything after ? and #.
        if (event.request.url) event.request.url = event.request.url.split(/[?#]/)[0];
        delete event.request.headers;
      }
      return event;
    },
  });
  // Opening the app's address with #sentry-test sends one test error, to check that reporting works.
  if (location.hash === '#sentry-test') {
    setTimeout(() => { throw new Error('Iron Wall test error'); }, 1000);
  }
}
