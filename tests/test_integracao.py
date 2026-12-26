"""Contrato Auth/PostgREST simulado localmente. O teste SQL cobre RLS real."""
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import expect
from test_fluxos import BrowserCase

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://fixture.supabase.co"


class Integracao(BrowserCase):
    def setUp(self):
        super().setUp()
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        for name in ["index.html", "style.css", "app.js", "note-editor.js", "cloud.js", "retrato.svg", "build.mjs"]:
            shutil.copy(ROOT / name, root)
        env = {**os.environ, "SUPABASE_URL": ORIGIN, "SUPABASE_PUBLISHABLE_KEY": "sb_publishable_fixture"}
        subprocess.run(["node", "build.mjs"], cwd=root, env=env, check=True)
        self.rows = {}
        self.fail_write = False
        self.page.route(ORIGIN + "/**", self.api)

        def static(route):
            name = urlsplit(route.request.url).path.strip("/") or "index.html"
            mime = {".js": "text/javascript", ".html": "text/html", ".css": "text/css", ".svg":"image/svg+xml"}
            route.fulfill(path=root / "dist" / name, content_type=mime[Path(name).suffix])
        self.page.route(self.url + "**", static)
        self.page.reload()

    def api(self, route):
        req = route.request
        path = urlsplit(req.url)
        self.assertEqual(req.headers.get("apikey"), "sb_publishable_fixture")
        if path.path == "/auth/v1/token":
            account = req.post_data_json["email"].split("@")[0]
            if req.post_data_json["password"] != "simulada":
                route.fulfill(status=400, json={})
            else:
                route.fulfill(json={"access_token":account, "expires_in":3600})
            return
        owner = req.headers.get("authorization", "").removeprefix("Bearer ")
        self.assertIn(owner, ["alfa", "beta"])
        if path.path == "/auth/v1/logout":
            route.fulfill(status=204)
            return
        self.assertEqual(path.path, "/rest/v1/fono_demo_workspaces")
        old = self.rows.get(owner)
        if req.method == "GET":
            route.fulfill(json=[old] if old else [])
        elif self.fail_write:
            route.fulfill(status=503, json={})
        elif req.method == "POST" and old:
            route.fulfill(status=409, json={})
        elif req.method == "PATCH" and path.query != f"revision=eq.{old['revision']}":
            route.fulfill(json=[])
        else:
            self.assertEqual(set(req.post_data_json), {"payload","revision"})
            self.rows[owner] = req.post_data_json
            route.fulfill(json=[self.rows[owner]])

    def login(self, owner, password="simulada"):
        expect(self.page.get_by_role("heading", name="Área do profissional")).to_be_visible()
        self.page.get_by_label("E-mail de teste").fill(owner+"@example.invalid")
        self.page.get_by_label("Senha de teste").fill(password)
        self.click("Entrar")

    def test_duas_contas_e_falhas(self):
        p = self.page
        self.login("alfa", "incorreta")
        expect(p.get_by_role("alert")).to_contain_text("recusou")
        self.login("alfa")
        self.click("Pacientes")
        expect(p.locator("#results .row")).to_have_count(0)
        self.click("+ Novo paciente")
        p.get_by_label("Data de nascimento").fill("2020-05-04")
        p.get_by_label("Nome fictício").fill("Fictícia Alfa")
        self.fail_write = True
        self.click("Salvar")
        expect(p.get_by_role("alert")).to_contain_text("recusou")
        self.assertEqual(self.rows, {})
        self.fail_write = False
        self.click("Salvar")
        self.click("Ver ficha")
        self.click("Agendar consulta")
        p.get_by_label("Horário").fill("09:45")
        self.click("Salvar")
        self.click("Confirmada")
        self.click("Registrar evolução")
        p.get_by_label("Modelo de evolução").select_option("familia")
        p.get_by_label("Comportamento da criança", exact=True).fill("Comportamento relatado pela família fictícia.")
        p.get_by_label("Evolução clínica", exact=True).fill("Registro fictício alfa.")
        self.click("Salvar")
        self.assertEqual(self.rows["alfa"]["revision"], 3)
        self.click("Sair da conta de teste")
        expect(p.get_by_role("button", name="Pacientes")).to_have_count(0)
        expect(p.locator("body")).not_to_contain_text("Fictícia Alfa")
        self.login("beta")
        self.click("Agenda")
        expect(p.locator(".days .row")).to_have_count(0)
        self.click("Pacientes")
        expect(p.locator("#results .row")).to_have_count(0)
        self.click("Relatórios")
        self.click("Visualizar relatório")
        expect(p.locator(".report section")).to_have_count(0)
        self.click("Pacientes")
        self.click("+ Novo paciente")
        p.get_by_label("Data de nascimento").fill("2020-05-04")
        p.get_by_label("Nome fictício").fill("Fictícia Beta")
        self.click("Salvar")
        p.reload()
        expect(p.get_by_role("button", name="Entrar", exact=True)).to_be_visible()
        self.login("alfa")
        self.click("Relatórios")
        self.click("Visualizar relatório")
        expect(p.locator(".report")).to_contain_text("Registro fictício alfa.")
        expect(p.locator(".report")).to_contain_text("Comportamento relatado pela família fictícia.")
        expect(p.locator(".report")).to_contain_text("Orientação à família")
        self.click("Pacientes")
        expect(p.locator("#results")).not_to_contain_text("Fictícia Beta")
        self.rows["alfa"]["revision"] += 1
        self.click("+ Novo paciente")
        p.get_by_label("Data de nascimento").fill("2020-05-04")
        p.get_by_label("Nome fictício").fill("Conflito")
        self.click("Salvar")
        expect(p.get_by_role("alert")).to_contain_text("Outra aba")
        self.assertEqual(len(self.rows["alfa"]["payload"]["patients"]), 1)

    def test_completar_ficha_de_versao_anterior(self):
        self.rows["alfa"] = {"revision":1, "payload":{
            "patients":[{"id":1,"name":"Paciente legado","spec":"Voz"}],
            "visits":[], "notes":[]}}
        self.login("alfa")
        self.click("Pacientes")
        expect(self.page.locator("#results")).to_contain_text("Nascimento não informado")
        self.click("Ver ficha")
        self.click("Informar nascimento")
        self.page.get_by_label("Data de nascimento").fill("2020-07-26")
        self.click("Salvar")
        expect(self.page.locator("dialog")).not_to_be_visible()
        saved = self.rows["alfa"]["payload"]["patients"][0]
        self.assertEqual(saved["birthDate"], "2020-07-26")
        self.assertEqual(saved["id"], 1)
