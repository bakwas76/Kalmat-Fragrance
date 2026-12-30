import { Link } from 'react-router-dom';
import { Heart, LayoutGrid, LogOut, Package, User } from 'lucide-react';

interface Props {
  open: boolean;
  name: string;
  email?: string;
  isAdmin: boolean;
  onClose: () => void;
  onSignOut: () => void;
}

export default function AccountMenu({ open, name, email, isAdmin, onClose, onSignOut }: Props) {
  const items = [
    { to: '/account', label: 'Profile', Icon: User },
    { to: '/account/orders', label: 'Orders', Icon: Package },
    { to: '/wishlist', label: 'Wishlist', Icon: Heart },
    ...(isAdmin ? [{ to: '/admin', label: 'Admin', Icon: LayoutGrid }] : []),
  ];
  return (
    <div
      className={`absolute right-0 top-12 z-50 hidden w-64 origin-top-right border border-line bg-bg-card shadow-luxe transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] lg:block ${
        open ? 'visible scale-100 opacity-100' : 'invisible scale-95 opacity-0'
      }`}
    >
      <div className="border-b border-line bg-ivory px-5 py-4">
        <p className="truncate font-display text-xl text-charcoal">{name}</p>
        <p className="truncate text-xs text-ink-mute">{email}</p>
      </div>
      <div className="px-4 py-2">
        {items.map(({ to, label, Icon }) => (
          <Link key={to} to={to} onClick={onClose} className="kx-account-link">
            <Icon size={15} /> {label}
          </Link>
        ))}
        <button onClick={onSignOut} className="kx-account-link w-full text-left" style={{ color: 'var(--danger)' }}>
          <LogOut size={15} /> Sign out
        </button>
      </div>
    </div>
  );
}
