# Canal de Relatos: passo a passo para colocar no ar

Projeto acadêmico (UFPA, Campus Cametá). Site estático (HTML + CSS + JavaScript) com Firebase (plano gratuito) e GitHub Pages.
Você já tem VS Code, GitHub Desktop e uma conta Google/GitHub. Siga na ordem.

## 1. Criar o projeto no Firebase
1. Acesse https://console.firebase.google.com e entre com sua conta Google.
2. Clique em **Criar um projeto** (ou **Adicionar projeto**), dê um nome (ex.: `canal-de-relatos`) e continue.
3. Na tela do Google Analytics, **desative** a opção e clique em **Criar projeto**.

## 2. Criar o Firestore
1. Menu lateral: **Criação** (Build) → **Firestore Database** → **Criar banco de dados**.
2. Local: **southamerica-east1 (São Paulo)**.
3. Escolha **Iniciar no modo de produção** e clique em **Criar**.

## 3. Publicar as regras de segurança
1. No Firestore, aba **Regras**.
2. Apague tudo, abra o arquivo `firestore.rules` no VS Code, copie todo o conteúdo e cole ali.
3. Clique em **Publicar**.

## 4. Ativar o login da administradora
1. Menu **Criação** → **Authentication** → **Vamos começar**.
2. Aba **Método de login** → **E-mail/senha** → ative e salve.
3. Aba **Usuários** → **Adicionar usuário**: informe e-mail e senha (guarde-os).
4. Copie o **UID do usuário** (coluna "UID do usuário").

## 5. Criar o documento de administradora
1. Volte ao **Firestore Database** → aba **Dados** → **Iniciar coleção**.
2. ID da coleção: `admins`.
3. **ID do documento**: cole o UID copiado (não use "ID automático").
4. Campo `ativo`, tipo **boolean**, valor **true**. Salve.

## 6. Registrar o app Web e colar a configuração
1. Engrenagem ao lado de "Visão geral do projeto" → **Configurações do projeto**.
2. Em **Seus aplicativos**, clique no ícone **</>** (Web), dê um apelido e **não** marque o Firebase Hosting. Clique em **Registrar app**.
3. Copie o objeto `firebaseConfig` e cole os valores em `js/firebase-config.js`, no lugar de cada `COLE_AQUI`.

## 7. Testar no computador (Live Server)
1. No VS Code, instale a extensão **Live Server** (Ritwick Dey).
2. **Abrir pasta** → escolha a pasta `canal-de-relatos`.
3. Clique com o botão direito em `index.html` → **Open with Live Server**.
4. Não abra o arquivo com duplo clique: os módulos JavaScript só funcionam por servidor (http).

## 8. Enviar para o GitHub (GitHub Desktop)
1. **File** → **Add local repository** → escolha a pasta do projeto. Se pedir, clique em **create a repository**.
2. Escreva uma mensagem (ex.: "Primeira versão") e clique em **Commit to main**.
3. Clique em **Publish repository**, **desmarque** "Keep this code private" (o repositório precisa ser **público**) e publique.

## 9. Ativar o GitHub Pages
1. No site do GitHub, abra o repositório → **Settings** → **Pages**.
2. Em **Build and deployment**: Source **Deploy from a branch**, Branch **main**, pasta **/ (root)** → **Save**.
3. Aguarde 1 a 2 minutos. O link será `https://SEU-USUARIO.github.io/NOME-DO-REPOSITORIO/`.

## 10. Autorizar o domínio no Firebase
1. **Authentication** → aba **Configurações** → **Domínios autorizados** → **Adicionar domínio**.
2. Digite `SEU-USUARIO.github.io` (só o domínio, sem o nome do repositório).

## 11. Restringir a chave de API (recomendado)
1. Acesse https://console.cloud.google.com → selecione o projeto do Firebase.
2. **APIs e serviços** → **Credenciais** → abra a chave de API do navegador ("Browser key").
3. **Restrições de aplicativos** → **Sites (referenciadores HTTP)** → adicione `https://SEU-USUARIO.github.io/*` e, para testes, `http://127.0.0.1:5500/*`. Salve.
Obs.: a chave do Firebase não é segredo; quem protege os dados são as regras do passo 3.

## 12. Checklist de testes
| Teste | Como verificar |
|---|---|
| Envio anônimo só com categoria e descrição | #relato → Anônimo → escolha categoria, escreva 10+ caracteres → Enviar. Aparece o protocolo. |
| Protocolo de 12 caracteres | O protocolo aparece como XXXX-XXXX-XXXX (sem I, O, 0, 1). |
| Consulta mostra só situação e mensagem | #acompanhar → digite o protocolo. Não aparece o texto do relato. |
| Protocolo inválido e inexistente | Digite `abc` e depois `AAAA-AAAA-AAAA`: a mensagem é a mesma. |
| Leitura negada sem login | Firestore → Regras → **Simulador de regras**: `get` em `relatos/qualquer` e `list` em `consulta_publica`, sem autenticação → negado. |
| Conta sem documento em admins | Crie outro usuário no Authentication sem documento em `admins` e tente entrar em #admin: aparece "Esta conta não tem permissão de administradora." |
| Atualização grava histórico com e-mail | #admin → Abrir → mude a situação → Salvar. O histórico mostra data, situação e seu e-mail. |
| Consulta reflete a atualização | Em #acompanhar, o protocolo mostra a nova situação e a mensagem. |
| Falha de rede não gera protocolo | No navegador (F12 → Network) marque **Offline** e envie: aparece "Nenhum protocolo foi gerado". |
| Honeypot não grava | No console (F12): `document.getElementById('site').value='x'` e envie. Mostra sucesso, mas nada é gravado no Firestore. |
| HTML aparece como texto | Envie `<b>teste</b><img src=x onerror=alert(1)>` no relato. No painel, aparece como texto, sem executar. |
| Exclusão apaga tudo | #admin → Abrir → Excluir. Confira no Firestore que sumiram o relato, a consulta e o histórico. |
| Sessão | Ao sair de #admin ou ficar 15 min parada, a sessão é encerrada. |

## Problemas comuns
- **Tela amarela "Firebase ainda não foi configurado"**: faltou colar o `firebaseConfig` (passo 6).
- **Página em branco ao abrir o arquivo**: abra pelo Live Server (passo 7).
- **"Não foi possível enviar" mesmo online**: as regras não foram publicadas (passo 3) ou o Firestore não foi criado.
- **Login dá "E-mail ou senha incorretos"**: confira se ativou E-mail/senha e se o usuário existe (passo 4).
- **Entra mas diz "sem permissão"**: o ID do documento em `admins` precisa ser exatamente o UID do usuário.
- **Painel não carrega os relatos**: confira se o documento `admins/UID` existe e se as regras foram publicadas.
- **GitHub Pages dá erro 404**: espere alguns minutos e confira se o repositório é público e se o Pages está em main / root.
- **Mudei o código e o site não atualizou**: faça novo **Commit** e **Push origin** no GitHub Desktop e atualize a página com Ctrl+F5.

## Limitações conhecidas
- O freio de 30 s, o bloqueio de 5 tentativas e a pausa de 1 min são feitos no navegador; servem contra uso acidental, não contra um ataque.
- Se a internet cair durante o envio, a escrita pode ficar na fila do Firebase e sincronizar depois, caso a página continue aberta. O protocolo não é mostrado nesse caso.
- Quem souber o protocolo pode ver a situação e a mensagem (por isso ele tem 12 caracteres aleatórios).
- O painel lista os 100 relatos mais recentes; os totais e os filtros valem para essa lista.
- O código não foi executado contra um projeto Firebase real; use o checklist acima para validar.
