const OpenAI = require("openai")
const MongodbService = require('../../services/mongodb-service')

let db
function getDb() {
  db ??= new MongodbService({
    uri: process.env.MONGODB_URI,
    dbName: process.env.MONGODB_DB
  })
  return db
}

exports.findAll = async (req, res, next) => {
  try {
    const chats = await getDb().getCollection('conversations', { deletedAt: null }, {
      projection: { resume: 1 },
      sort: { updatedAt: -1, _id: -1 },
      limit: 30
    })

    res.json(chats.map(chat => ({
      id: chat._id.toString(),
      name: chat.name|| chat.resume || 'Conversación sin título'
    })))
  } catch (error) {
    next(error)
  }
}

function readStoredAnswer(turn) {
  const text = turn.output_text || (turn.output ?? [])
    .filter(item => item.type === 'message')
    .flatMap(item => item.content ?? [])
    .filter(item => item.type === 'output_text')
    .map(item => item.text)
    .join('')

  try {
    return JSON.parse(text)?.answer
  } catch {
    return null
  }
}

exports.findById = async (req, res, next) => {
  try {
    const { id } = req.params
    if (!/^[a-f0-9]{24}$/i.test(id)) return res.sendStatus(400)

    const mongo = getDb()
    const chat = await mongo.getFirst('conversations', {
      _id: mongo.createId(id),
      deletedAt: null
    })
    if (!chat) return res.sendStatus(404)

    const turns = chat.messages ?? []
    const messages = turns.flatMap(turn => {
      const answer = readStoredAnswer(turn)
      const items = []

      if (typeof turn.userQuery === 'string') {
        items.push({ text: turn.userQuery, type: 'user' })
      }
      if (typeof answer === 'string') {
        items.push({ text: answer, type: 'assistant' })
      }

      return items
    })

    res.json({
      conversationId: chat._id.toString(),
      responseId: turns.at(-1)?.id,
      tokens: chat.tokens,
      messages
    })
  } catch (error) {
    next(error)
  }
}

const localAddresses = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1'])
const localOrigins = /^https?:\/\/(?:dev-muthed\.com|localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i

exports.remove = async (req, res, next) => {
  const origin = req.get('origin')
  if (
    process.env.MUTHED_LOCAL_CHAT_DELETE !== 'true' ||
    process.env.NODE_ENV === 'production' ||
    !localAddresses.has(req.socket.remoteAddress) ||
    (origin && !localOrigins.test(origin))
  ) {
    return res.sendStatus(403)
  }

  const { id } = req.params
  if (!/^[a-f0-9]{24}$/i.test(id)) return res.sendStatus(400)

  try {
    const mongo = getDb()
    await mongo.updateOne(
      'conversations',
      { _id: mongo.createId(id), deletedAt: null },
      { $currentDate: { deletedAt: true } }
    )
    res.status(204).end()
  } catch (error) {
    next(error)
  }
}

exports.update = async (req, res, next) => {
  const origin = req.get('origin')
  if (
    process.env.NODE_ENV === 'production' ||
    !localAddresses.has(req.socket.remoteAddress) ||
    (origin && !localOrigins.test(origin))
  ) {
    return res.sendStatus(403)
  }

  const { id } = req.params
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : ''

  if (!/^[a-f0-9]{24}$/i.test(id) || !name) {
    return res.sendStatus(400)
  }

  try {
    const mongo = getDb()
    const result = await mongo.updateOne(
      'conversations',
      { _id: mongo.createId(id), deletedAt: null },
      { $set: { name } }
    )

    if (result.matchedCount === 0) return res.sendStatus(404)
    return res.status(204).end()
  } catch (error) {
    next(error)
  }
  
}