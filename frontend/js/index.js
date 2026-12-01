const API_USUARIOS = 'http://localhost:3000/api/usuarios';
const API_FEEDBACKS = 'http://localhost:3000/api/feedbacks';

// Navegação entre abas
const abaUsuarios = document.querySelector('#aba-usuarios');
const abaFeedbacks = document.querySelector('#aba-feedbacks');
const secaoUsuarios = document.querySelector('#secao-usuarios');
const secaoFeedbacks = document.querySelector('#secao-feedbacks');

// Elementos da seção de usuários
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

// Elementos da seção de feedbacks
const formFeedback = document.querySelector('#formFeedback');
const fbTituloFormulario = document.querySelector('#fb-titulo-formulario');
const fbEmissor = document.querySelector('#fb-emissor');
const fbReceptor = document.querySelector('#fb-receptor');
const fbTipo = document.querySelector('#fb-tipo');
const fbFato = document.querySelector('#fb-fato');
const fbDescricao = document.querySelector('#fb-descricao');
const fbBotaoEnviar = document.querySelector('#fb-botao-enviar');
const fbBotaoCancelar = document.querySelector('#fb-botao-cancelar');
const fbMensagem = document.querySelector('#fb-mensagem');

const fbFormBusca = document.querySelector('#fb-formBusca');
const fbCampoBusca = document.querySelector('#fb-campo-busca');
const fbFiltroTipo = document.querySelector('#fb-filtro-tipo');
const fbBotaoLimparBusca = document.querySelector('#fb-botao-limpar-busca');
const fbBotaoAtualizar = document.querySelector('#fb-botao-atualizar');
const fbTbodyLista = document.querySelector('#fb-lista');

// Modal compartilhado de exclusão
const modalExcluir = document.querySelector('#modal-excluir');
const modalTitulo = document.querySelector('#modal-titulo');
const modalDescricao = document.querySelector('#modal-descricao');
const botaoCancelarExcluir = document.querySelector('#botao-cancelar-excluir');
const botaoConfirmarExcluir = document.querySelector('#botao-confirmar-excluir');

let usuarios = [];
let feedbacks = [];
let editandoId = null;
let editandoFeedbackId = null;
let excluindoAlvo = null;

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

async function requisicaoJson(url, opcoes = {}) {
  const resposta = await fetch(url, {
    ...opcoes,
    headers: { ...obterHeaders(), ...opcoes.headers }
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.mensagem || dados.error || `Erro HTTP ${resposta.status}`);
  }
  return dados;
}

function mostrarMensagem(elemento, texto, tipo = '') {
  elemento.textContent = texto;
  elemento.className = tipo ? `mensagem ${tipo}` : 'mensagem';
}

function formatarData(valor) {
  if (!valor) return '—';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return data.toLocaleDateString('pt-BR');
}

function criarLinhaVazia(colunas, texto) {
  const tr = document.createElement('tr');
  const td = document.createElement('td');
  td.colSpan = colunas;
  td.style.textAlign = 'center';
  td.style.color = '#64748b';
  td.style.padding = '20px 10px';
  td.textContent = texto;
  tr.appendChild(td);
  return tr;
}

function trocarAba(aba) {
  const mostrandoUsuarios = aba === 'usuarios';
  abaUsuarios.classList.toggle('ativa', mostrandoUsuarios);
  abaFeedbacks.classList.toggle('ativa', !mostrandoUsuarios);
  secaoUsuarios.hidden = !mostrandoUsuarios;
  secaoFeedbacks.hidden = mostrandoUsuarios;
}

abaUsuarios.addEventListener('click', () => trocarAba('usuarios'));
abaFeedbacks.addEventListener('click', () => {
  trocarAba('feedbacks');
  atualizarSelectsFeedback();
});

// ==========================================
// CRUD de Usuários
// ==========================================

function limparFormulario() {
  editandoId = null;
  formulario.reset();
  tituloFormulario.textContent = 'Novo usuário';
  botaoEnviar.textContent = 'Criar usuário';
  botaoCancelar.hidden = true;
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
    tbodyLista.appendChild(criarLinhaVazia(7, 'Nenhum usuário encontrado.'));
    return;
  }

  filtrados.forEach((u) => {
    const tr = document.createElement('tr');
    const status = (u.status_conta ?? u.status ?? 'ativo').toLowerCase();
    const badgeClasse = status === 'ativo' ? 'badge status-ativo' : 'badge status-inativo';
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

async function carregarUsuarios() {
  try {
    const dados = await requisicaoJson(API_USUARIOS, { method: 'GET' });
    usuarios = Array.isArray(dados) ? dados : (dados.usuarios ?? dados.data ?? []);
  } catch (erro) {
    console.error('Erro ao buscar usuários:', erro);
    mostrarMensagem(mensagem, `Não foi possível conectar à API em ${API_USUARIOS}.`, 'erro');
  }
  renderizarLista();
  atualizarSelectsFeedback();
}

formulario.addEventListener('submit', async function (event) {
  event.preventDefault();
  const dados = new FormData(formulario);
  const user = {
    nome: dados.get('formnome'),
    idade: dados.get('formidade'),
    cargo: dados.get('formcargo'),
    status_conta: dados.get('formstatus')
  };

  const emEdicao = editandoId !== null;
  const url = emEdicao ? `${API_USUARIOS}/${editandoId}` : API_USUARIOS;
  const metodo = emEdicao ? 'PUT' : 'POST';

  try {
    await requisicaoJson(url, {
      method: metodo,
      body: JSON.stringify(user)
    });

    mostrarMensagem(
      mensagem,
      emEdicao ? `Usuário #${editandoId} alterado com sucesso.` : 'Usuário cadastrado com sucesso.',
      'sucesso'
    );
    limparFormulario();
    await carregarUsuarios();
    await carregarFeedbacks();
  } catch (erro) {
    console.error('Erro ao salvar usuário:', erro);
    mostrarMensagem(mensagem, `Erro ao salvar usuário: ${erro.message}`, 'erro');
  }
});

botaoCancelar.addEventListener('click', () => {
  limparFormulario();
  mostrarMensagem(mensagem, 'Edição cancelada.');
});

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
  mostrarMensagem(mensagem, 'Filtros limpos.');
});

botaoAtualizar.addEventListener('click', async () => {
  await carregarUsuarios();
  mostrarMensagem(mensagem, 'Lista atualizada.');
});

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
    mostrarMensagem(mensagem, `Editando usuário #${usuario.id}.`);
  } else if (action === 'delete') {
    excluindoAlvo = { tipo: 'usuario', id: usuario.id };
    modalTitulo.textContent = 'Excluir usuário?';
    modalDescricao.textContent = `Deseja realmente excluir "${usuario.nome}" (ID ${usuario.id})? Os feedbacks ligados a ele também serão removidos.`;
    if (typeof modalExcluir.showModal === 'function') {
      modalExcluir.showModal();
    }
  }
});

// ==========================================
// CRUD de Feedbacks (somente usuários ativos)
// ==========================================

function preencherSelectAtivos(select, ativos, valorAtual) {
  select.innerHTML = '';

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = 'Selecione um usuário ativo...';
  select.appendChild(placeholder);

  ativos.forEach((u) => {
    const opt = document.createElement('option');
    opt.value = String(u.id);
    opt.textContent = `${u.nome} (${u.cargo})`;
    select.appendChild(opt);
  });

  if (valorAtual && ativos.some((u) => String(u.id) === String(valorAtual))) {
    select.value = String(valorAtual);
  }
}

function atualizarSelectsFeedback() {
  const ativos = usuarios.filter((u) => (u.status_conta ?? '').toLowerCase() === 'ativo');
  const emissorAtual = fbEmissor.value;
  const receptorAtual = fbReceptor.value;

  preencherSelectAtivos(fbEmissor, ativos, emissorAtual);
  preencherSelectAtivos(fbReceptor, ativos, receptorAtual);

  const MSG_FALTAM_ATIVOS = 'Cadastre pelo menos 2 usuários com status ativo para enviar feedbacks.';
  const faltamAtivos = ativos.length < 2;
  fbBotaoEnviar.disabled = faltamAtivos;
  if (faltamAtivos && !secaoFeedbacks.hidden) {
    mostrarMensagem(fbMensagem, MSG_FALTAM_ATIVOS, 'erro');
  } else if (!faltamAtivos && fbMensagem.textContent === MSG_FALTAM_ATIVOS) {
    mostrarMensagem(fbMensagem, '');
  }
}

function limparFormularioFeedback() {
  editandoFeedbackId = null;
  formFeedback.reset();
  fbTituloFormulario.textContent = 'Novo feedback';
  fbBotaoEnviar.textContent = 'Enviar feedback';
  fbBotaoCancelar.hidden = true;
}

function renderizarFeedbacks() {
  const termo = fbCampoBusca.value.trim().toLowerCase();
  const tipoFiltro = fbFiltroTipo.value;

  const filtrados = feedbacks.filter((fb) => {
    const tipo = (fb.tipo ?? '').toLowerCase();
    const bateTipo = tipoFiltro === 'todos' || tipo === tipoFiltro;
    const bateTermo = !termo ||
      String(fb.id_feedback ?? '').includes(termo) ||
      String(fb.emissor_nome ?? '').toLowerCase().includes(termo) ||
      String(fb.receptor_nome ?? '').toLowerCase().includes(termo) ||
      String(fb.fato ?? '').toLowerCase().includes(termo) ||
      String(fb.descricao ?? '').toLowerCase().includes(termo);
    return bateTipo && bateTermo;
  });

  fbTbodyLista.innerHTML = '';

  if (filtrados.length === 0) {
    fbTbodyLista.appendChild(criarLinhaVazia(8, 'Nenhum feedback encontrado.'));
    return;
  }

  filtrados.forEach((fb) => {
    const tr = document.createElement('tr');
    const tipo = (fb.tipo ?? 'positivo').toLowerCase();
    const badgeClasse = tipo === 'positivo' ? 'badge tipo-positivo' : 'badge tipo-construtivo';
    const tipoTexto = tipo === 'positivo' ? 'Positivo' : 'Construtivo';

    tr.innerHTML =
      `<td>${fb.id_feedback ?? '—'}</td>` +
      `<td></td>` +
      `<td></td>` +
      `<td><span class="${badgeClasse}">${tipoTexto}</span></td>` +
      `<td class="texto-quebra"></td>` +
      `<td class="texto-quebra"></td>` +
      `<td>${formatarData(fb.data_emissao)}</td>` +
      `<td>` +
        `<div class="acoes-linha">` +
          `<button type="button" data-action="edit" data-id="${fb.id_feedback}">Alterar</button>` +
          `<button type="button" class="excluir" data-action="delete" data-id="${fb.id_feedback}">Excluir</button>` +
        `</div>` +
      `</td>`;

    tr.children[1].textContent = fb.emissor_nome ?? '';
    tr.children[2].textContent = fb.receptor_nome ?? '';
    tr.children[4].textContent = fb.fato || '—';
    tr.children[5].textContent = fb.descricao ?? '';
    fbTbodyLista.appendChild(tr);
  });
}

async function carregarFeedbacks() {
  try {
    const dados = await requisicaoJson(API_FEEDBACKS, { method: 'GET' });
    feedbacks = Array.isArray(dados) ? dados : [];
  } catch (erro) {
    console.error('Erro ao buscar feedbacks:', erro);
    mostrarMensagem(fbMensagem, `Não foi possível conectar à API em ${API_FEEDBACKS}.`, 'erro');
  }
  renderizarFeedbacks();
}

formFeedback.addEventListener('submit', async (event) => {
  event.preventDefault();
  const dados = new FormData(formFeedback);
  const payload = {
    id_emissor: dados.get('id_emissor'),
    id_receptor: dados.get('id_receptor'),
    tipo: dados.get('tipo'),
    fato: dados.get('fato'),
    descricao: dados.get('descricao')
  };

  if (payload.id_emissor && payload.id_emissor === payload.id_receptor) {
    mostrarMensagem(fbMensagem, 'O emissor deve ser diferente do receptor.', 'erro');
    return;
  }

  const emEdicao = editandoFeedbackId !== null;
  const url = emEdicao ? `${API_FEEDBACKS}/${editandoFeedbackId}` : API_FEEDBACKS;
  const metodo = emEdicao ? 'PUT' : 'POST';

  try {
    await requisicaoJson(url, {
      method: metodo,
      body: JSON.stringify(payload)
    });

    mostrarMensagem(
      fbMensagem,
      emEdicao ? `Feedback #${editandoFeedbackId} alterado com sucesso.` : 'Feedback enviado com sucesso.',
      'sucesso'
    );
    limparFormularioFeedback();
    await carregarFeedbacks();
  } catch (erro) {
    console.error('Erro ao salvar feedback:', erro);
    mostrarMensagem(fbMensagem, `Erro ao salvar feedback: ${erro.message}`, 'erro');
  }
});

fbBotaoCancelar.addEventListener('click', () => {
  limparFormularioFeedback();
  mostrarMensagem(fbMensagem, 'Edição cancelada.');
});

fbFormBusca.addEventListener('submit', async (event) => {
  event.preventDefault();
  await carregarFeedbacks();
});

fbCampoBusca.addEventListener('input', renderizarFeedbacks);
fbFiltroTipo.addEventListener('change', renderizarFeedbacks);

fbBotaoLimparBusca.addEventListener('click', () => {
  fbCampoBusca.value = '';
  fbFiltroTipo.value = 'todos';
  renderizarFeedbacks();
  mostrarMensagem(fbMensagem, 'Filtros limpos.');
});

fbBotaoAtualizar.addEventListener('click', async () => {
  await carregarFeedbacks();
  mostrarMensagem(fbMensagem, 'Lista atualizada.');
});

fbTbodyLista.addEventListener('click', (event) => {
  const btn = event.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.getAttribute('data-id');
  const action = btn.getAttribute('data-action');
  const fb = feedbacks.find((item) => String(item.id_feedback) === String(id));
  if (!fb) return;

  if (action === 'edit') {
    editandoFeedbackId = fb.id_feedback;
    atualizarSelectsFeedback();
    fbEmissor.value = String(fb.id_emissor);
    fbReceptor.value = String(fb.id_receptor);
    fbTipo.value = (fb.tipo ?? 'positivo').toLowerCase();
    fbFato.value = fb.fato ?? '';
    fbDescricao.value = fb.descricao ?? '';
    fbTituloFormulario.textContent = `Alterar feedback #${fb.id_feedback}`;
    fbBotaoEnviar.textContent = 'Salvar alterações';
    fbBotaoCancelar.hidden = false;

    if (!fbEmissor.value || !fbReceptor.value) {
      mostrarMensagem(
        fbMensagem,
        'Um dos usuários deste feedback está inativo; selecione apenas usuários ativos.',
        'erro'
      );
    } else {
      mostrarMensagem(fbMensagem, `Editando feedback #${fb.id_feedback}.`);
    }
    fbDescricao.focus();
  } else if (action === 'delete') {
    excluindoAlvo = { tipo: 'feedback', id: fb.id_feedback };
    modalTitulo.textContent = 'Excluir feedback?';
    modalDescricao.textContent = `Deseja realmente excluir o feedback #${fb.id_feedback} de "${fb.emissor_nome}" para "${fb.receptor_nome}"?`;
    if (typeof modalExcluir.showModal === 'function') {
      modalExcluir.showModal();
    }
  }
});

// ==========================================
// Modal de confirmação de exclusão
// ==========================================

botaoCancelarExcluir.addEventListener('click', () => {
  excluindoAlvo = null;
  modalExcluir.close();
});

botaoConfirmarExcluir.addEventListener('click', async () => {
  if (!excluindoAlvo) {
    modalExcluir.close();
    return;
  }

  const { tipo, id } = excluindoAlvo;
  const ehUsuario = tipo === 'usuario';
  const url = ehUsuario ? `${API_USUARIOS}/${id}` : `${API_FEEDBACKS}/${id}`;

  try {
    await requisicaoJson(url, { method: 'DELETE' });

    if (ehUsuario) {
      if (String(editandoId) === String(id)) limparFormulario();
      mostrarMensagem(mensagem, `Usuário #${id} excluído com sucesso.`, 'sucesso');
      await carregarUsuarios();
      await carregarFeedbacks();
    } else {
      if (String(editandoFeedbackId) === String(id)) limparFormularioFeedback();
      mostrarMensagem(fbMensagem, `Feedback #${id} excluído com sucesso.`, 'sucesso');
      await carregarFeedbacks();
    }

    excluindoAlvo = null;
    modalExcluir.close();
  } catch (erro) {
    console.error('Erro ao excluir registro:', erro);
    const destinoMsg = ehUsuario ? mensagem : fbMensagem;
    mostrarMensagem(destinoMsg, `Erro ao excluir: ${erro.message}`, 'erro');
    modalExcluir.close();
  }
});

carregarUsuarios();
carregarFeedbacks();
