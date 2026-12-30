import React from 'react';
import { useNavigate } from 'react-router-dom';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    // Always log the real error to the console for debugging.
    // Customers never see this text - only the friendly message below.
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  componentDidUpdate(prevProps) {
    // A crash on one page must not persist after navigating away: reset the
    // error state whenever the route changes so the new page renders cleanly
    // and the header / menu stay usable.
    if (prevProps.location !== this.props.location && this.state.hasError) {
      this.setState({ hasError: false, error: null, errorInfo: null });
    }
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallback
        error={this.state.error}
        location={this.props.location}
      />;
    }
    return this.props.children;
  }
}

function ErrorFallback({ error, location }) {
  const navigate = useNavigate();

  // The real error text is logged to the console by componentDidCatch.
  // Only surface a friendly message to customers.
  if (import.meta.env.DEV && error) {
    console.warn('ErrorBoundary UI \u2014 error.message:', error.message);
  }

  // Reload the page on retry. This recovers from a failed page-file / chunk
  // load (lazy import failure) and from a transient render crash. sessionStorage
  // in lazyWithFallback prevents an automatic reload loop.
  const handleRetry = () => { window.location.reload(); };

  return (
    <div className="sf-error" role="alert">
      <h3>Something went wrong</h3>
      <p>We encountered an unexpected error on this page.</p>
      <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
        <button
          className="sf-btn sf-btn-primary"
          onClick={handleRetry}
        >
          Try again
        </button>
        <button
          className="sf-btn sf-btn-outline"
          onClick={() => { navigate(location?.pathname || '/'); }}
        >
          Go to home
        </button>
      </div>
    </div>
  );
}

export default ErrorBoundary;
