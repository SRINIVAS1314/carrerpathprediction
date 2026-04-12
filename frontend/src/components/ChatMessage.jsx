import { motion } from 'framer-motion'

/**
 * Single chat bubble — user (sky) vs assistant (neutral).
 */
export default function ChatMessage({ role, content }) {
  const isUser = role === 'user'

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[85%] ${
          isUser
            ? 'rounded-br-md bg-sky-400 text-white'
            : 'rounded-bl-md border border-borderline bg-white text-slate-700'
        }`}
      >
        <p className="whitespace-pre-wrap break-words">{content}</p>
      </div>
    </motion.div>
  )
}
