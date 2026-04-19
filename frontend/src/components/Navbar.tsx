"use client";

import Link from "next/link";
import { BookOpen, LayoutDashboard, LogIn, LogOut, Shield, Bell } from "lucide-react";
import { useAuth } from "@/providers/auth-context";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { libraryApi } from "@/services/api";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

export function Navbar() {
  const { user, logout, isLibrarian } = useAuth();
  const [showNotifs, setShowNotifs] = useState(false);
  const queryClient = useQueryClient();

  const { data: notifications } = useQuery({
    queryKey: ["notifications", user?.id],
    queryFn: () => libraryApi.getNotifications(user!.id),
    enabled: !!user && !isLibrarian,
    refetchInterval: 30000, // Check every 30s
  });

  const markRead = useMutation({
    mutationFn: (id: number) => libraryApi.markNotificationRead(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications", user?.id] }),
  });

  const unreadCount = notifications?.filter((n: any) => !n.is_read).length || 0;

  return (
    <nav className="fixed top-0 z-50 w-full border-b border-border/40 bg-background/60 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2 transition-opacity hover:opacity-80">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <BookOpen className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold tracking-tight">LMS</span>
        </Link>

        <div className="flex items-center gap-4">
          {user ? (
            <>
              {!isLibrarian && (
                <>
                  <Link href="/" className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4" /> Library
                  </Link>
                  <Link href="/dashboard" className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary flex items-center gap-1.5">
                    <LayoutDashboard className="h-4 w-4" /> My Books
                  </Link>
                  <div className="relative">
                    <button 
                      onClick={() => setShowNotifs(!showNotifs)}
                      className="relative p-2 text-muted-foreground hover:text-primary transition-colors"
                    >
                      <Bell className="h-5 w-5" />
                      {unreadCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
                        </span>
                      )}
                    </button>

                    <AnimatePresence>
                      {showNotifs && (
                        <motion.div 
                          initial={{ opacity: 0, y: 10, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 10, scale: 0.95 }}
                          className="absolute right-0 mt-2 w-80 rounded-xl border bg-card p-4 shadow-xl z-50"
                        >
                          <div className="flex items-center justify-between mb-3">
                            <h3 className="font-semibold text-sm">Notifications</h3>
                            <span className="text-[10px] text-muted-foreground">{unreadCount} unread</span>
                          </div>
                          <div className="space-y-2 max-h-64 overflow-y-auto pr-1 custom-scrollbar">
                            {notifications?.length === 0 ? (
                              <p className="text-xs text-center py-4 text-muted-foreground">No notifications yet.</p>
                            ) : (
                              notifications?.map((n: any) => (
                                <div 
                                  key={n.id} 
                                  onClick={() => !n.is_read && markRead.mutate(n.id)}
                                  className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-colors ${n.is_read ? 'bg-muted/30 opacity-60' : 'bg-primary/5 border-primary/20 hover:bg-primary/10'}`}
                                >
                                  <div className="font-medium mb-0.5">{n.title}</div>
                                  <div className="text-muted-foreground line-clamp-2">{n.message}</div>
                                </div>
                              ))
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </>
              )}
              {isLibrarian && (
                <Link href="/admin" className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary flex items-center gap-1.5">
                  <Shield className="h-4 w-4" /> Admin
                </Link>
              )}
              <div className="flex items-center gap-3 pl-3 border-l ml-2">
                <span className="text-sm font-medium">{user.full_name.split(" ")[0]}</span>
                <button onClick={logout} className="text-muted-foreground hover:text-foreground transition">
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <Link href="/login" className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-primary transition">
              <LogIn className="h-4 w-4" /> Sign In
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
