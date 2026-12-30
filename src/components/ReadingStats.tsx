"use client";

type Stats = {
  averageRating: number | null;
  tropes: { name: string; count: number }[];
  formats: { name: string; count: number }[];
  formatGroups?: { name: string; label: string; count: number }[];
  months: { month: string; books: number; pages: number }[];
  totalMinutes: number;
  totalBooks: number;
  totalPages: number;
  deeper?: {
    sessionCount: number;
    averageSessionMinutes: number | null;
    pagesPerHour: number | null;
    favoriteAuthors: { name: string; count: number }[];
    ratingSpread: { star: number; count: number }[];
  };
};

const FORMAT_LABEL: Record<string, string> = {
  hardcover: "Hardcover",
  paperback: "Paperback",
  kindle: "Kindle / E-book",
  audiobook: "Audiobook",
  special_edition: "Special Edition",
};

export function ReadingStats({ stats, onWrapped, plus, onUpgrade }: { stats: Stats; onWrapped: () => void; plus?: boolean; onUpgrade?: () => void }) {
  const maxTrope = Math.max(1, ...stats.tropes.map((item) => item.count));
  const maxFormat = Math.max(1, ...stats.formats.map((item) => item.count));
  const maxPages = Math.max(1, ...stats.months.map((item) => item.pages));
  const readingTime = stats.totalMinutes >= 60
    ? `${Math.floor(stats.totalMinutes / 60)}h ${stats.totalMinutes % 60}m`
    : `${stats.totalMinutes}m`;

  return (
    <section className="card stats-card">
      <div className="stats-head">
        <h2 className="serif">Stats & Wrapped</h2>
        <button className="quiet-btn" onClick={onWrapped}>Bookdrift Wrapped</button>
      </div>
      <div className="stats-metrics">
        <div><strong className="serif">{stats.averageRating ?? "—"}</strong><span className="muted">Average rating</span></div>
        <div><strong className="serif">{readingTime}</strong><span className="muted">Cozy Read time</span></div>
        <div><strong className="serif">{stats.totalPages}</strong><span className="muted">Pages finished</span></div>
      </div>
      <p className="muted">Mood & trope breakdown</p>
      <div className="bar-list">
        {(stats.tropes.length ? stats.tropes : [{ name: "No moods yet", count: 0 }]).map((item) => (
          <div key={item.name} className="bar-row">
            <span>{item.name}</span>
            <i style={{ width: `${(item.count / maxTrope) * 100}%` }} />
            <em>{item.count}</em>
          </div>
        ))}
      </div>
      <p className="muted">Kindle, physical, and audio</p>
      <div className="bar-list">
        {(stats.formatGroups ?? []).map((item) => (
          <div key={item.name} className="bar-row">
            <span>{item.label}</span>
            <i style={{ width: `${(item.count / Math.max(1, ...(stats.formatGroups ?? []).map((group) => group.count))) * 100}%` }} />
            <em>{item.count}</em>
          </div>
        ))}
      </div>
      <p className="muted">Format split</p>
      <div className="bar-list">
        {stats.formats.map((item) => (
          <div key={item.name} className="bar-row">
            <span>{FORMAT_LABEL[item.name] ?? item.name}</span>
            <i style={{ width: `${(item.count / maxFormat) * 100}%` }} />
            <em>{item.count}</em>
          </div>
        ))}
      </div>
      <p className="muted">Books & pages per month</p>
      <svg className="month-chart" viewBox="0 0 320 120" role="img" aria-label="Pages finished each month">
        {stats.months.map((item, index) => {
          const height = Math.max(2, (item.pages / maxPages) * 78);
          const x = 8 + index * 26;
          return (
            <g key={item.month}>
              <rect x={x} y={92 - height} width="16" height={height} rx="3" fill="#8c4a32" opacity={item.books ? 0.9 : 0.18} />
              <text x={x + 8} y="110" textAnchor="middle" fontSize="8" fill="#6f675e">{item.month.slice(5)}</text>
            </g>
          );
        })}
      </svg>
      <p className="muted">Deeper stats</p>
      {plus && stats.deeper ? (
        <div className="deeper-stats">
          <div className="stats-metrics">
            <div><strong className="serif">{stats.deeper.pagesPerHour ?? "—"}</strong><span className="muted">Pages per hour</span></div>
            <div><strong className="serif">{stats.deeper.averageSessionMinutes ?? "—"}</strong><span className="muted">Avg session min</span></div>
            <div><strong className="serif">{stats.deeper.sessionCount}</strong><span className="muted">Reading sessions</span></div>
          </div>
          <p className="muted">Favorite authors</p>
          <div className="bar-list">
            {(stats.deeper.favoriteAuthors.length ? stats.deeper.favoriteAuthors : [{ name: "Finish a few books", count: 0 }]).map((item) => (
              <div key={item.name} className="bar-row">
                <span>{item.name}</span>
                <i style={{ width: `${(item.count / Math.max(1, ...stats.deeper!.favoriteAuthors.map((author) => author.count))) * 100}%` }} />
                <em>{item.count}</em>
              </div>
            ))}
          </div>
          <p className="muted">Rating spread</p>
          <div className="bar-list">
            {stats.deeper.ratingSpread.map((item) => (
              <div key={item.star} className="bar-row">
                <span>{item.star}★</span>
                <i style={{ width: `${(item.count / Math.max(1, ...stats.deeper!.ratingSpread.map((row) => row.count))) * 100}%` }} />
                <em>{item.count}</em>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="deeper-lock">
          <p className="muted">Pace, favorite authors, and rating spread are part of Bookdrift+.</p>
          {onUpgrade && <button className="quiet-btn" onClick={onUpgrade}>See Bookdrift+</button>}
        </div>
      )}
    </section>
  );
}
