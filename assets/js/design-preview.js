/* =============================================================================
   Design preview switcher (TEMPORARY: for the team review only)
   -----------------------------------------------------------------------------
   Lets reviewers flip the whole site between the current look and the three
   redesigns without editing any page:

     ?design=blueprint | nocturne | popmarket | original     (remembered)

   It swaps the theme stylesheet in <head> before the page paints, picks the
   design's home mode (day/night) the first time you choose it, and adds a small
   floating picker. All real behavior stays in global.js.

   To ship one design: point each page's theme <link> at that theme file,
   (for Nocturne also set data-theme-lock="dark" on index.html), then delete
   this file and its <script> line from every page.
   Load it right after the theme <link>, without defer.
   ============================================================================= */
(function () {
  'use strict';

  var DESIGNS = {
    original:  { label: 'Current',   file: 'daylight',  mode: 'light', lock: 'light' },
    blueprint: { label: 'Blueprint', file: 'blueprint', mode: 'light', lock: 'light' },
    nocturne:  { label: 'Nocturne',  file: 'nocturne',  mode: 'dark',  lock: 'dark' },
    popmarket: { label: 'Pop Market', file: 'popmarket', mode: 'light', lock: 'light' }
  };
  var KEY = 'tradelab-design';
  var THEME_KEY = 'tradelab-theme';
  var root = document.documentElement;

  function read(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } }
  function write(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ } }

  var link = document.querySelector('link[rel="stylesheet"][href*="themes/"]');
  if (!link) return;

  var fromUrl = (new URLSearchParams(window.location.search).get('design') || '').toLowerCase();
  var current = DESIGNS[fromUrl] ? fromUrl : (DESIGNS[read(KEY)] ? read(KEY) : 'original');

  if (DESIGNS[fromUrl] && fromUrl !== read(KEY)) {
    // First time on this design: open in its home mode.
    write(KEY, fromUrl);
    write(THEME_KEY, DESIGNS[fromUrl].mode);
  }

  link.setAttribute('href', link.getAttribute('href').replace(/themes\/[a-z]+\.css/, 'themes/' + DESIGNS[current].file + '.css'));
  root.setAttribute('data-design', current);
  // Landing is locked to one mode; follow the design's home mode.
  if (root.hasAttribute('data-theme-lock')) root.setAttribute('data-theme-lock', DESIGNS[current].lock);

  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.createElement('div');
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Design preview');
    bar.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9999;display:flex;gap:2px;padding:4px;border-radius:999px;background:#111;box-shadow:0 6px 24px rgba(0,0,0,.35);font:600 13px/1 Helvetica,Arial,sans-serif;max-width:calc(100vw - 16px);overflow-x:auto;';
    Object.keys(DESIGNS).forEach(function (id) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = DESIGNS[id].label;
      b.setAttribute('aria-pressed', String(id === current));
      b.style.cssText = 'border:0;border-radius:999px;padding:9px 14px;cursor:pointer;white-space:nowrap;color:' + (id === current ? '#111' : '#eee') + ';background:' + (id === current ? '#fff' : 'transparent') + ';';
      b.addEventListener('click', function () {
        write(KEY, id);
        write(THEME_KEY, DESIGNS[id].mode);
        var url = new URL(window.location.href);
        url.searchParams.delete('design');
        window.location.href = url.toString();
      });
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
  });
}());
