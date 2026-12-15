import { Minus, ThumbsDown, ThumbsUp } from 'lucide-react'
import { StatusLabel, type StatusTone } from '@/components/ui/status-label'
import { news } from '../data/mock-data'
import type { Sentiment } from '../types'

const sentiments: Record<Sentiment, { label: string; icon: typeof ThumbsUp; tone: StatusTone }> = {
  positive: { label: 'Positive', icon: ThumbsUp, tone: 'good' },
  neutral: { label: 'Neutral', icon: Minus, tone: 'neutral' },
  negative: { label: 'Negative', icon: ThumbsDown, tone: 'critical' },
}

export function NewsFeed() {
  return (
    <ul className="divide-y">
      {news.map((item) => (
        <li key={item.headline} className="flex gap-3 px-3 py-2.5 hover:bg-muted/60">
          <time className="pt-0.5 font-mono text-[11px] text-muted-foreground">{item.time}</time>
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-sm leading-snug">{item.headline}</p>
            <p className="flex flex-wrap items-center gap-x-2 text-[11px] text-muted-foreground">
              <span>{item.source}</span>
              {item.region && <span>· {item.region}</span>}
              <span>·</span>
              <StatusLabel {...sentiments[item.sentiment]} />
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
