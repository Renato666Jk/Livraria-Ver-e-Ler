# 📚 Livraria Ver e Ler

> Plataforma completa para livrarias e bibliotecas: acervo, membros, empréstimos e movimentações em um só lugar.

## 🎯 Objetivo

Simplificar a administração diária de uma livraria/biblioteca, unindo backend de regras de negócio e interface moderna para administradores e usuários finais. Projeto criado para a **Livraria Ver e Ler**, do cliente e colaborador Sandro Gonçalves.

## ✨ O que o sistema faz

- **Gestão de acervo** — adicionar, editar, visualizar e remover livros.
- **Controle de membros** — cadastro e gerenciamento dos usuários associados.
- **Histórico de transações** — empréstimos, devoluções e status de cada item.
- **Busca inteligente** — pesquisa rápida de livros e membros.
- **Interface intuitiva** — visual moderno, limpo e focado em usabilidade.
- **Testes automatizados** — suíte em `tests/` e relatórios em `test_reports/`.

## 🛠️ Linguagem e tecnologias

| Camada | Tecnologia |
|---|---|
| Backend | Python (`backend/server.py`) |
| Frontend | React (Create React App + CRACO), JavaScript |
| Estilo | Tailwind CSS |
| Testes | Python (`backend_test.py`, `tests/`) |

## 📁 Estrutura

```text
backend/    API, banco de dados e regras de negócio (Python)
frontend/   Interface do usuário (React + Tailwind)
tests/      Testes automatizados
```

## 🚀 Como clonar e rodar

```bash
# HTTPS
git clone https://github.com/Renato666Jk/Livraria-Ver-e-Ler.git

# ou SSH
git clone git@github.com:Renato666Jk/Livraria-Ver-e-Ler.git

cd Livraria-Ver-e-Ler
```

Pré-requisitos: Git, Python 3 e Node.js.

```bash
# Backend
cd backend && pip install -r requirements.txt && python server.py

# Frontend (em outro terminal)
cd frontend && npm install && npm start
```

Frontend em `http://localhost:3000`.

Para atualizar sua cópia local depois: `git pull`.

## 👨‍💻 Autor

**Renato Machado** — desenvolvedor full-stack júnior e engenheiro de IA aplicada, de Porto Alegre (RS).

- GitHub: [@Renato666Jk](https://github.com/Renato666Jk)
- LinkedIn: [renatomachado8792](https://www.linkedin.com/in/renatomachado8792)
- Instagram: [@renatomachado199](https://www.instagram.com/renatomachado199)

## 📄 Licença e uso

Projeto autoral de Renato Machado. Uso pessoal/educacional; para uso comercial ou licenciamento, entre em contato com o autor.
