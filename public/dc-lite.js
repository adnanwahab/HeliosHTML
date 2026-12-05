// dc-lite: a small stand-in for the Claude Design runtime, so pages exported from
// Claude Design artifacts (.dc.html) run as plain static pages. Used by
// public/tabletwin.html, public/nanoswarm.html, public/security-level-triangle.html and the
// December 1 landing pages (public/forkworld.html and the others that also load ./lp3d.js).
//
// Page shape (load this file in <head>): the Design markup sits in <template data-dc>
// with the <helmet> contents moved into <head>, and the logic is a classic
// <script data-dc-script data-props='{…}'> declaring `class Component extends DCLogic`.
// Supported, as in the Design format: {{ path }} holes in text and attributes (dotted
// lookups and literals only), <sc-if value>, <sc-for list as> with $index,
// onX="{{ fn }}" handlers, ref="{{ fn }}", data-props defaults as this.props, and
// state / setState / forceUpdate / componentDidMount / componentDidUpdate /
// componentWillUnmount. Like React, a re-render patches only the attributes and nodes it
// rendered, so a canvas keeps its context and size and a focused button keeps focus.
(() => {
  'use strict';

  class DCLogic {
    constructor(props) { this.props = props; this.state = {}; }
    setState(update, done) {
      const next = typeof update === 'function' ? update(this.state, this.props) : update;
      if (next) this.state = {...this.state, ...next};
      this.__dcSchedule?.(done);
    }
    forceUpdate(done) { this.__dcSchedule?.(done); }
  }
  window.DCLogic = DCLogic;

  const HOLE = /\{\{\s*([^{}]*?)\s*\}\}/g;
  const WHOLE = /^\s*\{\{\s*([^{}]*?)\s*\}\}\s*$/;
  const LIVE_PROPS = new Set(['value', 'checked', 'selected']);
  const keepsBoolean = name => /^(aria|data)-/.test(name);

  function lookup(path, scope) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    if (path === 'null') return null;
    if (path === '' || path === 'undefined') return undefined;
    if (/^-?\d+(\.\d+)?$/.test(path)) return Number(path);
    const quoted = /^(['"])(.*)\1$/.exec(path);
    if (quoted) return quoted[2];
    let value = scope;
    for (const key of path.split('.')) value = value == null ? undefined : value[key];
    return value;
  }
  const asText = value => value == null || typeof value === 'boolean' ? '' : String(value);
  const fill = (raw, scope) => raw.replace(HOLE, (_, path) => asText(lookup(path, scope)));
  function attrValue(el, name, scope) {
    const raw = el.getAttribute(name) ?? '';
    const whole = WHOLE.exec(raw);
    return whole ? lookup(whole[1], scope) : fill(raw, scope);
  }

  function eventType(attr, el) {
    let type = attr.slice(2).toLowerCase();
    if (type === 'doubleclick') type = 'dblclick';
    // React's onChange fires on every keystroke in text fields.
    if (type === 'change' && /^(input|textarea)$/.test(el.localName) && !/^(checkbox|radio|file)$/i.test(el.getAttribute('type') || '')) type = 'input';
    return type;
  }

  // Build fresh nodes for template node `node` in `scope`, pushing them onto `out`.
  // Every built node is marked __dc; nodes a page's own code adds are left alone.
  function build(node, scope, out) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = document.createTextNode(node.data.includes('{{') ? fill(node.data, scope) : node.data);
      text.__dc = true;
      out.push(text);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.localName;
    if (tag === 'sc-if') {
      if (attrValue(node, 'value', scope)) for (const child of node.childNodes) build(child, scope, out);
      return;
    }
    if (tag === 'sc-for') {
      const list = attrValue(node, 'list', scope);
      const as = node.getAttribute('as') || 'item';
      Array.from(list && typeof list === 'object' ? list : []).forEach((item, index) => {
        const inner = Object.create(scope);
        inner[as] = item;
        inner.$index = index;
        for (const child of node.childNodes) build(child, inner, out);
      });
      return;
    }

    const el = document.createElementNS(node.namespaceURI, tag);
    el.__dc = true;
    for (const attr of node.attributes) {
      const {name, namespaceURI: ns} = attr;
      if (!attr.value.includes('{{')) { el.setAttributeNS(ns, name, attr.value); continue; }
      const whole = WHOLE.exec(attr.value);
      if (!whole) { el.setAttributeNS(ns, name, fill(attr.value, scope)); continue; }
      const value = lookup(whole[1], scope);
      if (name === 'ref') { if (typeof value === 'function') el.__dcRef = value; continue; }
      if (name.length > 2 && name.startsWith('on')) {
        if (typeof value === 'function') (el.__dcOn ||= {})[eventType(name, el)] = value;
        continue;
      }
      if (LIVE_PROPS.has(name)) (el.__dcProps ||= {})[name] = value;
      if (value == null || typeof value === 'function' || (value === false && !keepsBoolean(name))) continue;
      el.setAttributeNS(ns, name, value === true && !keepsBoolean(name) ? '' : String(value));
    }
    el.__dcAttrs = new Map(Array.from(el.attributes, a =>
      [`${a.namespaceURI} ${a.localName}`, {ns: a.namespaceURI, name: a.name, local: a.localName, value: a.value}]));

    const kids = [];
    for (const child of node.childNodes) build(child, scope, kids);
    el.append(...kids);
    out.push(el);
  }

  const sameKind = (a, b) => a.nodeType === b.nodeType &&
    (a.nodeType !== Node.ELEMENT_NODE || (a.namespaceURI === b.namespaceURI && a.localName === b.localName));

  // Make the rendered children of `parent` match `fresh`, reusing live nodes of the same
  // kind by position.
  function patchChildren(parent, fresh) {
    const live = Array.from(parent.childNodes).filter(n => n.__dc);
    for (const extra of live.splice(fresh.length)) { release(extra); extra.remove(); }
    let prev = null;
    fresh.forEach((node, i) => {
      const old = live[i];
      if (old && sameKind(old, node)) { update(old, node); prev = old; return; }
      if (old) { release(old); parent.replaceChild(node, old); }
      else parent.insertBefore(node, prev ? prev.nextSibling : parent.firstChild);
      attach(node);
      prev = node;
    });
  }

  function update(old, node) {
    if (old.nodeType !== Node.ELEMENT_NODE) { if (old.data !== node.data) old.data = node.data; return; }
    // Compare with what was rendered last time, not with the DOM, so attributes set by
    // the page's own code (a canvas's width and height) survive.
    const before = old.__dcAttrs, after = node.__dcAttrs;
    for (const [key, a] of before) if (!after.has(key)) old.removeAttributeNS(a.ns, a.local);
    for (const [key, a] of after) if (before.get(key)?.value !== a.value) old.setAttributeNS(a.ns, a.name, a.value);
    old.__dcAttrs = after;
    patchChildren(old, Array.from(node.childNodes));
    wire(old, node);
  }

  // A newly inserted subtree: wire children first, then the element, as React does.
  function attach(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const child of node.children) attach(child);
    wire(node, node);
  }

  // Point live element `el` at the handlers, live properties and ref built on `from`.
  function wire(el, from) {
    el.__dcHandlers = from.__dcOn || null;
    for (const type in el.__dcHandlers) {
      if ((el.__dcBound ||= new Set()).has(type)) continue;
      el.__dcBound.add(type);
      el.addEventListener(type, event => el.__dcHandlers?.[type]?.(event));
    }
    for (const key in from.__dcProps) {
      const value = from.__dcProps[key] ?? (key === 'value' ? '' : false);
      if (el[key] !== value) el[key] = value;
    }
    setRef(el, from.__dcRef);
  }

  function setRef(el, fn = null) {
    if ((el.__dcRefFn ?? null) === fn) return;
    const prev = el.__dcRefFn;
    el.__dcRefFn = fn;
    prev?.(null);
    fn?.(el);
  }

  function release(node) {
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    for (const child of node.children) release(child);
    setRef(node, null);
  }

  function mount() {
    const tpl = document.querySelector('template[data-dc]');
    if (!tpl) return;
    const script = document.querySelector('script[data-dc-script]');
    let defs = {};
    try { defs = JSON.parse(script?.dataset.props || '{}'); } catch { /* no props */ }
    const props = {};
    for (const [key, def] of Object.entries(defs))
      if (!key.startsWith('$') && def && typeof def === 'object' && 'default' in def) props[key] = def.default;
    Object.freeze(props);

    // The data-dc-script is a classic script, so its class lives in the shared global scope.
    const Logic = typeof Component === 'function' ? Component : DCLogic; // eslint-disable-line no-undef
    const component = new Logic(props);
    component.props = props;

    const root = document.createElement('div');
    root.dataset.dcRoot = '';
    root.style.display = 'contents';
    tpl.after(root);
    const nodes = Array.from(tpl.content.childNodes);
    const render = () => {
      const vals = component.renderVals?.() || {};
      const fresh = [];
      for (const node of nodes) build(node, vals, fresh);
      patchChildren(root, fresh);
    };

    let queued = false, prevState = component.state;
    const callbacks = [];
    component.__dcSchedule = done => {
      if (done) callbacks.push(done);
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        const before = prevState;
        render();
        prevState = component.state;
        component.componentDidUpdate?.(component.props, before);
        for (const fn of callbacks.splice(0)) fn();
      });
    };

    render();
    prevState = component.state;
    component.componentDidMount?.();
    addEventListener('pagehide', event => { if (!event.persisted) component.componentWillUnmount?.(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once: true});
  else mount();
})();
