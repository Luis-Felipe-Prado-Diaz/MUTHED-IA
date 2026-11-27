export default (() => {

  class MenuSecundario extends HTMLElement {

    constructor() {
      super()
      this.shadow = this.attachShadow({ mode: 'open' })
      this.data = []

      this.toggleMenu = () => {
        const secundaryMenu = this.shadow.querySelector('.secundary-menu')
        this.shadow.querySelector('.chat-actions:popover-open')?.hidePopover()
        secundaryMenu.classList.toggle('active')
      }
      this.updateChats = event => {
        this.data = event.detail.chats
        this.activeChatId = event.detail.activeId
        this.renderChats()
      }
    }

    connectedCallback() {
      this.render()
      document.addEventListener('menu-toggle', this.toggleMenu)
      document.addEventListener('chat-history-changed', this.updateChats)
      document.dispatchEvent(new Event('chat-history-request'))
    }

    disconnectedCallback() {
      document.removeEventListener('menu-toggle', this.toggleMenu)
      document.removeEventListener('chat-history-changed', this.updateChats)
    }

    render() {
      this.shadow.innerHTML =
      /*html*/`
      <style>
        :host {
          display: flex;
          width: 100%;
          min-width: 0;
          min-height: 0;
          font-family: 'Poppins', system-ui, sans-serif;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .secundary-menu {
          display: flex;
          flex: 1;
          flex-direction: column;
          width: 100%;
          min-width: 0;
          min-height: 0;
          padding: 0 12px;
        }

        .secundary-menu.active {
          display: none;
        }

        .secundary-menu h3 {
          flex-shrink: 0;
          padding: 12px 10px;
          color: #aebed1;
          font-size: 0.7rem;
          font-weight: 500;
          line-height: 1.5;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .empty-history {
          padding: 4px 10px;
          color: #aebed1;
          font-size: 0.8rem;
          line-height: 1.6;
        }

        .secundary-menu ul {
          display: flex;
          flex: 1;
          flex-direction: column;
          gap: 4px;
          width: 100%;
          min-height: 0;
          padding: 0 4px 12px 0;
          overflow-y: auto;
          overflow-x: hidden;
          list-style: none;
          scrollbar-width: thin;
          scrollbar-color: #52647d transparent;
        }

        .secundary-menu ul li {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          width: 100%;
          min-width: 0;
          border-radius: 10px;
          transition: background-color 0.2s ease;
        }

        .secundary-menu ul li button {
          display: block;
          width: 100%;
          min-width: 0;
          padding: 12px 10px;
          overflow: hidden;
          border-radius: 10px;
          border: 0;
          background: transparent;
          color: #dce6f3;
          font-family: inherit;
          cursor: pointer;
          font-size: 0.8rem;
          font-weight: 400;
          line-height: 1.6;
          text-align: left;
          text-overflow: ellipsis;
          white-space: nowrap;
          transition: color 0.2s ease, background-color 0.2s ease;
        }

        .secundary-menu .chat-title {
          flex: 1;
        }

        .secundary-menu ul li .chat-actions-toggle {
          flex-shrink: 0;
          width: 36px;
          height: 36px;
          padding: 0;
          font-size: 1.25rem;
          line-height: 1;
          text-align: center;
        }

        .secundary-menu ul li .chat-actions-toggle:hover,
        .secundary-menu ul li .chat-actions-toggle:has(+ .chat-actions:popover-open) {
          background-color: #293c56;
        }

        .chat-actions {
          position: fixed;
          inset: auto;
          position-area: block-end span-inline-start;
          position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;
          position-visibility: anchors-visible;
          justify-self: end;
          width: max-content;
          min-width: 130px;
          margin: 4px 0;
          padding: 4px;
          border: 1px solid #52647d;
          border-radius: 10px;
          background-color: #18273b;
          box-shadow: 0 6px 16px #0005;
        }

        .secundary-menu ul li .chat-actions button {
          padding: 8px 12px;
          border-radius: 6px;
        }

        .secundary-menu ul li .rename-chat:hover:enabled {
          background-color: #293c56;
        }

        .secundary-menu ul li .delete-chat {
          color: #ffb4bd;
        }

        .secundary-menu ul li .delete-chat:hover:enabled {
          background-color: #4b2c3c;
          color: #ffe4e8;
        }

        .secundary-menu ul li .chat-action:disabled {
          opacity: 0.5;
          cursor: default;
        }

        .secundary-menu ul li:hover,
        .secundary-menu ul li:focus-within {
          background-color: #21324a;
        }

        .secundary-menu ul li button:hover {
          color: #ffffff;
        }

        .secundary-menu ul li button[aria-current="true"] {
          background-color: #293c56;
          color: #ffffff;
        }

        .secundary-menu ul li button:focus-visible {
          outline: 2px solid #96a8ff;
          outline-offset: -2px;
        }

        .secundary-menu ul::-webkit-scrollbar {
          width: 4px;
        }

        .secundary-menu ul::-webkit-scrollbar-track {
          background: transparent;
        }

        .secundary-menu ul::-webkit-scrollbar-thumb {
          border-radius: 999px;
          background: #52647d;
        }

        @media (max-width: 640px) {
          .secundary-menu {
            display: none;
          }

          .secundary-menu.active {
            display: flex;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .secundary-menu ul li,
          .secundary-menu ul li button {
            transition: none;
          }
        }
      </style>

 			<nav class="secundary-menu" aria-label="Historial de chats">
				<h3 tabindex="-1">Chats Recientes</h3>
        <p class="empty-history">Aquí aparecerán tus chats.</p>
        <ul aria-label="Chats recientes"></ul>
			</nav>
      `

      this.shadow.querySelector('ul').addEventListener('click', event => {
        const button = event.target.closest('button[data-chat-id]')
        if (!button || button.disabled || button.popoverTargetElement) return

        const { action } = button.dataset
        if (action) {
          const actions = button.parentElement
          actions.hidePopover()
          actions.previousElementSibling.focus({ preventScroll: true })
        }

        if (action === 'rename') {
          this.promptChatName(button.dataset.chatId)
          return
        }

        const deleting = action === 'delete'
        if (deleting && !window.confirm('¿Eliminar esta conversación?')) return

        this.dispatchEvent(new CustomEvent(deleting ? 'chat-delete-request' : 'chat-selected', {
          bubbles: true,
          detail: { id: button.dataset.chatId }
        }))
      })
      this.renderChats()
    }

    promptChatName(id) {
      const chat = this.data.find(item => item.id === id)
      if (!chat?.canRename) return

      const name = window.prompt('Escribe el nuevo nombre del chat', chat.name)?.trim()
      if (!name || name === chat.name) return

      this.dispatchEvent(new CustomEvent('chat-rename-request', {
        bubbles: true,
        detail: { id, name }
      }))
    }

    renderChats() {
      const ul = this.shadow.querySelector('ul')
      const focusedButton = this.shadow.activeElement
      const focusedId = focusedButton?.dataset.chatId
      let nextFocus
      ul.replaceChildren()
      this.shadow.querySelector('.empty-history').hidden = this.data.length > 0

      for (const chat of this.data) {
        const li = document.createElement('li')
        const button = document.createElement('button')
        button.className = 'chat-title'
        button.type = 'button'
        button.dataset.chatId = chat.id
        button.textContent = chat.name
        button.title = chat.name

        const actions = document.createElement('div')
        actions.className = 'chat-actions'
        actions.popover = 'auto'

        const actionsToggle = document.createElement('button')
        actionsToggle.className = 'chat-actions-toggle'
        actionsToggle.type = 'button'
        actionsToggle.dataset.chatId = chat.id
        actionsToggle.textContent = '⋯'
        actionsToggle.setAttribute('aria-label', `Opciones de ${chat.name}`)
        actionsToggle.popoverTargetElement = actions

        const renameButton = document.createElement('button')
        renameButton.className = 'chat-action rename-chat'
        renameButton.type = 'button'
        renameButton.dataset.chatId = chat.id
        renameButton.dataset.action = 'rename'
        renameButton.textContent = 'Renombrar'
        renameButton.setAttribute('aria-label', `Renombrar conversación ${chat.name}`)
        renameButton.disabled = !chat.canRename
        renameButton.autofocus = !renameButton.disabled

        const deleteButton = document.createElement('button')
        deleteButton.className = 'chat-action delete-chat'
        deleteButton.type = 'button'
        deleteButton.dataset.chatId = chat.id
        deleteButton.dataset.action = 'delete'
        deleteButton.textContent = 'Eliminar'
        deleteButton.setAttribute('aria-label', `Eliminar conversación ${chat.name}`)
        deleteButton.disabled = !chat.canDelete
        deleteButton.autofocus = renameButton.disabled && !deleteButton.disabled

        if (chat.id === this.activeChatId) button.setAttribute('aria-current', 'true')
        if (chat.id === focusedId) {
          nextFocus = focusedButton.classList.contains('chat-title')
            ? button
            : actionsToggle
        }
        actions.append(renameButton, deleteButton)
        li.append(button, actionsToggle, actions)
        ul.appendChild(li)
      }

      if (focusedId) {
        nextFocus ??= ul.querySelector('.chat-title') ?? this.shadow.querySelector('h3')
        nextFocus.focus({ preventScroll: true })
      }
    }

  }

  customElements.define('menu-secundario', MenuSecundario);
})()
