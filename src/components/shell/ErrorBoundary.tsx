import { Component, type ErrorInfo, type ReactNode } from 'react'

interface ErrorBoundaryProps {
  readonly children: ReactNode
}

interface ErrorBoundaryState {
  readonly hasError: boolean
}

/**
 * Red de seguridad raíz: sin esto, cualquier excepción de render desmonta el
 * árbol completo y deja pantalla blanca (React 18). El fallback ofrece recargar
 * — el estado real vive en IndexedDB/localStorage, así que recargar es seguro.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true }
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled render error:', error, info.componentStack)
  }

  handleReload = (): void => {
    window.location.reload()
  }

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg p-6 text-center"
        >
          <h1 className="text-xl font-bold text-text">Algo salió mal</h1>
          <p className="max-w-xs text-sm text-muted">
            Ocurrió un error inesperado. Tus datos están guardados — recarga la app para
            continuar.
          </p>
          <button
            type="button"
            onClick={this.handleReload}
            className="rounded-xl bg-accent px-6 py-3 text-base font-bold text-bg active:scale-95"
          >
            Recargar
          </button>
        </div>
      )
    }
    return this.props.children
  }
}
