import { art } from '../components/game/art';
import { LEVELS } from '../data/gameData';
import type { Expedition } from '../types/game';
import { missing } from './expedition';
import { formatDuration, formatPreciseDateTime, formatPreciseDateTimeForFile, getCurrentServerTimestamp } from './time';

async function sprite(svg: string) {
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await image.decode();
  return image;
}

export async function downloadCertificate(session: Expedition) {
  const { result, attempts } = session;
  if (!result || session.screen !== 'finished' || missing(session).length) return;
  const [turtle, chest, serverTime] = await Promise.all([
    sprite(art.turtle), sprite(art.openChest), getCurrentServerTimestamp(), document.fonts.ready,
  ]);
  // A server's Date header is rounded to whole seconds. In a quick save it
  // can predate the local finish by a fraction of a second.
  const saved = Date.parse(serverTime) < Date.parse(result.completedAt)
    ? new Date(Math.max(Date.now(), Date.parse(result.completedAt))).toISOString() : serverTime;
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1140;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');

  function panel(x: number, y: number, w: number, h: number, radius: number, fill: string) {
    if (!ctx) return;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  const ink = '#103c32';
  const leaf = '#056853';
  const cream = '#fffcf0';
  const label = (s: string, x: number, y: number, size: number, color = ink, weight = 800) => {
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = `${weight} ${size}px Campus, "Malgun Gothic", sans-serif`;
    ctx.fillText(s, x, y);
  };

  ctx.fillStyle = leaf;
  ctx.fillRect(0, 0, 1600, 1140);
  panel(37, 37, 1526, 1066, 50, cream);
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#accfac';
  ctx.beginPath();
  ctx.roundRect(61, 61, 1478, 1018, 34);
  ctx.stroke();
  ctx.drawImage(turtle, 94, 76, 190, 190);
  ctx.drawImage(turtle, 1316, 76, 190, 190);
  label('거북이 학교 보물찾기', 800, 159, 45, leaf);
  label('탐험 완주 인증서', 800, 291, 104, ink, 900);
  label('거북이와 함께 다섯 곳의 보물을 모두 찾았어요!', 800, 374, 40, '#3d6952', 650);

  ctx.strokeStyle = '#a5caa6';
  ctx.lineWidth = 8;
  ctx.setLineDash([11, 15]);
  ctx.beginPath();
  ctx.moveTo(270, 500);
  ctx.lineTo(1330, 500);
  ctx.stroke();
  ctx.setLineDash([]);
  LEVELS.forEach(({ id }, i) => {
    const x = 270 + 265 * i;
    panel(x - 83, 435, 166, 166, 83, '#ffeda5');
    ctx.drawImage(chest, x - 67, 451, 134, 126);
    label(`${id}단계`, x, 647, 31);
  });

  panel(140, 698, 1320, 186, 32, '#e1f2df');
  for (const [i, pair] of [['보물', '5 / 5'], ['탐험 시간', formatDuration(result.durationMs)], ['실행 횟수', `${attempts}회`]].entries()) {
    label(pair[0], 360 + 440 * i, 759, 32, leaf, 700);
    label(pair[1], 360 + 440 * i, 841, 65, ink, 900);
  }
  label(`완주  ${formatPreciseDateTime(result.completedAt)}     ·     저장  ${formatPreciseDateTime(saved)}`, 800, 974, 28, '#375f54', 630);
  const link = document.createElement('a');
  link.download = `거북이_학교_완주_${formatPreciseDateTimeForFile(saved)}.jpg`;
  link.href = canvas.toDataURL('image/jpeg', .96);
  document.body.appendChild(link);
  link.click();
  link.remove();
}
