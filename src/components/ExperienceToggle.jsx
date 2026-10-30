const OPTIONS = [
  { id: 'arcade', label: 'Sai Arcade', emoji: '🕹️', href: './' },
  { id: 'seed', label: 'The Seed Keeper', emoji: '🌱', href: './seed-keeper/' },
]

/**
 * Switches between the arcade and The Seed Keeper (a separate 3D page on the same site).
 * `base` is the path back to the site root from the current page.
 */
export default function ExperienceToggle({ current, base = '' }) {
  return (
    <nav className="relative z-20 flex h-14 items-center justify-center bg-black/30 px-4 backdrop-blur">
      <div aria-label="Choose experience" className="flex rounded-full bg-white/10 p-1 text-sm ring-1 ring-white/15">
        {OPTIONS.map((o) => (
          <a
            key={o.id}
            href={base + o.href}
            aria-current={current === o.id ? 'page' : undefined}
            className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold transition sm:px-4 ${
              current === o.id ? 'bg-gold text-cosmic' : 'text-white/75 hover:text-white'
            }`}
          >
            <span aria-hidden>{o.emoji}</span> {o.label}
          </a>
        ))}
      </div>
    </nav>
  )
}
