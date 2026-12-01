import 'dotenv/config'
import { fileURLToPath } from 'url'
import express from 'express'
import cors from 'cors'
import { pool } from './db/pool.js'
import { criarTabelas, explicarErroDeConexao } from './db/tabelas.js'

const app = express()
const porta = Number(process.env.PORT) || 3000
const pastaSite = fileURLToPath(new URL('../frontend', import.meta.url))

app.use(cors())
app.use(express.json())
app.use(express.static(pastaSite))

// Queries SQL das operações CRUD da tabela usuarios
const SQL_LISTAR_USUARIOS = `
  SELECT id, nome, idade, cargo, status_conta, criado_em
  FROM usuarios
  ORDER BY id DESC
`

const SQL_INSERIR_USUARIO = `
  INSERT INTO usuarios (nome, idade, cargo, status_conta)
  VALUES ($1, $2, $3, $4)
  RETURNING *
`

const SQL_ATUALIZAR_USUARIO = `
  UPDATE usuarios
  SET nome = $1, idade = $2, cargo = $3, status_conta = $4
  WHERE id = $5
  RETURNING *
`

const SQL_DELETAR_USUARIO = `
  DELETE FROM usuarios
  WHERE id = $1
`

// Queries SQL das operações CRUD da tabela feedback
const SQL_LISTAR_FEEDBACKS = `
  SELECT
    f.id_feedback,
    f.tipo,
    f.descricao,
    f.fato,
    f.data_emissao,
    f.id_emissor,
    emissor.nome AS emissor_nome,
    f.id_receptor,
    receptor.nome AS receptor_nome
  FROM feedback f
  JOIN usuarios emissor ON emissor.id = f.id_emissor
  JOIN usuarios receptor ON receptor.id = f.id_receptor
  ORDER BY f.id_feedback DESC
`

const SQL_BUSCAR_USUARIOS_FEEDBACK = `
  SELECT id, status_conta
  FROM usuarios
  WHERE id IN ($1, $2)
`

const SQL_INSERIR_FEEDBACK = `
  INSERT INTO feedback (tipo, descricao, fato, id_emissor, id_receptor)
  VALUES ($1, $2, $3, $4, $5)
  RETURNING *
`

const SQL_ATUALIZAR_FEEDBACK = `
  UPDATE feedback
  SET tipo = $1, descricao = $2, fato = $3, id_emissor = $4, id_receptor = $5
  WHERE id_feedback = $6
  RETURNING *
`

const SQL_DELETAR_FEEDBACK = `
  DELETE FROM feedback
  WHERE id_feedback = $1
`

/** Valida e organiza os dados enviados pelo formulário de usuário. */
function validarUsuario(body) {
  const nome = String(body?.nome ?? '').trim()
  const cargo = String(body?.cargo ?? '').trim()
  const statusConta = String(body?.status_conta ?? 'ativo').trim().toLowerCase()
  const idadeTexto = body?.idade

  if (!nome) return { erro: 'Informe o nome do usuário.' }
  if (nome.length > 50) return { erro: 'O nome deve ter no máximo 50 caracteres.' }
  if (!cargo) return { erro: 'Informe o cargo do usuário.' }
  if (cargo.length > 50) return { erro: 'O cargo deve ter no máximo 50 caracteres.' }
  if (statusConta !== 'ativo' && statusConta !== 'inativo') {
    return { erro: 'Status inválido. Use "ativo" ou "inativo".' }
  }

  let idade = null
  if (idadeTexto !== '' && idadeTexto !== null && idadeTexto !== undefined) {
    const numero = Number(idadeTexto)
    if (!Number.isInteger(numero) || numero < 0) {
      return { erro: 'Informe uma idade inteira válida.' }
    }
    idade = numero
  }

  return {
    usuario: { nome, idade, cargo, status_conta: statusConta }
  }
}

/** Valida e organiza os dados enviados pelo formulário de feedback. */
function validarFeedback(body) {
  const tipo = String(body?.tipo ?? '').trim().toLowerCase()
  const descricao = String(body?.descricao ?? '').trim()
  const fatoTexto = String(body?.fato ?? '').trim()
  const idEmissor = pegarId(body?.id_emissor)
  const idReceptor = pegarId(body?.id_receptor)

  if (tipo !== 'positivo' && tipo !== 'construtivo') {
    return { erro: 'Tipo inválido. Use "positivo" ou "construtivo".' }
  }
  if (!descricao) return { erro: 'Informe a descrição do feedback.' }
  if (!idEmissor || !idReceptor) {
    return { erro: 'Selecione o emissor e o receptor.' }
  }
  if (idEmissor === idReceptor) {
    return { erro: 'O emissor deve ser diferente do receptor.' }
  }

  return {
    feedback: {
      tipo,
      descricao,
      fato: fatoTexto || null,
      id_emissor: idEmissor,
      id_receptor: idReceptor
    }
  }
}

/** Garante no banco que emissor e receptor existem e estão ativos. */
async function verificarUsuariosAtivos(idEmissor, idReceptor) {
  const resultado = await pool.query(SQL_BUSCAR_USUARIOS_FEEDBACK, [idEmissor, idReceptor])
  const emissor = resultado.rows.find((u) => u.id === idEmissor)
  const receptor = resultado.rows.find((u) => u.id === idReceptor)

  if (!emissor || !receptor) return 'Emissor ou receptor não encontrado.'
  if (emissor.status_conta !== 'ativo') return 'Usuário inativo não pode enviar feedback.'
  if (receptor.status_conta !== 'ativo') return 'Usuário inativo não pode receber feedback.'
  return null
}

/** Converte o ID da URL para número inteiro positivo ou retorna null. */
function pegarId(parametro) {
  const id = Number(parametro)
  return Number.isInteger(id) && id > 0 ? id : null
}

// Rotas de usuários
app.get('/api/usuarios', async (req, res) => {
  try {
    const resultado = await pool.query(SQL_LISTAR_USUARIOS)
    res.json(resultado.rows)
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao listar usuários.' })
  }
})

app.post('/api/usuarios', async (req, res) => {
  const { usuario, erro } = validarUsuario(req.body)
  if (erro) return res.status(400).json({ mensagem: erro })

  try {
    const valores = [usuario.nome, usuario.idade, usuario.cargo, usuario.status_conta]
    const resultado = await pool.query(SQL_INSERIR_USUARIO, valores)
    res.status(201).json(resultado.rows[0])
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao cadastrar usuário.' })
  }
})

app.put('/api/usuarios/:id', async (req, res) => {
  const id = pegarId(req.params.id)
  if (!id) return res.status(400).json({ mensagem: 'ID inválido.' })

  const { usuario, erro } = validarUsuario(req.body)
  if (erro) return res.status(400).json({ mensagem: erro })

  try {
    const valores = [usuario.nome, usuario.idade, usuario.cargo, usuario.status_conta, id]
    const resultado = await pool.query(SQL_ATUALIZAR_USUARIO, valores)
    if (!resultado.rows.length) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' })
    }
    res.json(resultado.rows[0])
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao atualizar usuário.' })
  }
})

app.delete('/api/usuarios/:id', async (req, res) => {
  const id = pegarId(req.params.id)
  if (!id) return res.status(400).json({ mensagem: 'ID inválido.' })

  try {
    const resultado = await pool.query(SQL_DELETAR_USUARIO, [id])
    if (!resultado.rowCount) {
      return res.status(404).json({ mensagem: 'Usuário não encontrado.' })
    }
    res.json({ id })
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao excluir usuário.' })
  }
})

// Rotas de feedbacks
app.get('/api/feedbacks', async (req, res) => {
  try {
    const resultado = await pool.query(SQL_LISTAR_FEEDBACKS)
    res.json(resultado.rows)
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao listar feedbacks.' })
  }
})

app.post('/api/feedbacks', async (req, res) => {
  const { feedback, erro } = validarFeedback(req.body)
  if (erro) return res.status(400).json({ mensagem: erro })

  try {
    const erroUsuarios = await verificarUsuariosAtivos(feedback.id_emissor, feedback.id_receptor)
    if (erroUsuarios) return res.status(400).json({ mensagem: erroUsuarios })

    const valores = [
      feedback.tipo,
      feedback.descricao,
      feedback.fato,
      feedback.id_emissor,
      feedback.id_receptor
    ]
    const resultado = await pool.query(SQL_INSERIR_FEEDBACK, valores)
    res.status(201).json(resultado.rows[0])
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao cadastrar feedback.' })
  }
})

app.put('/api/feedbacks/:id', async (req, res) => {
  const id = pegarId(req.params.id)
  if (!id) return res.status(400).json({ mensagem: 'ID inválido.' })

  const { feedback, erro } = validarFeedback(req.body)
  if (erro) return res.status(400).json({ mensagem: erro })

  try {
    const erroUsuarios = await verificarUsuariosAtivos(feedback.id_emissor, feedback.id_receptor)
    if (erroUsuarios) return res.status(400).json({ mensagem: erroUsuarios })

    const valores = [
      feedback.tipo,
      feedback.descricao,
      feedback.fato,
      feedback.id_emissor,
      feedback.id_receptor,
      id
    ]
    const resultado = await pool.query(SQL_ATUALIZAR_FEEDBACK, valores)
    if (!resultado.rows.length) {
      return res.status(404).json({ mensagem: 'Feedback não encontrado.' })
    }
    res.json(resultado.rows[0])
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao atualizar feedback.' })
  }
})

app.delete('/api/feedbacks/:id', async (req, res) => {
  const id = pegarId(req.params.id)
  if (!id) return res.status(400).json({ mensagem: 'ID inválido.' })

  try {
    const resultado = await pool.query(SQL_DELETAR_FEEDBACK, [id])
    if (!resultado.rowCount) {
      return res.status(404).json({ mensagem: 'Feedback não encontrado.' })
    }
    res.json({ id })
  } catch (erroBanco) {
    console.error(erroBanco)
    res.status(500).json({ mensagem: 'Erro ao excluir feedback.' })
  }
})

try {
  await criarTabelas()
} catch (erro) {
  console.error(`Não foi possível preparar o banco: ${explicarErroDeConexao(erro)}`)
  process.exit(1)
}

app.listen(porta, () => {
  console.log(`Banco "${process.env.DB_NAME}" pronto. Servidor rodando em http://localhost:${porta}`)
})
