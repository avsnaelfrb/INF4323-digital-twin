import type { Direction } from '../types/digitalTwin'

// Perintah arah lewat backend -> MQTT topik mini-car/command.
export async function sendCommand(direction: Direction) {
  const response = await fetch('/api/command', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ direction }),
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
}
