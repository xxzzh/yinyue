import { Component, Suspense } from 'react';
import type { ReactNode } from 'react';

export const loading = (
  <div className="lazy-loading" role="status">
    正在加载…
  </div>
);

// Shows a retry message instead of a blank app when an on-demand page file cannot be loaded
// (offline, or a file removed by a newer deploy that the one-time reload in main.tsx could not fix).
export class LoadBoundary extends Component<
  { children: ReactNode; resetKey: string; className?: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidUpdate(previous: { resetKey: string }) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }
  render() {
    const className = `lazy-loading ${this.props.className ?? ''}`;
    if (!this.state.failed)
      return (
        <Suspense
          fallback={
            this.props.className ? (
              <div className={className} role="status">
                正在打开课程…
              </div>
            ) : (
              loading
            )
          }
        >
          {this.props.children}
        </Suspense>
      );
    return (
      <div className={className} role="alert">
        <p>这部分内容没有加载成功，可能是网络中断或网站刚更新。</p>
        <button className="button outline small" onClick={() => window.location.reload()}>
          刷新页面
        </button>
      </div>
    );
  }
}
