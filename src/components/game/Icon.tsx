import { art } from './art';

export type Picture = keyof typeof art;

export function Icon({ name, size = 23 }: { name: Picture; size?: number }) {
  // All artwork is local, static and drawn for this game.
  return <span className="icon" aria-hidden="true" style={{ width: size, height: size }}
    dangerouslySetInnerHTML={{ __html: art[name] }} />;
}

export function MapSprite({ name, size }: { name: Picture; size: number }) {
  return <svg x={-size / 2} y={-size / 2} width={size} height={size} aria-hidden="true"
    dangerouslySetInnerHTML={{ __html: art[name] }} />;
}
