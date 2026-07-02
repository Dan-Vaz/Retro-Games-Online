export function generateRoomCode(): string {
  return 'SALA-' + Math.random().toString(16).slice(2, 6).toUpperCase();
}
