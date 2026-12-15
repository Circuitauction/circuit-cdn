/*
 * Circuit User UI — local dev panel.
 *
 * Loaded by public/index.html (local dev page, `npm start`). Pick the local
 * backoffice + site, the bid server (local ddev or the one the backoffice's
 * get-config names), the serverless, the language, then which embeddable
 * components to render with their data-* settings. Every change is saved in
 * localStorage at once, so the last selection comes back on the next load;
 * "Apply" writes the #circuit-setup div and the component divs
 * exactly as a host site would, then reloads so src/index.js mounts them.
 *
 * Must be a plain <script> in <body> (not defer/async): it has to create the
 * containers before the React bundle (deferred) reads the DOM.
 *
 * Inert outside localhost / *.ddev.site, in case the file is ever served.
 */
(function () {
  

  var host = window.location.hostname;
  if (!(host === 'localhost' || host === '127.0.0.1' || /\.ddev\.site$/.test(host))) {
    return;
  }

  var STORE_KEY = 'circuit-dev-panel:v1';
  var LOCAL_BID_SERVER = 'https://circuit-bid.ddev.site:4443';

  var BACKOFFICES = [
    { host: 'backoffice.ddev.site', label: 'backoffice.ddev.site' },
    { host: 'backoffice2.ddev.site', label: 'backoffice2.ddev.site' },
    { host: 'backoffice3.ddev.site', label: 'backoffice3.ddev.site' },
  ];

  // Site names already used against each local backoffice (suggestions only;
  // any name typed is remembered for that backoffice).
  var KNOWN_SITES = {
    'backoffice.ddev.site': [
      'backoffice-kelleher-us', 'backoffice-demo', 'backoffice-joelshafer',
      'backoffice-cls', 'backoffice-hk-eu',
    ],
    'backoffice2.ddev.site': ['backoffice-americana', 'backoffice-hk-eu'],
    'backoffice3.ddev.site': [],
  };

  var LANGUAGES = [
    ['', 'Auto (cookie / browser)'], ['en', 'English'], ['fr', 'Français'],
    ['de', 'Deutsch'], ['es', 'Español'], ['nl', 'Nederlands'],
    ['ru', 'Русский'], ['zh', '中文'],
  ];

  /*
   * Embeddable components — the containers src/index.js looks for and the
   * attributes each one reads. Field types:
   *   text / number   attribute set when not empty
   *   bool            attribute set to `on` when checked, left out otherwise
   *   select          attribute set to the chosen value ('' = left out)
   *   query           not an attribute: a URL parameter of the page
   */
  var COMPONENTS = [
    { group: 'Account', key: 'user-block', label: 'User block (login / account menu)' },
    { group: 'Account', key: 'login', label: 'Login' },
    { group: 'Account', key: 'register', label: 'Register' },
    { group: 'Account', key: 'forgotpassword', label: 'Forgot password' },
    { group: 'Account', key: 'my-account', label: 'My account' },
    { group: 'Account', key: 'my-bids', label: 'My bids' },
    { group: 'Account', key: 'my-favorites', label: 'My favorites' },
    { group: 'Account', key: 'my-interests', label: 'My interests' },
    { group: 'Account', key: 'billing-history', label: 'Billing history' },
    { group: 'Account', key: 'payment-method', label: 'Payment methods' },
    { group: 'Account', key: 'balance-btn', label: 'Balance button' },
    {
      group: 'Account', key: 'email-preferences', label: 'Email preferences',
      fields: [
        { query: 'email-preferences', type: 'query', label: 'Token (?email-preferences=)' },
        { query: 'type', type: 'query', label: 'Type (?type=)' },
        { query: 'campaign', type: 'query', label: 'Campaign (?campaign=)' },
      ],
    },
    { group: 'Account', key: 'subscription-magazine', label: 'Subscription magazine' },
    { group: 'Account', key: 'subscription-purchase', label: 'Subscription purchase' },

    {
      group: 'Catalogue', key: 'ca-sales-list', label: 'Sales list',
      fields: [
        { attr: 'data-display-mode', type: 'select', label: 'Display mode',
          options: [['', 'Default (user can switch)'], ['grid', 'grid'], ['list', 'list'], ['minimal', 'minimal']] },
        { attr: 'data-status', type: 'select', label: 'Fixed status filter',
          options: [['', 'None (user filter)'], ['both', 'All sales'], ['published_on_site', 'Active'], ['finished', 'Closed']] },
        { attr: 'data-first-year', type: 'number', label: 'First year' },
        { attr: 'data-year', type: 'number', label: 'Fixed year' },
        { attr: 'data-department', type: 'text', label: 'Fixed department (tid)' },
        { attr: 'data-search', type: 'text', label: 'Fixed search text' },
        { attr: 'data-remove-filters', type: 'bool', on: 'true', label: 'Remove filters' },
        { attr: 'data-show-featured-items', type: 'bool', on: 'true', label: 'Show featured items' },
        { attr: 'data-item-display', type: 'select', label: 'Featured item display',
          options: [['', 'Default'], ['lot-number', 'lot-number']] },
      ],
    },
    {
      group: 'Catalogue', key: 'ca-sale-page', label: 'Sale page',
      fields: [
        { attr: 'data-sale-nid', type: 'text', label: 'Sale NID (backoffice)' },
        { attr: 'data-show-featured', type: 'bool', on: 'true', label: 'Show featured' },
        { attr: 'data-debug', type: 'bool', on: 'true', label: 'Debug' },
      ],
    },
    {
      group: 'Catalogue', key: 'ca-sale-info', label: 'Sale info',
      fields: [{ attr: 'data-sale-nid', type: 'text', label: 'Sale NID' }],
    },
    {
      group: 'Catalogue', key: 'ca-table-of-contents', label: 'Table of contents',
      fields: [
        { attr: 'data-sale-nid', type: 'text', label: 'Sale NID' },
        { query: 'saleNid', type: 'query', label: 'or ?saleNid= URL parameter' },
      ],
    },
    {
      group: 'Catalogue', key: 'ca-item-page', label: 'Item page',
      fields: [
        { attr: 'data-item-id', type: 'text', label: 'Item NID or UUID' },
        { attr: 'data-display-mode', type: 'select', label: 'Display mode',
          options: [['full', 'full'], ['teaser', 'teaser'], ['grid', 'grid'], ['featured', 'featured']] },
        { attr: 'data-thumb-rows', type: 'number', label: 'Thumbnail rows' },
      ],
    },
    {
      group: 'Catalogue', key: 'ca-featured-items', label: 'Featured items',
      fields: [
        { attr: 'data-sale-nid', type: 'text', label: 'Sale NID (empty = all sales)' },
        { attr: 'data-layout', type: 'select', label: 'Layout',
          options: [['', 'carousel'], ['grid', 'grid']] },
        { attr: 'data-display-mode', type: 'select', label: 'Sale header',
          options: [['', 'None'], ['sale-image', 'sale-image'], ['sale-info', 'sale-info']] },
        { attr: 'data-item-display', type: 'select', label: 'Item display',
          options: [['', 'Default'], ['lot-number', 'lot-number']] },
      ],
    },
    {
      group: 'Catalogue', key: 'ca-prices-realized', label: 'Prices realized',
      fields: [
        { attr: 'data-sale-nid', type: 'text', label: 'Sale NID' },
        { attr: 'data-title', type: 'text', label: 'Title' },
        { attr: 'data-items-per-page', type: 'select', label: 'Items per page',
          options: [['', 'Default'], ['20', '20'], ['40', '40'], ['60', '60'], ['100', '100']] },
        { attr: 'data-columns', type: 'select', label: 'Columns',
          options: [['', 'Default'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5'], ['6', '6']] },
        { attr: 'data-show-filters', type: 'select', label: 'Show filters',
          options: [['', 'Default'], ['true', 'Yes'], ['false', 'No']] },
        { attr: 'data-show-lot-filter', type: 'select', label: 'Show lot filter',
          options: [['', 'Default'], ['true', 'Yes'], ['false', 'No']] },
        { attr: 'data-show-status-filter', type: 'select', label: 'Show status filter',
          options: [['', 'Default'], ['true', 'Yes'], ['false', 'No']] },
        { attr: 'data-show-items-per-page', type: 'select', label: 'Show items per page',
          options: [['', 'Default'], ['true', 'Yes'], ['false', 'No']] },
        { attr: 'data-show-pagination', type: 'select', label: 'Show pagination',
          options: [['', 'Default'], ['true', 'Yes'], ['false', 'No']] },
      ],
    },
    { group: 'Catalogue', key: 'live-sale-links', label: 'Live sale links' },
    {
      group: 'Catalogue', key: 'sell-enquiry', label: 'Sell with us (sale inquiry form)',
      fields: [
        { attr: 'data-photos', type: 'bool', on: 'true', label: 'Allow photos' },
        { attr: 'data-intent', type: 'bool', on: 'true', label: 'Ask "sell or consign" (required)' },
      ],
    },

    {
      group: 'Widgets', key: 'place-bid', cls: true, label: 'Place bid (standalone)',
      fields: [
        { attr: 'data-sale-uuid', type: 'text', label: 'Sale UUID' },
        { attr: 'data-item-uuid', type: 'text', label: 'Item UUID' },
        { attr: 'data-site', type: 'text', label: 'Network member site (login name)' },
        { attr: 'hide-sold-unsold', type: 'bool', on: 'true', label: 'Hide sold / unsold' },
        { attr: 'data-biddable', type: 'bool', on: '1', label: 'Biddable' },
        { attr: 'data-debug', type: 'bool', on: 'true', label: 'Debug' },
      ],
    },
    {
      group: 'Widgets', key: 'favorite-btn', cls: true, label: 'Favorite button',
      fields: [
        { attr: 'data-item-id', type: 'text', label: 'Item NID or UUID' },
        { attr: 'data-display-mode', type: 'select', label: 'Display mode',
          options: [['', 'grid (icon only)'], ['full', 'full (with label)']] },
        { attr: 'data-site', type: 'text', label: 'Network member site (login name)' },
      ],
    },
  ];

  // ---------------------------------------------------------------- state

  var defaults = {
    enabled: true,
    open: false,
    backoffice: 'backoffice.ddev.site',
    customBackoffice: '',
    site: 'backoffice-kelleher-us',
    sitesByHost: {},
    bidServer: 'config', // config | local | custom
    customBidServer: '',
    serverless: 'test', // test | local
    language: 'en',
    debug: true,
    termsUrl: '',
    privacyUrl: '',
    components: { 'user-block': { enabled: true, values: {} } },
  };

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
      return saved ? Object.assign({}, defaults, saved) : JSON.parse(JSON.stringify(defaults));
    } catch (e) {
      return JSON.parse(JSON.stringify(defaults));
    }
  }

  function save(s) {
    localStorage.setItem(STORE_KEY, JSON.stringify(s));
  }

  var state = load();
  // index.html is tracked and holds no component divs: the panel always
  // writes them (older saved states may still say enabled: false).
  state.enabled = true;

  function backofficeHost(s) {
    return s.backoffice === 'custom' ? (s.customBackoffice || '').trim() : s.backoffice;
  }

  function bidServerUrl(s) {
    if (s.bidServer === 'local') return LOCAL_BID_SERVER;
    if (s.bidServer === 'custom') return (s.customBidServer || '').trim();
    return '';
  }

  function compState(key) {
    if (!state.components[key]) state.components[key] = { enabled: false, values: {} };
    if (!state.components[key].values) state.components[key].values = {};
    return state.components[key];
  }

  // ------------------------------------------------- DOM for the React app

  function setupAttrs(s) {
    var attrs = {
      id: 'circuit-setup',
      'class': 'circuit-user-ui',
      site: s.site || '',
      hostname: backofficeHost(s),
    };
    if (s.language) attrs.language = s.language;
    if (s.serverless === 'local') attrs.serverless = 'local';
    if (s.debug) attrs.debug = '1';
    var bid = bidServerUrl(s);
    if (bid) attrs['bid-server'] = bid;
    if (s.termsUrl) attrs['data-terms-url'] = s.termsUrl;
    if (s.privacyUrl) attrs['data-privacy-url'] = s.privacyUrl;
    return attrs;
  }

  function componentAttrs(def) {
    var c = compState(def.key);
    var attrs = def.cls
      ? { 'class': def.key + ' circuit-user-ui' }
      : { id: def.key, 'class': 'circuit-user-ui' };
    (def.fields || []).forEach(function (f) {
      if (f.type === 'query') return;
      var v = c.values[f.attr];
      if (f.type === 'bool') {
        if (v) attrs[f.attr] = f.on;
      } else if (f.type === 'select') {
        var val = v === undefined ? f.options[0][0] : v;
        if (val !== '') attrs[f.attr] = val;
      } else if (v !== undefined && String(v).trim() !== '') {
        attrs[f.attr] = String(v).trim();
      }
    });
    return attrs;
  }

  function enabledComponents(s) {
    return COMPONENTS.filter(function (d) {
      return s.components[d.key] && s.components[d.key].enabled;
    });
  }

  function makeDiv(attrs) {
    var el = document.createElement('div');
    Object.keys(attrs).forEach(function (k) { el.setAttribute(k, attrs[k]); });
    return el;
  }

  function escapeAttr(v) {
    return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  }

  function toHtml(attrs) {
    return '<div ' + Object.keys(attrs).map(function (k) {
      return k + '="' + escapeAttr(attrs[k]) + '"';
    }).join(' ') + '></div>';
  }

  function embedHtml(s) {
    var lines = [toHtml(setupAttrs(s))];
    enabledComponents(s).forEach(function (d) { lines.push(toHtml(componentAttrs(d))); });
    return lines.join('\n');
  }

  // Write the containers now, before the React bundle runs. Static
  // circuit-user-ui divs already in index.html are replaced.
  function mountContainers() {
    if (!state.enabled) return;
    var existing = document.querySelectorAll('#circuit-setup, .circuit-user-ui');
    Array.prototype.forEach.call(existing, function (el) {
      if (!el.closest('#circuit-dev-panel')) el.parentNode.removeChild(el);
    });
    var stage = document.createElement('div');
    stage.id = 'circuit-dev-stage';
    stage.appendChild(makeDiv(setupAttrs(state)));
    enabledComponents(state).forEach(function (d) {
      var wrap = document.createElement('section');
      wrap.className = 'circuit-dev-slot';
      wrap.setAttribute('data-dev-label', '#' + d.key + (d.cls ? ' (class)' : ''));
      wrap.appendChild(makeDiv(componentAttrs(d)));
      stage.appendChild(wrap);
    });
    document.body.appendChild(stage);
  }

  // Page URL parameters (email preferences token, ?saleNid=) — set them and
  // reload when they differ from the current URL.
  function wantedQuery(s) {
    var params = new URLSearchParams(window.location.search);
    COMPONENTS.forEach(function (d) {
      (d.fields || []).forEach(function (f) {
        if (f.type !== 'query') return;
        var c = s.components[d.key];
        var v = c && c.enabled ? (c.values[f.query] || '').trim() : '';
        if (v) params.set(f.query, v);
        else params.delete(f.query);
      });
    });
    var q = params.toString();
    return q ? '?' + q : '';
  }

  // ------------------------------------------------------------ the panel

  var CSS = [
    ':host{all:initial}',
    '*{box-sizing:border-box;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif}',
    '.bar{position:fixed;top:0;left:0;right:0;height:38px;z-index:2147483000;display:flex;align-items:center;gap:10px;padding:0 12px;background:#0f1b2d;color:#e8edf5;font-size:12.5px;box-shadow:0 1px 6px rgba(0,0,0,.25)}',
    '.bar b{color:#d4a843;font-weight:700}',
    '.chip{background:#1d2c44;border-radius:4px;padding:3px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}',
    '.chip.warn{background:#6b3d00}',
    '.sp{flex:1}',
    'button{cursor:pointer;border:0;border-radius:5px;padding:6px 11px;font-size:12.5px;font-weight:600}',
    '.btn{background:#d4a843;color:#0f1b2d}',
    '.ghost{background:transparent;color:#e8edf5;border:1px solid #3a4d6b}',
    '.danger{background:transparent;color:#ff8a80;border:1px solid #7a3a36}',
    '.drawer{position:fixed;top:38px;right:0;bottom:0;width:440px;max-width:100vw;z-index:2147483000;background:#f7f5f0;color:#1d2433;border-left:1px solid #d9d4c7;overflow:auto;padding:14px 16px 90px;font-size:13px}',
    '.drawer[hidden]{display:none}',
    'h3{margin:16px 0 8px;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#856821}',
    'h3:first-child{margin-top:0}',
    'label{display:block}',
    '.row{display:grid;grid-template-columns:130px 1fr;gap:8px;align-items:center;margin-bottom:7px}',
    '.row>span{color:#555c6b}',
    'input[type=text],input[type=number],select{width:100%;padding:5px 7px;border:1px solid #cfc9bb;border-radius:4px;background:#fff;font-size:13px;color:#1d2433}',
    '.radios label{display:flex;gap:6px;align-items:center;margin:3px 0}',
    '.radios small{color:#7a8090}',
    '.comp{border:1px solid #e1dccf;border-radius:6px;background:#fff;margin-bottom:6px}',
    '.comp>.head{display:flex;align-items:center;gap:8px;padding:7px 9px}',
    '.comp>.head label{display:flex;gap:7px;align-items:center;flex:1;font-weight:600}',
    '.comp>.head code{font-size:11px;color:#7a8090}',
    '.comp .body{padding:4px 10px 8px 30px;border-top:1px dashed #e1dccf}',
    '.comp .body .row{grid-template-columns:150px 1fr}',
    '.cb{display:flex;gap:7px;align-items:center;margin:4px 0}',
    '.foot{position:fixed;right:0;bottom:0;width:440px;max-width:100vw;z-index:2147483001;display:flex;gap:8px;padding:10px 16px;background:#efebe2;border-top:1px solid #d9d4c7}',
    '.foot[hidden]{display:none}',
    'textarea{width:100%;height:120px;font:11.5px/1.45 ui-monospace,Menlo,monospace;border:1px solid #cfc9bb;border-radius:4px;padding:6px;background:#fff;color:#1d2433}',
    '.hint{color:#7a8090;font-size:11.5px;margin:2px 0 6px}',
  ].join('');

  function h(tag, props, children) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      if (k === 'text') el.textContent = props[k];
      else if (k.slice(0, 2) === 'on') el.addEventListener(k.slice(2), props[k]);
      else if (k === 'checked' || k === 'value' || k === 'hidden' || k === 'selected') el[k] = props[k];
      else el.setAttribute(k, props[k]);
    });
    (children || []).forEach(function (c) {
      if (c) el.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return el;
  }

  function select(options, value, onchange) {
    return h('select', { onchange: function (e) { onchange(e.target.value); } },
      options.map(function (o) {
        return h('option', { value: o[0], text: o[1], selected: o[0] === value });
      }));
  }

  function row(label, control) {
    return h('label', { 'class': 'row' }, [h('span', { text: label }), control]);
  }

  function apply() {
    save(state);
    var url = window.location.pathname + wantedQuery(state) + window.location.hash;
    window.location.assign(url);
  }

  function buildPanel() {
    var hostEl = h('div', { id: 'circuit-dev-panel' });
    document.body.appendChild(hostEl);
    var root = hostEl.attachShadow({ mode: 'open' });
    root.appendChild(h('style', { text: CSS }));

    var drawer = h('div', { 'class': 'drawer', hidden: !state.open });
    var foot = h('div', { 'class': 'foot', hidden: !state.open });
    var embed = h('textarea', { readonly: 'readonly' });
    // Every change is saved right away: the last selection comes back on the
    // next load, applied or not. Apply reloads to mount it.
    function refreshEmbed() { embed.value = embedHtml(state); save(state); }

    function toggle(open) {
      state.open = open;
      drawer.hidden = !open;
      foot.hidden = !open;
      pushPage();
      save(state);
    }

    // --- top bar summary
    var bid = bidServerUrl(state);
    var names = enabledComponents(state).map(function (d) { return d.key; });
    var bar = h('div', { 'class': 'bar' }, [
      h('b', { text: 'Circuit dev' }),
      h('span', { 'class': 'chip', text: backofficeHost(state) + ' · ' + (state.site || '(no site)') }),
      state.enabled ? h('span', { 'class': 'chip' + (bid ? ' warn' : ''), text: 'bids: ' + (bid || 'get-config') }) : null,
      state.enabled ? h('span', { 'class': 'chip', text: 'serverless: ' + state.serverless }) : null,
      state.enabled ? h('span', { 'class': 'chip', title: names.join(', '), text: names.length + ' component(s)' }) : null,
      h('span', { 'class': 'sp' }),
      h('button', { 'class': 'ghost', text: state.open ? 'Close' : 'Settings', onclick: function (e) {
        toggle(drawer.hidden);
        e.target.textContent = drawer.hidden ? 'Settings' : 'Close';
      } }),
    ]);

    // --- environment
    var customBo = h('input', { type: 'text', placeholder: 'test-hk.circuit.auction', value: state.customBackoffice || '',
      oninput: function (e) { state.customBackoffice = e.target.value; refreshEmbed(); } });
    customBo.hidden = state.backoffice !== 'custom';

    var siteList = h('datalist', { id: 'cdp-sites' });
    function refreshSites() {
      var hostName = backofficeHost(state);
      var names = (KNOWN_SITES[hostName] || []).concat(state.sitesByHost[hostName] || []);
      siteList.innerHTML = '';
      names.filter(function (n, i) { return n && names.indexOf(n) === i; }).forEach(function (n) {
        siteList.appendChild(h('option', { value: n }));
      });
    }
    refreshSites();
    var siteInput = h('input', { type: 'text', list: 'cdp-sites', value: state.site || '', placeholder: 'backoffice-xxx',
      oninput: function (e) { state.site = e.target.value.trim(); refreshEmbed(); },
      onchange: function () {
        var hostName = backofficeHost(state);
        var list = state.sitesByHost[hostName] || [];
        if (state.site && list.indexOf(state.site) === -1) list.push(state.site);
        state.sitesByHost[hostName] = list;
        refreshEmbed();
      } });

    var boOptions = BACKOFFICES.map(function (b) { return [b.host, b.label]; }).concat([['custom', 'Other host…']]);
    var boSelect = select(boOptions, state.backoffice, function (v) {
      state.backoffice = v;
      customBo.hidden = v !== 'custom';
      // Last site used on that backoffice.
      var used = state.sitesByHost[backofficeHost(state)] || KNOWN_SITES[v] || [];
      if (used.length) { state.site = used[used.length - 1]; siteInput.value = state.site; }
      refreshSites();
      refreshEmbed();
    });

    var customBid = h('input', { type: 'text', placeholder: 'https://test-bids.circuit.auction', value: state.customBidServer || '',
      oninput: function (e) { state.customBidServer = e.target.value; refreshEmbed(); } });
    customBid.hidden = state.bidServer !== 'custom';
    function radio(name, value, current, label, note, onpick) {
      return h('label', {}, [
        h('input', { type: 'radio', name: name, checked: value === current, onchange: function () { onpick(value); } }),
        h('span', { text: label }), note ? h('small', { text: note }) : null,
      ]);
    }
    function pickBid(v) { state.bidServer = v; customBid.hidden = v !== 'custom'; refreshEmbed(); }
    var bidRadios = h('div', { 'class': 'radios' }, [
      radio('bid', 'config', state.bidServer, 'Test env', '(the backoffice get-config bid server)', pickBid),
      radio('bid', 'local', state.bidServer, 'Local', LOCAL_BID_SERVER.replace('https://', ''), pickBid),
      radio('bid', 'custom', state.bidServer, 'Other URL', '', pickBid),
      customBid,
    ]);

    var env = [
      h('h3', { text: 'Environment' }),
      row('Backoffice', boSelect),
      customBo,
      row('Site name', siteInput),
      siteList,
      h('div', { 'class': 'hint', text: 'The backoffice login name (circuit-setup site=). Typed names are remembered per backoffice.' }),
      h('h3', { text: 'Bid server' }),
      bidRadios,
      h('div', { 'class': 'hint', text: 'Changing backoffice, site or bid server logs you out on the next load.' }),
      h('h3', { text: 'Serverless / page' }),
      row('Serverless', select([['test', 'Test (test-serverless.circuit.auction)'], ['local', 'Local (circuit-serverless.ddev.site:6443)']],
        state.serverless, function (v) { state.serverless = v; refreshEmbed(); })),
      row('Language', select(LANGUAGES, state.language, function (v) { state.language = v; refreshEmbed(); })),
      h('label', { 'class': 'cb' }, [
        h('input', { type: 'checkbox', checked: state.debug, onchange: function (e) { state.debug = e.target.checked; refreshEmbed(); } }),
        'Debug (circuit-setup debug="1": admin cache button, failed-requests window)',
      ]),
      row('Terms URL', h('input', { type: 'text', placeholder: '/terms', value: state.termsUrl || '',
        oninput: function (e) { state.termsUrl = e.target.value.trim(); refreshEmbed(); } })),
      row('Privacy URL', h('input', { type: 'text', placeholder: '/privacy', value: state.privacyUrl || '',
        oninput: function (e) { state.privacyUrl = e.target.value.trim(); refreshEmbed(); } })),
    ];

    // --- components
    function fieldControl(def, f) {
      var c = compState(def.key);
      var key = f.type === 'query' ? f.query : f.attr;
      var current = c.values[key];
      if (f.type === 'bool') {
        return h('label', { 'class': 'cb' }, [
          h('input', { type: 'checkbox', checked: !!current, onchange: function (e) { c.values[key] = e.target.checked; refreshEmbed(); } }),
          f.label + ' ', h('code', { text: f.attr }),
        ]);
      }
      var control = f.type === 'select'
        ? select(f.options, current === undefined ? f.options[0][0] : current, function (v) { c.values[key] = v; refreshEmbed(); })
        : h('input', { type: f.type === 'number' ? 'number' : 'text', value: current || '',
          oninput: function (e) { c.values[key] = e.target.value; refreshEmbed(); } });
      return row(f.label, control);
    }

    var comps = [h('h3', { text: 'Components' })];
    var lastGroup = null;
    COMPONENTS.forEach(function (def) {
      if (def.group !== lastGroup) {
        lastGroup = def.group;
        comps.push(h('div', { 'class': 'hint', text: def.group }));
      }
      var c = compState(def.key);
      var body = def.fields ? h('div', { 'class': 'body', hidden: !c.enabled }, def.fields.map(function (f) { return fieldControl(def, f); })) : null;
      comps.push(h('div', { 'class': 'comp' }, [
        h('div', { 'class': 'head' }, [
          h('label', {}, [
            h('input', { type: 'checkbox', checked: !!c.enabled, onchange: function (e) {
              c.enabled = e.target.checked;
              if (body) body.hidden = !c.enabled;
              refreshEmbed();
            } }),
            def.label,
          ]),
          h('code', { text: def.cls ? '.' + def.key : '#' + def.key }),
        ]),
        body,
      ]));
    });

    var embedBlock = [
      h('h3', { text: 'Embed HTML' }),
      h('div', { 'class': 'hint', text: 'What Apply writes into the page. Copy it into a host page as is.' }),
      embed,
    ];

    env.concat(comps, embedBlock).forEach(function (n) { if (n) drawer.appendChild(n); });
    refreshEmbed();

    foot.appendChild(h('button', { 'class': 'btn', text: 'Apply & reload', onclick: apply }));
    foot.appendChild(h('button', { 'class': 'ghost', style: 'color:#1d2433;border-color:#cfc9bb', text: 'Copy HTML', onclick: function () {
      if (navigator.clipboard) navigator.clipboard.writeText(embed.value);
    } }));
    foot.appendChild(h('span', { 'class': 'sp', style: 'flex:1' }));
    foot.appendChild(h('button', { 'class': 'danger', text: 'Log out', title: 'Remove bs_access_token and reload', onclick: function () {
      localStorage.removeItem('bs_access_token');
      window.location.reload();
    } }));

    root.appendChild(bar);
    root.appendChild(drawer);
    root.appendChild(foot);

    // Room for the fixed bar.
    document.body.style.paddingTop = '44px';
    document.body.style.transition = 'margin-right .2s ease';
    pushPage();
    window.addEventListener('resize', pushPage);
  }

  // The open drawer pushes the page to the side instead of covering it: the
  // body gets a right margin as wide as the drawer, so the components reflow
  // in the room left (and their own breakpoints apply as they would there).
  // On a narrow window there is no room to give: the drawer covers the page.
  var DRAWER_WIDTH = 440;
  var PUSH_MIN_WINDOW = 900;
  function pushPage() {
    var push = state.open && window.innerWidth >= PUSH_MIN_WINDOW;
    document.body.style.marginRight = push ? DRAWER_WIDTH + 'px' : '';
  }

  // Outline + label per mounted component (outside the app scope, so it does
  // not touch the app's own styles).
  var stageCss = document.createElement('style');
  stageCss.textContent =
    '#circuit-dev-stage .circuit-dev-slot{position:relative;margin:18px 12px 28px;padding-top:6px;border-top:1px dashed #c9b27a}' +
    '#circuit-dev-stage .circuit-dev-slot:before{content:attr(data-dev-label);position:absolute;top:-10px;left:8px;padding:0 6px;background:#fff;color:#856821;font:600 11px/18px ui-monospace,Menlo,monospace}';
  document.head.appendChild(stageCss);

  // The login token belongs to one backoffice / site / bid server: when the
  // page loads with another one than last time, log out first (the selection
  // is saved on every change, so a plain reload can switch too).
  var SESSION_KEY = 'circuit-dev-panel:session';
  var session = JSON.stringify([backofficeHost(state), state.site, bidServerUrl(state)]);
  var lastSession = localStorage.getItem(SESSION_KEY);
  if (lastSession && lastSession !== session) {
    localStorage.removeItem('bs_access_token');
    console.info('[dev-panel] backoffice / site / bid server changed: logged out');
  }
  localStorage.setItem(SESSION_KEY, session);

  mountContainers();
  buildPanel();
})();
