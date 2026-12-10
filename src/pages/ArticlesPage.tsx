import React, { useEffect, useState } from 'react';
import { BookOpen, Search } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { Article } from '../types/hardware';
import { Breadcrumb, EmptyState, LoadingGrid } from '../components/SharedUI';

// Safe HTML-to-React renderer using browser DOMParser (no dangerouslySetInnerHTML)
function renderSafeHtmlNodes(html: string): React.ReactNode[] {
  if (typeof DOMParser === 'undefined') {
    return [<p key="ssr">{html.replace(/<[^>]+>/g, ' ')}</p>];
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const walk = (node: ChildNode, keyPrefix: string): React.ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const el = node as HTMLElement;
    const tag = el.tagName.toLowerCase();
    const children = Array.from(el.childNodes).map((c, idx) => walk(c, `${keyPrefix}-${idx}`));
    switch (tag) {
      case 'h2':
        return (
          <h2 key={keyPrefix} className="text-xl font-extrabold text-[#202938] dark:text-white mt-7 mb-3">
            {children}
          </h2>
        );
      case 'h3':
        return (
          <h3 key={keyPrefix} className="text-lg font-bold text-[#202938] dark:text-white mt-6 mb-2.5">
            {children}
          </h3>
        );
      case 'h4':
        return (
          <h4 key={keyPrefix} className="text-base font-bold mt-4 mb-2">
            {children}
          </h4>
        );
      case 'ul':
        return (
          <ul key={keyPrefix} className="list-disc pr-5 my-3 space-y-1.5 text-sm leading-7">
            {children}
          </ul>
        );
      case 'ol':
        return (
          <ol key={keyPrefix} className="list-decimal pr-5 my-3 space-y-1.5 text-sm leading-7">
            {children}
          </ol>
        );
      case 'li':
        return <li key={keyPrefix}>{children}</li>;
      case 'strong':
      case 'b':
        return <strong key={keyPrefix} className="font-bold">{children}</strong>;
      case 'em':
        return <em key={keyPrefix}>{children}</em>;
      case 'p':
      default:
        return (
          <p key={keyPrefix} className="text-sm sm:text-[15px] leading-8 text-[#3B3D40] dark:text-slate-300 my-3">
            {children}
          </p>
        );
    }
  };
  return Array.from(doc.body.childNodes).map((c, idx) => walk(c, `node-${idx}`));
}

export const ArticlesListPage: React.FC = () => {
  const { navigate } = useApp();
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('همه');
  const [query, setQuery] = useState('');

  useEffect(() => {
    setLoading(true);
    fetch(`/api/articles?category=${encodeURIComponent(category)}&q=${encodeURIComponent(query)}`)
      .then((r) => (r.ok ? r.json() : { articles: [] }))
      .then((data: { articles: Article[] }) => setArticles(data.articles || []))
      .finally(() => setLoading(false));
  }, [category, query]);

  const categories = ['همه', 'راهنمای خرید', 'آموزش تخصصی', 'مقایسه و بررسی', 'اسمبل و نگهداری'];

  return (
    <div className="max-w-[1240px] mx-auto px-4 sm:px-6 py-8">
      <Breadcrumb items={[{ label: 'خانه', to: '/' }, { label: 'مقالات و راهنمای انتخاب قطعات' }]} />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#202938] dark:text-white">
            راهنماها و مقالات تخصصی سخت‌افزار
          </h1>
          <p className="mt-1.5 text-sm text-[#7A8595] dark:text-slate-400">
            مقالات فنی برای انتخاب هوشمندانه قطعات و آشنایی با استانداردهای اسمبل
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#7A8595] absolute right-3 top-3" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="جستجو در مقالات..."
            aria-label="جستجو در مقالات"
            className="w-full rounded-xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] pr-9 pl-3 py-2.5 text-xs focus:outline-none focus:border-[#277CEA]"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-white dark:bg-[#171E29] border border-[#E4E9F1] dark:border-[#263142] mb-6 w-fit">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
              category === cat ? 'bg-[#277CEA] text-white' : 'text-[#7A8595] hover:text-[#202938]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {loading ? (
        <LoadingGrid rows={4} />
      ) : articles.length === 0 ? (
        <EmptyState
          title="مقاله‌ای با این مشخصات یافت نشد"
          description="عبارت جستجو را تغییر دهید یا دسته‌بندی «همه» را انتخاب کنید."
          actionLabel="نمایش همه مقالات"
          onAction={() => {
            setCategory('همه');
            setQuery('');
          }}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((art) => (
            <button
              key={art.id}
              type="button"
              onClick={() => navigate(`/articles/${encodeURIComponent(art.slug)}`)}
              className="text-right rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden hover:border-[#277CEA] transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#F5F7FB] dark:bg-[#0F141C] overflow-hidden border-b border-[#E4E9F1] dark:border-[#263142]">
                {art.imageUrl ? (
                  <img
                    src={art.imageUrl}
                    alt={art.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[#277CEA]">
                    <BookOpen className="w-8 h-8" />
                  </div>
                )}
              </div>
              <div className="p-5 flex-1">
                <div className="text-xs text-[#7A8595] mb-2">
                  <span>{art.category}</span>
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>{art.readTimeMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span>
                </div>
                <h2 className="text-base font-bold leading-7 text-[#202938] dark:text-white">
                  {art.title}
                </h2>
                <p className="mt-2 text-xs leading-6 text-[#7A8595] dark:text-slate-400">
                  {art.excerpt}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export const ArticleDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { navigate } = useApp();
  const [article, setArticle] = useState<Article | null>(null);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/articles/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.article) {
          setArticle(data.article);
          setRelated(data.related || []);
          document.title = data.article.seoTitle || `${data.article.title} | pccreate.ir`;
        } else {
          setArticle(null);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10">
        <LoadingGrid rows={2} />
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 py-10">
        <EmptyState
          title="مقاله مورد نظر یافت نشد"
          description="احتمالاً آدرس مقاله تغییر کرده یا منتشر نشده است."
          actionLabel="بازگشت به فهرست مقالات"
          onAction={() => navigate('/articles')}
        />
      </div>
    );
  }

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.seoDescription || article.excerpt,
    author: { '@type': 'Person', name: article.author },
    datePublished: article.publishedAt,
  });

  return (
    <div className="max-w-[920px] mx-auto px-4 sm:px-6 py-8">
      <script type="application/ld+json">{jsonLd}</script>

      <Breadcrumb
        items={[
          { label: 'خانه', to: '/' },
          { label: 'مقالات', to: '/articles' },
          { label: article.title },
        ]}
      />

      <article className="rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] overflow-hidden">
        {article.imageUrl && (
          <div className="aspect-[16/9] max-h-[420px] w-full overflow-hidden border-b border-[#E4E9F1] dark:border-[#263142]">
            <img
              src={article.imageUrl}
              alt={article.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="p-6 sm:p-10">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#7A8595] mb-3">
            <span>{article.category}</span>
            <span aria-hidden="true">·</span>
            <span>نویسنده: {article.author}</span>
            <span aria-hidden="true">·</span>
            <span>{new Date(article.publishedAt).toLocaleDateString('fa-IR')}</span>
            <span aria-hidden="true">·</span>
            <span>{article.readTimeMinutes.toLocaleString('fa-IR')} دقیقه مطالعه</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold leading-[1.4] text-[#202938] dark:text-white [text-wrap:balance]">
            {article.title}
          </h1>

          <p className="mt-4 text-base leading-8 text-[#7A8595] dark:text-slate-300 border-b border-[#E4E9F1] dark:border-[#263142] pb-6">
            {article.excerpt}
          </p>

          <div className="mt-6">{renderSafeHtmlNodes(article.contentHtml)}</div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold mb-4">مقالات مرتبط</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => navigate(`/articles/${encodeURIComponent(r.slug)}`)}
                className="text-right rounded-2xl border border-[#E4E9F1] dark:border-[#263142] bg-white dark:bg-[#171E29] p-4 hover:border-[#277CEA]"
              >
                <div className="text-xs text-[#7A8595] mb-1">{r.category}</div>
                <div className="text-sm font-bold leading-6">{r.title}</div>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
