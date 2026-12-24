# EPISODE 8 — UiPath File and Folder Automation Explained | Create, Copy, Move and Manage Files

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Excel Automation in UiPath. We learned how to read, write, update, and manage spreadsheet information using different Excel activities.

But in real-world business environments, automation involves much more than spreadsheets.

Imagine working in an organization where employees receive hundreds of files every day.

Some files are PDFs, some are Excel spreadsheets, and others are images or text documents.

Manually organizing all these files can become repetitive and time-consuming.

What if we could build an automation that automatically creates folders, identifies file types, and moves files into their respective locations?

That's exactly what we'll learn in this episode.

We'll explore File and Folder Automation in UiPath, understand the activities used to manage files, and build a practical File Organization Automation.

Let's get started!

## Scene 2 — Understanding File and Folder Automation

First, let's understand what File and Folder Automation means.

File and Folder Automation is the process of using software to perform common file management operations automatically.

These operations include creating files, creating folders, copying files, moving files, renaming files, and deleting files.

UiPath provides several activities that allow us to perform these operations directly through automation workflows.

For example, imagine that we have a folder called IncomingFiles.

It contains different types of files, such as:

StudentRecords.xlsx

Assignment.pdf

Profile.jpg

And Notes.txt.

Instead of manually moving each file, we can create an automation that identifies its extension and moves it into the appropriate folder.

For example, PDF files can go into a PDF folder, Excel files into an Excel folder, and images into an Images folder.

This is a simple example, but the same concept can be applied to document management, invoice processing, report organization, and many other business processes.

Let's explore the activities that make this possible.

## Scene 3 — Creating Files and Folders

Let's begin with creating folders.

Open UiPath Studio and create a new process.

Once the Main workflow is open, search for the Create Folder activity in the Activities panel.

Drag it into your workflow.

For this demonstration, let's create a folder called OrganizedFiles inside our project directory.

Provide the complete folder path in the activity.

When the workflow executes, UiPath creates the specified folder.

Now let's create a file.

Search for the Create File activity.

Provide the destination folder and the name of the file we want to create.

For example:

Welcome.txt

Execute the workflow.

UiPath creates the file at the specified location.

We can also use the Write Text File activity to write content into a text file.

Let's search for Write Text File and add it to our workflow.

Select the Welcome.txt file and enter the following text:

Welcome to UiPath File Automation!

Run the workflow and open the file.

We can now see that UiPath has created a text file and automatically written content into it.

This demonstrates how file creation and text-writing activities can work together in an automation workflow.

## Scene 4 — Copying and Moving Files

Now let's explore two important file management operations: Copy and Move.

First, let's understand the difference.

Copying a file creates another copy of the file at a different destination while preserving the original file.

Moving a file transfers it to another location.

Let's implement both operations.

Inside our project directory, create a file named Report.txt.

Now search for the Copy File activity.

Specify Report.txt as the source file.

Choose another folder as the destination.

Execute the workflow.

UiPath creates a copy of Report.txt in the destination folder.

The original file remains in its initial location.

Next, let's try moving a file.

Search for the Move File activity.

Specify the source file and the destination path.

Run the workflow.

The file is transferred to the destination location.

Unlike copying, moving does not leave the original file at its previous location.

These operations are especially useful when automating document transfers, downloading reports, and organizing files across different directories.

## Scene 5 — Renaming and Deleting Files

Now let's understand how to rename and delete files.

Suppose we receive a report with an unclear filename, such as:

Document123.txt.

We want to rename it to:

StudentReport.txt.

For this, search for the Rename File activity.

Select the file and provide the new name.

Run the workflow.

UiPath automatically renames the file.

Now let's look at deleting files.

Sometimes automation workflows generate temporary files that are no longer required.

Instead of manually deleting them, we can use the Delete File activity.

Search for Delete File and add it to the workflow.

Specify the file that needs to be deleted.

When the workflow executes, UiPath deletes the selected file.

One important thing to remember is that file deletion can be permanent.

Always verify the file path and make sure that the correct file is selected before executing this activity.

For important business documents, it's better to test deletion operations using sample files first.

## Scene 6 — Working with Folders

So far, we've explored operations on individual files.

But what if we want to work with entire folders?

UiPath provides activities for managing folders as well.

For example, we can create folders, check whether a folder exists, and delete folders when they are no longer required.

Let's consider a simple example.

Suppose our automation needs to create a folder called MonthlyReports.

Before creating it, we should check whether that folder already exists.

We can use the Directory Exists activity for this purpose.

Provide the folder path and store the result in a Boolean variable called folderExists.

If the folder exists, we can continue with the next operation.

Otherwise, we can use an If activity to execute the Create Folder activity.

This prevents our workflow from blindly attempting to create a folder that may already be present.

We can also use Delete Folder when a folder needs to be removed.

However, be careful when deleting folders, especially if they contain important files.

Always verify the target directory and understand whether the deletion operation also affects its contents.

## Scene 7 — Understanding For Each File in Folder

Now let's explore one of the most useful activities for file automation: For Each File in Folder.

Imagine that we have a folder containing 50 different files.

We want our automation to examine every file and perform an operation on it.

Manually adding 50 separate activities would be inefficient.

Instead, we can use For Each File in Folder.

Search for this activity in the Activities panel and drag it into your workflow.

Specify the folder that contains the files.

The activity iterates through the files in that folder one at a time.

Inside its Body section, we can access the current file using the file information provided by the activity.

This allows us to inspect the file name, path, and extension and perform the required operation.

For example, we can use an If activity to check whether the current file is a PDF.

If it is a PDF, we can move it into a folder named PDFs.

We can perform similar checks for Excel files, images, and text documents.

This is extremely useful when processing folders containing large numbers of files.

## Scene 8 — Building Our File Organization Automation

Now let's combine what we've learned and build a practical File Organization Automation.

Our objective is to organize files automatically based on their extensions.

First, create a main folder called IncomingFiles.

Inside it, place a few sample files:

Assignment.pdf

StudentRecords.xlsx

Profile.jpg

Notes.txt.

Next, create another folder called OrganizedFiles.

Inside OrganizedFiles, we'll create four destination folders:

PDFs

Excel

Images

TextFiles.

Now open UiPath Studio.

Search for For Each File in Folder and add it to your workflow.

Set the folder path to IncomingFiles.

Inside the loop, we'll use the current file's extension to identify its type.

For example, we can retrieve the extension using the file's full path and the Path.GetExtension method.

Store the extension in a String variable called fileExtension.

Next, add a Switch activity and use fileExtension as its expression.

Create a case for .pdf.

Inside this case, use Move File to move the current file into the PDFs folder.

Create another case for .xlsx and move the file into the Excel folder.

For .jpg, move the file into the Images folder.

For .txt, move the file into the TextFiles folder.

We can also configure a Default section to handle unsupported file types.

For example, files that do not match our configured extensions can be moved into a folder called Others.

Now let's run the workflow.

UiPath starts processing the files inside IncomingFiles.

When it encounters Assignment.pdf, it identifies the PDF extension and moves the file into the PDFs folder.

Next, it processes StudentRecords.xlsx and moves it into Excel.

Profile.jpg goes into Images.

And Notes.txt goes into TextFiles.

Once all files have been processed, our IncomingFiles folder will be empty, and OrganizedFiles will contain the files arranged into their respective folders.

And just like that, we've built an automated file organization system using UiPath.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding File and Folder Automation and why it is useful in RPA.

We explored how to create files and folders.

We learned how to copy and move files between different locations.

We used Rename File to change filenames and Delete File to remove unnecessary files.

We also explored folder management and learned how to check whether a directory exists.

Then, we introduced For Each File in Folder and used it to process multiple files automatically.

Finally, we combined loops, conditions, Switch, and file activities to build our File Organization Automation.

Now you know how UiPath can automate common file management operations and organize large collections of files without manual effort.

But what if the files we receive contain important information inside PDF documents?

How can we extract text, read document contents, and process PDF information automatically?

That's exactly what we'll explore in our next episode.

We'll learn about PDF Automation in UiPath and understand how to extract and work with information from PDF documents.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
