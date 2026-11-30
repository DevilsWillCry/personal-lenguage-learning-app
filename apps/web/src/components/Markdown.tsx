import ReactMarkdown from "react-markdown";

/**
 * Authored content (trusted, but still rendered safely): react-markdown builds React elements and, without
 * a raw-HTML plugin, ignores any HTML in the source. Unsafe link protocols are stripped by its default transform.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="flex flex-col gap-2 [&_a]:text-accent [&_a]:underline [&_code]:rounded [&_code]:bg-black/5 [&_code]:px-1 dark:[&_code]:bg-white/10 [&_ol]:list-decimal [&_ol]:pl-5 [&_pre]:overflow-x-auto [&_ul]:list-disc [&_ul]:pl-5">
      <ReactMarkdown>{children}</ReactMarkdown>
    </div>
  );
}
