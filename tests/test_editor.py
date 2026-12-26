from playwright.sync_api import expect
from test_fluxos import BrowserCase


class Editor(BrowserCase):
    def test_modelos_revisao_e_salvamento(self):
        page = self.page
        self.click("Evoluções")
        self.click("+ Nova evolução")
        model = page.get_by_label("Modelo de evolução")
        behavior = page.get_by_label("Comportamento da criança", exact=True)
        body = page.get_by_label("Evolução clínica", exact=True)
        self.assertTrue(behavior.evaluate("""el => Boolean(el.compareDocumentPosition(
            el.form.elements.body) & Node.DOCUMENT_POSITION_FOLLOWING)"""))
        behavior.fill("As crianças participou da atividade de linguagem.")
        body.fill("Durante a interaçao, trocou sons.")
        for template in ["familia", "escola", "avaliacao", "anamnese", "sessao"]:
            model.select_option(template)
            expect(body).to_have_value("Durante a interaçao, trocou sons.")
            expect(behavior).to_have_value("As crianças participou da atividade de linguagem.")
        model.select_option("escola")
        self.click("Fechar")
        self.click("+ Nova evolução")
        expect(model).to_have_value("escola")
        expect(body).to_have_value("Durante a interaçao, trocou sons.")
        self.click("Revisar texto")
        items = page.locator(".review-item")
        self.assertGreaterEqual(items.count(), 3)
        expect(body).to_have_value("Durante a interaçao, trocou sons.")
        for _ in range(3):
            items.first.get_by_role("button", name="Aplicar sugestão").click()
        expect(behavior).to_have_value("As crianças participaram da atividade de linguagem.")
        expect(body).to_have_value("Durante a interação, apresentou substituições de sons da fala.")
        self.click("Inserir roteiro")
        self.assertIn("Durante a interação", body.input_value())
        self.assertGreater(len(body.input_value()), len("Durante a interação, apresentou substituições de sons da fala."))
        self.click("Salvar")
        expect(page.locator("main")).to_contain_text("As crianças participaram")
        expect(page.locator("main")).to_contain_text("Orientação à escola")
        self.click("Relatórios")
        self.click("Visualizar relatório")
        report = page.locator(".report section").filter(has_text="Durante a interação")
        expect(report).to_contain_text("Orientação à escola")
        self.assertLess(report.inner_text().index("As crianças participaram"),
                        report.inner_text().index("Durante a interação"))
