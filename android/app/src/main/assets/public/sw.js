/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-5d155c7a'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "db3f7a8aff66aeb4bd1197ff5a32e4fd"
  }, {
    "url": "pwa-512x512.png",
    "revision": "0b098c6623809c2f26e4c429eea92cf5"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f32387d66667c61cbfd21ce838d80224"
  }, {
    "url": "index.html",
    "revision": "d600dbf769aefec98ed473f84a769a2d"
  }, {
    "url": "icon.svg",
    "revision": "ae84d77e6aee1121e0c1e540ba091298"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "74f6537136df0d53b83c39ab67ebe28d"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/index-noTQWXFv.css",
    "revision": null
  }, {
    "url": "assets/index-C8tkd_Na.js",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "74f6537136df0d53b83c39ab67ebe28d"
  }, {
    "url": "icon.svg",
    "revision": "ae84d77e6aee1121e0c1e540ba091298"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f32387d66667c61cbfd21ce838d80224"
  }, {
    "url": "pwa-512x512.png",
    "revision": "0b098c6623809c2f26e4c429eea92cf5"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "db3f7a8aff66aeb4bd1197ff5a32e4fd"
  }, {
    "url": "manifest.webmanifest",
    "revision": "f37c195934ba4646dfcb1f8e0cb6365c"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/\/api\/screener\/latest/i, new workbox.NetworkFirst({
    "cacheName": "idx-screener-api-cache",
    "networkTimeoutSeconds": 6,
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 5,
      maxAgeSeconds: 86400
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
