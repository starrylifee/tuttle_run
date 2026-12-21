import { useState } from 'react';
import { AdminPasswordModal } from './components/game/AdminPasswordModal';
import { CommandPanel } from './components/game/CommandPanel';
import { GameBoard } from './components/game/GameBoard';
import { GuideModal } from './components/game/GuideModal';
import { Icon } from './components/game/Icon';
import { ModalShell } from './components/game/ModalShell';
import { RecordsModal } from './components/game/RecordsModal';
import { ResultPanel } from './components/game/ResultPanel';
import { StageSolutionModal } from './components/game/StageSolutionModal';
import { StatusBar } from './components/game/StatusBar';
import { useGameEngine } from './hooks/useGameEngine';

type Overlay = 'guide' | 'records' | 'teacher' | 'answer' | 'restart' | null;

export default function App() {
  const game = useGameEngine();
  const [modal, setModal] = useState<Overlay>(null);
  const close = () => setModal(null);
  const { session } = game;
  const isPlaying = session.screen === 'play';
  const running = Boolean(game.motion);

  return (
    <div className="school-app">
      <header className="masthead">
        <div className="wrap top">
          <div className="brand">
            <Icon name="turtle" size={64} />
            <h1>거북이 학교 보물찾기</h1>
          </div>
          <div className="tools">
            <div className="timer" aria-label="탐험 시간" role="timer">
              <Icon name="time" size={22} />{game.elapsedText}
            </div>
            <button onClick={() => setModal('guide')} disabled={running} aria-label="놀이 방법">
              <Icon name="help" /><span>놀이 방법</span>
            </button>
            <button onClick={() => setModal('records')} disabled={running} aria-label="기록 보기">
              <Icon name="trophy" /><span>기록</span>
            </button>
            <button onClick={() => setModal('restart')} disabled={running} aria-label="처음부터">
              <Icon name="reset" /><span>처음부터</span>
            </button>
          </div>
        </div>
      </header>
      <main className="wrap game">
        <StatusBar session={session} />
        <GameBoard game={game} />
        <div className="panel-space">
          {isPlaying
            ? <CommandPanel key={session.level} game={game} onAnswer={() => setModal('teacher')} />
            : <ResultPanel game={game} />}
          {!game.writable && <p role="status" className="local-warning">이 창을 닫으면 이번 탐험 기록이 사라져요.</p>}
        </div>
      </main>
      {modal === 'guide' && <GuideModal onClose={close} />}
      {modal === 'records' && (
        <RecordsModal records={game.records} previous={game.legacyRecords} writable={game.writable} onClose={close} />
      )}
      {modal === 'teacher' && <AdminPasswordModal isOpen onClose={close} onSuccess={() => {
        game.seeSolution();
        setModal('answer');
      }} />}
      {modal === 'answer' && (
        <StageSolutionModal level={game.level} retry={close} skip={() => { game.skip(); close(); }} />
      )}
      {modal === 'restart' && (
        <ModalShell isOpen title="처음부터 다시 할까요?" onClose={close} actions={<>
          <button className="button button--subtle" onClick={close}>계속하기</button>
          <button className="button button--primary" onClick={() => { game.restart(); close(); }}>처음부터</button>
        </>}>
          <p>이번 탐험의 길과 보물이 사라져요. 완주 기록은 남아요.</p>
        </ModalShell>
      )}
    </div>
  );
}
