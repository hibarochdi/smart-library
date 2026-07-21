export function BookGridSkeleton({ count = 8 }) {
  return (
    <div className="skeleton-grid">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <div className="skeleton skeleton-cover" />
          <div className="skeleton skeleton-line" style={{ width: "85%" }} />
          <div className="skeleton skeleton-line" style={{ width: "55%" }} />
        </div>
      ))}
    </div>
  );
}

export function BookDetailSkeleton() {
  return (
    <div className="card" style={{ padding: 26, display: "flex", gap: 26, flexWrap: "wrap" }}>
      <div className="skeleton" style={{ width: 160, height: 220, flexShrink: 0 }} />
      <div style={{ flex: 1, minWidth: 240 }}>
        <div className="skeleton skeleton-line" style={{ width: "60%", height: 26 }} />
        <div className="skeleton skeleton-line" style={{ width: "35%" }} />
        <div className="skeleton skeleton-line" style={{ width: "100%", marginTop: 16 }} />
        <div className="skeleton skeleton-line" style={{ width: "90%" }} />
        <div className="skeleton skeleton-line" style={{ width: "70%" }} />
      </div>
    </div>
  );
}

export function ListRowsSkeleton({ count = 4 }) {
  return (
    <div>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card" style={{ padding: 18, marginBottom: 12 }}>
          <div className="skeleton skeleton-line" style={{ width: "40%" }} />
          <div className="skeleton skeleton-line" style={{ width: "60%" }} />
        </div>
      ))}
    </div>
  );
}
