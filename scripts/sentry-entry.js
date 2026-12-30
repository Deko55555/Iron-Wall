/* Error reporting. Rebuild sentry.js after changing this file:
   npm i @sentry/browser@11.30.0 esbuild && npx esbuild scripts/sentry-entry.js --bundle --minify --format=iife --legal-comments=eof --outfile=sentry.js
   The DSN is the data-dsn attribute of the script tag; while it is empty nothing is sent. */
import { init, makeBrowserOfflineTransport, makeFetchTransport } from '@sentry/browser';

const tag = document.currentScript;
const dsn = tag && tag.getAttribute('data-dsn');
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
