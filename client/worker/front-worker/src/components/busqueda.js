export default (() => {
  class Busqueda extends HTMLElement {

    constructor() {
      super()
      this.shadow = this.attachShadow({ mode: 'open' })
      this.chats = []
      this.currentChat = null
      this.pendingChats = new Set()
      this.deletingChats = new Set()
      this.renamingChats = new Set()
      this.historySelection = null
      this.selectChat = event => this.openChat(event.detail.id)
      this.requestChatDeletion = event => this.deleteChat(event.detail.id)
      this.requestChatRename = event => this.renameChat(event.detail.id, event.detail.name)
      this.newChat = () => {
        this.historySelection = null
        this.showChat(null)
      }
      this.sendHistory = () => {
        document.dispatchEvent(new CustomEvent('chat-history-changed', {
          detail: {
            chats: this.chats.map(chat => {
              const canEdit = !this.pendingChats.has(chat) && !this.deletingChats.has(chat) && !this.renamingChats.has(chat)
              return {
                id: chat.id,
                name: chat.name,
                canDelete: canEdit,
                canRename: canEdit && Boolean(chat.conversationId)
              }
            }),
            activeId: this.currentChat?.id
          }
        }))
      }
    }

      connectedCallback() {
      this.render()
      document.addEventListener('chat-selected', this.selectChat)
      document.addEventListener('chat-delete-request', this.requestChatDeletion)
      document.addEventListener('chat-rename-request', this.requestChatRename)
      document.addEventListener('chat-new', this.newChat)
      document.addEventListener('chat-history-request', this.sendHistory)
      this.showChat(this.currentChat)
      this.loadRecentChats()
    }

    disconnectedCallback() {
      this.historySelection = null
      document.removeEventListener('chat-selected', this.selectChat)
      document.removeEventListener('chat-delete-request', this.requestChatDeletion)
      document.removeEventListener('chat-rename-request', this.requestChatRename)
      document.removeEventListener('chat-new', this.newChat)
      document.removeEventListener('chat-history-request', this.sendHistory)
    }

    async loadRecentChats() {
      const request = Symbol()
      this.historyRequest = request
      try {
        const result = await fetch(conversationsUrl)
        if (!result.ok) throw new Error(`HTTP ${result.status}`)
        const recentChats = await result.json()
        if (request !== this.historyRequest || !this.isConnected || !Array.isArray(recentChats)) return

        const knownIds = new Set(this.chats.map(chat => chat.conversationId))
        for (const { id, name } of recentChats) {
          if (typeof id !== 'string' || !id || typeof name !== 'string' || knownIds.has(id)) continue
          this.chats.push({ id, name, conversationId: id })
          knownIds.add(id)
        }
        this.sendHistory()
      } catch (error) {
        console.error('No se pudo cargar el historial', error)
      }
    }

    async openChat(id) {
      const selection = Symbol()
      this.historySelection = selection
      const chat = this.chats.find(item => item.id === id)
      if (!chat || chat === this.currentChat) return

      try {
        if (!chat.messages) {
          const result = await fetch(`${conversationsUrl}/${encodeURIComponent(chat.conversationId)}`)
          if (!result.ok) throw new Error(`HTTP ${result.status}`)
          const detail = await result.json()
          if (this.historySelection !== selection || !this.chats.includes(chat)) return
          if (detail?.conversationId !== chat.conversationId || !Array.isArray(detail.messages)) {
            throw new Error('La API no devolvi\u00f3 una conversaci\u00f3n v\u00e1lida')
          }

          chat.messages = detail.messages
          chat.responseId = detail.responseId
          chat.tokens = readTokenTotals(detail.tokens)
        }
        this.showChat(chat)
      } catch (error) {
        if (this.historySelection === selection) {
          console.error('No se pudo abrir la conversaci\u00f3n', error)
        }
      }
    }

    async renameChat(id, name) {
      const chat = this.chats.find(item => item.id === id)
      if (!chat?.conversationId || this.pendingChats.has(chat) || this.deletingChats.has(chat) || this.renamingChats.has(chat)) return

      this.renamingChats.add(chat)
      this.sendHistory()

      try {
        const result = await fetch(`${conversationsUrl}/${encodeURIComponent(chat.conversationId)}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name })
        })
        if (!result.ok) throw new Error(`HTTP ${result.status}`)
        chat.name = name
      } catch (error) {
        console.error('No se pudo renombrar la conversación', error)
        window.alert('No se pudo renombrar la conversación. Inténtalo de nuevo.')
      } finally {
        this.renamingChats.delete(chat)
        this.sendHistory()
      }
    }

    async deleteChat(id) {
      const chat = this.chats.find(item => item.id === id)
      if (!chat || this.pendingChats.has(chat) || this.deletingChats.has(chat) || this.renamingChats.has(chat)) return

      this.deletingChats.add(chat)
      this.updateLoading()
      this.sendHistory()

      try {
        if (chat.conversationId) {
          const result = await fetch(`${conversationsUrl}/${encodeURIComponent(chat.conversationId)}`, {
            method: 'DELETE'
          })
          if (result.status !== 204) throw new Error(`HTTP ${result.status}`)
        }
        this.chats = this.chats.filter(item => item !== chat)
      } catch (error) {
        console.error('No se pudo eliminar la conversación', error)
        window.alert('No se pudo eliminar la conversación. Inténtalo de nuevo.')
      } finally {
        this.deletingChats.delete(chat)
      }

      const deleted = !this.chats.includes(chat)
      if (deleted && chat === this.currentChat) {
        this.showChat(null)
      } else {
        this.updateLoading()
        this.sendHistory()
      }

      if (deleted && chat.conversationId) this.loadRecentChats()
    }

    showChat(chat) {
      this.currentChat = chat
      this.updateChatLayout()

      const form = this.shadow.querySelector('.caja-de-busqueda')
      const conversation = this.shadow.querySelector('.conversation')
      form.reset()
      conversation.replaceChildren()

      for (const message of chat?.messages ?? []) {
        this.addMessage(message.text, message.type)
      }

      this.updateLoading()
      this.updateTokenTotals()
      conversation.scrollTop = conversation.scrollHeight
      this.sendHistory()
    }

    updateChatLayout() {
      const active = this.currentChat !== null
      this.toggleAttribute('chat-active', active)
      this.closest('main-component')?.toggleAttribute('chat-active', active)
      document.dispatchEvent(new CustomEvent('chat-started', { detail: { active } }))
    }

    updateLoading() {
      const loading = this.pendingChats.has(this.currentChat)
      const disabled = loading || this.deletingChats.has(this.currentChat)
      this.shadow.querySelector('#busqueda').disabled = disabled
      this.shadow.querySelector('[data-action="enviar"]').disabled = disabled
      this.shadow.querySelector('.status-message').hidden = !loading
      this.shadow.querySelector('.conversation').setAttribute('aria-busy', String(loading))
    }

    updateTokenTotals() {
      const totals = readTokenTotals(this.currentChat?.tokens)
      const counter = this.shadow.querySelector('.token-totals')

      counter.hidden = !totals
      counter.textContent = totals
        ? `${tokenNumberFormat.format(totals.totalTokens)} tokens en total · ` +
          `${tokenNumberFormat.format(totals.inputTokens)} de entrada · ${tokenNumberFormat.format(totals.outputTokens)} de salida`
        : ''
    }

    addMessage(text, type) {
      const conversation = this.shadow.querySelector('.conversation')
      const message = document.createElement('article')
      const label = document.createElement('p')
      const content = document.createElement('p')

      message.classList.add('message', type)
      label.classList.add('message-label')
      content.classList.add('message-content')
      label.textContent = type === 'user' ? 'Tú' : 'MUTHED'
      content.textContent = text

      message.appendChild(label)
      message.appendChild(content)
      conversation.appendChild(message)
    }

    saveMessage(chat, text, type) {
      chat.messages.push({ text, type })

      if (chat === this.currentChat) {
        this.addMessage(text, type)
        const conversation = this.shadow.querySelector('.conversation')
        conversation.scrollTop = conversation.scrollHeight
      }
    }

    render() {
      this.shadow.innerHTML =
      /*html*/`
      <style>
        :host {
          display: block;
          width: 100%;
          min-width: 0;
          font-family: 'Poppins', system-ui, sans-serif;
        }

        :host([chat-active]) {
          display: flex;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .caja-de-busqueda {
          display: flex;
          flex-direction: column;
          gap: 1.5rem;
          width: 100%;
          max-width: 760px;
          margin-inline: auto;
        }

        .label-container {
          text-align: center;
        }

        .label-container h2 {
          color: #17263c;
          font-size: clamp(1.125rem, 2vw, 1.5rem);
          font-weight: 500;
          line-height: 1.5;
          letter-spacing: -0.025em;
          text-wrap: balance;
        }

        :host([chat-active]) .caja-de-busqueda {
          min-height: 0;
        }

        :host([chat-active]) .label-container {
          display: none;
        }

        .conversation {
          display: flex;
          flex-direction: column;
          gap: 20px;
          max-height: 52vh;
          max-height: 52svh;
          padding: 4px 6px 4px 0;
          overflow-y: auto;
          scrollbar-width: thin;
          scrollbar-color: #b9c7dc transparent;
        }

        .conversation:empty {
          display: none;
        }

        :host([chat-active]) .conversation {
          flex: 1;
          min-height: 0;
          max-height: none;
        }

        .message {
          width: fit-content;
          max-width: 100%;
          padding: 16px 20px;
          border: 1px solid #dce4ef;
          border-radius: 16px;
          background: #ffffff;
          color: #17263c;
          overflow-wrap: anywhere;
        }

        .message.user {
          align-self: flex-end;
          max-width: 85%;
          border-color: #d8dffb;
          background: #e8edff;
        }

        .message.error {
          border-color: #efd0d0;
          background: #fff6f6;
          color: #923b3b;
        }

        .message-label {
          margin-bottom: 6px;
          font-size: 0.75rem;
          font-weight: 700;
          line-height: 1.5;
        }

        .message-content {
          font-size: 0.95rem;
          line-height: 1.75;
          white-space: pre-wrap;
        }

        .status-message {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          gap: 10px;
          color: #66768d;
          font-size: 0.85rem;
          line-height: 1.5;
        }

        .status-message::before {
          content: '';
          width: 8px;
          height: 8px;
          flex-shrink: 0;
          border-radius: 50%;
          background: #526be6;
          animation: searching 1s ease-in-out infinite alternate;
        }

        .status-message[hidden] {
          display: none;
        }

        @keyframes searching {
          to {
            opacity: 0.3;
          }
        }

        .composer {
          flex-shrink: 0;
        }

        .token-totals {
          margin-top: 0.5rem;
          color: #52647d;
          font-size: 0.75rem;
          line-height: 1.5;
          text-align: right;
        }

        .input-container {
          display: flex;
          flex-shrink: 0;
          align-items: flex-end;
          gap: 0.75rem;
          width: 100%;
          min-width: 0;
          min-height: 82px;
          padding: 1rem;
          border: 1px solid #dce4ef;
          border-radius: 20px;
          background-color: #ffffff;
          box-shadow: 0 8px 28px rgba(23, 38, 60, 0.06);
          transition: border-color 0.2s ease, box-shadow 0.2s ease;
        }

        .input-container:hover {
          border-color: #b9c7dc;
          box-shadow: 0 10px 30px rgba(23, 38, 60, 0.08);
        }

        .input-container:focus-within {
          border-color: #526be6;
          box-shadow: 0 0 0 3px rgba(82, 107, 230, 0.12), 0 8px 28px rgba(23, 38, 60, 0.06);
        }

        .input-container > svg,
        .input-container .send-button {
          flex: 0 0 44px;
          width: 44px;
          height: 44px;
          padding: 11px;
          border-radius: 13px;
          background-color: #f4f7fb;
          fill: #66768d;
          cursor: pointer;
          transition: background-color 0.2s ease, fill 0.2s ease;
        }

        .input-container > svg:hover {
          background-color: #e9eef6;
          fill: #17263c;
        }

        .input-container .send-button {
          display: flex;
          align-items: center;
          justify-content: center;
          border: none;
          background-color: #526be6;
          color: #ffffff;
        }

        .input-container .send-button:hover {
          background-color: #4056c7;
        }

        .input-container .send-button:focus-visible {
          outline: 2px solid #526be6;
          outline-offset: 3px;
        }

        .input-container .send-button:disabled {
          opacity: 0.55;
          cursor: wait;
        }

        .send-button svg {
          width: 22px;
          height: 22px;
          fill: currentColor;
        }

        .input-container textarea {
          flex: 1 1 0;
          width: 100%;
          min-width: 0;
          min-height: 44px;
          max-height: 200px;
          padding: 9px 0;
          border: none;
          outline: none;
          border-radius: 0;
          background: transparent;
          color: #17263c;
          caret-color: #526be6;
          font: inherit;
          font-size: 1rem;
          line-height: 1.6;
          resize: none;
          scrollbar-width: thin;
          scrollbar-color: #b9c7dc transparent;
        }

        .input-container textarea::placeholder {
          color: #66768d;
          opacity: 1;
        }

        @media (max-width: 480px) {
          .caja-de-busqueda {
            gap: 1.25rem;
          }

          .input-container {
            display: grid;
            grid-template-columns: 40px minmax(0, 1fr) 40px;
            gap: 0.5rem;
            min-height: 66px;
            padding: 0.75rem;
            border-radius: 16px;
          }

          .input-container > svg,
          .input-container .send-button {
            grid-row: 2;
            grid-column: 1;
            flex-basis: 40px;
            width: 40px;
            height: 40px;
            padding: 10px;
            border-radius: 11px;
          }

          .input-container .send-button {
            grid-column: 3;
          }

          .input-container textarea {
            grid-row: 1;
            grid-column: 1 / -1;
            min-height: 44px;
            padding-block: 7px;
            font-size: 0.9375rem;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .input-container,
          .input-container > svg,
          .input-container .send-button {
            transition: none;
          }

          .status-message::before {
            animation: none;
          }
        }
      </style>

      <form class="caja-de-busqueda">
        <div class="label-container">
          <h2 id="busquda">Bienvenido, ¿en qué puedo ayudarte?</h2>
        </div>
        <section class="conversation" role="log" aria-label="Conversación" aria-live="polite" aria-relevant="additions text"></section>
        <p class="status-message" role="status" hidden>Buscando información…</p>
        <div class="composer">
          <div class="input-container">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M16.5,6V17.5A4,4 0 0,1 12.5,21.5A4,4 0 0,1 8.5,17.5V5A2.5,2.5 0 0,1 11,2.5A2.5,2.5 0 0,1 13.5,5V15.5A1,1 0 0,1 12.5,16.5A1,1 0 0,1 11.5,15.5V6H10V15.5A2.5,2.5 0 0,0 12.5,18A2.5,2.5 0 0,0 15,15.5V5A4,4 0 0,0 11,1A4,4 0 0,0 7,5V17.5A5.5,5.5 0 0,0 12.5,23A5.5,5.5 0 0,0 18,17.5V6H16.5Z" />
            </svg>
            <textarea id="busqueda" name="userQuery" aria-label="Tu pregunta" placeholder="Pregunta lo que quieras" rows="1"></textarea>
            <button type="submit" class="send-button" data-action="enviar" aria-label="Enviar pregunta">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M12,22A10,10 0 0,1 2,12A10,10 0 0,1 12,2A10,10 0 0,1 22,12A10,10 0 0,1 12,22M12,7L7,12H10V16H14V12H17L12,7Z" />
              </svg>
            </button>
          </div>
          <p class="token-totals" role="status" hidden></p>
        </div>
      </form>
      `
      const textarea = this.shadow.querySelector('#busqueda')

      textarea.addEventListener('keydown', event => {
        if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
          event.preventDefault()
          textarea.form.requestSubmit()
        }
      })

      this.shadow.querySelector('.caja-de-busqueda').addEventListener('submit', async event => {
        event.preventDefault()

        if (this.pendingChats.has(this.currentChat) || this.deletingChats.has(this.currentChat)) return

        const form = event.currentTarget
        const userQuery = textarea.value.trim()

        if (!userQuery) {
          textarea.focus()
          return
        }

        const chat = this.currentChat ?? {
          id: crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2),
          name: userQuery.replace(/\s+/g, ' '),
          messages: []
        }

        const payload = { userQuery }
        if (chat.conversationId) payload.conversationId = chat.conversationId
        if (hasConversationIds(chat)) payload.responseId = chat.responseId

        this.historySelection = null
        this.currentChat = chat
        this.chats = [chat, ...this.chats.filter(item => item !== chat)]
        this.pendingChats.add(chat)
        this.updateChatLayout()
        this.updateLoading()
        this.saveMessage(chat, userQuery, 'user')
        form.reset()
        this.sendHistory()

        const controller = new AbortController()
        const timeout = setTimeout(() => controller.abort(), 1200000)

        try {
          const result = await fetch(`${import.meta.env.VITE_API_URL}/api/worker/messages`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
            payload
          })

          const data = await readAnswer(result)
          if (hasConversationIds(data)) {
            chat.conversationId = data.conversationId
            chat.responseId = data.responseId

            const duplicate = this.chats.find(item =>
              item !== chat && item.conversationId === chat.conversationId
            )
            if (duplicate) {
              this.chats = this.chats.filter(item => item !== duplicate)
              if (this.currentChat === duplicate) this.showChat(chat)
              else this.sendHistory()
            }
          }

          const totals = readTokenTotals(data.tokens)
          if (totals) {
            chat.tokens = totals
            if (chat === this.currentChat) this.updateTokenTotals()
          }

          this.saveMessage(chat, data.answer, 'assistant')
        } catch (error) {
          this.saveMessage(
            chat,
            error.name === 'AbortError'
              ? 'La respuesta está tardando demasiado. Inténtalo de nuevo.'
              : 'No se pudo obtener la respuesta. Inténtalo de nuevo.',
            'error'
          )
          if (chat === this.currentChat) textarea.value = userQuery
          console.log(error)
        } finally {
          clearTimeout(timeout)
          this.pendingChats.delete(chat)
          if (chat === this.currentChat) {
            this.updateLoading()
            textarea.focus()
          }
          this.sendHistory()
        }
      })





      // const sendButton = this.shadow.querySelector("svg[data-action='enviar']")
      // const form = this.shadow.querySelector("form")

      // sendButton.addEventListener("click", async event => {

      //   try {
      //     const formData = new FormData(form)
      //     const formDataJson = Object.fromEntries(formData.entries())

      //     const response = await fetch('http://localhost:8080/admin/login', {
      //       method: 'POST',
      //       headers: {
      //         'Content-Type': 'application/json'
      //       },
      //       body: JSON.stringify(formDataJson)
      //     })

      //     const json = await response.json()

      //     document.dispatchEvent(new CustomEvent('respuestadellamado', {
      //       detail: {
      //         text: 'Formulario enviado correctamente',
      //         type: 'success',
      //         data: json
      //       }
      //     }))
      //   } catch (error) {
      //     console.log(error)
      //   }
      // })
    }

  }

  const conversationsUrl = `${import.meta.env.VITE_API_URL ?? ''}/api/worker/conversations`
  const tokenNumberFormat = new Intl.NumberFormat('es-ES')

  const hasConversationIds = ({ conversationId, responseId }) =>
    typeof conversationId === 'string' && conversationId.trim() !== '' &&
    typeof responseId === 'string' && responseId.trim() !== ''

  function readTokenTotals(tokens) {
    const { inputTokens, outputTokens, totalTokens } = tokens ?? {}
    const isTokenCount = count => Number.isSafeInteger(count) && count >= 0
    if (!isTokenCount(inputTokens) || !isTokenCount(outputTokens)) return null

    return {
      inputTokens,
      outputTokens,
      totalTokens: isTokenCount(totalTokens) ? totalTokens : inputTokens + outputTokens
    }
  }

  async function readAnswer(result) {
    if (!result.ok) {
      throw new Error(`No se pudo obtener la respuesta (HTTP ${result.status})`)
    }

    if (result.headers.get('content-type')?.includes('application/json')) {
      const data = await result.json()
      if (typeof data?.answer === 'string' && data.answer.trim() && hasConversationIds(data)) {
        return data
      }
    } else {
      const answer = (await result.text()).trim()
      if (answer === 'No se encontraron PDF candidatos.') return { answer }
    }

    throw new Error('La API no devolvió una respuesta válida')
  }

  customElements.define('busqueda-component', Busqueda);
})()
