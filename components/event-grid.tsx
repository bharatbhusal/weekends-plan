import { NormalizedEvent } from '@/types/event'
import { EventCard } from './event-card'

interface EventGridProps {
  events: NormalizedEvent[]
  watchedIds?: string[]
  onToggleWatch?: (id: string) => void
  canModerate?: boolean
  onBlacklist?: (id: string) => void
  onVerify?: (id: string) => void
}

export function EventGrid({
  events,
  watchedIds = [],
  onToggleWatch,
  canModerate,
  onBlacklist,
  onVerify,
}: EventGridProps) {
  if (events.length === 0) return null

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard
          key={event._id}
          event={event}
          variant="box"
          isWatched={watchedIds.includes(event._id)}
          onToggleWatch={onToggleWatch}
          canModerate={canModerate}
          onBlacklist={onBlacklist}
          onVerify={onVerify}
        />
      ))}
    </div>
  )
}
