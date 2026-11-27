export default (() => {

  class User extends HTMLElement {

    constructor() {
      super()
      this.shadow = this.attachShadow({ mode: 'open' })

      document.addEventListener('menu-toggle', () => {
        const user = this.shadow.querySelector('.user')
        user.classList.toggle('active')
      })
    }

    connectedCallback() {
      this.loadData()
      this.render()
    }

    loadData() {
      this.data = {
        nombre: "Luis Prado",
        rol: "Administrador"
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
          border-top: 1px solid rgba(255, 255, 255, 0.1);
          font-family: 'Poppins', system-ui, sans-serif;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .user {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 64px;
          margin: 12px;
          padding: 12px;
          border: 1px solid rgba(255, 255, 255, 0.08);
          border-radius: 14px;
          background: #21324a;
          color: #eef3fa;
          transition: background-color 0.2s ease, border-color 0.2s ease;
        }

        .user:hover {
          border-color: rgba(255, 255, 255, 0.16);
          background: #293c56;
        }

        .user.active {
          justify-content: center;
          width: var(--sidebar-width-collapsed, 80px);
          margin: 0 0 0 auto;
          padding: 16px 12px;
          border-color: transparent;
          border-radius: 0;
          background: transparent;
        }

        .user.active .name-user {
          display: none;
        }

        .imagen-user {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          justify-content: center;
          width: 38px;
          height: 38px;
          border: 1px solid rgba(255, 255, 255, 0.14);
          border-radius: 12px;
          background: #354966;
        }

        .imagen-user svg {
          width: 23px;
          height: 23px;
          fill: #e3ebff;
        }

        .name-user {
          min-width: 0;
        }

        .name-user h3 {
          overflow: hidden;
          color: #eef3fa;
          font-size: 0.85rem;
          font-weight: 500;
          line-height: 1.6;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .name-user p {
          overflow: hidden;
          color: #aebed1;
          font-size: 0.7rem;
          font-weight: 400;
          line-height: 1.6;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        @media (max-width: 640px) {
          .user {
            justify-content: center;
            width: 72px;
            margin: 0;
            padding: 12px;
            border-color: transparent;
            border-radius: 0;
            background: transparent;
          }

          .user .name-user {
            display: none;
          }

          .user.active {
            justify-content: flex-start;
            width: auto;
            margin: 12px;
            padding: 12px;
            border-color: rgba(255, 255, 255, 0.08);
            border-radius: 14px;
            background: #21324a;
          }

          .user.active .name-user {
            display: block;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .user {
            transition: none;
          }
        }
        </style>

        <div class="user">
          <div class="imagen-user">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M12,4A4,4 0 0,1 16,8A4,4 0 0,1 12,12A4,4 0 0,1 8,8A4,4 0 0,1 12,4M12,14C16.42,14 20,15.79 20,18V20H4V18C4,15.79 7.58,14 12,14Z" />
            </svg>
          </div>
          <div class="name-user">
            <h3>${this.data.nombre}</h3>
            <p>${this.data.rol}</p>
          </div>
        </div>

      `
    }

  }

  customElements.define('user-component', User);
})()