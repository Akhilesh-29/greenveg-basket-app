import { Component } from 'react';

/**
 * Catches unexpected React render errors so the app never shows a blank white screen.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || 'Something went wrong while rendering this screen.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAFAF7] p-6 text-center">
          <h2 className="font-heading text-lg font-extrabold text-[#143D22]">
            Oops, something went wrong
          </h2>
          <p className="mt-2 max-w-sm rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onReset?.();
            }}
            className="mt-4 rounded-xl bg-[#1B7F3B] px-5 py-2.5 text-sm font-bold text-white"
          >
            Go Back
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
