const crypto = require('crypto')
const fs = require('fs/promises')
const path = require('path')
const MongodbService = require(`${global.__basedir}/src/services/mongodb-service`)
const VectorService = require(`${global.__basedir}/src/services/vector-service`)
const OpenAIService = require(`${global.__basedir}/src/services/openai-service`)
const { answerGenerationSchema } = require(`${global.__basedir}/src/ia/schemas`)
const { answerGenerationWithPdfsInstructions } = require(`${global.__basedir}/src/ia/instructions`)
module.exports = async function runBotRagQuery({ userQuery, semanticAnswer, conversationId: requestedConversationId, origin }) {
  const conversationId = origin === 'telegram' ? null : requestedConversationId
  try {
    if (conversationId != null && (typeof conversationId !== 'string' || !conversationId.trim())) {
      return res.status(400).json({ error: 'Invalid conversation ID.' })
    }

    const mongodbService = new MongodbService({
      uri: process.env.MONGODB_URI,
      dbName: process.env.MONGODB_DB
    })

    let existingConversation = null
    let conversationFilter = null

    if (conversationId) {
      conversationFilter = mongodbService.isValidId(conversationId)
        ? { $or: [{ id: conversationId }, { _id: mongodbService.createId(conversationId) }] }
        : { id: conversationId }

      existingConversation = await mongodbService.getFirst('conversations', conversationFilter)

      if (!existingConversation) {
        return res.status(404).json({ error: 'Conversation not found' })
      }
    }

    const vectorService = new VectorService({
      clientOptions: {
        host: process.env.CHROMA_HOST || '127.0.0.1',
        port: Number(process.env.CHROMA_PORT || 8000),
        ssl: process.env.CHROMA_SSL === 'true'
      }
    })

    await vectorService.getCollection('publications')
    const result = await vectorService.query({ queryTexts: [userQuery], nResults: 10 })
    const candidatesByPath = new Map()

    for (const [queryIndex, metadatas] of (result.metadatas ?? []).entries()) {
      for (const [matchIndex, metadata] of (metadatas ?? []).entries()) {
        if (!metadata?.filepath) continue

        const filepath = path.resolve(metadata.filepath)

        if (path.extname(filepath).toLowerCase() !== '.pdf') continue

        if (!candidatesByPath.has(filepath)) {
          candidatesByPath.set(filepath, {
            id: `PDF${candidatesByPath.size + 1}`,
            filepath,
            filename: path.basename(filepath),
            matches: []
          })
        }

        candidatesByPath.get(filepath).matches.push({
          id: result.ids?.[queryIndex]?.[matchIndex] ?? null,
          page: metadata.page ?? null,
          keywords: result.documents?.[queryIndex]?.[matchIndex] ?? null,
          distance: result.distances?.[queryIndex]?.[matchIndex] ?? null
        })
      }
    }

    const candidates = [...candidatesByPath.values()]

    if (!candidates.length) {
      const data = {
        status: 'not_found',
        answer: 'No relevant documents were found for your query.',
        sources: [],
        responseId: crypto.randomUUID()
      }
      const now = new Date()
      const message = { ...data, userQuery, providerResponseId: null }
      const id = existingConversation
        ? existingConversation.id || existingConversation._id.toString()
        : crypto.randomUUID()
      const resume = existingConversation?.resume || 'No relevant documents'
      const tokens = existingConversation?.tokens || { inputTokens: 0, outputTokens: 0 }

      if (existingConversation) {
        const update = await mongodbService.updateOne('conversations', conversationFilter, {
          $push: { messages: message },
          $set: { updatedAt: now }
        })
        if (!update.matchedCount) {
          return res.status(404).json({ error: 'Conversation not found' })
        }
      } else {
        await mongodbService.insertOne('conversations', {
          id,
          resume,
          tokens,
          messages: [message],
          createdAt: now,
          updatedAt: now
        })
      }
      return data.answer
    }

    const stats = await Promise.all(
      candidates.map(candidate => fs.stat(candidate.filepath))
    )

    const maxBytes = 50_000_000
    const totalBytes = stats.reduce((sum, stat) => sum + stat.size, 0)

    if (
      stats.some(stat => stat.size >= maxBytes) ||
      totalBytes >= maxBytes
    ) {
      throw new Error(
        'Los PDF candidatos superan el límite de archivos de una petición. ' +
        'Es necesario procesarlos en grupos.'
      )
    }

    const attachments = await Promise.all(
      candidates.map(async candidate => {
        const buffer = await fs.readFile(candidate.filepath)

        return {
          type: 'input_file',
          filename: `${candidate.id}-${candidate.filename}`,
          file_data: `data:application/pdf;base64,${buffer.toString('base64')}`
        }
      })
    )

    const input = [{
      role: 'user',
      content: [
        {
          type: 'input_text',
          text: JSON.stringify({
            question: userQuery,
            candidates: candidates.map(candidate => ({
              id: candidate.id,
              filename: candidate.filename,
              attachment: `${candidate.id}-${candidate.filename}`,
              matches: candidate.matches
            }))
          })
        },
        ...attachments
      ]
    }]

    const messages = existingConversation?.messages || []
    const previousResponse = messages.findLast(message =>
      message.providerResponseId === undefined ? message.id : message.providerResponseId
    )
    const responseId = previousResponse?.providerResponseId || previousResponse?.id || null
    const openAIService = new OpenAIService({ responseId })
    const response = await openAIService.createResponse({
      input,
      model: process.env.OPENAI_MODEL || 'gpt-5.1',
      options: {
        reasoning: {
          effort: 'low'
        },
        store: true,
        instructions: answerGenerationWithPdfsInstructions,
        prompt_cache_key: 'answer-generation-v1',
        text: {
          format: {
            type: 'json_schema',
            name: 'answer-generation',
            strict: true,
            schema: answerGenerationSchema
          }
        },
      }
    })

    const parsedAnswer = JSON.parse(response.output_text)
    if (!response.id || typeof parsedAnswer.answer !== 'string' || !parsedAnswer.answer.trim()) {
      throw new Error('The model returned an invalid response.')
    }
    const message = { ...response, userQuery, responseId: response.id, providerResponseId: response.id }

    let inputTokens = response.usage?.input_tokens || 0
    let outputTokens = response.usage?.output_tokens || 0
    let currentConversationId = null
    let resume = null
    let totalTokens = null
    origin= 'telegram'

    if (existingConversation) {
      const update = await mongodbService.updateOne('conversations', conversationFilter, {
        $push: { 
          messages: message
         },
        $inc: {
          'tokens.inputTokens': inputTokens,
          'tokens.outputTokens': outputTokens
        },
        $set: { updatedAt: new Date() }
      })
      if (!update.matchedCount) {
        return res.status(404).json({ error: 'Conversation not found' })
      }

      currentConversationId = existingConversation.id || existingConversation._id.toString()
      resume = existingConversation.resume
      totalTokens = {
        inputTokens: (existingConversation.tokens?.inputTokens || 0) + inputTokens,
        outputTokens: (existingConversation.tokens?.outputTokens || 0) + outputTokens
      }
    } else {
      resume = parsedAnswer.resume?.trim() || userQuery.trim().split(/\s+/, 4).join(' ')
      currentConversationId = crypto.randomUUID()
      totalTokens = {
        inputTokens,
        outputTokens
      }

      await mongodbService.insertOne('conversations', {
        id: currentConversationId,
        resume,
        origin,
        tokens: totalTokens,
        messages: [
          message
        ],
        createdAt: new Date(),
        updatedAt: new Date()
      })

    }

    return parsedAnswer.answer

  } catch (error) {
    console.error('Error en runQuery:', error)
    return null
  }
}