import React, { ErrorInfo, ReactNode } from "react";
import { AlertCircle, RefreshCcw } from "lucide-react";
import { Button } from "./components/ui/button";

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md w-full bg-white rounded-xl shadow-lg border border-rose-100 p-8 text-center space-y-6">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-rose-50 text-rose-500">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-bold text-slate-900">Etwas ist schiefgelaufen</h2>
              <p className="text-slate-500 text-sm">
                Die Anwendung ist auf einen unerwarteten Fehler gestoßen. Dies kann bei vielen gleichzeitigen Anfragen passieren.
              </p>
            </div>
            {this.state.error && (
              <div className="p-3 bg-slate-50 rounded border border-slate-200 text-left overflow-auto max-h-32">
                <code className="text-xs text-rose-600">{this.state.error.message}</code>
              </div>
            )}
            <Button 
              onClick={() => window.location.reload()}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              <RefreshCcw className="mr-2 h-4 w-4" />
              App neu laden
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
