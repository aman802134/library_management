# 🗄️ Database Architecture & Relationship Guide

To impress the judges, you should explain the database as a **"Relational Distributed Ecosystem."** Instead of just tables, focus on how the data **flows** to solve real-world library problems.

---

## 1. The Core Hierarchy: Book vs. Copy
**The Relationship**: `Book` (1) ↔ (N) `BookCopy`
- **Book**: This is your "Global Catalog." It contains the ISBN, Title, and Author. No physical stock is here.
- **BookCopy**: This represents the **physical entity** on a shelf. 
- **Judge-Winning Logic**: *"By separating the Catalog (Book) from the Inventory (Copy), our system can track a single title across multiple branches simultaneously without data duplication."*

---

## 2. Distributed Logistics: The Branch Model
**The Relationship**: `Branch` (1) ↔ (N) `BookCopy` / `User`
- **Logic**: Every `BookCopy` belongs to a specific `Branch`.
- **User Affinity**: Users are also linked to a "Home Branch," but our architecture allows them to interact with copies in any branch (Distributed access).

---

## 3. The Lifecycle: IssueTransactions
**The Relationship**: `User` (1) ↔ (N) `IssueTransaction` ↔ (1) `BookCopy`
- **Working Principle**: When a student issues a book, a `Transaction` record is created. It acts as the "Contract" between the user and the library.
- **Status States**: `active` -> `returned` or `overdue`. 
- **The Fine Connection**: A `Fine` is strictly tied to a `Transaction` ID (1-to-1). If a transaction becomes overdue, the automation engine spawns a fine linked to that specific event.

---

## 4. The Priority Engine: Reservations
**The Relationship**: `User` (1) ↔ (N) `Reservation` ↔ (1) `Book`
- **Smart Queueing**: Reservations are linked to the **Book** (the title), not a specific copy. 
- **Fulfillment**: When *any* copy of that book returns to *any* branch, the system scans the `Reservation` table (sorted by `created_at`) and "Locks" that returned copy for the first user in line.

---

## 5. Technical Excellence: The "Hidden" Fields
When judges look at your schema, point these out for "Advanced Points":

### 🛡️ Optimistic Locking (`BookCopy.version`)
- **What it is**: An integer that increments every time the copy is updated.
- **Why it matters**: It prevents "Double-Issuing." If two requests come at the same time, the one with the stale version is rejected. This ensures **Thread Safety**.

### 🔒 Priority Locking (`BookCopy.reserved_for_id`)
- **What it is**: A temporary lock held on a physical book.
- **The Logic**: It prevents a "Walk-in" user from taking a book that is meant for someone in the reservation queue.

---

## 🔄 Visualizing the Flow
1. **Search**: Hits the **Mock Redis Cache** first (Speed).
2. **Issue**: Checks `BookCopy.status` and `reserved_for_id` (Security).
3. **Return**: Triggers the **Reservation Queue Scan** (Automation).
4. **Expiry**: The **Node-Cron Engine** cleans up locks and updates fines (Maintenance).

---

### 💡 Presentation Tip for Judges:
*"We chose a Relational Schema (PostgreSQL via Prisma) because transactional integrity is non-negotiable in a distributed library. We ensure that no book is lost in a 'void' between branches by using strict foreign keys and cascading deletes."*
