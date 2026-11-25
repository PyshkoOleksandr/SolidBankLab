/**
 * Lightweight HashRouter without external dependencies.
 * Supports parameterized routes (e.g. #/list, #/item/12) and URL query state sync.
 */
export class HashRouter {
  constructor(defaultPath = "/list") {
    this.defaultPath = defaultPath;
    this.routes = [];
    this.listeners = new Set();
    this._onHashChange = this._onHashChange.bind(this);
  }

  register(pattern, handler) {
    const paramNames = [];
    const regexStr = pattern
      .replace(/\/:([^/]+)/g, (_, name) => {
        paramNames.push(name);
        return "/([^/]+)";
      })
      .replace(/\//g, "\\/");

    this.routes.push({
      pattern,
      regex: new RegExp(`^${regexStr}$`),
      paramNames,
      handler
    });
    return this;
  }

  parseHash(rawHash = window.location.hash) {
    const cleaned = rawHash.replace(/^#/, "") || this.defaultPath;
    const [rawPath, rawQuery = ""] = cleaned.split("?");
    const path = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
    const query = {};
    const searchParams = new URLSearchParams(rawQuery);
    searchParams.forEach((value, key) => {
      query[key] = value;
    });
    return { path, query };
  }

  buildHash(path, query = {}) {
    const normalizedPath = path.startsWith("/") ? path : `/${path}`;
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "" && value !== "all") {
        params.set(key, String(value));
      }
    });
    const qs = params.toString();
    return qs ? `#${normalizedPath}?${qs}` : `#${normalizedPath}`;
  }

  navigate(path, query = {}, { replace = false } = {}) {
    const nextHash = this.buildHash(path, query);
    if (window.location.hash === nextHash) {
      return;
    }
    if (replace) {
      window.history.replaceState(null, "", nextHash);
      this._dispatch();
    } else {
      window.location.hash = nextHash;
    }
  }

  match(path) {
    for (const route of this.routes) {
      const result = route.regex.exec(path);
      if (result) {
        const params = {};
        route.paramNames.forEach((name, idx) => {
          params[name] = decodeURIComponent(result[idx + 1]);
        });
        return { route, params };
      }
    }
    return null;
  }

  onChange(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _dispatch() {
    const { path, query } = this.parseHash();
    const matched = this.match(path);
    const context = {
      path,
      query,
      params: matched ? matched.params : {}
    };

    if (matched) {
      matched.route.handler(context);
    }
    this.listeners.forEach((fn) => fn(context));
  }

  _onHashChange() {
    this._dispatch();
  }

  start() {
    window.addEventListener("hashchange", this._onHashChange);
    this._dispatch();
  }

  stop() {
    window.removeEventListener("hashchange", this._onHashChange);
  }
}
