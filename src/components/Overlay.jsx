/** Absolutely positioned overlay that covers the playfield. */
export default function Overlay({ children, className = '' }) {
  return (
    <div className={`fade-up absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-cosmic/85 p-4 text-center backdrop-blur-sm ${className}`}>
      {children}
    </div>
  )
}
