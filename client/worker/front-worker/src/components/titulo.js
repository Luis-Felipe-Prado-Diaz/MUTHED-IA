export default (() => {

	class Titulo extends HTMLElement {

		constructor() {
			super()
			this.shadow = this.attachShadow({ mode: 'open' })
			this.updateTitle = event => {
				this.hidden = event.detail.active
			}
		}

		connectedCallback() {
			this.render()
			document.addEventListener('chat-started', this.updateTitle)
		}

		disconnectedCallback() {
			document.removeEventListener('chat-started', this.updateTitle)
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

        :host([hidden]) {
          display: none;
        }

        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }

        .texto {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 1.125rem;
          text-align: center;
        }

        .titulo {
          max-width: 100%;
        }

        .titulo h1 {
          color: #17263c;
          font-size: clamp(2rem, 5vw, 4.5rem);
          font-weight: 700;
          line-height: 1.15;
          letter-spacing: -0.065em;
          overflow-wrap: anywhere;
        }

        .subtitulo p {
          display: inline-flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 0.875rem;
          border: 1px solid #dce4ef;
          border-radius: 999px;
          background-color: #ffffff;
          color: #526be6;
          font-size: 0.75rem;
          font-weight: 500;
          line-height: 1.5;
          letter-spacing: 0.1em;
          text-transform: uppercase;
        }

        .subtitulo p::before {
          content: '';
          width: 6px;
          height: 6px;
          border-radius: 50%;
          background-color: currentColor;
        }

        @media (max-width: 480px) {
          .texto {
            gap: 0.875rem;
          }
        }
      </style>

			<div class="texto">
				<div class="titulo">
					<h1>MUTHED</h1>
				</div>
				<div class="subtitulo">
					<p>Chat IA</p>
				</div>
			</div>
      `

		}

	}

	customElements.define('titulo-component', Titulo);
})()
