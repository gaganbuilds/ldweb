import styles from './MediaSpotlight.module.css';

const MEDIA_ARTICLES = [
  {
    id: 'dailyhunt-women-ai-ds',
    headline: 'Free AI & Data Science Training for Women by LearnDepth Academy',
    publisher: 'Tycoon World / Dailyhunt',
    date: null,
    url: 'https://m.dailyhunt.in/news/india/english/tycoon+world-epaper-dh4c6a646b987d48f5b87f17d40865f089/free+ai+data+science+training+for+women+by+learndepth+academy-newsid-dh4c6a646b987d48f5b87f17d40865f089_2984e900b50b11f186fda0a9581e95e7?sm=Y'
  }
];

function DailyhuntLogo() {
  return (
    <svg
      className={styles.publicationLogo}
      viewBox="0 0 140 30"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Dailyhunt"
    >
      <rect x="0" y="3" width="24" height="24" rx="6" fill="#F47B20" />
      <text
        x="12"
        y="20"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13"
        fontWeight="800"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        dh
      </text>
      <text
        x="31"
        y="21"
        fill="#0F172A"
        fontSize="17"
        fontWeight="700"
        letterSpacing="-0.4"
        fontFamily="system-ui, -apple-system, sans-serif"
      >
        dailyhunt
      </text>
    </svg>
  );
}

export default function MediaSpotlight() {
  if (!MEDIA_ARTICLES || MEDIA_ARTICLES.length === 0) {
    return null;
  }

  const isSingle = MEDIA_ARTICLES.length === 1;

  return (
    <section className={styles.section} aria-labelledby="media-spotlight-heading">
      <div className={styles.container}>
        <header className={styles.header}>
          <p className={styles.eyebrow}>FEATURED IN</p>
          <h2 id="media-spotlight-heading" className={styles.heading}>
            Media Spotlight
          </h2>
        </header>

        <div className={`${styles.cardsRow} ${isSingle ? styles.singleCardRow : ''}`}>
          {MEDIA_ARTICLES.map((article) => (
            <a
              key={article.id}
              href={article.url}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.articleCard}
            >
              <div className={styles.cardTop}>
                <div className={styles.logoWrap}>
                  <DailyhuntLogo />
                </div>

                <h3 className={styles.articleHeadline}>{article.headline}</h3>
              </div>

              <div className={styles.cardBottom}>
                <div className={styles.metaGroup}>
                  <span className={styles.publisher}>{article.publisher}</span>
                  {article.date && <span className={styles.date}>{article.date}</span>}
                </div>

                <span className={styles.readLink}>Read Article &rarr;</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
