"""Verificação local da demonstração com Chromium e Playwright já disponíveis."""
import os
import shutil
import unittest
import sys
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from servidor import Assets, ThreadingHTTPServer


class BrowserCase(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        server = ThreadingHTTPServer(("127.0.0.1", 0), Assets)
        cls.url = f"http://127.0.0.1:{server.server_port}/"
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        cls.addClassCleanup(server.server_close)
        cls.addClassCleanup(server.shutdown)

    def setUp(self):
        driver = sync_playwright().start()
        self.addCleanup(driver.stop)
        browser = driver.chromium.launch(
            executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"),
            args=["--disable-background-networking"],
        )
        self.addCleanup(browser.close)
        self.page = browser.new_page(locale="pt-BR")
        self.errors = []
        self.page.set_default_timeout(5000)
        self.page.on("pageerror", lambda exc: self.errors.append(str(exc)))
        self.page.route("**/*", lambda route: route.continue_() if route.request.url.startswith(self.url) else route.abort())
        self.page.goto(self.url)
        self.click("Explorar demonstração")

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def click(self, name):
        self.page.get_by_role("button", name=name, exact=True).click()


class Fluxos(BrowserCase):
    def test_atendimento_e_relatorio(self):
        p = self.page
        expect(p.get_by_role("heading", name="Olá, Helena")).to_be_visible()
        self.click("Pacientes")
        self.click("+ Novo paciente")
        p.get_by_label("Data de nascimento").fill("2020-05-04")
        p.get_by_label("Nome fictício").fill("  ")
        self.click("Salvar")
        expect(p.get_by_role("alert")).to_contain_text("Informe um nome")
        p.get_by_label("Nome fictício").fill("Íris <Teste>")
        self.click("Salvar")
        p.get_by_label("Buscar paciente").fill("iris")
        expect(p.locator("#results .row")).to_have_count(1)
        self.click("Ver ficha")
        self.click("Agendar consulta")
        p.get_by_label("Data", exact=True).fill("2032-03-03")
        p.get_by_label("Horário").fill("14:15")
        self.click("Salvar")
        for view, count in [("Dia", 1), ("Dias úteis", 5), ("Semana", 7), ("Mês", 31)]:
            self.click(view)
            expect(p.locator(".day")).to_have_count(count)
            expect(p.locator(".days")).to_contain_text("Íris <Teste>")
        self.click("→")
        expect(p.locator(".day")).to_have_count(30)
        self.click("←")
        self.click("14:15 Íris <Teste>")
        self.click("Registrar evolução")
        p.get_by_label("Evolução clínica", exact=True).fill("Sessão de teste.")
        p.get_by_label("Parecer técnico").fill("Parecer simulado.")
        p.get_by_label("Ocorrências").fill("Ocorrência simulada.")
        self.click("Salvar")
        self.click("Evoluções")
        expect(p.locator("main")).to_contain_text("Sessão de teste.")
        self.click("Relatórios")
        p.get_by_label("De", exact=True).fill("2032-03-03")
        p.get_by_label("Até").fill("2032-03-02")
        self.click("Visualizar relatório")
        expect(p.get_by_role("alert")).to_contain_text("início")
        p.get_by_label("Até").fill("2032-03-03")
        filters = {"Paciente":"Íris <Teste>", "Profissional":"Helena Luz",
                   "Especialidade":"Linguagem", "Tipo de agenda":"Terapia", "Situação":"Realizada"}
        for label, val in filters.items():
            p.get_by_label(label, exact=True).select_option(label=val)
        for label in ["Assinaturas", "Parecer técnico", "Foto", "Ocorrências"]:
            p.get_by_role("checkbox", name=label, exact=True).check()
        self.click("Visualizar relatório")
        report = p.locator(".report")
        expect(report.locator("section")).to_have_count(1)
        for content in ["Resumo", "Assinatura demonstrativa", "Parecer simulado.", "Ocorrência simulada."]:
            expect(report).to_contain_text(content)
        self.assertTrue(report.locator("img").evaluate("img => img.complete && img.naturalWidth > 0"))
        p.evaluate("window.print = () => window.printRequested = true")
        self.click("Imprimir")
        self.assertTrue(p.evaluate("window.printRequested"))
        p.emulate_media(media="print")
        expect(p.locator("#filters")).to_be_hidden()
        expect(report).to_be_visible()
        self.assertTrue(p.pdf().startswith(b"%PDF"))
        p.emulate_media(media="screen")
        for label in ["Resumo", "Assinaturas", "Parecer técnico", "Foto", "Ocorrências"]:
            p.get_by_role("checkbox", name=label, exact=True).uncheck()
        self.click("Visualizar relatório")
        expect(report.locator("img, .signature")).to_have_count(0)
        expect(report).not_to_contain_text("Parecer simulado.")
        expect(report).not_to_contain_text("Ocorrência simulada.")
        expect(report).not_to_contain_text("Resumo")
        for label, other in {"Paciente":"Lia Aurora", "Profissional":"Caio Prado",
                             "Especialidade":"Voz", "Tipo de agenda":"Retorno", "Situação":"Cancelada"}.items():
            p.get_by_label(label, exact=True).select_option(label=other)
            self.click("Visualizar relatório")
            expect(report).to_contain_text("Nenhum atendimento")
            p.get_by_label(label, exact=True).select_option(label=filters[label])
        for bound, excluded_date in [("De", "2032-03-04"), ("Até", "2032-03-02")]:
            for field in ["De", "Até"]:
                p.get_by_label(field, exact=True).fill("")
            p.get_by_label(bound, exact=True).fill(excluded_date)
            self.click("Visualizar relatório")
            expect(report).to_contain_text("Nenhum atendimento")
        p.reload()
        self.click("Explorar demonstração")
        self.click("Pacientes")
        p.get_by_label("Buscar paciente").fill("Íris")
        expect(p.locator("#results")).to_contain_text("Nenhum paciente")

    def test_conflito_e_tela_pequena(self):
        p = self.page
        p.set_viewport_size({"width":390,"height":844})
        self.click("Agenda")
        self.click("+ Nova consulta")
        p.get_by_label("Horário").fill("08:00")
        self.click("Salvar")
        expect(p.get_by_role("alert")).to_contain_text("já possui consulta")
        self.click("Fechar")
        self.click("Mês")
        self.assertTrue(p.evaluate("document.documentElement.scrollWidth <= innerWidth"))
        self.click("Hoje")
        self.click("Dia")
        expect(p.locator(".days")).to_contain_text("Lia Aurora")


if __name__ == "__main__":
    unittest.main()
