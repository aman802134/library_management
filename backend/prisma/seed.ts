import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  await prisma.$executeRawUnsafe(`
    TRUNCATE TABLE "AuditLog", "Fine", "Reservation", "IssueTransaction", "BookCopy", "Book", "User", "Branch", "Role" RESTART IDENTITY CASCADE;
  `);

  const studentPassword = await bcrypt.hash("student123", 10);
  const librarianPassword = await bcrypt.hash("librarian123", 10);

  // Roles
  const studentRole = await prisma.role.create({ data: { name: "student" } });
  const librarianRole = await prisma.role.create({ data: { name: "librarian" } });

  // Branches
  const branch1 = await prisma.branch.create({ data: { name: "Main Campus", location: "Block A" } });
  const branch2 = await prisma.branch.create({ data: { name: "City Branch", location: "Downtown" } });

  // Users
  await prisma.user.create({
    data: {
      full_name: "Aman Pandey",
      email: "aman@example.com",
      password_hash: studentPassword,
      role_id: studentRole.id,
      branch_id: branch1.id
    }
  });

  await prisma.user.create({
    data: {
      full_name: "Library Admin",
      email: "admin@library.com",
      password_hash: librarianPassword,
      role_id: librarianRole.id,
      branch_id: branch1.id
    }
  });

  // Books
  const book1 = await prisma.book.create({
    data: { title: "Data Structures", author: "Mark Allen", isbn: "1111", category: "Computer Science" }
  });

  const book2 = await prisma.book.create({
    data: { title: "Operating Systems", author: "Galvin", isbn: "2222", category: "Computer Science" }
  });

  const book3 = await prisma.book.create({
    data: { title: "Clean Code", author: "Robert C. Martin", isbn: "3333", category: "Software Engineering" }
  });

  // Book Copies
  await prisma.bookCopy.createMany({
    data: [
      { book_id: book1.id, branch_id: branch1.id, status: "available" },
      { book_id: book1.id, branch_id: branch2.id, status: "available" },
      { book_id: book2.id, branch_id: branch1.id, status: "available" },
      { book_id: book3.id, branch_id: branch1.id, status: "available" },
    ]
  });

  console.log("✅ Seed data inserted");
  console.log("📧 Student:   aman@example.com   / student123");
  console.log("📧 Librarian: admin@library.com  / librarian123");
}

main()
  .catch((e) => console.error(e))
  .then(async () => { await prisma.$disconnect(); });
