import { Children, isValidElement, useEffect, useId, type ReactNode } from 'react'
import { Square, Volume2 } from 'lucide-react'
import { useStore } from '@/store'
import { isRecorded, speak, speakingId, stopSpeech, useSpeakingId, useSpeechSupport } from '@/lib/speech'
import { CHOICE_LABELS } from '@/content/speech-static'
import { cn } from '@/lib/util'

/** Plain text of a React subtree, so a speech bubble can be read aloud as written. */
export function textOf(node: ReactNode): string {
  if (node === null || node === undefined || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(textOf).join('')
  if (isValidElement<{ children?: ReactNode }>(node)) return Children.toArray(node.props.children).map(textOf).join('')
  return ''
}

/** Choices read out one by one: «الاختيار الأول»، then the choice itself. */
export const choicesText = (options: string[]) => options.flatMap((o, i) => [CHOICE_LABELS[i] ?? 'اختيار آخر', o])

interface Props {
  /** what to read; several sentences (or lists of them) are read in order with a pause between them */
  text: string | (string | string[] | undefined | null | false)[]
  label?: string
  variant?: 'pill' | 'icon'
  tone?: 'lavender' | 'sun' | 'forest' | 'light'
  className?: string
}

const TONES = { lavender: 'bg-lavender text-forest', sun: 'bg-sun text-forest', forest: 'bg-forest text-sun', light: 'bg-white/15 text-cream' }

/**
 * «اقرأ لي» button. Plays the recording of the given sentences; pressing again stops it.
 * Sentences without a recording are read by the device voice only if a parent allowed that;
 * otherwise the button is not shown for them.
 */
export function ReadAloud({ text, label = 'اقرأ لي', variant = 'pill', tone = 'lavender', className }: Props) {
  const id = useId()
  const on = useStore((s) => s.settings.readAloud !== false)
  const deviceAllowed = useStore((s) => s.settings.deviceVoice === true)
  const device = useSpeechSupport() === 'ready' && deviceAllowed
  const speaking = useSpeakingId() === id
  const parts = (Array.isArray(text) ? text.flat().filter(Boolean) : [text]) as string[]
  const full = parts.join('\n')
  const recorded = isRecorded(parts)
  const available = on && (recorded || device)

  useEffect(() => () => { if (speakingId() === id) stopSpeech() }, [id])
  // the words changed under a reader that is still speaking (next scene, next question): stop
  useEffect(() => { if (speakingId() === id) stopSpeech() }, [full, id])

  if (!available || !full.trim()) return null
  const toggle = (e: React.MouseEvent) => { e.stopPropagation(); if (speaking) stopSpeech(); else speak(id, parts) }

  if (variant === 'icon') {
    return (
      <button type="button" onClick={toggle} aria-label={speaking ? 'أوقف القراءة' : label} aria-pressed={speaking} title={recorded ? 'قراءة مسجّلة' : 'قراءة بصوت الجهاز'} data-read-aloud className={cn('relative grid size-10 shrink-0 place-items-center rounded-full transition before:absolute before:-inset-1 active:scale-90', TONES[tone], speaking && 'ring-4 ring-sun/50', className)}>
        {speaking ? <Square size={14} fill="currentColor" /> : <Volume2 size={19} />}
      </button>
    )
  }
  return (
    <button type="button" onClick={toggle} aria-pressed={speaking} title={recorded ? 'قراءة مسجّلة' : 'قراءة بصوت الجهاز'} data-read-aloud className={cn('flex min-h-12 items-center gap-2 rounded-full ps-3 pe-4 font-display text-base font-bold transition active:scale-95', TONES[tone], speaking && 'ring-4 ring-sun/50', className)}>
      <span className={cn('grid size-8 place-items-center rounded-full', tone === 'forest' || tone === 'light' ? 'bg-white/15' : 'bg-white/60')}>{speaking ? <Square size={13} fill="currentColor" /> : <Volume2 size={18} />}</span>
      <span className="leading-tight">{speaking ? 'أوقف القراءة' : label}{!recorded && <span className="block text-[0.62rem] font-medium opacity-70">صوت الجهاز الآلي</span>}</span>
    </button>
  )
}
