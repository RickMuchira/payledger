import { Link } from '@inertiajs/react';
import { BarChart3, BookOpen, HelpCircle, LayoutGrid, ListChecks, Receipt, School, Users } from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: '/',
        icon: LayoutGrid,
    },
    {
        title: 'Students',
        href: '/students',
        icon: Users,
    },
    {
        title: 'Batch Entry',
        href: '/batch-entry',
        icon: BookOpen,
    },
    {
        title: 'Classes',
        href: '/classes',
        icon: School,
    },
    {
        title: 'Fee Items',
        href: '/fee-items',
        icon: ListChecks,
    },
    {
        title: 'Summary',
        href: '/summary',
        icon: BarChart3,
    },
    {
        title: 'User Guide',
        href: '/help',
        icon: HelpCircle,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <div className="px-3 py-2 text-xs text-sidebar-foreground/50">
                    <Receipt className="mb-1 inline-block size-3" /> PayLedger v2.0
                </div>
            </SidebarFooter>
        </Sidebar>
    );
}
