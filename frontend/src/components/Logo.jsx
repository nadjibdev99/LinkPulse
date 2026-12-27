import { Link } from 'react-router-dom';
import { Icon } from './Icon';

export function Logo({ size = 'md', to = '/' }) {
  const sizes = {
    sm: {
      box: 'w-7 h-7 rounded-md',
      icon: 'text-body-md',
      text: 'font-title text-title-md',
    },
    md: {
      box: 'w-8 h-8 rounded-lg',
      icon: 'text-body-lg',
      text: 'font-headline text-headline-sm',
    },
    lg: {
      box: 'w-9 h-9 rounded-xl shadow-[0_6px_18px_-2px_rgba(37,99,235,0.35)]',
      icon: 'text-body-lg',
      text: 'font-headline text-[18px] font-bold',
    },
  };
  const s = sizes[size] || sizes.md;

  return (
    <Link to={to} className="inline-flex items-center gap-2.5 w-fit">
      <span
        className={`${s.box} lp-gradient-bg text-on-primary flex items-center justify-center shrink-0`}
      >
        <Icon name="link" className={s.icon} />
      </span>
      <span className={`${s.text} text-on-surface tracking-tight`}>LinkPulse</span>
    </Link>
  );
}
