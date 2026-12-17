import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { ErrorState } from '@/components/ui/states'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  message: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected rendering error' }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('IncidentIQ UI ErrorBoundary caught error:', error, info)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8F7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full">
            <ErrorState
              title="Something went wrong in this workspace view"
              description={this.state.message}
              action={
                <Button
                  size="sm"
                  onClick={() => {
                    this.setState({ hasError: false, message: '' })
                    window.location.href = '/app/dashboard'
                  }}
                >
                  Return to Overview
                </Button>
              }
            />
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
