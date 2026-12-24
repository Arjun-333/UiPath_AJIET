# EPISODE 6 — UiPath Data Tables Explained | Read, Process and Manage Data

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Loops in UiPath. We learned how to use For Each and While activities to repeat tasks automatically and process multiple items.

But imagine that the information we need to process is not just a simple list of names.

What if we have an Excel spreadsheet containing hundreds of student records, with columns for student names, marks, departments, and results?

How can our automation read this information, access individual records, and process them automatically?

This is where Data Tables become useful.

In this episode, we'll understand what Data Tables are, explore rows, columns, and cells, and learn how to create, read, and process structured data using UiPath.

We'll also build a practical Student Records Processing Automation.

Let's get started!

## Scene 2 — Understanding Data Tables

First, let's understand what a Data Table actually is.

A Data Table is a structure used to store and organize information in rows and columns.

Think of it as an Excel spreadsheet that we can work with directly inside our automation workflow.

A Data Table consists of three important elements.

The first is Columns.

Columns define the type of information stored in the table.

For example, StudentName, Marks, and Department.

The second is Rows.

Each row represents one complete record.

For example, one row might contain a student's name, marks, and department.

The third is Cells.

A cell represents an individual value at the intersection of a particular row and column.

For example, the Marks cell in the first student record might contain 85.

Now, here's something important.

In UiPath, we can store an entire Data Table inside a variable.

Unlike a simple String or Int32 variable, which stores a single value, a DataTable variable can hold multiple records organized into columns.

This makes Data Tables extremely useful when working with Excel files, databases, reports, and other structured information.

## Scene 3 — Creating a Data Table in UiPath

Now let's create our first Data Table using UiPath Studio.

Open UiPath Studio and create a new process.

Once the Main workflow is open, search for the Build Data Table activity in the Activities panel.

Drag it into your workflow.

The Build Data Table activity allows us to define a table structure and populate it with data.

Open its configuration.

We'll create three columns.

The first column will be StudentName, with the data type String.

The second column will be Marks, with the data type Int32.

The third column will be Department, also with the data type String.

We can also add sample rows through the activity's configuration.

Let's add three student records.

Alex, 85, Computer Science.

Rahul, 72, Information Science.

And Priya, 38, Electronics and Communication.

Now, let's create a variable to store the resulting Data Table.

Name it studentTable and set its variable type to System.Data.DataTable.

In the Build Data Table activity's output property, assign the resulting table to studentTable.

Once the workflow executes, the studentTable variable will contain our three columns and three student records.

That's it! We've created our first Data Table.

## Scene 4 — Understanding Rows and Adding Data

Now that we've created a Data Table, let's understand how we can add more records.

UiPath provides an activity called Add Data Row.

As the name suggests, this activity allows us to insert a new row into an existing Data Table.

Let's say we want to add another student named Sneha, who scored 91 marks and belongs to the Computer Science department.

Search for Add Data Row and drag it below the Build Data Table activity.

Select studentTable as the DataTable.

In the ArrayRow field, provide the values in the same order as the columns:

Sneha, 91, Computer Science.

The activity adds this information as a new row in the Data Table.

Now our table contains four student records instead of three.

Notice that the values must correspond to the order and data types of the columns we created.

This is important when adding records to a Data Table.

We can now use this table to perform different operations on multiple records.

## Scene 5 — Reading Data from Excel

Creating a Data Table manually is useful for understanding the concept.

However, in real-world automation projects, information is often stored in Excel spreadsheets.

So, let's learn how to read information from an Excel file into a Data Table.

First, create an Excel spreadsheet named StudentRecords.xlsx.

Inside the spreadsheet, create three columns:

StudentName, Marks, and Department.

Add a few student records below the column headings.

Save the file.

Now return to UiPath Studio.

If you're using modern Excel activities, search for Use Excel File and drag it into your workflow.

Select the StudentRecords.xlsx file.

Inside the Excel scope, search for the Read Range activity.

Configure it to read the worksheet containing our student records.

Make sure the option to include column headers is enabled.

Next, create a DataTable variable named studentTable.

In the Read Range activity's output property, assign the resulting Data Table to studentTable.

Now, when the workflow runs, UiPath reads the Excel information and stores it in our Data Table variable.

We can now access and process the records without manually opening and reading each cell ourselves.

This is one of the most common ways Data Tables are used in RPA.

## Scene 6 — Processing Records Using For Each Row

Now comes the interesting part.

We have successfully loaded our student records into a Data Table.

But how do we process each student individually?

This is where the For Each Row in Data Table activity becomes useful.

Search for For Each Row in Data Table in the Activities panel and drag it into your workflow.

Select studentTable as the DataTable to process.

This activity iterates through the rows in our Data Table one by one.

Inside the loop, we can access the values of the current row using the row variable.

For example:

row("StudentName").ToString

This expression retrieves the student's name from the StudentName column.

Similarly:

row("Marks")

retrieves the marks stored in the Marks column.

And:

row("Department").ToString

retrieves the student's department.

Notice that we're accessing information using column names rather than manually specifying cell positions.

This makes our workflow easier to understand.

Inside the For Each Row activity, we can add other activities such as Assign, If, and Message Box to process each record.

Let's use this to build something practical.

## Scene 7 — Building a Student Result Processing Automation

Now let's build our Student Result Processing Automation.

Our objective is simple.

We want UiPath to read every student's marks, determine whether the student has passed or failed, and store the result in a new column called Result.

First, make sure our Excel spreadsheet contains the StudentName, Marks, and Department columns.

After reading the spreadsheet into studentTable, we need to add another column named Result.

For this, search for the Add Data Column activity.

Select studentTable as the DataTable and configure the new column name as Result.

Set its data type to String.

Now our Data Table contains four columns:

StudentName, Marks, Department, and Result.

Next, add the For Each Row in Data Table activity.

Select studentTable.

Inside its Body section, add an If activity.

In the Condition field, enter:

Convert.ToInt32(row("Marks")) >= 40

This checks whether the current student's marks are greater than or equal to 40.

Inside the Then section, add an Assign activity.

For the To field, enter:

row("Result")

For the Value field, enter:

"Pass"

Inside the Else section, add another Assign activity.

Set the To field to:

row("Result")

And the Value field to:

"Fail"

Now let's understand what's happening.

For every row in the Data Table, UiPath reads the student's marks.

If the marks are 40 or above, it assigns Pass to the Result column.

Otherwise, it assigns Fail.

The loop continues until every student record has been processed.

Let's run the workflow.

For Alex, who scored 85, the result will be Pass.

For Rahul, who scored 72, the result will also be Pass.

For Priya, who scored 38, the result will be Fail.

And for Sneha, who scored 91, the result will be Pass.

Our automation has now evaluated every student record automatically.

## Scene 8 — Writing the Processed Data Back to Excel

We've processed all the student records inside our Data Table.

But how can we save the results so that we can access them later?

We can write the updated Data Table back to an Excel spreadsheet.

Inside our Use Excel File scope, add a Write Range activity after the For Each Row loop.

Select the worksheet where you want to store the processed records.

Set the DataTable input to studentTable.

Configure the destination to include the appropriate starting cell, such as A1.

Run the workflow.

UiPath writes the updated Data Table into the Excel worksheet, including the new Result column.

When we open StudentRecords.xlsx, we'll see all the original student information along with the automatically calculated Pass or Fail result.

And just like that, we've built a simple data-processing automation using UiPath Data Tables.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding Data Tables and how they organize information using rows, columns, and cells.

We explored the Build Data Table activity and learned how to create a table.

We used Add Data Row to insert additional records.

We learned how to read information from an Excel spreadsheet using Read Range.

We explored For Each Row in Data Table to process individual records.

Then, we combined Data Tables with If and Assign activities to build a Student Result Processing Automation.

Finally, we learned how to write the processed information back into Excel using Write Range.

Now you know how UiPath can work with structured information and process multiple records automatically.

But Data Tables are just one part of Excel automation.

What if we want to create spreadsheets, update cells, format worksheets, search for specific information, or automate complete Excel-based business processes?

That's what we'll explore in our next episode.

We'll dive deeper into Excel Automation in UiPath and learn how to work with spreadsheets more efficiently.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
