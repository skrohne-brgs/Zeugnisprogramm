import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import {
  LayoutDashboard,
  Users,
  School,
  BookOpen,
  GraduationCap,
  ClipboardList,
  Settings,
  LogOut,
  Upload,
  FileText,
  Activity,
} from 'lucide-react';

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  adminOnly?: boolean;
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/noten', label: 'Noten', icon: ClipboardList },
  { href: '/klassen', label: 'Klassen', icon: School, adminOnly: true },
  { href: '/schueler', label: 'Schüler', icon: GraduationCap, adminOnly: true },
  { href: '/faecher', label: 'Fächer', icon: BookOpen, adminOnly: true },
  { href: '/lehrer', label: 'Lehrer', icon: Users, adminOnly: true },
  { href: '/schuljahre', label: 'Schuljahre', icon: Activity, adminOnly: true },
  { href: '/ags', label: 'AGs', icon: Users },
  { href: '/textbausteine', label: 'Textbausteine', icon: FileText },
  { href: '/import-export', label: 'Import/Export', icon: Upload, adminOnly: true },
  { href: '/einstellungen/avsv', label: 'AV/SV Einstellungen', icon: Settings, adminOnly: true },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, isAdmin } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const visibleItems = navItems.filter((item) => !item.adminOnly || isAdmin);

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <aside className="w-64 border-r bg-card flex flex-col">
        <div className="p-4 border-b">
          <h1 className="text-xl font-bold text-primary">Zeugnisprogramm</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Niedersachsen Gymnasium</p>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.href || location.pathname.startsWith(item.href + '/');
            return (
              <Link
                key={item.href}
                to={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors',
                  isActive
                    ? 'bg-primary text-primary-foreground'
                    : 'text-foreground hover:bg-accent hover:text-accent-foreground'
                )}
              >
                <Icon className="h-4 w-4 flex-shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t">
          <div className="px-3 py-2 text-sm">
            <p className="font-medium">{user?.vorname} {user?.nachname}</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
            <p className="text-xs text-muted-foreground">{user?.role}</p>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start gap-2 mt-1" onClick={handleLogout}>
            <LogOut className="h-4 w-4" />
            Abmelden
          </Button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <div className="container mx-auto p-6 max-w-7xl">
          {children}
        </div>
      </main>
    </div>
  );
}
