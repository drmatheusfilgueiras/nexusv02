import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Ocorreu um erro inesperado no campus NEXUS.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('NEXUS ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-screen w-screen items-center justify-center bg-[#1E2422] p-6 text-[#F4F1EA]">
          <div className="w-full max-w-md rounded-xl border border-[#6B8074]/30 bg-[#27302D] p-6">
            <h2 className="text-lg font-semibold text-[#F4F1EA]">
              Ops, algo interrompeu o NEXUS
            </h2>
            <p className="mt-2 text-sm text-[#F4F1EA]/75">
              Não foi possível concluir a última ação. Seus dados salvos na nuvem
              permanecem intactos.
            </p>
            <p className="mt-3 rounded-lg bg-[#1E2422] p-3 font-mono text-xs text-[#D99B52] break-words">
              {this.state.message.slice(0, 220)}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="mt-5 rounded-lg bg-[#6B8074] px-4 py-2 text-sm font-medium text-[#F4F1EA] transition-colors hover:bg-[#586C61]"
            >
              Recarregar campus
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
