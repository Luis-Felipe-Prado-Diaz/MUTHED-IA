export default (() => {

  class MenuSecundario extends HTMLElement {

    constructor() {
      super()
      this.shadow = this.attachShadow({ mode: 'open' })
      this.data = []

      this.toggleMenu = () => {
        const secundaryMenu = this.shadow.querySelector('.secundary-menu')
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
				<h3>Chats Recientes</h3>
        <p class="empty-history">Aquí aparecerán tus chats.</p>
        <ul aria-label="Chats recientes"></ul>
			</nav>
      `

      this.shadow.querySelector('ul').addEventListener('click', event => {
        const button = event.target.closest('button[data-chat-id]')
        if (!button) return

        this.dispatchEvent(new CustomEvent('chat-selected', {
          bubbles: true,
          detail: { id: button.dataset.chatId }
        }))
      })
      this.renderChats()
    }

    renderChats() {
      const ul = this.shadow.querySelector('ul')
      const focusedId = this.shadow.activeElement?.dataset.chatId
      let focusedButton
      ul.replaceChildren()
      this.shadow.querySelector('.empty-history').hidden = this.data.length > 0

      for (const chat of this.data) {
        const li = document.createElement('li')
        const button = document.createElement('button')
        button.type = 'button'
        button.dataset.chatId = chat.id
        button.textContent = chat.name
        button.title = chat.name

        if (chat.id === this.activeChatId) button.setAttribute('aria-current', 'true')
        if (chat.id === focusedId) focusedButton = button
        ul.appendChild(li)
        li.appendChild(button)
      }

      focusedButton?.focus({ preventScroll: true })
    }

  }

  customElements.define('menu-secundario', MenuSecundario);
})()