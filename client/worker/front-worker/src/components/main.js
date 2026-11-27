export default (() => {

	class Main extends HTMLElement {

		constructor() {
			super()
			this.shadow = this.attachShadow({ mode: 'open' })
		}

		connectedCallback() {
			this.render()
		}

		render() {
			this.shadow.innerHTML =
      /*html*/`
      <style>
        :host {
          display: block;
          min-width: 0;
          color: #17263c;
          background-color: #f4f7fb;
          font-family: 'Poppins', system-ui, sans-serif;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        main {
          position: relative;
          z-index: 2;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: clamp(32px, 6vh, 56px);
          min-width: 0;
          min-height: 100vh;
          min-height: 100svh;
          margin-left: var(--sidebar-width, 250px);
          padding: 64px clamp(24px, 5vw, 80px);
          background:
            radial-gradient(ellipse at 50% 15%, #e8eefc 0, transparent 55%),
            #f4f7fb;
        }

        ::slotted(*) {
          width: 100%;
          max-width: 880px;
          min-width: 0;
        }

        :host([chat-active]) main {
          height: 100vh;
          height: 100dvh;
          padding-block: clamp(16px, 3vh, 28px);
        }

        ::slotted(busqueda-component[chat-active]) {
          flex: 1;
          min-height: 0;
        }

        @media (max-width: 640px) {
          main {
            gap: 32px;
            margin-left: 72px;
            padding: 40px 16px;
          }
        }
      </style>

			<main>
					<slot></slot>
			</main>

      
  
      `

		}

	}

	customElements.define('main-component', Main);
})()
