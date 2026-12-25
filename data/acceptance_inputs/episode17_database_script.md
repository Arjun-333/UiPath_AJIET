# EPISODE 17 — UiPath Database Automation Explained | Connect, Read, Write and Update Data

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Selectors in UiPath. We learned how to identify interface elements, work with dynamic selectors, and build more reliable UI automation workflows.

But in real-world business applications, information is not always stored in Excel spreadsheets or PDF documents.

Organizations often store large amounts of information in databases.

For example, a college may maintain student records in a database.

A company may store customer details, orders, invoices, and transactions in a database.

Instead of opening an application and manually copying information, our automation can connect directly to the database and perform the required operations.

In this episode, we'll explore Database Automation in UiPath, learn how to execute SQL queries, and build a practical Student Records Database Automation.

Let's get started!

## Scene 2 — Understanding Databases and SQL

First, let's understand what a database is.

A database is an organized collection of information that can be stored, retrieved, and managed electronically.

In a relational database, information is commonly organized into tables.

Each table contains columns and rows.

For example, a Student table might contain StudentID, StudentName, Department, and Marks.

Each row represents one student record.

To communicate with relational databases, we commonly use SQL.

SQL stands for Structured Query Language.

It allows us to retrieve and manipulate information stored in databases.

There are four important SQL operations we'll use today.

SELECT retrieves information.

INSERT adds new records.

UPDATE modifies existing records.

DELETE removes records.

These operations are fundamental to database automation.

## Scene 3 — Preparing the Database

Now let's prepare our sample database.

For this demonstration, we'll use a local test database.

You can use SQLite or another supported database such as SQL Server Express, depending on your environment and installed drivers.

Create a database named StudentDB.

Inside it, create a table called Students.

The table should contain four columns:

StudentID.

StudentName.

Department.

And Marks.

Let's insert three sample records.

Student ID 1, Alex, Computer Science, 85.

Student ID 2, Rahul, Information Science, 72.

Student ID 3, Priya, Electronics, 38.

Save the database.

Now our sample data is ready.

Before continuing, make sure the appropriate database provider and driver are installed and available to UiPath.

## Scene 4 — Connecting UiPath to a Database

Open UiPath Studio and create a new process.

Open Manage Packages and search for UiPath.Database.Activities.

Install the package if it is not already available.

Now return to the Activities panel and search for Connect to Database.

Drag the activity into your workflow.

Configure the connection using the supported connection wizard or connection string.

The exact settings depend on the database provider.

For example, a SQLite connection requires the database file path and a compatible provider.

A SQL Server connection requires the server, database, and appropriate authentication configuration.

Once the connection is configured, store the resulting database connection in the appropriate variable.

Run the workflow to test the connection.

If the connection succeeds, UiPath can now communicate with the database.

This is the foundation for the database operations we'll perform next.

## Scene 5 — Retrieving Records Using SELECT

Let's start by retrieving information from our Students table.

Search for the Execute Query activity in the Activities panel.

Add it after the database connection activity.

Configure the SQL command as:

SELECT * FROM Students;

This query retrieves all the records from the Students table.

Create a DataTable variable called studentData.

Configure the activity to store the query result in studentData.

Now execute the workflow.

UiPath sends the query to the database.

The database processes it and returns the matching records.

The result is stored in our DataTable variable.

We can now use For Each Row in Data Table to process each student record.

For example, we can display the student name and marks using a Message Box.

Notice how we retrieved database records without manually opening the database application.

## Scene 6 — Inserting New Records

Now let's learn how to insert a new record.

Suppose a new student named Sneha joins the Computer Science department with 91 marks.

We want to add this information to the Students table.

For this, we'll use an INSERT statement.

The query follows this structure:

INSERT INTO Students (StudentID, StudentName, Department, Marks) VALUES (...);

In our example, we'll insert Sneha's details using a new unique StudentID.

In UiPath Studio, add the Execute Non Query activity.

Configure the SQL command and connection.

Execute the workflow.

The database inserts the new record.

We can run the SELECT query again to verify that Sneha's information has been added.

One important point: an INSERT operation changes the database.

Always use a test database when learning and verify the values before executing the operation.

## Scene 7 — Updating and Deleting Records

Now let's understand how to update existing information.

Suppose Rahul's marks were entered incorrectly.

The original value is 72, but the correct value should be 78.

We can use an UPDATE statement.

For example:

UPDATE Students SET Marks = 78 WHERE StudentID = 2;

This updates the marks for the student whose ID is 2.

The WHERE condition is extremely important.

Without it, an UPDATE statement could modify every row in the table.

Now let's look at DELETE.

Suppose we want to remove a specific test record.

We can use a DELETE statement with a condition identifying that record.

For example:

DELETE FROM Students WHERE StudentID = 3;

This removes the matching record.

Before executing a DELETE operation, always verify the target record and use a test database.

For real business systems, deletion may require authorization, audit logging, or a soft-delete approach rather than permanently removing records.

## Scene 8 — Building a Student Records Database Automation

Now let's combine everything into a practical automation.

Our objective is to retrieve student records, add a new student, update marks, and generate a report.

First, connect to StudentDB using Connect to Database.

Next, execute a SELECT query to retrieve all student records.

Store the result in a DataTable variable.

Now execute an INSERT operation to add a new sample student.

Next, execute an UPDATE operation to correct a test student's marks.

Then, execute another SELECT query to retrieve the updated records.

We can use the DataTable result with Excel activities to generate a student report.

Open an Excel workbook using Use Excel File.

Add a Write Range activity and provide the updated DataTable.

Run the workflow.

UiPath connects to the database, retrieves records, performs the required changes, and writes the final results into Excel.

Now open the workbook and verify the output.

We've successfully combined database operations with Data Tables and Excel Automation.

## Scene 9 — Best Practices and Conclusion

Before we finish, let's look at a few important database automation practices.

First, always protect database credentials.

Never hardcode passwords into workflows or share connection strings containing sensitive information.

Second, use parameterized queries when supported.

This helps prevent SQL injection and handles input values more safely.

Third, use WHERE conditions carefully with UPDATE and DELETE operations.

Fourth, handle database connection failures and query errors using Try Catch.

Finally, use transactions when multiple database changes must succeed or fail together.

Let's recap what we've learned.

We understood relational databases and SQL.

We connected UiPath to a database.

We retrieved records using SELECT.

We inserted new information using INSERT.

We updated existing records using UPDATE.

We deleted a specific test record using DELETE.

Finally, we combined database operations with Data Tables and Excel to build a Student Records Automation.

Now you know how UiPath can communicate directly with databases and automate common data operations.

But we've learned these concepts individually. What happens when we combine them into one complete business process?

In our next episode, we'll build an end-to-end RPA project that brings together email processing, PDF extraction, Excel data handling, and database operations.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
