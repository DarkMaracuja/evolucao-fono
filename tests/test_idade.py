from playwright.sync_api import expect
from test_fluxos import BrowserCase


class Idade(BrowserCase):
    def test_aniversario_com_ficha_aberta(self):
        p = self.page
        p.clock.install(time="2030-05-01T12:00:00")
        p.reload()
        self.click("Explorar demonstração")
        self.click("Pacientes")
        self.click("+ Novo paciente")
        p.get_by_label("Nome fictício").fill("Criança fictícia")
        dob = p.get_by_label("Data de nascimento")
        dob.fill("2030-05-02")
        self.assertFalse(dob.evaluate("el => el.checkValidity()"))
        dob.fill("2025-05-03")
        expect(p.locator("#agePreview")).to_have_text("4 anos · Aniversário em 2 dias")
        self.click("Salvar")
        p.get_by_label("Buscar paciente").fill("Criança fictícia")
        self.click("Ver ficha")
        age = p.locator("dialog [data-patient-age]")
        expect(age).to_have_text("4 anos · Aniversário em 2 dias")
        p.clock.fast_forward(24 * 3600000)
        expect(age).to_have_text("4 anos · Aniversário amanhã")
        p.clock.fast_forward(24 * 3600000)
        expect(age).to_have_text("5 anos · Aniversário hoje")
        p.clock.fast_forward(24 * 3600000)
        expect(age).to_have_text("5 anos")
        self.click("Editar nascimento")
        p.get_by_label("Data de nascimento").fill("2030-04-04")
        expect(p.locator("#agePreview")).to_have_text("1 mês")
        self.click("Salvar")
        expect(p.locator("#results")).to_contain_text("1 mês")

    def test_nascimento_em_29_de_fevereiro(self):
        p = self.page
        p.clock.install(time="2025-02-28T12:00:00")
        p.reload()
        self.click("Explorar demonstração")
        self.click("Pacientes")
        self.click("+ Novo paciente")
        p.get_by_label("Data de nascimento").fill("2020-02-29")
        expect(p.locator("#agePreview")).to_have_text("4 anos · Aniversário amanhã")
        p.clock.fast_forward(24 * 3600000)
        expect(p.locator("#agePreview")).to_have_text("5 anos · Aniversário hoje")
