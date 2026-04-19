"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowLeftRight, BookOpen } from "lucide-react";
import toast from "react-hot-toast";
import { motion } from "framer-motion";

import { libraryApi, fineApi } from "@/services/api";
import { useAuth } from "@/providers/auth-context";
import { Button } from "@/components/ui/button";

export default function DashboardPage() {
  const { user: authUser } = useAuth();
  const userId = authUser?.id ?? 1;
  const queryClient = useQueryClient();
  // Track which specific transaction is being returned
  const [returningTxId, setReturningTxId] = useState<number | null>(null);

  const { data: user, isLoading, refetch } = useQuery({
    queryKey: ["userDashboard", userId],
    queryFn: () => libraryApi.getUserDashboard(userId),
    enabled: !!userId,
    // Keep dashboard data fresh — staleTime 0 means always refetch when focus returns
    staleTime: 0,
  });

  const returnMutation = useMutation({
    mutationFn: (transactionId: number) => libraryApi.returnBook(transactionId),
    onSuccess: async () => {
      toast.success("Book returned successfully!");
      setReturningTxId(null);
      // Explicitly refetch instead of just invalidating to force immediate update
      await queryClient.invalidateQueries({ queryKey: ["userDashboard"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-transactions"] });
      refetch();
    },
    onError: (err: any) => {
      toast.error(err.response?.data?.error || "Failed to return book");
      setReturningTxId(null);
    }
  });

  const handleReturn = (txId: number) => {
    setReturningTxId(txId);
    returnMutation.mutate(txId);
  };

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const activeTransactions = user?.transactions?.filter((t: any) => t.status === "active") || [];

  return (
    <div className="relative min-h-screen bg-background p-6">
      <div className="absolute top-0 left-1/2 -z-10 h-[500px] w-[500px] -translate-x-1/2 rounded-full bg-primary/5 blur-[120px]" />
      
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My Dashboard</h1>
            <p className="text-muted-foreground">Welcome back, {user?.full_name || authUser?.full_name || 'User'}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-2xl font-bold">{activeTransactions.length}</div>
              <div className="text-sm text-muted-foreground">Currently Issued</div>
            </div>
            <button
              onClick={() => refetch()}
              className="p-2 rounded-lg border text-muted-foreground hover:text-foreground hover:bg-accent transition"
              title="Refresh"
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Issued Books</h2>
          {activeTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed p-12 text-center text-muted-foreground space-y-2">
              <BookOpen className="h-10 w-10 mx-auto opacity-30" />
              <p>You have no books currently issued.</p>
              <p className="text-sm">Visit the library to find something to read!</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {activeTransactions.map((tx: any, idx: number) => {
                const isThisReturning = returningTxId === tx.id;
                return (
                  <motion.div 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    key={tx.id} 
                    className="flex flex-col sm:flex-row items-center justify-between p-4 rounded-xl border bg-card text-card-foreground shadow-sm"
                  >
                    <div className="mb-4 sm:mb-0 text-center sm:text-left">
                      <h3 className="font-semibold text-lg">Transaction #{tx.id}</h3>
                      <p className="text-sm text-muted-foreground">Due: {new Date(tx.due_date).toLocaleDateString()}</p>
                    </div>
                    <Button 
                      variant="outline"
                      className="w-full sm:w-auto gap-2"
                      onClick={() => handleReturn(tx.id)}
                      disabled={isThisReturning}
                    >
                      {isThisReturning
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <ArrowLeftRight className="h-4 w-4" />
                      }
                      {isThisReturning ? "Returning..." : "Return Book"}
                    </Button>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>

        {/* Reservations Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">My Reservations</h2>
          <div className="grid gap-4">
            {user?.reservations?.filter((r: any) => r.status === 'active').length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
                No active reservations.
              </div>
            ) : (
              user?.reservations?.filter((r: any) => r.status === 'active').map((reser: any, idx: number) => (
                <motion.div 
                  key={reser.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-center justify-between p-4 rounded-xl border bg-primary/5 border-primary/20"
                >
                  <div className="space-y-1">
                    <p className="font-semibold">{reser.book?.title}</p>
                    <p className="text-xs text-muted-foreground">Reserved on {new Date(reser.created_at).toLocaleDateString()}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-primary">Queue Position: #{reser.queuePosition}</div>
                    <p className="text-[10px] text-muted-foreground">We'll notify you when it's your turn</p>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </div>

        {/* Fines Section */}
        <div className="space-y-4">
          <h2 className="text-xl font-semibold tracking-tight">Outstanding Fines</h2>
          <div className="grid gap-4">
            {user?.fines?.length === 0 ? (
              <div className="rounded-xl border border-dashed p-8 text-center text-muted-foreground">
                No outstanding fines. Great job!
              </div>
            ) : (
              user?.fines?.map((fine: any, idx: number) => (
                <motion.div 
                  key={fine.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className={`flex items-center justify-between p-4 rounded-xl border ${fine.status === 'unpaid' ? 'bg-destructive/5 border-destructive/20' : 'bg-green-500/5 border-green-500/20'}`}
                >
                  <div className="space-y-1">
                    <p className="font-semibold text-lg">${fine.amount.toFixed(2)}</p>
                    <p className="text-sm text-muted-foreground">Fine ID: #{fine.id} · Status: <span className="capitalize font-medium">{fine.status}</span></p>
                  </div>
                  {fine.status === "unpaid" && (
                    <Button 
                      size="sm"
                      variant="destructive"
                      onClick={async () => {
                        await fineApi.payFine(fine.id);
                        toast.success("Fine paid successfully!");
                        refetch();
                      }}
                    >
                      Pay Now
                    </Button>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
