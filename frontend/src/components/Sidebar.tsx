"use client"

import Link from 'next/link';
import { Home, Users, PhoneCall, Megaphone, BarChart, Calendar, Settings, LogOut, ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useRouter, usePathname } from 'next/navigation';

export function Sidebar() {
    const router = useRouter();
    const pathname = usePathname();
    const supabase = createClient();

    const handleLogout = async () => {
        await supabase.auth.signOut();
        router.push('/login');
        router.refresh();
    };

    const navItems = [
        { name: 'Dashboard', href: '/dashboard', icon: Home },
        { name: 'Leads', href: '/leads', icon: Users },
        { name: 'Calls', href: '/calls', icon: PhoneCall },
        { name: 'Campaigns', href: '/campaigns', icon: Megaphone },
        { name: 'Analytics', href: '/analytics', icon: BarChart },
        { name: 'Appointments', href: '/appointments', icon: Calendar },
        { name: 'SIP Settings', href: '/settings/sip', icon: Settings },
    ];

    return (
        <div className="w-64 border-r border-gray-200 bg-white h-screen fixed left-0 top-0 flex flex-col z-50 shadow-sm">
            <div className="p-6 flex items-center gap-2">
                <ShieldCheck className="w-8 h-8 text-[#1b5e20]" />
                <span className="text-xl font-bold text-gray-900 tracking-tight">Raj's CRM</span>
            </div>

            <div className="px-6 py-2">
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Menu</p>
            </div>

            <nav className="flex-1 px-4 space-y-1">
                {navItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname.startsWith(item.href);
                    return (
                        <Link key={item.name} href={item.href}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all font-medium ${isActive
                                    ? 'bg-[#e8f5e9] text-[#1b5e20]'
                                    : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                }`}>
                            <Icon className="w-5 h-5" />
                            <span>{item.name}</span>
                        </Link>
                    );
                })}
            </nav>
            <div className="p-4 border-t border-gray-100">
                <button onClick={handleLogout} className="flex items-center gap-3 px-3 py-2.5 w-full rounded-xl text-red-500 hover:bg-red-50 transition-all font-medium">
                    <LogOut className="w-5 h-5" />
                    Logout
                </button>
            </div>
        </div>
    );
}
