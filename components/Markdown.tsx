'use client';

import ReactMarkdown, { defaultUrlTransform } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import Link from 'next/link';


const urlTransform = (url: string) => (url.startsWith('wiki:') ? url : defaultUrlTransform(url));

export default function Markdown({
  text,
  onOpen,
  mode = 'drawer',
  className,
}: {
  text: string;
  onOpen?: (slug: string) => void;
  mode?: 'drawer' | 'link';
  className?: string;
}) {
  return (
    <div className={className}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={urlTransform}
        components={{
          a({ href, children }) {
            if (href && href.startsWith('wiki:')) {
              const slug = href.slice(5);
              const isConflict = slug === 'utkozesek';
              if (mode === 'link') {
                return (
                  <Link className="wikilink" href={`/wiki/${slug}`}>
                    {children}
                  </Link>
                );
              }
              return (
                <button
                  type="button"
                  className={className?.includes('doc') ? 'wikilink' : `cite${isConflict ? ' conflict' : ''}`}
                  onClick={() => onOpen?.(slug)}
                  title={`Forrás megnyitása: ${slug}`}
                >
                  {children}
                </button>
              );
            }
            return (
              <a href={href} target="_blank" rel="noreferrer">
                {children}
              </a>
            );
          },
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
