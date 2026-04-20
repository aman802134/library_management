# 📚 OmniLibrary: Distributed Management System

OmniLibrary is a high-fidelity, distributed library management platform designed to solve the challenges of physical book inventory, real-time concurrency, and fair resource allocation across multiple branches.

---

## 🏛️ Architecture & Data Modeling

### **Pattern: Distributed Layered Monolith**
The system follows an N-Tier architecture designed for scalability:
- **Presentation Layer**: Next.js 15 (App Router) with Framer Motion for premium UX.
- **Service Layer**: Express.js (TypeScript) handling business logic and API orchestration.
- **Data Layer**: 3NF-compliant PostgreSQL database hosted on Supabase.
- **Automation Layer**: Background cron workers for automated reservation handoffs and fine accruals.

### **Database Classification: 3NF (Third Normal Form)**
Our schema is strictly normalized to ensure data integrity and zero redundancy:
- **Identity Logic**: Decoupled Users, Roles, and Branches.
- **Asset Logic**: Books separated from physical Book Copies (One-to-Many).
- **Operation Logic**: Transaction logs, Reservation queues, and Fine tracking are all isolated entities with strict foreign key constraints.

---

## 🚀 Key Technical Features

### **1. Optimistic Concurrency Control (HFT Pattern)**
To prevent race conditions during book issuance, we use **Optimistic Locking**. Every `BookCopy` has a `version` column. Updates only succeed if the version hasn't changed since the read, ensuring zero "double-issuing" errors even with high traffic.

### **2. Automated Priority Queue**
The system implements a FIFO (First-In, First-Out) reservation system. When a book is returned, a background worker automatically:
- Identifies the next person in the queue.
- Creates a 24-hour "Lock" on that specific copy for the user.
- Sends an instant notification to the student's dashboard.

### **3. Automated Fine Engine**
Overdue logic is handled by a scheduled cron job that calculates daily fines based on the return policy, updating the student's ledger in real-time.

---

## 📂 Project Structure

```text
├── backend/
│   ├── prisma/             # 3NF Schema Definitions
│   ├── src/
│   │   ├── controllers/    # Business Logic (Issue, Return, Queue)
│   │   ├── lib/            # Automation & Cron Workers
│   │   └── server.ts       # Express Entry Point
├── frontend/
│   ├── src/
│   │   ├── app/            # Next.js App Router (Student/Admin Dashboards)
│   │   ├── components/     # High-fidelity UI Components
│   │   └── services/       # API Integration Layer
├── PITCH_DECK.html         # Interactive Hackathon Presentation
├── DATABASE_GUIDE.md       # Detailed technical documentation (ERD & 3NF)
└── README.md               # You are here

---

## 🔌 API Documentation (Swagger)

The system includes a fully interactive **Swagger UI** for testing and exploring all backend endpoints.

- **URL**: `http://localhost:4000/api-docs`
- **Key Endpoints**:
    - `POST /auth/register` & `login`: Identity management.
    - `GET /books`: Real-time catalog discovery.
    - `POST /transactions/issue`: Concurrency-safe book issuing.
    - `POST /reservations`: Priority queue entry.


### **Prerequisites**
- Node.js (v18+)
- Docker (Optional)
- Supabase Project (PostgreSQL)

### **1. Database Setup**
1. Create a project on [Supabase](https://supabase.com).
2. Copy your **Transaction Connection String**.

### **2. Backend Setup**
```bash
cd backend
npm install
# Update .env with your DATABASE_URL
npx prisma db push
npm run dev
```

### **3. Frontend Setup**
```bash
cd frontend
npm install
npm run dev
```

---

## 🏆 Hackathon Competitive Edge
- **Scalability**: Designed to handle multiple library branches seamlessly.
- **Integrity**: 3NF normalization prevents common data anomalies.
- **UX**: Premium animations and real-time feedback for a seamless user experience.
- **Reliability**: Industrial-grade concurrency control (Optimistic Locking).
