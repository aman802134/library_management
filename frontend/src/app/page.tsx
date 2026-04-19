"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Search, BookMarked, BookmarkPlus, Loader2, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

import { libraryApi } from "@/services/api";
import { useAuth } from "@/providers/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function PopularBooksSection() {
  const { data: popular, isLoading } = useQuery({
    queryKey: ["popular-books"],
    queryFn: libraryApi.getPopularBooks,
  });

  if (isLoading || !popular || popular.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="flex items-center gap-2">
        <div className="h-2 w-2 rounded-full bg-primary animate-pulse" />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">Trending Now</h2>
      </div>
      <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
        {popular.map((book: any, idx: number) => (
          <motion.div 
            key={book.id} 
            initial={{ opacity: 0, scale: 0.9 }} 
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.1 }}
            className="flex-shrink-0 w-64 p-4 rounded-xl border bg-card/40 backdrop-blur-sm space-y-2 border-primary/10 hover:border-primary/30 transition-colors cursor-default"
          >
            <div className="text-[10px] font-bold text-primary uppercase">{book.category}</div>
            <h3 className="font-semibold truncate">{book.title}</h3>
            <p className="text-xs text-muted-foreground truncate">{book.author}</p>
            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground pt-1">
              <BookMarked className="h-3 w-3" />
              <span>{book.totalIssues} times issued</span>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

export default function LibraryPage() {
  const { user } = useAuth();
  const userId = user?.id ?? 1;
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  // Track which specific copy/book ID is loading to avoid blurring all buttons
  const [issuingCopyId, setIssuingCopyId] = useState<number | null>(null);
  const [reservingBookId, setReservingBookId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!searchQuery) {
      setDebouncedQuery("");
      return;
    }
    const timer = setTimeout(() => setDebouncedQuery(searchQuery), 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setDebouncedQuery(searchQuery);
  };

  const { data: books, isLoading: booksLoading } = useQuery({
    queryKey: ["books", debouncedQuery],
    queryFn: () => libraryApi.searchBooks(debouncedQuery),
    staleTime: 2 * 60 * 1000,
    placeholderData: (prev) => prev,
  });

  const { data: userData } = useQuery({
    queryKey: ["userDashboard", userId],
    queryFn: () => libraryApi.getUserDashboard(userId),
    enabled: !!userId,
  });

  const activeBookIds = userData?.transactions
    ?.filter((t: any) => t.status === "active")
    ?.map((t: any) => t.copy?.book_id) || [];

  const isLoading = booksLoading;

  const issueMutation = useMutation({
    mutationFn: (copyId: number) => libraryApi.issueBook(userId, copyId),
    onSuccess: () => {
      toast.success("Book issued successfully!");
      // Invalidate both the book list AND the dashboard so My Books refreshes
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["userDashboard", userId] });
      setIssuingCopyId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to issue book");
      setIssuingCopyId(null);
    }
  });

  const reserveMutation = useMutation({
    mutationFn: (bookId: number) => libraryApi.reserveBook(userId, bookId),
    onSuccess: () => {
      toast.success("Book reserved successfully!");
      setReservingBookId(null);
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to reserve book");
      setReservingBookId(null);
    }
  });

  const handleIssue = (copyId: number) => {
    setIssuingCopyId(copyId);
    issueMutation.mutate(copyId);
  };

  const handleReserve = (bookId: number) => {
    setReservingBookId(bookId);
    reserveMutation.mutate(bookId);
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-background p-6">
      <div className="absolute top-0 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-primary/10 blur-[120px]" />
      
      <div className="mx-auto max-w-5xl space-y-16">
        <div className="text-center space-y-6 pt-8">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex justify-center"
          >
            <span className="px-4 py-1.5 rounded-full bg-primary/5 border border-primary/10 text-primary text-[10px] font-bold tracking-[0.2em] uppercase backdrop-blur-md">
              Distributed Management System
            </span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-6xl font-extrabold tracking-tight"
          >
            Omni<span className="gradient-text">Library</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="text-muted-foreground max-w-2xl mx-auto text-lg leading-relaxed"
          >
            The next generation of library logistics. Track physical inventory across multiple branches, 
            automate priority queues, and manage transactions with atomic precision.
          </motion.p>
        </div>

        {/* Feature Highlights */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: "Smart Queueing", desc: "Automated priority locks and fair reservation handoffs.", icon: "🎯", color: "from-blue-500/20" },
            { title: "Multi-Branch", desc: "Real-time stock tracking across a distributed network.", icon: "🌐", color: "from-purple-500/20" },
            { title: "Auto-Maintenance", desc: "Background workers handle fines and overdue logic.", icon: "⚡", color: "from-pink-500/20" }
          ].map((f, i) => (
            <motion.div 
              key={f.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 + i * 0.1 }}
              className={`p-6 rounded-2xl bg-gradient-to-br ${f.color} to-transparent border border-primary/5 backdrop-blur-sm hover:border-primary/20 transition-all group`}
            >
              <div className="text-2xl mb-3 group-hover:scale-110 transition-transform inline-block">{f.icon}</div>
              <h3 className="font-bold text-sm mb-1">{f.title}</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
            </motion.div>
          ))}
        </div>

        <form onSubmit={handleSearch} className="flex max-w-xl mx-auto items-center gap-2 p-1 rounded-2xl bg-secondary/50 border border-primary/5 shadow-inner">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input 
              placeholder="Search by title, author, or category..." 
              className="pl-11 bg-transparent border-none shadow-none focus-visible:ring-0"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <Button type="submit" className="rounded-xl shadow-lg shadow-primary/20">Search</Button>
        </form>

        {!searchQuery && (
          <PopularBooksSection />
        )}

        {isLoading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {books?.map((book: any, idx: number) => {
              const availableCopies = book.copies?.filter((c: any) => c.status === "available") || [];
              const hasAvailable = availableCopies.length > 0;
              const thisCopyId = availableCopies[0]?.id;
              // Only THIS card's button is pending — not all cards
              const isThisIssuing = issuingCopyId === thisCopyId;
              const isThisReserving = reservingBookId === book.id;
              const isAlreadyIssued = activeBookIds.includes(book.id);

              return (
                <motion.div 
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -5 }}
                  key={book.id} 
                  className="group rounded-2xl border bg-card text-card-foreground shadow-md hover:shadow-xl transition-all duration-300 flex flex-col overflow-hidden"
                >
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-[10px] font-bold text-primary px-2 py-0.5 bg-primary/5 rounded-full uppercase tracking-wider">
                        {book.category || 'General'}
                      </span>
                      <div className={`h-2 w-2 rounded-full ${hasAvailable ? 'bg-green-500 animate-pulse' : 'bg-destructive'}`} />
                    </div>
                    
                    <h3 className="font-bold text-xl leading-tight mb-2 group-hover:text-primary transition-colors">{book.title}</h3>
                    <p className="text-sm text-muted-foreground mb-4 flex-1">{book.author}</p>
                    
                    <div className="flex items-center justify-between text-sm mb-6">
                      <span className={`px-2 py-1 rounded-lg text-xs font-bold ${hasAvailable ? 'bg-green-500/10 text-green-600' : 'bg-destructive/10 text-destructive'}`}>
                        {availableCopies.length} In Stock
                      </span>
                    </div>

                    <div className="flex gap-2 w-full mt-auto">
                      {isAlreadyIssued ? (
                        <Button 
                          variant="secondary" 
                          className="flex-1 gap-2 cursor-default opacity-80"
                          disabled
                        >
                          <CheckCircle className="h-4 w-4 text-green-500" />
                          Already Issued
                        </Button>
                      ) : hasAvailable ? (
                        <Button 
                          className="flex-1 gap-2 bg-gradient-to-r from-primary to-indigo-600 hover:opacity-90 transition-opacity" 
                          onClick={() => handleIssue(thisCopyId)}
                          disabled={isThisIssuing}
                        >
                          {isThisIssuing
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : <BookMarked className="h-4 w-4" />
                          }
                          {isThisIssuing ? "Issuing..." : "Issue Now"}
                        </Button>
                      ) : (
                        <Button 
                          variant="secondary" 
                          className="flex-1 gap-2 hover:bg-secondary/80"
                          onClick={() => handleReserve(book.id)}
                          disabled={isThisReserving}
                        >
                          {isThisReserving
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : <BookmarkPlus className="h-4 w-4" />
                          }
                          {isThisReserving ? "Reserving..." : "Join Queue"}
                        </Button>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
            
            {books?.length === 0 && (
              <div className="col-span-full text-center py-20 text-muted-foreground">
                No books found matching your search.
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
