// Purpose: labelled pill search field.
export function SearchInput({ value, onChange, placeholder, label }: {
  value: string; onChange: (v: string) => void; placeholder: string; label: string;
}) {
  return <div className="search-wrap">
    <span className="search-icon" aria-hidden="true">⌕</span>
    <input className="input" type="search" value={value} placeholder={placeholder}
      aria-label={label} onChange={(e) => onChange(e.target.value)} />
  </div>;
}
