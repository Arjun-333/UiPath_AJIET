# EPISODE 7 — UiPath Excel Automation Explained | Read, Write and Manage Excel Files

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Data Tables in UiPath. We learned how to organize information into rows and columns, read Excel records, and process student information using automation workflows.

But here's an interesting question.

What if we want our automation to do more than just read spreadsheet information?

What if we want it to create Excel files, update existing records, add new information, or automatically generate reports?

Imagine receiving an Excel spreadsheet every day containing hundreds of customer records.

Instead of manually opening the file, updating information, and saving the changes, we can use UiPath to automate the entire process.

This is where Excel Automation becomes useful.

In this episode, we'll explore the Excel activities available in UiPath, learn how to read and write spreadsheet information, and build a practical Student Records Automation.

Let's get started!

## Scene 2 — Understanding Excel Automation in UiPath

First, let's understand what Excel Automation actually means.

Excel Automation is the process of using software to perform spreadsheet operations automatically instead of carrying them out manually.

UiPath provides activities that allow us to interact with Excel workbooks directly through our automation workflows.

We can read information from worksheets, write new data, update existing values, append records, and perform several other spreadsheet operations.

Before we begin, make sure the Excel activities package is available in your UiPath Studio project.

You can check this through Manage Packages and install or update the UiPath.Excel.Activities package if required.

In modern UiPath workflows, we commonly use the Use Excel File activity.

This activity provides a scope in which we can place other Excel activities.

Think of it as opening an Excel workbook for our automation.

Once the workbook is available inside this scope, we can perform different operations on its worksheets.

Let's explore these activities practically.

## Scene 3 — Understanding the Use Excel File Activity

Open UiPath Studio and create a new process.

Once the Main workflow is open, search for Use Excel File in the Activities panel.

Drag it into your workflow.

This activity allows us to specify the Excel workbook that our automation needs to work with.

For this demonstration, let's create an Excel file named StudentRecords.xlsx.

Inside the workbook, create a worksheet containing the following columns:

StudentName, Marks, and Department.

Add a few sample records.

Alex, 85, Computer Science.

Rahul, 72, Information Science.

Priya, 38, Electronics and Communication.

Save the workbook.

Now return to UiPath Studio and select StudentRecords.xlsx in the Use Excel File activity.

Once the workbook is configured, we can add Excel activities inside its scope.

One important thing to understand is that activities placed inside this scope can use the workbook reference provided by Use Excel File.

This helps us organize multiple spreadsheet operations within a single workflow.

## Scene 4 — Reading Excel Data Using Read Range

Let's start with one of the most commonly used Excel activities: Read Range.

As the name suggests, Read Range allows us to read information from a worksheet or a specified range of cells.

Inside the Use Excel File scope, search for Read Range and drag it into the workflow.

Select the worksheet containing our student records.

For this example, we'll read the complete data range, including the column headers.

Now create a variable called studentTable.

Set its data type to System.Data.DataTable.

In the Read Range output property, assign the resulting data to studentTable.

Let's execute the workflow.

UiPath opens the specified workbook, reads the spreadsheet information, and stores it inside our Data Table variable.

Now we have the student records available within our automation workflow.

We can use this information with activities such as For Each Row in Data Table, Assign, and If.

This is especially useful when working with large spreadsheets containing multiple records.

## Scene 5 — Writing Data Using Write Range

Now let's understand how to write information into an Excel worksheet.

Suppose we've created a Data Table containing processed student information.

We want to save that information into a new worksheet or an existing Excel workbook.

For this, UiPath provides the Write Range activity.

Let's create a new Data Table containing three columns:

StudentName, Marks, and Result.

Add the following records:

Alex, 85, Pass.

Rahul, 72, Pass.

Priya, 38, Fail.

Now, inside the Use Excel File scope, search for Write Range.

Select the destination worksheet.

Choose the starting cell where the information should be written, such as A1.

For the DataTable input, select our studentTable variable.

If the table contains column names, configure the activity to include the headers.

Now run the workflow.

UiPath writes the Data Table into the Excel worksheet, including the column headings and student records.

If we open the workbook, we can see the information populated automatically.

That's how Write Range helps us transfer structured data from our workflow into Excel.

## Scene 6 — Appending Data to an Existing Worksheet

Now let's consider another situation.

Suppose our Excel worksheet already contains several student records.

Instead of replacing the existing information, we want to add new records below the current data.

For example, imagine that we've received information about two additional students: Sneha and Kiran.

We want to add their records without deleting the existing entries.

This is where the Append Range activity becomes useful.

Append Range allows us to add rows from a Data Table to an existing worksheet without intentionally replacing the existing records.

Let's implement this.

First, create a Data Table containing the new student records.

For example:

Sneha, 91, Computer Science.

Kiran, 78, Information Science.

Now place the Append Range activity inside the Use Excel File scope.

Select the destination worksheet.

Provide the Data Table containing the new records.

Run the workflow.

UiPath appends the new records to the worksheet.

When we open the Excel file, the original student records remain, and the new records are added below them.

This is particularly useful when automating daily reports, transaction logs, and record-keeping processes.

## Scene 7 — Updating Individual Cell Values

So far, we've learned how to read entire ranges, write Data Tables, and append new records.

But what if we want to update only one particular cell?

For example, suppose Alex's marks were entered incorrectly.

The original value is 85, but the correct value should be 90.

We don't need to rewrite the entire spreadsheet.

We can use the Write Cell activity.

Inside the Use Excel File scope, search for Write Cell.

Select the worksheet and specify the cell reference.

For example, if Alex's marks are stored in cell B2, specify B2 as the destination.

Enter the new value, 90.

Run the workflow.

UiPath updates the specified cell without requiring us to rewrite the entire worksheet.

Similarly, the Read Cell activity can be used when we want to retrieve the value from a specific cell.

For example, we can read the value from B2 and store it in a variable for further processing.

These activities are useful when we need to perform targeted updates or retrieve individual spreadsheet values.

## Scene 8 — Building a Student Records Automation

Now let's combine what we've learned and build a practical Excel Automation workflow.

Our objective is to read student records, evaluate their marks, and write the results back into the spreadsheet.

First, open StudentRecords.xlsx using the Use Excel File activity.

Inside it, add Read Range and store the spreadsheet information in a Data Table variable called studentTable.

Next, we'll add a new column called Result.

For this, use the Add Data Column activity.

Set the column name to Result and its data type to String.

Now add the For Each Row in Data Table activity.

Select studentTable.

Inside the loop, add an If activity.

In the condition, enter:

Convert.ToInt32(row("Marks")) >= 40

Inside the Then section, use an Assign activity to set:

row("Result") = "Pass"

Inside the Else section, set:

row("Result") = "Fail"

The workflow will now evaluate every student record.

Students scoring 40 or above will receive Pass.

Students scoring below 40 will receive Fail.

Once the loop finishes, add a Write Range activity inside the same Excel scope.

Select the appropriate worksheet and provide studentTable as the input.

Run the workflow.

Now open the Excel file.

You'll see the original student information along with the newly generated Result column.

Alex has passed.

Rahul has passed.

Priya has failed.

Our automation has successfully read, processed, and updated the student records.

We've just built a simple but useful Excel-based automation workflow.

## Scene 9 — Important Tips and Recap

Before we finish, let's look at a few important points when working with Excel in UiPath.

First, always make sure that the workbook path is correct and that the required file is available.

Second, verify your worksheet names and cell references before running the workflow.

Third, be careful when using Write Range because writing to an existing range can replace the information already stored there.

If you want to preserve existing records and add new ones, consider using Append Range.

Finally, test your automation with a copy of the original workbook before using it on important business data.

Let's quickly recap what we've learned.

We explored the Use Excel File activity and understood how to work with Excel workbooks.

We learned how to read spreadsheet information using Read Range.

We used Write Range to populate worksheets with Data Tables.

We explored Append Range to add new records.

We also learned how to retrieve and update individual cell values using Read Cell and Write Cell.

Finally, we combined Excel activities, Data Tables, For Each Row, and If to build a Student Records Automation.

Now you know how UiPath can automate many of the repetitive tasks we perform in Excel every day.

But Excel isn't the only place where businesses store information.

We also work with documents, folders, images, PDFs, and many other types of files.

So, in our next episode, we'll explore File and Folder Automation in UiPath and learn how to create, copy, move, rename, and manage files automatically.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
