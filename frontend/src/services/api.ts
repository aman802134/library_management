import axios from 'axios';

const api = axios.create({
  baseURL: 'http://localhost:4000',
});

// Attach token to every request automatically
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("lms_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const libraryApi = {
  searchBooks: async (query: string = "") => {
    const res = await api.get(`/books/search?q=${query}`);
    return res.data;
  },
  getPopularBooks: async () => {
    const res = await api.get('/books/popular');
    return res.data;
  },
  issueBook: async (userId: number, copyId: number) => {
    const res = await api.post('/transactions/issue', { user_id: userId, copy_id: copyId });
    return res.data;
  },
  returnBook: async (transactionId: number) => {
    const res = await api.post('/transactions/return', { transaction_id: transactionId });
    return res.data;
  },
  reserveBook: async (userId: number, bookId: number) => {
    const res = await api.post('/reservations', { user_id: userId, book_id: bookId });
    return res.data;
  },
  getUserDashboard: async (userId: number) => {
    const res = await api.get(`/users/${userId}`);
    return res.data;
  },
  getNotifications: async (userId: number) => {
    const res = await api.get(`/users/${userId}/notifications`);
    return res.data;
  },
  markNotificationRead: async (notificationId: number) => {
    const res = await api.post(`/notifications/${notificationId}/read`);
    return res.data;
  }
};

export const adminApi = {
  listBooks: async () => {
    const res = await api.get('/admin/books');
    return res.data;
  },
  addBook: async (data: { title: string; author: string; isbn: string; category?: string; description?: string }) => {
    const res = await api.post('/admin/books', data);
    return res.data;
  },
  addBookCopy: async (data: { book_id: number; branch_id: number }) => {
    const res = await api.post('/admin/books/copy', data);
    return res.data;
  },
  listTransactions: async () => {
    const res = await api.get('/admin/transactions');
    return res.data;
  },
  listUsers: async () => {
    const res = await api.get('/admin/users');
    return res.data;
  },
  listBranches: async () => {
    const res = await api.get('/admin/branches');
    return res.data;
  },
  listAllFines: async () => {
    const res = await api.get('/admin/fines');
    return res.data;
  },
  simulateOverdue: async () => {
    const res = await api.post('/admin/test/simulate-overdue');
    return res.data;
  },
  deleteBookCopy: async (copyId: number) => {
    const res = await api.delete(`/admin/books/copy/${copyId}`);
    return res.data;
  },
  deleteBook: async (bookId: number) => {
    const res = await api.delete(`/admin/books/${bookId}`);
    return res.data;
  }
};

export const fineApi = {
  checkOverdue: async () => {
    const res = await api.get('/fines/check');
    return res.data;
  },
  getUserFines: async (userId: number) => {
    const res = await api.get(`/fines/user/${userId}`);
    return res.data;
  },
  payFine: async (fineId: number) => {
    const res = await api.post('/fines/pay', { fine_id: fineId });
    return res.data;
  }
};
