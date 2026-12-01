const API_URL = 'http://localhost:3000/api/usuarios';

    const formulario = document.querySelector('#formUser');
    const tituloFormulario = document.querySelector('#titulo-formulario');
    const inputNome = document.querySelector('#input-nome');
    const inputIdade = document.querySelector('#input-idade');
    const inputCargo = document.querySelector('#input-cargo');
    const inputStatus = document.querySelector('#input-status');
    const botaoEnviar = document.querySelector('#botao-enviar');
    const botaoCancelar = document.querySelector('#botao-cancelar');
    const mensagem = document.querySelector('#mensagem');

    const formBusca = document.querySelector('#formBusca');
    const campoBusca = document.querySelector('#campo-busca');
    const filtroStatus = document.querySelector('#filtro-status');
    const botaoLimparBusca = document.querySelector('#botao-limpar-busca');
    const botaoAtualizar = document.querySelector('#botao-atualizar');
    const tbodyLista = document.querySelector('#lista');

    const modalExcluir = document.querySelector('#modal-excluir');
    const modalDescricao = document.querySelector('#modal-descricao');
    const botaoCancelarExcluir = document.querySelector('#botao-cancelar-excluir');
    const botaoConfirmarExcluir = document.querySelector('#botao-confirmar-excluir');

    let usuarios = [];
    let editandoId = null;
    let excluindoId = null;

    function obterHeaders() {
      const headers = {
        'content-type': 'application/json'
      };
      try {
        const token = localStorage.getItem('token');
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
      } catch (e) {}
      return headers;
    }

    function mostrarMensagem(texto, tipo = '') {
      mensagem.textContent = texto;
      mensagem.className = tipo;
    }

    function limparFormulario() {
      editandoId = null;
      formulario.reset();
      tituloFormulario.textContent = 'Novo usuário';
      botaoEnviar.textContent = 'Criar usuário';
      botaoCancelar.hidden = true;
    }

    function formatarData(valor) {
      if (!valor) return '—';
      const data = new Date(valor);
      if (Number.isNaN(data.getTime())) return String(valor);
      return data.toLocaleDateString('pt-BR');
    }

    function renderizarLista() {
      const termo = campoBusca.value.trim().toLowerCase();
      const statusFiltro = filtroStatus.value;

      const filtrados = usuarios.filter((u) => {
        const status = (u.status_conta ?? u.status ?? 'ativo').toLowerCase();
        const bateStatus = statusFiltro === 'todos' || status === statusFiltro;
        const bateTermo = !termo ||
          String(u.id ?? '').includes(termo) ||
          String(u.nome ?? '').toLowerCase().includes(termo) ||
          String(u.cargo ?? '').toLowerCase().includes(termo);
        return bateStatus && bateTermo;
      });

      tbodyLista.innerHTML = '';

      if (filtrados.length === 0) {
        const trVazio = document.createElement('tr');
        const tdVazio = document.createElement('td');
        tdVazio.colSpan = 7;
        tdVazio.style.textAlign = 'center';
        tdVazio.style.color = '#64748b';
        tdVazio.style.padding = '20px 10px';
        tdVazio.textContent = 'Nenhum usuário encontrado.';
        trVazio.appendChild(tdVazio);
        tbodyLista.appendChild(trVazio);
        return;
      }

      filtrados.forEach((u) => {
        const tr = document.createElement('tr');
        const status = (u.status_conta ?? u.status ?? 'ativo').toLowerCase();
        const badgeClasse = status === 'ativo' ? 'status-badge status-ativo' : 'status-badge status-inativo';
        const statusTexto = status === 'ativo' ? 'Ativo' : 'Inativo';
        const criadoEm = formatarData(u.criado_em ?? u.criadoEm ?? u.created_at ?? u.createdAt);

        tr.innerHTML =
          `<td>${u.id ?? '—'}</td>` +
          `<td></td>` +
          `<td>${u.idade !== '' && u.idade !== null && u.idade !== undefined ? u.idade : '—'}</td>` +
          `<td></td>` +
          `<td><span class="${badgeClasse}">${statusTexto}</span></td>` +
          `<td>${criadoEm}</td>` +
          `<td>` +
            `<div class="acoes-linha">` +
              `<button type="button" data-action="edit" data-id="${u.id}">Alterar</button>` +
              `<button type="button" class="excluir" data-action="delete" data-id="${u.id}">Excluir</button>` +
            `</div>` +
          `</td>`;

        tr.children[1].textContent = u.nome ?? '';
        tr.children[3].textContent = u.cargo ?? '';
        tbodyLista.appendChild(tr);
      });
    }

    // Buscar / Puxar (GET)
    async function carregarUsuarios() {
      try {
        const resposta = await fetch(API_URL, {
          method: 'GET',
          headers: obterHeaders()
        });
        if (!resposta.ok) {
          throw new Error(`Erro HTTP ${resposta.status}`);
        }
        const dados = await resposta.json();
        usuarios = Array.isArray(dados) ? dados : (dados.usuarios ?? dados.data ?? []);
        renderizarLista();
      } catch (erro) {
        console.error('Erro ao buscar usuários:', erro);
        mostrarMensagem('Não foi possível conectar à API em http://localhost:3000/api/usuarios.', 'erro');
        renderizarLista();
      }
    }

    // Cadastrar (POST) e Alterar (PUT)
    formulario.addEventListener('submit', async function (event) {
      event.preventDefault();
      const dados = new FormData(formulario);
      const user = {
        nome: dados.get('formnome'),
        idade: dados.get('formidade'),
        cargo: dados.get('formcargo'),
        status_conta: dados.get('formstatus')
      };

      console.log('usuario cadastrado: ',user); //Teste de captura do formulario

      const emEdicao = editandoId !== null;
      const url = emEdicao ? `${API_URL}/${editandoId}` : API_URL;
      const metodo = emEdicao ? 'PUT' : 'POST';

      try {
        const resposta = await fetch(url, {
          method: metodo,
          headers: obterHeaders(),
          body: JSON.stringify(user)
        });

        const sinal = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
          throw new Error(sinal.mensagem || sinal.error || `Erro HTTP ${resposta.status}`);
        }

        console.log(emEdicao ? 'usuario alterado' : 'usuario criado', sinal);
        mostrarMensagem(
          emEdicao ? `Usuário #${editandoId} alterado com sucesso.` : 'Usuário cadastrado com sucesso.',
          'sucesso'
        );
        limparFormulario();
        await carregarUsuarios();
      } catch (erro) {
        console.error('Erro ao salvar usuário:', erro);
        mostrarMensagem(`Erro ao salvar usuário: ${erro.message}`, 'erro');
      }
    });

    botaoCancelar.addEventListener('click', () => {
      limparFormulario();
      mostrarMensagem('Edição cancelada.');
    });

    // Buscar / Filtrar
    formBusca.addEventListener('submit', async (event) => {
      event.preventDefault();
      await carregarUsuarios();
    });

    campoBusca.addEventListener('input', renderizarLista);
    filtroStatus.addEventListener('change', renderizarLista);

    botaoLimparBusca.addEventListener('click', () => {
      campoBusca.value = '';
      filtroStatus.value = 'todos';
      renderizarLista();
      mostrarMensagem('Filtros limpos.');
    });

    botaoAtualizar.addEventListener('click', async () => {
      await carregarUsuarios();
      mostrarMensagem('Lista atualizada.');
    });

    // Ações da tabela (Alterar e Deletar)
    tbodyLista.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-action]');
      if (!btn) return;
      const id = btn.getAttribute('data-id');
      const action = btn.getAttribute('data-action');
      const usuario = usuarios.find((u) => String(u.id) === String(id));
      if (!usuario) return;

      if (action === 'edit') {
        editandoId = usuario.id;
        inputNome.value = usuario.nome ?? '';
        inputIdade.value = usuario.idade ?? '';
        inputCargo.value = usuario.cargo ?? '';
        inputStatus.value = (usuario.status_conta ?? usuario.status ?? 'ativo').toLowerCase();
        tituloFormulario.textContent = `Alterar usuário #${usuario.id}`;
        botaoEnviar.textContent = 'Salvar alterações';
        botaoCancelar.hidden = false;
        inputNome.focus();
        mostrarMensagem(`Editando usuário #${usuario.id}.`);
      } else if (action === 'delete') {
        excluindoId = usuario.id;
        modalDescricao.textContent = `Deseja realmente excluir "${usuario.nome}" (ID ${usuario.id})? Esta ação não pode ser desfeita.`;
        if (typeof modalExcluir.showModal === 'function') {
          modalExcluir.showModal();
        }
      }
    });

    botaoCancelarExcluir.addEventListener('click', () => {
      excluindoId = null;
      modalExcluir.close();
    });

    // Deletar (DELETE)
    botaoConfirmarExcluir.addEventListener('click', async () => {
      if (excluindoId === null) {
        modalExcluir.close();
        return;
      }

      try {
        const resposta = await fetch(`${API_URL}/${excluindoId}`, {
          method: 'DELETE',
          headers: obterHeaders()
        });

        const sinal = await resposta.json().catch(() => ({}));
        if (!resposta.ok) {
          throw new Error(sinal.mensagem || sinal.error || `Erro HTTP ${resposta.status}`);
        }

        console.log('usuario excluido', sinal);
        if (String(editandoId) === String(excluindoId)) {
          limparFormulario();
        }
        mostrarMensagem(`Usuário #${excluindoId} excluído com sucesso.`, 'sucesso');
        excluindoId = null;
        modalExcluir.close();
        await carregarUsuarios();
      } catch (erro) {
        console.error('Erro ao excluir usuário:', erro);
        mostrarMensagem(`Erro ao excluir usuário: ${erro.message}`, 'erro');
        modalExcluir.close();
      }
    });

    carregarUsuarios();