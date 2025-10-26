import {
  ChartBarIcon,
  ServerIcon,
  UserGroupIcon,
  PaperAirplaneIcon,
  ChartPieIcon,
  DocumentTextIcon,
} from "@heroicons/react/24/outline";
import { Link, useLocation } from "wouter";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import { ThemeToggle } from "./theme-toggle";

const menuItems = [
  {
    title: "Dashboard",
    url: "/",
    icon: ChartBarIcon,
  },
  {
    title: "SMTP Accounts",
    url: "/smtp-accounts",
    icon: ServerIcon,
  },
  {
    title: "Recipients",
    url: "/recipients",
    icon: UserGroupIcon,
  },
  {
    title: "Campaign",
    url: "/campaign",
    icon: PaperAirplaneIcon,
  },
  {
    title: "Analytics",
    url: "/analytics",
    icon: ChartPieIcon,
  },
  {
    title: "Logs",
    url: "/logs",
    icon: DocumentTextIcon,
  },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
 <SidebarHeader className="p-6 border-b border-sidebar-border">
  <div className="flex items-center gap-3">
    <img 
      src="/dropweb.png" 
      alt="BulkMailManager Logo" 
      className="h-16 w-16 rounded-md scale-110"  // 10% larger
    />
    <div>
      <h2 className="text-base font-semibold text-sidebar-foreground">
        BulkMailManager
      </h2>
      <p className="text-xs text-muted-foreground">Multi-SMTP Manager</p>
    </div>
  </div>
</SidebarHeader>
      <SidebarContent className="p-4">
        <SidebarGroup>
          <SidebarGroupLabel className="text-xs font-medium text-muted-foreground mb-2 px-2">
            Navigation
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="space-y-1">
              {menuItems.map((item) => {
                const Icon = item.icon;
                const isActive = location === item.url;
                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild isActive={isActive} data-testid={`link-${item.title.toLowerCase().replace(" ", "-")}`}>
                      <Link href={item.url}>
                        <Icon className="h-5 w-5" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4 border-t border-sidebar-border">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            v1.0.0
          </div>
          <ThemeToggle />
        </div>
      </SidebarFooter>
    </Sidebar>
  );
}