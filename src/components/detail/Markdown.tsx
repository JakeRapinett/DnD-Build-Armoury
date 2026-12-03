import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { EXTERNAL_LINK, safeUrl } from './logic';

/**
 * Renders vault markdown. No rehype-raw, so inline HTML is shown as text, never parsed.
 * Link schemes are filtered by safeUrl; links open in a new tab.
 */
export default function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        urlTransform={safeUrl}
        components={{
          a({ href, children: kids }) {
            if (!href) return <span>{kids}</span>;
            return !href.startsWith('#') ? (
              <a href={href} {...EXTERNAL_LINK}>{kids}</a>
            ) : (
              <a href={href}>{kids}</a>
            );
          },
          img: ({ alt }) => <span>{alt}</span>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

