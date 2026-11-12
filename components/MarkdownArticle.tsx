'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function MarkdownArticle({ content }: { content: string }) {
  return <div className="prose-archive"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    a: ({ node, ...props }) => <a {...props} target="_blank" rel="noreferrer noopener" />,
    img: ({ node, ...props }) => <img {...props} loading="lazy" alt={props.alt ?? ''} />,
    blockquote: ({ node, ...props }) => <blockquote {...props} />,
  }}>{content}</ReactMarkdown></div>;
}
