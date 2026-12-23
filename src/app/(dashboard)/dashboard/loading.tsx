export default function DashboardLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Memuat halaman dashboard"
      style={{ width: "100%", display: "flex", flexDirection: "column", gap: 20 }}
    >
      {/* Hero Skeleton */}
      <div
        className="animate-pulse"
        style={{
          height: 112,
          borderRadius: 16,
          background: "linear-gradient(135deg, var(--md-surface-2) 0%, var(--md-surface-1) 100%)",
          border: "1px solid var(--md-outline-variant)",
          padding: "24px 28px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          gap: 10,
        }}
      >
        <div
          style={{
            height: 22,
            width: "38%",
            maxWidth: 320,
            borderRadius: 6,
            background: "var(--md-outline-variant)",
            opacity: 0.55,
          }}
        />
        <div
          style={{
            height: 13,
            width: "62%",
            maxWidth: 520,
            borderRadius: 6,
            background: "var(--md-outline-variant)",
            opacity: 0.35,
          }}
        />
      </div>

      {/* Stat Cards Skeleton */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 w-full">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="animate-pulse"
            style={{
              height: 92,
              borderRadius: 12,
              background: "var(--md-surface-1)",
              border: "1px solid var(--md-outline-variant)",
              padding: "16px 18px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                height: 11,
                width: "55%",
                borderRadius: 4,
                background: "var(--md-outline-variant)",
                opacity: 0.45,
              }}
            />
            <div
              style={{
                height: 22,
                width: "40%",
                borderRadius: 6,
                background: "var(--md-outline-variant)",
                opacity: 0.6,
              }}
            />
            <div
              style={{
                height: 10,
                width: "70%",
                borderRadius: 4,
                background: "var(--md-outline-variant)",
                opacity: 0.3,
              }}
            />
          </div>
        ))}
      </div>

      {/* Main Content Card Skeleton */}
      <div
        className="animate-pulse"
        style={{
          borderRadius: 12,
          background: "var(--md-surface-1)",
          border: "1px solid var(--md-outline-variant)",
          padding: 24,
          display: "flex",
          flexDirection: "column",
          gap: 14,
        }}
      >
        <div
          style={{
            height: 16,
            width: "30%",
            borderRadius: 6,
            background: "var(--md-outline-variant)",
            opacity: 0.5,
          }}
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              style={{
                height: 120,
                borderRadius: 10,
                background: "var(--md-surface-2)",
                border: "1px solid var(--md-outline-variant)",
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
