export default (() => {

  class Header extends HTMLElement {

    constructor() {
      super()
      this.shadow = this.attachShadow({ mode: 'open' })
      this.addEventListener('chat-selected', () => this.closeMobileMenu())
    }

    connectedCallback() {
      this.render()
    }

    closeMobileMenu() {
      const menu = this.shadow.querySelector('header')
      if (window.matchMedia('(max-width: 640px)').matches && menu.classList.contains('active')) {
        this.shadow.querySelector('#menu-toggle').click()
      }
    }

    render() {
      this.shadow.innerHTML =
      /*html*/`
      <style>
        :host {
          display: block;
          font-family: 'Poppins', system-ui, sans-serif;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        header {
          position: fixed;
          top: 0;
          left: 0;
          z-index: 20;
          display: flex;
          flex-direction: column;
          gap: 24px;
          width: var(--sidebar-width, 250px);
          height: 100vh;
          height: 100dvh;
          padding: 24px 0 4px;
          overflow: hidden;
          border-right: 1px solid rgba(255, 255, 255, 0.08);
          background: linear-gradient(180deg, #17263c, #132036);
          color: #eef3fa;
          transition: left var(--transition-base, 0.3s ease), width var(--transition-base, 0.3s ease);
        }

        header.active {
          left: calc(var(--sidebar-width-collapsed, 80px) - var(--sidebar-width, 250px));
        }

        header nav {
          display: flex;
          flex-shrink: 0;
          flex-direction: column;
          gap: 24px;
          width: 100%;
          padding: 0 18px;
        }

        header nav ul {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          width: 100%;
          list-style: none;
        }

        header nav ul li {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        header nav ul li button,
        header nav ul li a {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          width: 40px;
          height: 40px;
          border: 1px solid transparent;
          border-radius: 11px;
          background: transparent;
          color: #c2cfe0;
          font: inherit;
          text-decoration: none;
          cursor: pointer;
          transition: background-color 0.2s ease, color 0.2s ease, border-color 0.2s ease;
        }

        header nav ul li a {
          border-color: rgba(255, 255, 255, 0.12);
          background: #21324a;
          color: #eef3fa;
          font-size: 0.8rem;
          font-weight: 700;
          letter-spacing: 0.04em;
        }

        header nav ul li button:hover,
        header nav ul li a:hover {
          background: #293c56;
          color: #ffffff;
        }

        header nav ul li button:focus-visible,
        header nav ul li a:focus-visible {
          outline: 2px solid #96a8ff;
          outline-offset: 3px;
        }

        header nav ul li button svg {
          flex-shrink: 0;
          width: 22px;
          height: 22px;
          fill: currentColor;
        }

        header nav ul:last-child li {
          width: 100%;
        }

        header nav ul li .new-chat {
          gap: 10px;
          width: 100%;
          min-height: 46px;
          padding: 0 16px;
          border-color: rgba(255, 255, 255, 0.1);
          border-radius: 12px;
          background: #526be6;
          color: #ffffff;
          font-size: 0.85rem;
          font-weight: 500;
        }

        header nav ul li .new-chat:hover {
          background: #4056c7;
        }

        header.active nav {
          align-self: flex-end;
          align-items: center;
          gap: 20px;
          width: var(--sidebar-width-collapsed, 80px);
          padding: 0 12px;
        }

        header.active nav ul:first-child {
          flex-direction: column-reverse;
          gap: 12px;
        }

        header.active nav ul li .new-chat {
          width: 44px;
          min-height: 44px;
          padding: 0;
          gap: 0;
          font-size: 0;
        }

        slot {
          display: flex;
          flex: 1;
          flex-direction: column;
          justify-content: flex-end;
          min-height: 0;
        }

        ::slotted(menu-secundario) {
          display: flex;
          flex: 1;
          min-height: 0;
        }

        ::slotted(user-component) {
          flex-shrink: 0;
        }

        @media (max-width: 640px) {
          header {
            gap: 20px;
            width: 72px;
            padding-top: 16px;
          }

          header.active {
            left: 0;
            width: var(--sidebar-width, 250px);
            max-width: calc(100vw - 24px);
            box-shadow: 16px 0 48px rgba(15, 27, 46, 0.2);
          }

          header nav {
            align-items: center;
            gap: 20px;
            padding: 0 12px;
          }

          header nav ul:first-child {
            flex-direction: column-reverse;
            gap: 12px;
          }

          header nav ul li .new-chat {
            width: 44px;
            min-height: 44px;
            padding: 0;
            gap: 0;
            font-size: 0;
          }

          header.active nav {
            align-self: stretch;
            width: 100%;
            padding: 0 18px;
          }

          header.active nav ul:first-child {
            flex-direction: row;
            gap: 8px;
          }

          header.active nav ul li .new-chat {
            width: 100%;
            min-height: 46px;
            padding: 0 16px;
            gap: 10px;
            font-size: 0.85rem;
          }

          ::slotted(menu-secundario) {
            display: none;
          }

          header.active ::slotted(menu-secundario) {
            display: flex;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          header,
          header nav ul li button,
          header nav ul li a {
            transition: none;
          }
        }
      </style>
      <header>
        <nav>
          <ul>
            <li><a href="#">MD</a></li>
            <li>
              <button>
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path
                    d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z" />
                </svg>
              </button>
            </li>
            <li>
              <button id="menu-toggle" aria-label="Abrir o cerrar menú">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z" />
                </svg>
              </button>
            </li>
          </ul>
          <ul>
            <li>
              <button type="button" class="new-chat">
                Nuevo
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                  <path d="M19,13H13V19H11V13H5V11H11V5H13V11H19V13Z" />
                </svg>
              </button>
            </li>
          </ul>
        </nav>

        <slot></slot>
      </header>

      `

      const toggleMenu = this.shadow.querySelector("#menu-toggle");
      const menu = this.shadow.querySelector('header')

      this.shadow.querySelector('.new-chat').addEventListener('click', () => {
        this.closeMobileMenu()
        document.dispatchEvent(new Event('chat-new'))
      })

      toggleMenu.addEventListener("click", () => {

        menu.classList.toggle('active')

        document.dispatchEvent(new Event('menu-toggle', {
          detail: {
            state: menu.classList.contains('active')
          }
        }));
      })
    }

  }

  customElements.define('header-component', Header);
})()
