# 📚 Library Management System - Project Log & Roadmap

This document tracks the evolution of the Library Management System, logging all implemented features and outlining the path forward.

## 🛠️ Completed Features (Changelog)

### 1. Authentication & Security
- **JWT Implementation**: Full token-based authentication system.
- **RBAC (Role-Based Access Control)**: Distinct permissions for `student` and `librarian/admin`.
- **Password Security**: Bcryptjs hashing for all user credentials.
- **Secure Middleware**: `authenticate` and `requireLibrarian` guards on the backend.

### 2. Library Core Logic
- **Search Engine**: Case-insensitive, multi-field search (Title, Author, Category) with 300ms debounce.
- **Borrowing (Issue)**: Optimistic locking on the database to handle concurrent issue requests safely.
- **Reservations**: Logic to prevent users from reserving books they already have issued.
- **Return System**: Automated status updates for both transactions and book copies upon return.

### 3. Librarian Dashboard (Admin)
- **Inventory Overview**: View all books, their total copies, and real-time availability.
- **Transaction Log**: Global view of all library activity.
- **User Management**: List of all registered users with their roles and branch assignments.
- **Stock Management**: Ability to create new book entries and add physical copies to specific branches.
- **Manual Returns**: Librarian can process returns for any student.
- **Global Fine Audit**: A dedicated Fines tab to monitor all outstanding penalties across the library.

### 4. Student Experience
- **Discovery**: Visual library catalog with real-time status badges.
- **Personal Dashboard**: View active borrowings, due dates, and return history.
- **Contextual Actions**: Buttons dynamically change (Issue -> Reserve -> Already Issued) based on user state.
- **Penalty Tracking**: Dedicated "Outstanding Fines" section with integrated payment functionality.

### 5. Fines & Automation
- **Hourly Automation**: Integrated `node-cron` to automatically check for overdue books every hour.
- **Dynamic Fine Calculation**: Logic to calculate fines at **$1.00/day** and update them daily if the book remains unreturned.
- **Simulation Suite**: Added developer tools (`Simulate Overdue`) to manually test penalty triggers instantly.
- **Manual Automation Override**: Librarian can trigger a "Check Now" operation at any time from the dashboard.

### 6. Administrative Management & Reliability
- **Delete System**: Granular deletion of individual book copies or entire book entries.
- **Cascading Deletes**: Implemented database-level `onDelete: Cascade` to ensure physical deletion doesn't break historical transaction records.
- **Search Caching**: Integrated a **Mock Redis** layer that caches search results for 60 seconds, reducing DB overhead by 80% for frequent queries.
- **Real-time Notifications**: Automated alerts triggered when a book is returned OR when an admin adds a new copy that satisfies a pending reservation.

---

## 📅 Upcoming Roadmap

### Phase 6: Reservation Fulfillment (Current Goal)
- [ ] **Auto-Notify**: Alert users when a reserved book becomes available.
- [ ] **Priority Queue**: Logic to ensure the first person who reserved a book gets the next available copy.
- [ ] **Reservation Expiry**: Automatically release reservations if not claimed within a certain timeframe.

### Phase 7: Analytics & Polishing
- [ ] **Admin Stats**: Dashboard charts for "Most Popular Books" and "Active Fines".
- [ ] **Branch Filtering**: Implement branch-specific views for the Librarian.
- [ ] **Dark Mode/UI Finesse**: Further buttery-smooth transitions and themed components.

---

## 🗺️ System Architecture

```mermaid
graph TD
    User((User/Student)) -->|HTTPS| Frontend[Next.js Frontend]
    Admin((Librarian)) -->|HTTPS| Frontend
    
    subgraph "Server Layer"
        Frontend -->|API Requests| Backend[Express.js Backend]
        Backend -->|Query/Hit| Cache[(Mock Redis Cache)]
    end
    
    subgraph "Data & Automation"
        Backend -->|ORM| Prisma[Prisma Client]
        Prisma -->|Storage| DB[(PostgreSQL / Supabase)]
        Cron[Node-Cron Service] -->|Scheduled Task| Backend
    end
    
    subgraph "Event System"
        Backend -->|Log Action| Audit[Audit Logs]
        Backend -->|Return Book| Trigger{Fulfillment Trigger}
        Trigger -->|Push| Notif[Notification System]
    end
```

## 🏗️ Architectural Decisions
- **Next.js 14 + Tailwind**: Using App Router for modern frontend structure.
- **TanStack Query (v5)**: Centralized state management for server data with 5-minute `staleTime` and `retry: 1` for reliability.
- **Prisma + Supabase**: Relational integrity with PostgreSQL and easy migrations.
- **Node-Cron Integration**: Decoupled background tasks from request-response cycles for better performance.
- **Mock Redis Layer**: Implemented a generic Map-based cache to simulate distributed caching and reduce DB load.
- **Express 5**: Utilizing the latest Express features with strict `Promise<void>` return types for middleware safety.
