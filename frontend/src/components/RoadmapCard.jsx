import { motion } from 'framer-motion'

const ICONS = ['🎯', '📚', '💡', '🛠️', '🚀', '📈', '🌟', '✅']

function BulletList({ title, items }) {
  if (!items || items.length === 0) return null
  return (
    <div className="mt-3 rounded-xl bg-sky-50/80 px-3 py-2 ring-1 ring-primary/10">
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">{title}</p>
      <ul className="mt-1.5 list-inside list-disc text-sm text-slate-700">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  )
}

/**
 * One roadmap step — title, description, optional tools/projects/resources.
 */
export default function RoadmapCard({ step, details, tools, projects, resources, index, total }) {
  const icon = ICONS[index % ICONS.length]
  const toolList = Array.isArray(tools) ? tools : []
  const projectList = Array.isArray(projects) ? projects : []
  const resourceList = Array.isArray(resources) ? resources : []

  return (
    <motion.article
      initial={{ opacity: 0, x: -12 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.35, delay: Math.min(index * 0.06, 0.36) }}
      className="relative pl-0 sm:pl-8"
    >
      {index < total - 1 && (
        <div
          className="absolute left-[1.15rem] top-12 hidden h-[calc(100%-0.5rem)] w-0.5 bg-gradient-to-b from-primary/50 to-primary/10 sm:block"
          aria-hidden
        />
      )}
      <div className="flex gap-4">
        <div
          className="relative z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white text-lg shadow-card ring-2 ring-primary/25"
          aria-hidden
        >
          {icon}
        </div>
        <div className="min-w-0 flex-1 rounded-2xl border border-borderline bg-white p-4 shadow-card">
          <h3 className="font-display text-base font-semibold text-accent">{step}</h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{details}</p>
          <BulletList title="Recommended tools" items={toolList} />
          <BulletList title="Suggested projects" items={projectList} />
          <BulletList title="Learning resources" items={resourceList} />
        </div>
      </div>
    </motion.article>
  )
}
