export default function LoadingSkeleton({ type = 'card', count = 1 }) {
  if (type === 'card') {
    return (
      <div className="skeleton-card">
        {[...Array(count)].map((_, i) => (
          <div key={i} className="skeleton-item">
            <div className="skeleton-header" />
            <div className="skeleton-text" />
            <div className="skeleton-text short" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'table') {
    return (
      <div className="skeleton-table">
        <div className="skeleton-row header">
          <div className="skeleton-cell" />
          <div className="skeleton-cell" />
          <div className="skeleton-cell" />
        </div>
        {[...Array(count)].map((_, i) => (
          <div key={i} className="skeleton-row">
            <div className="skeleton-cell" />
            <div className="skeleton-cell" />
            <div className="skeleton-cell" />
          </div>
        ))}
      </div>
    );
  }

  if (type === 'text') {
    return (
      <div className="skeleton-text-block">
        {[...Array(count)].map((_, i) => (
          <div key={i} className="skeleton-text" />
        ))}
      </div>
    );
  }

  return null;
}
