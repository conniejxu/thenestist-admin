/* The Nestist: Gift Registry storefront app. Served through the store's app proxy. No em dashes in copy. */
(function () {
  var root = document.getElementById('nestist');
  if (!root) return;
  var view = root.getAttribute('data-view');
  var data = {};
  try { data = JSON.parse(decodeURIComponent(escape(atob(root.getAttribute('data-payload') || '')))); } catch (e) {}
  var cfg = data.cfg || {};
  var BASE = cfg.base || '/apps/registry';
  var LABEL = cfg.label || 'Gift Registry';

  // ---------- tiny helpers ----------
  function h(tag, attrs) {
    var el = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      var v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (var i = 2; i < arguments.length; i++) add(el, arguments[i]);
    return el;
  }
  function add(el, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(el, x); }); return; }
    el.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  function money(cents) {
    var out;
    try { out = new Intl.NumberFormat(undefined, { style: 'currency', currency: cfg.currency || 'USD' }).format((cents || 0) / 100); }
    catch (e) { out = ((cents || 0) / 100).toFixed(2); }
    return out.replace(/[.,]00(?=\D*$)/, '');
  }
  function nb(s) { // no single-word last line
    var i = s.lastIndexOf(' ');
    return i > 0 ? s.slice(0, i) + '\u00a0' + s.slice(i + 1) : s;
  }
  function api(action, body) {
    return fetch(BASE + '/api/' + action, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {})
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
        return j;
      });
    });
  }
  var productCache = {};
  function product(handle) {
    if (!productCache[handle]) {
      productCache[handle] = fetch('/products/' + encodeURIComponent(handle) + '.js')
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    }
    return productCache[handle];
  }
  function img(src, w) {
    if (!src) return '';
    if (src.indexOf('//') === 0) src = 'https:' + src;
    return src + (src.indexOf('?') > -1 ? '&' : '?') + 'width=' + (w || 400);
  }
  function toast(msg, link) {
    var t = h('div', { class: 'nestist-toast', role: 'status' }, msg, link ? [' ', h('a', { href: link.href }, link.text)] : null);
    document.body.appendChild(t);
    setTimeout(function () { t.classList.add('is-in'); }, 10);
    setTimeout(function () { t.classList.remove('is-in'); setTimeout(function () { t.remove(); }, 400); }, 4500);
  }
  function fmtDate(d) {
    if (!d) return '';
    var p = d.split('-');
    return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  }
  function shareLink(slug) { return location.origin + BASE + '/n/' + slug; }
  function eyebrow() { return h('p', { class: 'nestist-eyebrow' }, LABEL); }
  function render(nodes) { root.innerHTML = ''; add(root, nodes); window.scrollTo(0, 0); }
  function loginUrl(next) { return '/customer_authentication/login?return_to=' + encodeURIComponent(next || location.pathname + location.search); }
  function groupBySection(items) {
    var names = [], groups = {};
    items.forEach(function (it) {
      if (!groups[it.section]) { groups[it.section] = []; names.push(it.section); }
      groups[it.section].push(it);
    });
    return names.map(function (k) { return { name: k, items: groups[k] }; });
  }
  var starters = cfg.starters || [];
  function rewardsLine() {
    var parts = [];
    if (cfg.thank_you) parts.push('When gifts reach ' + money(cfg.thank_you.cents) + ', you get ' + cfg.thank_you.label + ' as a thank-you.');
    if (cfg.completion) parts.push('After your date, take ' + cfg.completion.pct + '% off anything still on your list.');
    return parts.join(' ');
  }

  // ---------- views ----------
  var views = {};

  views.home = function () {
    var cards = starters.map(function (s) {
      return h('li', { class: 'nestist-card' },
        h('h3', null, s.title), s.blurb ? h('p', null, nb(s.blurb)) : null,
        h('p', { class: 'nestist-muted' }, s.count + ' items to start, change anything you like'),
        h('a', { class: 'nestist-btn nestist-btn--ghost', href: BASE + '/start?starter=' + encodeURIComponent(s.key) }, 'Start with this'));
    });
    var perks = rewardsLine();
    render([
      h('section', { class: 'nestist-hero' }, eyebrow(),
        h('h1', null, 'A registry for the moments worth celebrating'),
        cfg.intro ? h('p', { class: 'nestist-lede' }, nb(cfg.intro)) : null,
        h('p', { class: 'nestist-actions' },
          h('a', { class: 'nestist-btn', href: BASE + '/start' }, 'Start your registry'),
          data.signed_in ? h('a', { class: 'nestist-btn nestist-btn--ghost', href: BASE + '/my' }, 'My registries') : null)),
      h('section', null, h('h2', null, 'How it works'),
        h('ol', { class: 'nestist-steps' },
          h('li', null, h('strong', null, 'Build your registry. '), nb(starters.length ? 'Start from a ready-made list, then add or remove anything in the shop.' : 'Add anything in the shop, in the sizes and colors you want.')),
          h('li', null, h('strong', null, 'Share it. '), nb('Send your link to family and friends. They see what is still needed, so nothing doubles up.')),
          perks ? h('li', null, h('strong', null, 'Enjoy the extras. '), nb(perks)) : h('li', null, h('strong', null, 'Watch the gifts come in. '), nb('See who gave what, with their notes, so thank-yous are easy.')))),
      cards.length ? h('section', null, h('h2', null, 'Start from a ready-made registry'), h('ul', { class: 'nestist-grid' }, cards)) : null,
      cfg.club ? h('section', { class: 'nestist-club-door' },
        h('h2', null, cfg.club.label),
        h('p', null, nb('Save a name and a date, and get ' + cfg.club.offer + ' when the day comes around.')),
        h('a', { class: 'nestist-btn nestist-btn--ghost', href: BASE + '/birthdays' }, 'Join the club')) : null,
      h('section', { class: 'nestist-note' },
        h('p', { class: 'nestist-muted' }, nb('Free to create and free to share. Gift givers pay only for what they buy.')))
    ]);
  };

  views.login = function () {
    render([h('section', { class: 'nestist-hero' }, eyebrow(),
      h('h1', null, 'Sign in to see your registry'),
      h('p', { class: 'nestist-lede' }, nb('Your registry lives in your ' + (cfg.shop_name ? cfg.shop_name + ' ' : '') + 'account, so only you can change it.')),
      h('a', { class: 'nestist-btn', href: loginUrl(data.next) }, 'Sign in or create an account'))]);
  };

  views.missing = function () {
    if (data.club) {
      return render([h('section', { class: 'nestist-hero' }, eyebrow(),
        h('h1', null, 'The club is not open right now'),
        h('p', { class: 'nestist-lede' }, nb('Please check back soon.')),
        h('a', { class: 'nestist-btn', href: '/' }, 'Back to the shop'))]);
    }
    render([h('section', { class: 'nestist-hero' }, eyebrow(),
      h('h1', null, 'We could not find that registry'),
      h('p', { class: 'nestist-lede' }, nb('The link may be mistyped, or the registry may be closed. Ask the owner to send it again.')),
      h('a', { class: 'nestist-btn', href: BASE }, 'About the registry'))]);
  };

  views.start = function () {
    if (!data.signed_in) {
      return render([h('section', { class: 'nestist-hero' }, eyebrow(),
        h('h1', null, 'Start your registry'),
        h('p', { class: 'nestist-lede' }, nb('Sign in or create a free account first, so your registry is saved to you and only you can change it.')),
        h('a', { class: 'nestist-btn', href: loginUrl() }, 'Sign in or create an account'))]);
    }
    var query = new URLSearchParams(location.search);
    var chosen = query.get('starter') || '';
    var forName = (query.get('for') || '').slice(0, 40);
    var forDate = /^\d{4}-\d{2}-\d{2}$/.test(query.get('date') || '') ? query.get('date') : '';
    var err = h('p', { class: 'nestist-error', role: 'alert' });
    var opts = starters.map(function (s) {
      return h('label', { class: 'nestist-choice' },
        h('input', { type: 'radio', name: 'starter', value: s.key, checked: s.key === chosen }),
        h('span', null, h('strong', null, s.title), h('small', null, s.blurb)));
    }).concat([h('label', { class: 'nestist-choice' },
      h('input', { type: 'radio', name: 'starter', value: '', checked: !starters.some(function (s) { return s.key === chosen; }) }),
      h('span', null, h('strong', null, 'Start empty'), h('small', null, 'Pick every item yourself.')))]);
    var occasions = cfg.occasions || [];
    var form = h('form', { class: 'nestist-form', onsubmit: function (e) {
      e.preventDefault();
      var f = new FormData(form), btn = form.querySelector('button');
      btn.disabled = true; err.textContent = '';
      api('create', {
        name: f.get('name'), occasion: f.get('occasion'), starter: f.get('starter'),
        event_date: f.get('event_date'), message: f.get('message'), ship_note: f.get('ship_note'),
        club_save: f.get('club_save') === '1'
      }).then(function (j) { location.href = BASE + '/edit/' + j.slug + '?new=1'; })
        .catch(function (e2) { err.textContent = e2.message; btn.disabled = false; });
    } },
      h('label', null, 'Who is this registry for?', h('input', { name: 'name', required: true, maxlength: 40, placeholder: 'Maya and Sam', value: forName || null }),
        h('small', null, 'Shown as the title, like \u201cMaya and Sam\u2019s registry\u201d.')),
      occasions.length ? h('label', null, 'Occasion', h('select', { name: 'occasion' },
        h('option', { value: '' }, 'Choose one (optional)'),
        occasions.map(function (o) { return h('option', { value: o }, o); }))) : null,
      starters.length ? h('fieldset', null, h('legend', null, 'Start from'), opts) : null,
      h('label', null, 'Date of your celebration', h('input', { name: 'event_date', type: 'date', value: forDate || null }),
        cfg.completion ? h('small', null, 'After this date you get ' + cfg.completion.pct + '% off anything still on your list.') : null),
      cfg.club && !forDate ? h('label', { class: 'nestist-choice' },
        h('input', { type: 'checkbox', name: 'club_save', value: '1' }),
        h('span', null, h('strong', null, 'Save this date to the ' + cfg.club.label + ' too'),
          h('small', null, nb('Each year when the date comes around, you get ' + cfg.club.offer + '.')))) : null,
      h('label', null, 'A note for your family and friends', h('textarea', { name: 'message', maxlength: 400, rows: 3, placeholder: 'We are so glad you are celebrating with us.' })),
      h('label', null, 'How should gifts reach you?', h('textarea', { name: 'ship_note', maxlength: 300, rows: 2, placeholder: 'For example: bring gifts to the party, or message us for our address.' }),
        h('small', null, 'We never show your address on your registry.')),
      err,
      h('button', { class: 'nestist-btn', type: 'submit' }, 'Create my registry'));
    render([h('section', { class: 'nestist-hero' }, eyebrow(), h('h1', null, 'Start your registry')), form]);
  };

  views.my = function () {
    var list = (data.nests || []).map(function (n) {
      return h('li', { class: 'nestist-card' },
        h('h3', null, n.name + '\u2019s registry'),
        h('p', { class: 'nestist-muted' }, (n.event_date ? fmtDate(n.event_date) + ' \u00b7 ' : '') + n.gift_count + ' gifts \u00b7 ' + money(n.gifted_cents) + (n.status === 'closed' ? ' \u00b7 closed' : '')),
        h('a', { class: 'nestist-btn nestist-btn--ghost', href: BASE + '/edit/' + n.slug }, 'Open'));
    });
    render([h('section', { class: 'nestist-hero' }, eyebrow(), h('h1', null, 'My registries'),
      h('p', { class: 'nestist-actions' }, h('a', { class: 'nestist-btn', href: BASE + '/start' }, 'Start a new registry'))),
      list.length ? h('ul', { class: 'nestist-grid' }, list) : h('p', { class: 'nestist-muted' }, 'No registries yet.')]);
  };

  // Item card shared by owner and giver views.
  function itemCard(it, p, mode, onChange) {
    var left = Math.max(0, it.qty_wanted - it.qty_bought);
    var done = left === 0;
    var variants = (p && p.variants) || [];
    var fixed = it.variant_id ? variants.filter(function (v) { return v.id === it.variant_id; })[0] : null;
    var shown = fixed || variants.filter(function (v) { return v.available; })[0] || variants[0];
    var price = shown ? shown.price : (p ? p.price : 0);
    var image = (fixed && fixed.featured_image && fixed.featured_image.src) || (p && p.featured_image);
    var card = h('li', { class: 'nestist-item' + (done ? ' is-done' : '') });
    if (!p) {
      add(card, [h('div', { class: 'nestist-item__body' }, h('p', null, 'This item is no longer available.'),
        mode === 'owner' ? h('button', { class: 'nestist-link', type: 'button', onclick: function () { onChange({ remove: true }); } }, 'Remove') : null)]);
      return card;
    }
    var title = p.title + (fixed && variants.length > 1 ? ' \u00b7 ' + fixed.title : '');
    var info = h('div', { class: 'nestist-item__body' },
      h('a', { class: 'nestist-item__title', href: '/products/' + p.handle, target: '_blank', rel: 'noopener' }, title),
      h('p', { class: 'nestist-item__meta' }, p.vendor ? p.vendor + ' \u00b7 ' : '', money(price)),
      h('p', { class: 'nestist-item__need' }, done ? 'Gifted, thank you' : (it.qty_wanted > 1 ? 'Needs ' + left + ' of ' + it.qty_wanted : 'Still needed')),
      it.note ? h('p', { class: 'nestist-item__note' }, it.note) : null);
    add(card, [h('a', { class: 'nestist-item__img', href: '/products/' + p.handle, target: '_blank', rel: 'noopener' },
      image ? h('img', { src: img(image, 360), alt: p.title, loading: 'lazy', width: 180, height: 180 }) : null), info]);

    if (mode === 'owner') {
      var controls = h('div', { class: 'nestist-item__controls' });
      if (variants.length > 1) {
        var sel = h('select', { 'aria-label': 'Size or color', onchange: function () { onChange({ variant_id: sel.value || null }); } },
          h('option', { value: '' }, 'Giver picks'),
          variants.map(function (v) { return h('option', { value: v.id, selected: v.id === it.variant_id }, v.title + (v.available ? '' : ' (sold out)')); }));
        add(controls, sel);
      }
      add(controls, [
        h('span', { class: 'nestist-qty' },
          h('button', { type: 'button', 'aria-label': 'Fewer', disabled: it.qty_wanted <= Math.max(1, it.qty_bought), onclick: function () { onChange({ qty_wanted: it.qty_wanted - 1 }); } }, '\u2212'),
          h('span', null, it.qty_wanted),
          h('button', { type: 'button', 'aria-label': 'More', onclick: function () { onChange({ qty_wanted: it.qty_wanted + 1 }); } }, '+')),
        h('button', { class: 'nestist-link', type: 'button', onclick: function () { onChange({ remove: true }); } }, it.qty_bought ? 'Stop asking' : 'Remove')]);
      add(info, controls);
    } else if (!done) {
      var pick = null;
      if (!fixed && variants.length > 1) {
        pick = h('select', { 'aria-label': 'Choose size or color' },
          variants.map(function (v) { return h('option', { value: v.id, disabled: !v.available }, v.title + (v.available ? '' : ' (sold out)')); }));
        var firstOk = variants.filter(function (v) { return v.available; })[0];
        if (firstOk) pick.value = firstOk.id;
      }
      var variantId = function () { return fixed ? fixed.id : (pick ? Number(pick.value) : (variants[0] && variants[0].id)); };
      var soldOut = fixed ? !fixed.available : !p.available;
      var btn = h('button', { class: 'nestist-btn nestist-btn--small', type: 'button', disabled: soldOut, onclick: function () {
        btn.disabled = true;
        onChange({ add: variantId() }).finally(function () { btn.disabled = false; });
      } }, soldOut ? 'Sold out' : 'Add to cart');
      add(info, h('div', { class: 'nestist-item__controls' }, pick, btn));
    }
    return card;
  }

  function itemsList(items, mode, onChange) {
    var wrap = h('div', { class: 'nestist-items' });
    var sorted = items.slice().sort(function (a, b) {
      var da = a.qty_bought >= a.qty_wanted, db = b.qty_bought >= b.qty_wanted;
      return mode === 'giver' ? (da - db) : 0;
    });
    groupBySection(sorted).forEach(function (g) {
      var ul = h('ul', { class: 'nestist-list' });
      add(wrap, [h('h3', { class: 'nestist-section' }, g.name), ul]);
      g.items.forEach(function (it) {
        var slot = h('li', { class: 'nestist-item is-loading' });
        ul.appendChild(slot);
        product(it.handle).then(function (p) {
          slot.replaceWith(itemCard(it, p, mode, function (change) { return onChange(it, change, p); }));
        });
      });
    });
    return wrap;
  }

  function shareBox(slug, regName) {
    var link = shareLink(slug);
    var input = h('input', { value: link, readonly: true, 'aria-label': 'Registry link', onclick: function () { input.select(); } });
    return h('div', { class: 'nestist-share' },
      input,
      h('button', { class: 'nestist-btn nestist-btn--small', type: 'button', onclick: function () {
        if (navigator.share) navigator.share({ title: regName + '\u2019s registry', text: 'Take a look at ' + regName + '\u2019s registry.', url: link }).catch(function () {});
        else if (navigator.clipboard) navigator.clipboard.writeText(link).then(function () { toast('Link copied'); });
        else { input.select(); document.execCommand('copy'); toast('Link copied'); }
      } }, navigator.share ? 'Share' : 'Copy link'));
  }

  views.edit = function () {
    var n = data.nest;
    var reload = function () { location.reload(); };
    var change = function (it, c) {
      var body = { slug: n.slug, item_id: it.id };
      for (var k in c) body[k] = c[k];
      return api('item', body).then(reload).catch(function (e) { toast(e.message); });
    };
    var ty = cfg.thank_you;
    var pct = ty ? Math.min(100, Math.round((n.gifted_cents / ty.cents) * 100)) : 0;
    var rewards = h('div', { class: 'nestist-progress' },
      h('p', null, h('strong', null, money(n.gifted_cents)), ' gifted so far from ', String(n.gift_count), n.gift_count === 1 ? ' gift' : ' gifts'),
      ty ? h('div', { class: 'nestist-bar', role: 'progressbar', 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('span', { style: 'width:' + pct + '%' })) : null,
      n.thank_you_code
        ? h('p', { class: 'nestist-reward' }, nb('Your thank-you gift is ready: add ' + (ty ? ty.label : 'your gift') + ' to your cart and use code '), h('strong', null, n.thank_you_code), '.')
        : (ty ? h('p', { class: 'nestist-muted' }, nb(n.gifted_cents >= ty.cents ? 'You have earned ' + ty.label + '. Refresh this page in a moment for your code.' : money(ty.cents - n.gifted_cents) + ' more in gifts and you get ' + ty.label + '.')) : null),
      n.completion_code
        ? h('p', { class: 'nestist-reward' }, 'Take ' + (cfg.completion ? cfg.completion.pct + '% ' : 'your discount ') + 'off anything left on your list with code ', h('strong', null, n.completion_code), cfg.completion ? ' for ' + cfg.completion.days + ' days.' : '.')
        : (n.event_date && cfg.completion ? h('p', { class: 'nestist-muted' }, nb('After ' + fmtDate(n.event_date) + ', you get ' + cfg.completion.pct + '% off anything still on your list.')) : null));

    // Search the shop to add items.
    var results = h('ul', { class: 'nestist-results' });
    var timer;
    var search = h('input', { type: 'search', placeholder: 'Search the shop', 'aria-label': 'Search products', oninput: function () {
      clearTimeout(timer);
      var q = search.value.trim();
      if (q.length < 2) { results.innerHTML = ''; return; }
      timer = setTimeout(function () {
        fetch('/search/suggest.json?q=' + encodeURIComponent(q) + '&resources[type]=product&resources[limit]=8')
          .then(function (r) { return r.json(); })
          .then(function (j) {
            results.innerHTML = '';
            (j.resources.results.products || []).forEach(function (p) {
              add(results, h('li', null,
                p.image ? h('img', { src: img(p.image, 120), alt: '', width: 48, height: 48 }) : null,
                h('span', null, p.title, h('small', null, money(Math.round(parseFloat(p.price) * 100)))),
                h('button', { class: 'nestist-btn nestist-btn--small', type: 'button', onclick: function (e) {
                  e.target.disabled = true;
                  api('add', { slug: n.slug, handle: p.handle }).then(function () { toast('Added to ' + n.name + '\u2019s registry'); setTimeout(reload, 600); })
                    .catch(function (er) { toast(er.message); e.target.disabled = false; });
                } }, 'Add')));
            });
          });
      }, 250);
    } });
    var starterSel = h('select', { 'aria-label': 'Add a ready-made list', hidden: !starters.length },
      h('option', { value: '' }, 'Add a ready-made list\u2026'),
      starters.map(function (s) { return h('option', { value: s.key }, s.title); }));
    starterSel.addEventListener('change', function () {
      if (!starterSel.value) return;
      api('starter', { slug: n.slug, starter: starterSel.value }).then(function (j) { toast(j.added + ' items added'); setTimeout(reload, 600); })
        .catch(function (e) { toast(e.message); });
    });

    // Settings
    var settings = h('form', { class: 'nestist-form', onsubmit: function (e) {
      e.preventDefault();
      var f = new FormData(settings);
      api('update', { slug: n.slug, name: f.get('name'), event_date: f.get('event_date'), message: f.get('message'), ship_note: f.get('ship_note') })
        .then(function () { toast('Saved'); setTimeout(reload, 600); }).catch(function (er) { toast(er.message); });
    } },
      h('label', null, 'Who it is for', h('input', { name: 'name', value: n.name, maxlength: 40, required: true })),
      h('label', null, 'Date', h('input', { name: 'event_date', type: 'date', value: n.event_date || '' })),
      h('label', null, 'Note for family and friends', h('textarea', { name: 'message', rows: 3, maxlength: 400 }, n.message || '')),
      h('label', null, 'How gifts reach you', h('textarea', { name: 'ship_note', rows: 2, maxlength: 300 }, n.ship_note || '')),
      h('button', { class: 'nestist-btn nestist-btn--small', type: 'submit' }, 'Save'),
      h('button', { class: 'nestist-link', type: 'button', onclick: function () {
        api('update', { slug: n.slug, status: n.status === 'closed' ? 'active' : 'closed' }).then(reload);
      } }, n.status === 'closed' ? 'Reopen this registry' : 'Close this registry'));

    // Where gifts ship. Givers never see this on the registry or at checkout.
    var a = n.ship_address || {};
    var STATES = 'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split(' ');
    var shipForm = h('form', { class: 'nestist-form', onsubmit: function (e) {
      e.preventDefault();
      var f = new FormData(shipForm);
      var addr = {};
      ['first_name', 'last_name', 'address1', 'address2', 'city', 'province', 'zip', 'phone'].forEach(function (k) { addr[k] = f.get(k) || ''; });
      api('update', { slug: n.slug, ship_address: addr })
        .then(function () { toast('Address saved'); setTimeout(reload, 600); }).catch(function (er) { toast(er.message); });
    } },
      h('p', { class: 'nestist-muted' }, nb('Save an address and gift givers can choose \u201cShip to ' + (n.owner_first || 'you') + '\u201d. Gift givers do not see your address on your registry or at checkout. It may appear in their shipping updates. Without an address, gifts ship to the giver.')),
      h('div', { class: 'nestist-row' },
        h('label', null, 'First name', h('input', { name: 'first_name', value: a.first_name || '', maxlength: 40, required: true, autocomplete: 'given-name' })),
        h('label', null, 'Last name', h('input', { name: 'last_name', value: a.last_name || '', maxlength: 40, required: true, autocomplete: 'family-name' }))),
      h('label', null, 'Street address', h('input', { name: 'address1', value: a.address1 || '', maxlength: 80, required: true, autocomplete: 'address-line1' })),
      h('label', null, 'Apartment, suite (optional)', h('input', { name: 'address2', value: a.address2 || '', maxlength: 80, autocomplete: 'address-line2' })),
      h('div', { class: 'nestist-row' },
        h('label', null, 'City', h('input', { name: 'city', value: a.city || '', maxlength: 50, required: true, autocomplete: 'address-level2' })),
        h('label', null, 'State', h('select', { name: 'province', required: true, autocomplete: 'address-level1' },
          h('option', { value: '' }, 'Choose'),
          STATES.map(function (st) { var o = h('option', { value: st }, st); if (a.province === st) o.selected = true; return o; }))),
        h('label', null, 'ZIP code', h('input', { name: 'zip', value: a.zip || '', maxlength: 10, required: true, inputmode: 'numeric', autocomplete: 'postal-code' }))),
      h('label', null, 'Phone for the carrier (optional)', h('input', { name: 'phone', type: 'tel', value: a.phone || '', maxlength: 20, autocomplete: 'tel' })),
      h('p', { class: 'nestist-muted' }, nb('U.S. addresses only for now.')),
      h('button', { class: 'nestist-btn nestist-btn--small', type: 'submit' }, n.ship_address ? 'Update address' : 'Save address'),
      n.ship_address ? h('button', { class: 'nestist-link', type: 'button', onclick: function () {
        api('update', { slug: n.slug, ship_address: null }).then(function () { toast('Address removed'); setTimeout(reload, 600); });
      } }, 'Remove my address') : null);

    var gifts = (n.gifts || []).length ? h('ul', { class: 'nestist-gifts' }, n.gifts.map(function (g) {
      var it = n.items.filter(function (x) { return x.id === g.item_id; })[0];
      var li = h('li', null, h('strong', null, g.from || 'Someone'), ' gifted ', g.qty > 1 ? g.qty + ' \u00d7 ' : '', h('span', { class: 'nestist-gift-item' }, it ? '\u2026' : 'an item'), g.note ? h('em', null, ' \u201c' + g.note + '\u201d') : null);
      if (it) product(it.handle).then(function (p) { li.querySelector('.nestist-gift-item').textContent = p ? p.title : 'an item'; });
      return li;
    })) : h('p', { class: 'nestist-muted' }, 'No gifts yet. Share your link to get started.');

    var isNew = new URLSearchParams(location.search).get('new');
    render([
      h('section', { class: 'nestist-hero' }, eyebrow(),
        h('h1', null, n.name + '\u2019s registry'),
        isNew ? h('p', { class: 'nestist-lede' }, nb('Your registry is ready. Change anything below, then share the link.')) : null,
        n.status === 'closed' ? h('p', { class: 'nestist-error' }, 'This registry is closed, so gift givers cannot see it.') : null,
        shareBox(n.slug, n.name),
        h('p', null, h('a', { href: BASE + '/n/' + n.slug }, 'See it as gift givers do'), ' \u00b7 ', h('a', { href: BASE + '/my' }, 'All my registries'))),
      rewards,
      h('section', null, h('h2', null, 'Add to your registry'), h('div', { class: 'nestist-adders' }, search, starterSel), results),
      h('section', null, h('h2', null, 'Your list'), n.items.length ? itemsList(n.items, 'owner', change) : h('p', { class: 'nestist-muted' }, starters.length ? 'Nothing here yet. Search the shop above or add a ready-made list.' : 'Nothing here yet. Search the shop above to add your first item.')),
      h('section', null, h('h2', null, 'Gifts'), gifts),
      cfg.ship_to_owner ? h('section', null, h('h2', null, 'Where gifts ship'),
        n.ships_to_owner ? h('p', { class: 'nestist-ship' }, nb('Gifts can ship straight to you.')) : null, shipForm) : null,
      h('section', null, h('h2', null, 'Registry details'), settings)
    ]);
  };

  // Tell the theme's cart drawer and header count about a cart change.
  function refreshCart() {
    try {
      document.dispatchEvent(new CustomEvent('cart:refresh'));
      fetch('/cart.js').then(function (r) { return r.json(); }).then(function (c) {
        [].forEach.call(document.querySelectorAll('.cart-item-count-header--quantity'), function (el) { el.textContent = c.item_count; });
        [].forEach.call(document.querySelectorAll('.cart-count-enabled'), function (el) { el.classList.toggle('cart-count-visible', c.item_count > 0); });
      }).catch(function () {});
      if (window.eventBus && window.eventBus.emit) {
        window.eventBus.emit('render:cart:drawer');
        setTimeout(function () { window.eventBus.emit('open:cart:drawer', { scrollToTop: true }); }, 700);
      }
    } catch (e) { /* the toast still links to the cart */ }
  }

  views.nest = function () {
    var n = data.nest;
    var nameKey = 'nestist_from';
    var from = h('input', { maxlength: 60, placeholder: 'Your name', value: localStorage.getItem(nameKey) || '', 'aria-label': 'Your name',
      onchange: function () { localStorage.setItem(nameKey, from.value.trim()); } });
    var note = h('input', { maxlength: 200, placeholder: 'A short note (optional)', 'aria-label': 'Gift note' });
    var who = n.owner_first || 'the owner';
    var shipOwner = h('input', { type: 'radio', name: 'nestist_ship', value: 'owner' });
    var shipMe = h('input', { type: 'radio', name: 'nestist_ship', value: 'me' });
    (n.ships_to_owner ? shipOwner : shipMe).checked = true;
    var change = function (it, c, p) {
      if (!c.add) return Promise.resolve();
      var props = { _nest: n.slug, _nest_item: it.id, 'Gift for': n.name + '\u2019s registry' };
      if (from.value.trim()) { props._nest_from = from.value.trim(); props['From'] = from.value.trim(); }
      if (note.value.trim()) { props._nest_note = note.value.trim(); props['Gift note'] = note.value.trim(); }
      if (n.ships_to_owner && shipOwner.checked) { props._nest_ship = 'owner'; props['Ships to'] = who + ' (registry address)'; }
      return fetch('/cart/add.js', { method: 'POST', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: [{ id: c.add, quantity: 1, properties: props }] }) })
        .then(function (r) { if (!r.ok) return r.json().then(function (j) { throw new Error(j.description || 'Could not add to cart'); }); })
        .then(function () { toast('Added to your cart.', { href: '/cart', text: 'View cart' }); refreshCart(); })
        .catch(function (e) { toast(e.message); });
    };
    var left = n.items.filter(function (i) { return i.qty_bought < i.qty_wanted; }).length;
    render([
      data.is_owner ? h('p', { class: 'nestist-banner' }, 'This is how gift givers see your registry. ', h('a', { href: BASE + '/edit/' + n.slug }, 'Edit it')) : null,
      h('section', { class: 'nestist-hero' }, eyebrow(),
        h('h1', null, n.name + '\u2019s registry'),
        h('p', { class: 'nestist-muted' }, [n.owner_first ? 'From ' + n.owner_first : '', n.event_date ? fmtDate(n.event_date) : ''].filter(Boolean).join(' \u00b7 ')),
        n.message ? h('p', { class: 'nestist-lede' }, n.message) : null,
        n.ship_note ? h('p', { class: 'nestist-ship' }, h('strong', null, 'Getting gifts there: '), n.ship_note)
          : (n.ships_to_owner ? null : h('p', { class: 'nestist-ship' }, nb('Gifts ship to you at checkout, so you can wrap them and hand them over.')))),
      h('section', { class: 'nestist-giver' },
        h('h2', null, 'Who is it from?'),
        h('p', null, nb('Add your name and a note so ' + (n.owner_first ? n.owner_first + ' knows' : 'they know') + ' who to thank. We pass both along with your gift.')),
        h('div', { class: 'nestist-adders' }, from, note),
        n.ships_to_owner ? h('fieldset', { class: 'nestist-shipto' },
          h('legend', null, 'Where should gifts go?'),
          h('label', null, shipOwner, h('span', null, h('strong', null, 'Ship to ' + who + '. '), nb('We have the address on file and keep it private. At checkout, enter your own details and we send the gift to ' + who + '.'))),
          h('label', null, shipMe, h('span', null, h('strong', null, 'Ship to me. '), nb('You wrap it and hand it over.')))) : null),
      h('section', null,
        h('h2', null, left ? nb(left + (left === 1 ? ' thing' : ' things') + ' still needed') : 'Everything has been gifted'),
        itemsList(n.items, 'giver', change)),
      h('section', { class: 'nestist-note' },
        h('p', null, nb('Want a registry of your own? '), h('a', { href: BASE }, 'Start one for free'), '.'))
    ]);
  };

  // ---------- Birthday Club ----------
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  views.club = function () {
    var club = cfg.club || {};
    var CLUB = BASE + '/birthdays';
    var who = club.who || '';
    function lead() {
      var n = club.lead_days;
      if (n >= 7 && n % 7 === 0) return n === 7 ? 'a week' : (n / 7) + ' weeks';
      return n === 1 ? 'a day' : n + ' days';
    }
    function hero() {
      var line = club.intro || (club.lead_days > 0
        ? 'Save a name and a date, and get ' + club.offer + '. Your code arrives ' + lead() + ' early, so there is time to choose something lovely.'
        : 'Save a name and a date, and get ' + club.offer + ' when the day comes.');
      return h('section', { class: 'nestist-hero' },
        h('p', { class: 'nestist-eyebrow' }, club.label),
        h('h1', { class: 'nestist-club-h1' }, 'A gift for the big day'),
        h('p', { class: 'nestist-lede' }, nb(line)));
    }
    function giftBox(m) {
      var copied = h('span', { class: 'nestist-muted', role: 'status' });
      return h('div', { class: 'nestist-club-gift' },
        h('p', { class: 'nestist-eyebrow' }, m.days === 0 ? 'Happy day, ' + m.name : m.name + '’s gift is ready'),
        h('p', { class: 'nestist-club-code' }, h('span', null, m.gift.code),
          h('button', { type: 'button', class: 'nestist-link', onclick: function () {
            var done = function () { copied.textContent = 'Copied'; setTimeout(function () { copied.textContent = ''; }, 2500); };
            if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(m.gift.code).then(done, function () {});
          } }, 'Copy code'), copied),
        h('p', { class: 'nestist-muted' }, nb(m.gift.offer.charAt(0).toUpperCase() + m.gift.offer.slice(1) + ', good once through ' + m.gift.ends + '.')),
        h('a', { class: 'nestist-btn', href: '/discount/' + encodeURIComponent(m.gift.code) + '?redirect=' + encodeURIComponent('/') }, 'Shop with this gift'));
    }
    function card(m) {
      var facts = [];
      if (m.kind) facts.push(m.kind);
      facts.push(m.date);
      if (m.turning) facts.push('Turning ' + m.turning);
      var err = h('p', { class: 'nestist-error', role: 'alert' });
      var when = m.gift ? null
        : m.gift_on ? h('p', { class: 'nestist-muted' }, nb('The gift code arrives on ' + m.gift_on + '.'))
        : h('p', { class: 'nestist-muted' }, nb('This year’s gift has already been sent. The next one arrives before the next big day.'));
      return h('li', { class: 'nestist-card nestist-club-member' },
        h('div', { class: 'nestist-club-head' },
          h('h3', null, m.name),
          h('button', { type: 'button', class: 'nestist-link', 'aria-label': 'Remove ' + m.name, onclick: function (ev) {
            var b = ev.currentTarget;
            if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'Tap again to remove'; return; }
            b.disabled = true;
            api('club_remove', { id: m.id }).then(function (j) { data.members = j.members; draw(); })
              .catch(function (e) { b.disabled = false; err.textContent = e.message; });
          } }, 'Remove')),
        h('p', { class: 'nestist-muted' }, facts.join(' · ')),
        m.gift ? giftBox(m) : when,
        cfg.registry_on ? h('a', { class: 'nestist-link nestist-club-reg', href: BASE + '/start?for=' + encodeURIComponent(m.name) + '&date=' + m.next }, 'Start a registry for ' + m.name) : null,
        err);
    }
    function form(first) {
      var err = h('p', { class: 'nestist-error', role: 'alert' });
      var name = h('input', { type: 'text', name: 'name', maxlength: '40', autocomplete: 'off', required: true, placeholder: who === 'pet' ? 'Biscuit' : 'Maya' });
      var month = h('select', { name: 'month', required: true, 'aria-label': 'Month' }, h('option', { value: '' }, 'Month'),
        MONTHS.map(function (mo, i) { return h('option', { value: String(i + 1) }, mo); }));
      var day = h('select', { name: 'day', required: true, 'aria-label': 'Day' });
      function fillDays() {
        var keep = day.value, n = month.value ? MONTH_DAYS[Number(month.value) - 1] : 31;
        day.innerHTML = '';
        add(day, h('option', { value: '' }, 'Day'));
        for (var d = 1; d <= n; d++) add(day, h('option', { value: String(d) }, String(d)));
        if (keep && Number(keep) <= n) day.value = keep;
      }
      fillDays();
      month.addEventListener('change', fillDays);
      var thisYear = new Date().getFullYear();
      var year = h('select', { name: 'year', 'aria-label': 'Year' }, h('option', { value: '' }, 'Year (optional)'));
      for (var y = thisYear; y >= thisYear - 100; y--) add(year, h('option', { value: String(y) }, String(y)));
      var kind = '';
      var chips = (club.kinds || []).length ? h('div', { class: 'nestist-club-chips', role: 'radiogroup', 'aria-label': 'Kind' }, club.kinds.map(function (k) {
        return h('button', { type: 'button', role: 'radio', class: 'nestist-club-chip', 'aria-checked': 'false', onclick: function (ev) {
          kind = kind === k ? '' : k;
          [].forEach.call(chips.children, function (c) {
            var on = c === ev.currentTarget && kind === k;
            c.classList.toggle('is-on', on); c.setAttribute('aria-checked', on ? 'true' : 'false');
          });
        } }, k);
      })) : null;
      var label = first ? 'Join the club' : 'Add to the club';
      var btn = h('button', { type: 'submit', class: 'nestist-btn' }, label);
      return h('form', { class: 'nestist-form', novalidate: true, onsubmit: function (ev) {
        ev.preventDefault();
        err.textContent = '';
        if (!name.value.trim()) { err.textContent = 'Please add a name.'; name.focus(); return; }
        if (!month.value || !day.value) { err.textContent = 'Please pick the month and day.'; (month.value ? day : month).focus(); return; }
        btn.disabled = true; btn.textContent = 'Saving…';
        api('club_add', { name: name.value, kind: kind, month: Number(month.value), day: Number(day.value), year: year.value ? Number(year.value) : null })
          .then(function (j) { data.members = j.members; draw(); })
          .catch(function (e) { btn.disabled = false; btn.textContent = label; err.textContent = e.message; });
      } },
        h('label', null, who ? 'Your ' + who + '’s name' : 'Whose big day is it?', name),
        chips ? h('div', { class: 'nestist-club-field' }, h('span', null, 'They are a'), chips) : null,
        h('div', { class: 'nestist-club-field' }, h('span', null, 'Birthday or special day'),
          h('div', { class: 'nestist-club-row' }, month, day, year),
          h('small', null, nb('Double-check the date. It can’t be changed once it’s saved.'))),
        err, btn);
    }
    function draw() {
      var out = [hero()];
      if (!data.signed_in) {
        out.push(h('section', { class: 'nestist-club-panel' },
          h('h2', null, 'Sign in to join'),
          h('p', null, nb('Your account keeps each gift yours alone. Signing in takes a moment.')),
          h('a', { class: 'nestist-btn', href: loginUrl(CLUB) }, 'Sign in or create an account')));
      } else {
        var list = data.members || [];
        if (list.length) out.push(h('section', null, h('h2', null, 'Your dates'), h('ul', { class: 'nestist-grid nestist-club-list' }, list.map(card))));
        if (list.length < (club.max || 5)) {
          out.push(h('section', { class: 'nestist-club-panel' }, h('h2', null, list.length ? 'Add another' : 'Add a name and a date'), form(!list.length)));
        }
      }
      out.push(h('section', { class: 'nestist-note' },
        h('h2', null, 'How it works'),
        h('ol', { class: 'nestist-steps' },
          h('li', null, nb('Add each name once, with the month and day.')),
          h('li', null, nb(club.lead_days > 0 ? 'Your gift code shows up on this page ' + lead() + ' before the day.' : 'Your gift code shows up on this page on the day.')),
          h('li', null, nb('Each code works once and stays good for ' + club.valid_days + ' days after the day.'))),
        h('p', { class: 'nestist-muted' }, nb('The club holds up to ' + (club.max || 5) + ' names per household, with up to ' + (club.max_gifts || 3) + ' gifts a year.'))));
      root.innerHTML = ''; add(root, out);
    }
    draw();
  };

  (views[view] || views.missing)();
})();
