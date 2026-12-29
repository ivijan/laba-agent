export function LinkifiedText({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s<>"']+)/gi);

  return <span className="linkified-text">{parts.map((part, index) => {
    if (!/^https?:\/\//i.test(part)) return <span key={index}>{part}</span>;

    const url = part.replace(/[.,!?;:]+$/, "");
    const ending = part.slice(url.length);
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("unsupported protocol");
      return <span key={index}><a href={url} target="_blank" rel="noreferrer">{url}</a>{ending}</span>;
    } catch {
      return <span key={index}>{part}</span>;
    }
  })}</span>;
}
