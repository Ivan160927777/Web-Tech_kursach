ALTER TABLE "User" ADD COLUMN "username" TEXT NOT NULL DEFAULT '';
ALTER TABLE "User" ADD COLUMN "role" TEXT NOT NULL DEFAULT 'STUDENT';
UPDATE "User" SET "username" = lower(substr("email", 1, instr("email", '@') - 1)) || id WHERE "username" = '';
UPDATE "User" SET "role" = 'TEACHER' WHERE EXISTS (SELECT 1 FROM "Course" WHERE "Course"."ownerId" = "User"."id");
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");

CREATE TABLE "Enrollment" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "courseId" INTEGER NOT NULL,
  "studentId" INTEGER NOT NULL,
  "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Enrollment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Enrollment_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Enrollment_courseId_studentId_key" ON "Enrollment"("courseId", "studentId");
CREATE INDEX "Enrollment_studentId_idx" ON "Enrollment"("studentId");

CREATE TABLE "Module" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "courseId" INTEGER NOT NULL,
  CONSTRAINT "Module_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Module_courseId_idx" ON "Module"("courseId");

CREATE TABLE "Lesson" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "content" TEXT NOT NULL,
  "position" INTEGER NOT NULL DEFAULT 0,
  "moduleId" INTEGER NOT NULL,
  CONSTRAINT "Lesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Lesson_moduleId_idx" ON "Lesson"("moduleId");

CREATE TABLE "Assignment" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "title" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "dueDate" DATETIME,
  "courseId" INTEGER NOT NULL,
  "lessonId" INTEGER,
  CONSTRAINT "Assignment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "Assignment_courseId_idx" ON "Assignment"("courseId");

CREATE TABLE "Submission" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "answer" TEXT NOT NULL,
  "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
  "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "assignmentId" INTEGER NOT NULL,
  "studentId" INTEGER NOT NULL,
  CONSTRAINT "Submission_assignmentId_fkey" FOREIGN KEY ("assignmentId") REFERENCES "Assignment" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "Submission_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Submission_assignmentId_studentId_key" ON "Submission"("assignmentId", "studentId");
CREATE INDEX "Submission_studentId_idx" ON "Submission"("studentId");

CREATE TABLE "Grade" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "score" REAL NOT NULL,
  "comment" TEXT NOT NULL DEFAULT '',
  "gradedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "submissionId" INTEGER NOT NULL,
  CONSTRAINT "Grade_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "Submission" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "Grade_submissionId_key" ON "Grade"("submissionId");
