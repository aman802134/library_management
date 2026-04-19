"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { adminApi, libraryApi, fineApi } from "@/services/api";
import { useAuth } from "@/providers/auth-context";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import {
  BookOpen, Users, ArrowLeftRight, PlusCircle, Loader2,
  BookMarked, CheckCircle, Clock, X, Plus, Trash2, Building, CircleDollarSign, Zap
} from "lucide-react";
import { Button } from "@/components/ui/button";

type Tab = "books" | "transactions" | "users" | "add-book" | "fines";

export default function AdminPage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>("books");
  const [bookForm, setBookForm] = useState({ title: "", author: "", isbn: "", category: "", description: "" });
  const [copyForm, setCopyForm] = useState({ book_id: 0, branch_id: 0 });
  const [isAddingCopy, setIsAddingCopy] = useState(false);
  const queryClient = useQueryClient();

  const { data: books, isLoading: booksLoading } = useQuery({
    queryKey: ["admin-books"],
    queryFn: adminApi.listBooks,
    enabled: activeTab === "books",
  });

  const { data: transactions, isLoading: txLoading } = useQuery({
    queryKey: ["admin-transactions"],
    queryFn: adminApi.listTransactions,
    enabled: activeTab === "transactions",
  });

  const { data: users, isLoading: usersLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: adminApi.listUsers,
    enabled: activeTab === "users",
  });

  const { data: fines, isLoading: finesLoading } = useQuery({
    queryKey: ["admin-fines"],
    queryFn: adminApi.listAllFines,
    enabled: activeTab === "fines",
  });

  const { data: branches } = useQuery({
    queryKey: ["admin-branches"],
    queryFn: adminApi.listBranches,
    enabled: activeTab === "books" || activeTab === "add-book",
  });

  const addBookMutation = useMutation({
    mutationFn: adminApi.addBook,
    onSuccess: () => {
      toast.success("Book added successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-books"] });
      setBookForm({ title: "", author: "", isbn: "", category: "", description: "" });
      setActiveTab("books");
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Failed to add book"),
  });

  const addCopyMutation = useMutation({
    mutationFn: adminApi.addBookCopy,
    onSuccess: () => {
      toast.success("Copy added successfully!");
      queryClient.invalidateQueries({ queryKey: ["admin-books"] });
      setIsAddingCopy(false);
      setCopyForm({ book_id: 0, branch_id: 0 });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Failed to add copy"),
  });

  const returnMutation = useMutation({
    mutationFn: (transactionId: number) => libraryApi.returnBook(transactionId),
    onSuccess: async () => {
      toast.success("Book returned successfully!");
      await queryClient.invalidateQueries({ queryKey: ["admin-transactions"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-books"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-fines"] });
      await queryClient.invalidateQueries({ queryKey: ["userDashboard"] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Failed to return book"),
  });

  const deleteCopyMutation = useMutation({
    mutationFn: (copyId: number) => adminApi.deleteBookCopy(copyId),
    onSuccess: () => {
      toast.success("Copy removed");
      queryClient.invalidateQueries({ queryKey: ["admin-books"] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Failed to remove copy"),
  });

  const deleteBookMutation = useMutation({
    mutationFn: (bookId: number) => adminApi.deleteBook(bookId),
    onSuccess: () => {
      toast.success("Book entry deleted");
      queryClient.invalidateQueries({ queryKey: ["admin-books"] });
    },
    onError: (err: any) => toast.error(err.response?.data?.error || "Failed to delete book entry"),
  });

  const [expandedBookId, setExpandedBookId] = useState<number | null>(null);

  const tabs = [
    { key: "books" as Tab, label: "Books", icon: BookOpen },
    { key: "transactions" as Tab, label: "Transactions", icon: ArrowLeftRight },
    { key: "users" as Tab, label: "Users", icon: Users },
    { key: "fines" as Tab, label: "Fines", icon: CircleDollarSign },
    { key: "add-book" as Tab, label: "Add Book", icon: PlusCircle },
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="absolute top-0 left-1/2 -z-10 h-[400px] w-[600px] -translate-x-1/2 rounded-full bg-primary/5 blur-[100px]" />

      <div className="mx-auto max-w-6xl px-6 py-8 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Librarian Dashboard</h1>
            <p className="text-muted-foreground mt-1">Welcome, {user?.full_name}</p>
          </div>
          <div className="flex items-center gap-3">
            <Button 
              variant="outline" 
              size="sm"
              className="gap-2 border-amber-500/20 hover:bg-amber-500/5 text-amber-500"
              onClick={async () => {
                try {
                  const res = await adminApi.simulateOverdue();
                  toast.success(res.message);
                } catch (err: any) {
                  toast.error(err.response?.data?.error || "Simulation failed");
                }
              }}
            >
              <Zap className="h-4 w-4" /> Simulate Overdue
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              className="gap-2 border-primary/20 hover:bg-primary/5 text-primary"
              onClick={async () => {
                const res = await fineApi.checkOverdue();
                toast.success(`Check complete! Updated ${res.results.updated} books.`);
                queryClient.invalidateQueries({ queryKey: ["admin-transactions"] });
                queryClient.invalidateQueries({ queryKey: ["admin-fines"] });
              }}
            >
              <Clock className="h-4 w-4" /> Run Overdue Check
            </Button>
            <button
              onClick={logout}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition border rounded-lg px-3 py-2"
            >
              <X className="h-4 w-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b">
          {tabs.map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => {
                setActiveTab(key);
                setIsAddingCopy(false);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition -mb-px ${
                activeTab === key
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Books Tab */}
        {activeTab === "books" && (
          <div className="space-y-6">
            {isAddingCopy && (
              <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="p-4 rounded-xl border bg-muted/50 space-y-4 max-w-md">
                <div className="flex justify-between items-center">
                  <h3 className="font-medium">Add Copy to "{books?.find((b:any) => b.id === copyForm.book_id)?.title}"</h3>
                  <X className="h-4 w-4 cursor-pointer" onClick={() => setIsAddingCopy(false)} />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-medium">Select Branch</label>
                  <select 
                    className="w-full px-3 py-2 rounded-lg border bg-background text-sm"
                    value={copyForm.branch_id}
                    onChange={(e) => setCopyForm({...copyForm, branch_id: parseInt(e.target.value)})}
                  >
                    <option value={0}>Choose a branch...</option>
                    {branches?.map((b: any) => (
                      <option key={b.id} value={b.id}>{b.name} ({b.location})</option>
                    ))}
                  </select>
                </div>
                <Button 
                  className="w-full h-9" 
                  disabled={copyForm.branch_id === 0 || addCopyMutation.isPending}
                  onClick={() => addCopyMutation.mutate(copyForm)}
                >
                  {addCopyMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Confirm Add Copy"}
                </Button>
              </motion.div>
            )}

            {booksLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {books?.map((book: any, idx: number) => {
                  const available = book.copies?.filter((c: any) => c.status === "available").length || 0;
                  const total = book.copies?.length || 0;
                  return (
                    <motion.div key={book.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: idx * 0.06 }}
                      className="rounded-xl border bg-card p-5 space-y-4">
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-semibold text-lg">{book.title}</h3>
                          <p className="text-sm text-muted-foreground">{book.author}</p>
                        </div>
                        {total === 0 && (
                          <button 
                            onClick={() => deleteBookMutation.mutate(book.id)}
                            className="p-1.5 text-muted-foreground hover:text-destructive transition"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="bg-secondary px-2 py-1 rounded-md font-medium">{book.category || "General"}</span>
                        <span className={available > 0 ? "text-green-500 font-medium" : "text-destructive font-medium"}>
                          {available}/{total} Available
                        </span>
                      </div>
                      
                      {expandedBookId === book.id && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="pt-2 border-t space-y-2">
                          <p className="text-[10px] font-bold uppercase text-muted-foreground">Physical Copies</p>
                          {book.copies?.length === 0 ? (
                            <p className="text-xs text-muted-foreground italic">No copies in any branch.</p>
                          ) : (
                            book.copies.map((copy: any) => (
                              <div key={copy.id} className="flex items-center justify-between text-xs p-2 rounded bg-muted/30">
                                <span>ID: #{copy.id} · <span className="text-muted-foreground">{copy.branch?.name || "Branch"}</span></span>
                                <button 
                                  onClick={() => deleteCopyMutation.mutate(copy.id)}
                                  className="text-muted-foreground hover:text-destructive transition"
                                >
                                  <X className="h-3 w-3" />
                                </button>
                              </div>
                            ))
                          )}
                        </motion.div>
                      )}

                      <div className="pt-2 flex gap-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1 gap-1 text-xs"
                          onClick={() => {
                            setCopyForm({ book_id: book.id, branch_id: 0 });
                            setIsAddingCopy(true);
                          }}
                        >
                          <Plus className="h-3 w-3" /> Add Copy
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="text-xs text-muted-foreground"
                          onClick={() => setExpandedBookId(expandedBookId === book.id ? null : book.id)}
                        >
                          {expandedBookId === book.id ? "Hide" : "Manage"}
                        </Button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Transactions Tab */}
        {activeTab === "transactions" && (
          <div className="space-y-3">
            {txLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : (
              transactions?.map((tx: any, idx: number) => (
                <motion.div key={tx.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                  className="flex items-center justify-between rounded-xl border bg-card px-5 py-4">
                  <div className="space-y-1">
                    <p className="font-medium">{tx.copy?.book?.title}</p>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{tx.user?.full_name}</span>
                      <span>·</span>
                      <span>Due {new Date(tx.due_date).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${
                      tx.status === "returned" ? "bg-green-500/10 text-green-500" :
                      tx.status === "overdue" ? "bg-destructive/10 text-destructive" :
                      "bg-primary/10 text-primary"
                    }`}>
                      {tx.status === "returned" ? <CheckCircle className="h-3 w-3" /> :
                       tx.status === "active" ? <BookMarked className="h-3 w-3" /> :
                       <Clock className="h-3 w-3" />}
                      {tx.status}
                    </span>
                    {tx.status === "active" && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-muted-foreground hover:text-primary"
                        onClick={() => returnMutation.mutate(tx.id)}
                        disabled={returnMutation.isPending}
                      >
                        Return
                      </Button>
                    )}
                  </div>
                </motion.div>
              ))
            )}
            {transactions?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">No transactions yet.</div>
            )}
          </div>
        )}

        {/* Fines Tab */}
        {activeTab === "fines" && (
          <div className="space-y-3">
            {finesLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : (
              fines?.map((fine: any, idx: number) => (
                <motion.div key={fine.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                  className="flex items-center justify-between rounded-xl border bg-card px-5 py-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-lg">${fine.amount.toFixed(2)}</p>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded ${fine.status === 'unpaid' ? 'bg-destructive/10 text-destructive' : 'bg-green-500/10 text-green-500'}`}>
                        {fine.status}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      User: <span className="text-foreground font-medium">{fine.user?.full_name}</span> · 
                      Book: <span className="text-foreground font-medium">{fine.transaction?.copy?.book?.title}</span>
                    </p>
                  </div>
                </motion.div>
              ))
            )}
            {fines?.length === 0 && (
              <div className="text-center py-16 text-muted-foreground">No fines recorded yet.</div>
            )}
          </div>
        )}

        {/* Users Tab */}
        {activeTab === "users" && (
          <div className="space-y-3">
            {usersLoading ? (
              <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
            ) : (
              users?.map((u: any, idx: number) => (
                <motion.div key={u.id} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: idx * 0.05 }}
                  className="flex items-center justify-between rounded-xl border bg-card px-5 py-4">
                  <div className="space-y-0.5">
                    <p className="font-medium">{u.full_name}</p>
                    <p className="text-sm text-muted-foreground">{u.email}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {u.branch && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground bg-muted px-2 py-1 rounded-md">
                        <Building className="h-3 w-3" /> {u.branch.name}
                      </span>
                    )}
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      u.role?.name === "librarian" ? "bg-amber-500/10 text-amber-500" : "bg-primary/10 text-primary"
                    }`}>
                      {u.role?.name}
                    </span>
                  </div>
                </motion.div>
              ))
            )}
          </div>
        )}

        {/* Add Book Tab */}
        {activeTab === "add-book" && (
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            className="max-w-lg mx-auto rounded-2xl border bg-card p-8 space-y-6 shadow-sm">
            <h2 className="text-2xl font-bold tracking-tight">Add New Book</h2>
            <form
              onSubmit={(e) => { e.preventDefault(); addBookMutation.mutate(bookForm); }}
              className="space-y-4"
            >
              {[
                { key: "title", label: "Title", required: true, placeholder: "e.g. Clean Code" },
                { key: "author", label: "Author", required: true, placeholder: "e.g. Robert C. Martin" },
                { key: "isbn", label: "ISBN", required: true, placeholder: "e.g. 978-0132350884" },
                { key: "category", label: "Category", required: false, placeholder: "e.g. Programming" },
                { key: "description", label: "Description", required: false, placeholder: "Brief summary..." },
              ].map(({ key, label, required, placeholder }) => (
                <div key={key} className="space-y-1.5">
                  <label className="text-sm font-medium">{label}</label>
                  <input
                    type="text"
                    required={required}
                    placeholder={placeholder}
                    value={(bookForm as any)[key]}
                    onChange={(e) => setBookForm(prev => ({ ...prev, [key]: e.target.value }))}
                    className="w-full px-3 py-2.5 rounded-lg border bg-background/50 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
                  />
                </div>
              ))}
              <Button type="submit" className="w-full mt-4 h-11" disabled={addBookMutation.isPending}>
                {addBookMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : "Create Book Entry"}
              </Button>
            </form>
          </motion.div>
        )}
      </div>
    </div>
  );
}
