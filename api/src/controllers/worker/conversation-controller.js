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
    const chats = await getDb().getCollection('conversations', {}, {
      projection: { resume: 1 },
      sort: { updatedAt: -1, _id: -1 },
      limit: 30
    })

    res.json(chats.map(chat => ({
      id: chat._id.toString(),
      name: chat.resume || 'Conversación sin título'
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
      _id: mongo.createId(id)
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