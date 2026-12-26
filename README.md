# Evolução Fono

**Demonstração local de fonoaudiologia. Use exclusivamente dados fictícios. Esta versão é imprópria para dados reais e para uso assistencial.**

A aplicação contém uma clínica simulada, com pacientes, profissionais e evoluções inventados. Os exemplos da agenda são posicionados em relação ao dia em que a página é aberta. A interface e o retrato ilustrativo foram criados para esta demonstração.

## Executar

Com Python 3.9 ou superior já disponível, execute na raiz do repositório:

```sh
python3 servidor.py
```

Abra [a demonstração local](http://127.0.0.1:3000) em um navegador moderno e selecione **Explorar demonstração**. Na versão integrada, a tela inicial exige e-mail e senha antes de abrir a área de trabalho. Encerre o servidor com Ctrl+C. O servidor escuta apenas na interface de loopback e entrega apenas os arquivos públicos da aplicação. A execução dispensa conta, banco de dados, compilação e dependências de terceiros.

## Experimentar o fluxo

1. Em **Pacientes**, cadastre um nome e uma data de nascimento fictícios, busque o nome e abra a ficha. A busca aceita nomes sem acentos.
2. Na ficha, escolha **Agendar consulta**. Informe data, horário, profissional, especialidade, tipo de agenda e situação. A agenda abre no dia escolhido.
3. Alterne entre **Dia**, **Dias úteis** (segunda a sexta), **Semana** (segunda a domingo) e **Mês**. Navegue pelas setas ou escolha uma data.
4. Abra uma consulta pela situação na lista ou pelo horário e nome no mês. Selecione **Registrar evolução**, escolha um modelo, descreva o comportamento observado e redija a evolução clínica. O registro fica vinculado ao atendimento e a situação passa a **Realizada**. A ficha, o painel e o histórico passam a refletir os dados da aba.
5. Em **Relatórios**, combine os filtros e marque as seções desejadas. **Visualizar relatório** mostra o resultado antes da impressão. Alterar qualquer filtro ou opção exige gerar uma nova visualização. **Imprimir** abre o diálogo do navegador.
6. Recarregue a página para restaurar a amostra inicial.

## Idade e aniversários

A ficha guarda a **data de nascimento**. O cadastro, a ficha e a lista de consultas calculam a idade com a data local do navegador. Até o primeiro aniversário, a idade aparece em meses completos. Nos sete dias anteriores ao aniversário, aparece a contagem regressiva. A ficha fictícia de Lia Aurora exemplifica um aniversário a dois dias da abertura da demonstração. No dia, a idade muda e o aviso indica **Aniversário hoje**, inclusive com a ficha aberta.

Para nascimentos em 29 de fevereiro, a demonstração considera 1º de março nos anos comuns. Em fichas de versões anteriores, escolha **Informar nascimento** para preencher a data ausente. Use **Editar nascimento** para corrigir uma data. A especialidade permanece vinculada à consulta e disponível como filtro de relatório.

## Modelos e revisão da evolução

Escolha **Evolução de sessão**, **Orientação à família**, **Orientação à escola**, **Avaliação** ou **Anamnese**. O roteiro serve de apoio à escrita. Registre apenas observações fictícias que se apliquem ao encontro. O comportamento da criança aparece antes da evolução clínica.

A revisão roda no navegador e sugere alterações pontuais de ortografia, concordância e vocabulário técnico com regras de português. Cada sugestão depende da aprovação de quem redige. O recurso tem cobertura limitada e exige leitura clínica do resultado.

## Testar

A suíte de interface usa Node.js 18 ou superior, Python, Playwright para Python e Chromium previamente disponíveis. Na raiz do projeto, execute:

```sh
python3 -B -m unittest discover -s tests -v
```

Se o executável do Chromium tiver outro nome, defina a variável `CHROMIUM` com o caminho local. A suíte inicia e encerra seu próprio servidor em uma porta local temporária. Os testes percorrem cadastro, busca, agendamento, conflito de horário, quatro visualizações, registro clínico, filtros, seções opcionais, impressão em PDF em memória, restauração da amostra e navegação em tela pequena. Sem essas ferramentas, o roteiro acima permite a verificação manual.

## Segurança e limites da demonstração

- No modo local padrão, o estado existe somente na memória de cada aba. Recarregar ou fechar a página descarta as alterações. Outras abas têm amostras independentes.
- O modo local dispensa autenticação. O modo opcional autentica a conta e isola seu conjunto de dados. Ambos carecem de perfis clínicos, auditoria de prontuários, rotinas de recuperação e mecanismos de retenção. O nome do profissional exibido é parte da simulação.
- O texto livre aceita o conteúdo digitado. A identificação de demonstração não impede a entrada de dados sensíveis. Mantenha nomes reais, documentos, fotos, prontuários e arquivos de impressão fora do aplicativo e do repositório público.
- A opção **Foto** inclui um retrato ilustrativo local comum a todos os exemplos. **Assinaturas** inclui uma linha demonstrativa identificada pelo profissional, sem assinatura digital ou valor de autenticação.
- O relatório usa as datas das consultas, com início e fim inclusivos. O conflito de horário considera o mesmo início para o paciente ou profissional. A agenda não modela duração, feriados ou disponibilidade individual.
- A impressão e o salvamento em PDF ficam sob controle do navegador. Essas cópias podem continuar no dispositivo após o encerramento da aba.

## Build para revisão na Vercel

Na raiz do repositório, execute `node build.mjs` com Node.js 18 ou superior. Em um terminal sem as duas variáveis abaixo, o build gera a demonstração offline e mantém a política de rede `connect-src 'none'`. Para conferir os arquivos gerados, execute `python3 -m http.server 3100 --bind 127.0.0.1 --directory dist` e abra [o build local](http://127.0.0.1:3100). O diretório gerado é ignorado pelo Git.

O arquivo [vercel.json](vercel.json) define a raiz do projeto como aplicação estática, o comando de build `node build.mjs`, a saída `dist` e a etapa de instalação vazia. Na revisão das configurações do projeto Vercel, use a raiz do repositório, preset **Other** e esses valores. Somente o conteúdo de `dist` compõe a aplicação. Alterações nas variáveis passam a valer após um novo build.

| Variável pública de build | Valor para um laboratório autorizado |
| --- | --- |
| `SUPABASE_URL` | Origem exata do projeto, no formato `https://<referencia>.supabase.co`, sem barra final |
| `SUPABASE_PUBLISHABLE_KEY` | Chave publicável do mesmo projeto, com prefixo `sb_publishable_` |

Configure ambas ou deixe ambas ausentes. A validação rejeita configuração parcial, chaves secretas e JWTs legados. Somente essas duas variáveis são lidas e incluídas no cliente. Mantenha `service_role`, chaves `sb_secret_`, senhas de banco e tokens administrativos fora da configuração do aplicativo. O build habilitado permite conexões apenas à origem Supabase especificada.

## Integração opcional em um laboratório

Passos para revisão e posterior execução autorizada em um ambiente **descartável de dados fictícios**:

1. Em uma instância Supabase de laboratório com Auth, confira se o schema `public` está disponível na Data API e se o login por e-mail e senha está habilitado. Use contas de teste já provisionadas. A interface oferece login e saída. O administrador do laboratório controla o provisionamento.
2. Aplique a [migração](supabase/migrations/202612260001_demo_workspaces.sql) no banco descartável. Para executar a migração e depois verificar as políticas com uma conexão administrativa **local** já existente, use os comandos abaixo. Substitua porta, banco e usuário pelos valores locais. O exemplo usa os endereços convencionais do Supabase local.

   ```sh
   psql -X -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f supabase/migrations/202612260001_demo_workspaces.sql
   psql -X -h 127.0.0.1 -p 54322 -U postgres -d postgres -v ON_ERROR_STOP=1 -f supabase/tests/isolamento.sql
   ```

3. Para revisar o cliente integrado, forneça as duas variáveis públicas do projeto de laboratório ao processo de build. Em Vercel elas ficam em **Settings → Environment Variables**, no escopo de teste desejado. Para revisão local, execute o build e sirva `dist` como acima. O servidor de desenvolvimento `servidor.py` sempre carrega a configuração local padrão.
4. Em **Área do profissional**, entre com a primeira conta. Uma conta nova inicia vazia. Cadastre um paciente inventado, agende a consulta e registre uma evolução. Saia e entre com a segunda conta. Verifique pacientes, agenda e relatórios. Ao retornar à primeira conta, seus registros devem reaparecer.
5. **Sair da conta de teste** limpa os dados autenticados da interface e retorna à tela de login. O token de acesso permanece somente na memória enquanto a conta estiver ativa. Expiração e recarga exigem novo login. A saída solicita a revogação da sessão ao Auth. Um JWT já emitido pode continuar válido até expirar.

### Persistência e isolamento

A tabela `public.fono_demo_workspaces` armazena um documento JSON de até 256 KiB por conta. Pacientes, consultas e evoluções da conta são salvos juntos, inclusive a transição para **Realizada**. A revisão numérica condiciona atualizações concorrentes. Em caso de conflito ou de resposta incerta, entre novamente para ler a versão confirmada antes de repetir a operação.

O banco deriva `owner_id` de `auth.uid()`. A role `authenticated` recebe leitura e escrita limitadas, sem permissão de atribuir ou transferir a titularidade. As políticas de leitura, inserção e atualização conferem o titular. A role `anon` não recebe acesso à tabela. A exclusão de uma conta pelo administrador do laboratório remove seu documento por chave estrangeira. O modelo não oferece compartilhamento entre profissionais, edição simultânea por registro, histórico de versões ou controles suficientes para um prontuário real.

### O que cada teste verifica

A suíte Chromium executa a demonstração e o build integrado com respostas Auth/PostgREST simuladas e duas identidades inventadas. Ela verifica login inválido, falha de escrita, persistência simulada de consulta e evolução, troca de conta, relatórios e conflito de revisão. Nenhuma chamada do teste sai para Supabase.

O [teste de RLS](supabase/tests/isolamento.sql) exercita as permissões reais de PostgreSQL, alterna entre as roles e os titulares, verifica visibilidade e escrita cruzada, bloqueio anônimo, titularidade e revisão. Insere duas identidades sintéticas dentro de uma transação encerrada com rollback. Requer um banco Supabase descartável com a migração aplicada. Nesta revisão, a suíte do navegador foi executada; o teste SQL permanece pendente porque o ambiente não dispõe de PostgreSQL nem da CLI Supabase.
