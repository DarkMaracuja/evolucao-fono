"use strict";

// Cada instância pertence a uma única sessão. Tokens nunca vão para storage.
class DemoWorkspace {
  constructor(config) {
    this.config = config;
    this.token = "";
    this.revision = 0;
  }

  async request(path, method, body, representation = false) {
    const headers = { apikey: this.config.key, "Content-Type": "application/json" };
    if (this.token) headers.Authorization = "Bearer " + this.token;
    if (representation) headers.Prefer = "return=representation";
    const response = await fetch(this.config.url + path, {
      method, headers, body: body && JSON.stringify(body), credentials: "omit",
      cache: "no-store", redirect: "error", signal: AbortSignal.timeout(15000)
    });
    if (!response.ok) {
      if (response.status === 409) throw new Error("Conflito entre abas. Saia e entre novamente para atualizar.");
      throw new Error("O serviço recusou a operação. Verifique a conta de teste e entre novamente.");
    }
    return response;
  }

  async login(email, password) {
    const response = await this.request("/auth/v1/token?grant_type=password", "POST", { email, password });
    const session = await response.json();
    if (!session.access_token || !(session.expires_in > 0)) throw new Error("Sessão inválida.");
    this.email = session.user?.email || email;
    this.token = session.access_token;
    this.expiry = Date.now() + session.expires_in * 1000;
    const rows = await (await this.request("/rest/v1/fono_demo_workspaces?select=payload,revision", "GET")).json();
    if (rows.length > 1) throw new Error("Resposta inesperada ao carregar a área de teste.");
    this.revision = rows[0]?.revision || 0;
    return rows[0]?.payload ?? { patients: [], visits: [], notes: [] };
  }

  async save(payload) {
    const revision = this.revision + 1;
    const filter = this.revision ? "?revision=eq." + this.revision : "";
    const response = await this.request("/rest/v1/fono_demo_workspaces" + filter,
      this.revision ? "PATCH" : "POST", { payload, revision }, true);
    const rows = await response.json();
    if (rows.length !== 1 || rows[0].revision !== revision) {
      throw new Error("Outra aba alterou os dados. Saia e entre novamente para atualizar.");
    }
    this.revision = revision;
  }

  async logout() {
    try {
      if (this.token) await this.request("/auth/v1/logout?scope=local", "POST");
    } finally {
      this.token = "";
    }
  }
}
