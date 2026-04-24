import PomodoroTimer from '../components/Pomodoro/PomodoroTimer';

export default function Pomodoro() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] py-8">
      <PomodoroTimer />
    </div>
  );
}
