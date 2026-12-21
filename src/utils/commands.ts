import type { GameCommand } from '../types/game';

export function formatCommandLabel(command: GameCommand) {
  if (command.type === 'catch') {
    return '보물 잡기';
  }

  const direction = command.rotation === 'none'
    ? '직진'
    : `${command.rotation === 'left' ? '왼쪽' : '오른쪽'} ${command.angle}°`;
  return `${direction} · ${command.distanceCm}cm 이동`;
}
