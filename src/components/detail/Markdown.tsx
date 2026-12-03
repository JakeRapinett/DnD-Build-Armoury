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
            // A "#anchor" would be read by the hash router as view state, so it is plain text (R2 S2).
            if (!href || href.startsWith('#')) return <span>{kids}</span>;
            return <a href={href} {...EXTERNAL_LINK}>{kids}</a>;
          },
          // A scroll wrapper keeps real table semantics (R2 N6).
          table: ({ children: kids }) => <div className="table-scroll"><table>{kids}</table></div>,
          img: ({ alt }) => <span>{alt}</span>,
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}

