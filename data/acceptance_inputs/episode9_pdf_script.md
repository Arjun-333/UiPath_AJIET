# EPISODE 9 — UiPath PDF Automation Explained | Extract Text and Process PDF Documents

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored File and Folder Automation in UiPath. We learned how to create, copy, move, rename, and organize files automatically.

But imagine working in an organization where employees receive hundreds of PDF documents every day.

These documents could include invoices, application forms, reports, receipts, and other important business records.

Manually opening every PDF and copying the required information can be repetitive and time-consuming.

What if we could build an automation that opens PDF documents, extracts their contents, and processes the information automatically?

That's exactly what we'll learn in this episode.

We'll explore PDF Automation in UiPath, understand how text extraction works, learn about OCR, and build a practical PDF Information Extraction Automation.

Let's get started!

## Scene 2 — Understanding PDF Automation

First, let's understand what PDF Automation actually means.

PDF Automation is the process of using software to perform operations on PDF documents without manually handling every document.

In UiPath, we can read PDF files, extract their text, process the extracted information, and use that information in other automation activities.

For example, imagine receiving an invoice containing information such as:

Invoice Number.

Customer Name.

Invoice Date.

And Total Amount.

Instead of opening the document and manually copying these details, we can use UiPath to extract the text and process the information.

However, there's something important we need to understand.

Not all PDF documents are created in the same way.

Some PDFs contain selectable digital text.

Others are scanned documents that contain images of text.

This difference determines which extraction method we should use.

Let's understand both types.

## Scene 3 — Understanding Text-Based and Scanned PDFs

There are two common types of PDFs that we encounter during automation.

The first is a text-based PDF.

This type of PDF contains actual digital text.

For example, when you create a document using Microsoft Word and export it as a PDF, the text is usually stored digitally.

We can select the text using a mouse and copy it.

UiPath can directly extract this text using PDF text extraction activities.

The second type is a scanned PDF.

Imagine scanning a printed document and saving the scanned image as a PDF.

Although the document looks like it contains text, the content may actually be stored as an image.

In this situation, normal text extraction may not return the required information.

This is where OCR becomes useful.

OCR stands for Optical Character Recognition.

It is a technology that analyzes images and identifies the text present inside them.

For example, OCR can examine a scanned invoice and recognize the invoice number, customer name, and other visible text.

So, remember this distinction:

For text-based PDFs, we can use direct text extraction.

For scanned PDFs, we may need OCR.

Now let's implement both approaches in UiPath Studio.

## Scene 4 — Reading Text from a PDF

Let's begin with a simple text-based PDF.

Open UiPath Studio and create a new process.

Once the Main workflow is open, make sure the UiPath PDF Activities package is available in your project.

You can check this through Manage Packages and install the package if required.

Now, create a sample PDF named StudentReport.pdf.

Add a few lines of text to the document.

For example:

Student Name: Alex.

Department: Computer Science.

Marks: 85.

Result: Pass.

Save the document.

Next, return to UiPath Studio.

Search for the Read PDF Text activity in the Activities panel.

Drag it into your workflow.

In the FileName property, provide the path to StudentReport.pdf.

Now create a String variable called extractedText.

Assign the activity's output to this variable.

Let's execute the workflow.

UiPath reads the PDF document and extracts the available text.

The extracted information is stored inside extractedText.

To see the result, add a Message Box activity after Read PDF Text.

Set its text to extractedText.

Run the workflow again.

The Message Box displays the text extracted from our PDF.

As you can see, we were able to read the document without manually opening it and copying its contents.

This is one of the most basic and useful PDF automation operations.

## Scene 5 — Extracting Text Using OCR

Now let's understand what happens when we work with scanned PDFs.

For this demonstration, imagine that we have a scanned image of a student report.

The document looks similar to our previous PDF, but its contents are stored as an image rather than selectable text.

If we use normal text extraction, UiPath may not be able to retrieve the required information.

So, we'll use OCR.

In UiPath Studio, search for the Read PDF With OCR activity.

Drag it into your workflow.

Provide the path to the scanned PDF.

Next, configure the OCR engine available in your project.

Depending on your installed activities and available OCR providers, you may be able to use different OCR engines.

Configure the required language and other OCR settings.

Now create a String variable called extractedText.

Assign the output of the activity to this variable.

Let's run the workflow.

UiPath processes the PDF pages using OCR and attempts to recognize the text contained in the scanned document.

Once extraction is complete, we can display the result using a Message Box.

We should now be able to see the recognized text.

However, remember that OCR is not always perfect.

The quality of the scanned document, image resolution, handwriting, alignment, and language can affect the extraction results.

So, for important business information, always validate the extracted content before using it in further operations.

## Scene 6 — Processing Extracted Information

Now that we know how to extract text from PDFs, let's understand how to use that information.

Imagine that we have extracted the following text from a student report:

Student Name: Alex.

Department: Computer Science.

Marks: 85.

Result: Pass.

We don't just want to display the entire document.

We want to identify specific pieces of information and store them separately.

For example, we want to retrieve the student name and marks.

We can use String operations to process the extracted text.

One simple approach is to split the extracted text into separate lines using the newline characters.

We can then inspect individual lines and identify the information we need.

For example, when a line starts with Student Name, we can extract the name after the colon.

Similarly, when a line starts with Marks, we can extract the marks value.

For a fixed and predictable document format, this can be implemented using String methods and carefully designed expressions.

For more complex documents, regular expressions can help identify values that follow a particular pattern.

For example, we could use a regular expression to identify an invoice number or a date.

The important thing to remember is that text extraction and information extraction are not exactly the same.

Text extraction gives us the text contained in the document.

Information extraction identifies the specific values that our automation actually needs.

This distinction becomes very important when building real-world document processing systems.

## Scene 7 — Processing Multiple PDF Files

So far, we've worked with one PDF document.

But what if we have hundreds of PDF files inside a folder?

Opening and processing every document individually would defeat the purpose of automation.

This is where we can combine PDF activities with the For Each File in Folder activity that we learned in Episode 8.

Let's create a folder called StudentReports.

Place three sample PDF files inside it.

Now open UiPath Studio.

Search for For Each File in Folder and drag it into your workflow.

Specify StudentReports as the folder to process.

Inside the loop, we can access the current file being processed.

Add a Read PDF Text activity inside the loop.

For its FileName property, use the current file's full path.

Create a String variable to store the extracted text.

After the PDF is read, add a Write Text File activity.

Provide an output path for the extracted text and use the extractedText variable as the content.

For example, if the current PDF is StudentReport1.pdf, we can save its extracted text into StudentReport1.txt.

Repeat this for every file in the folder.

Let's run the workflow.

UiPath begins processing the PDF files one by one.

It reads the first document and saves the extracted text.

Then it moves to the second document.

Finally, it processes the third document.

Once all files have been processed, we can open the output folder and see the corresponding text files.

We've now built an automation that processes multiple PDF documents without manually opening each one.

## Scene 8 — Building a Practical PDF Information Extraction Workflow

Now let's combine everything into a practical example.

Imagine an organization receiving student application reports in PDF format.

Our objective is to extract the available information from each report and store the results in an Excel spreadsheet.

First, create a folder called StudentReports.

Place a few sample PDF documents inside it.

Next, create an Excel workbook called StudentSummary.xlsx.

Create the following column headings:

FileName.

StudentName.

Department.

Marks.

Result.

Now open UiPath Studio.

Use For Each File in Folder to iterate through the PDF documents.

Inside the loop, use Read PDF Text to extract the contents of each text-based PDF.

Store the extracted information in a String variable.

Next, process the extracted text to identify the student name, department, marks, and result.

For this demonstration, assume that all sample PDFs follow the same predefined format.

After extracting the information, we can create a row containing the file name and the identified values.

Store these rows in a Data Table.

Once all the documents have been processed, use the Excel activities we learned in Episode 7.

Open StudentSummary.xlsx using Use Excel File.

Add a Write Range activity.

Provide the Data Table containing the extracted student information.

Run the workflow.

UiPath processes the PDF documents and writes the extracted information into Excel.

When we open StudentSummary.xlsx, we'll see a summary of the student records.

This combines several concepts we've learned throughout our tutorial series:

File and Folder Automation.

Loops.

PDF Text Extraction.

String Processing.

Data Tables.

And Excel Automation.

This is how individual UiPath activities can be combined to build a more complete business automation workflow.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding PDF Automation and the difference between text-based and scanned PDF documents.

We explored the Read PDF Text activity and learned how to extract text from digital PDF files.

Then, we understood OCR and how it can be used to recognize text inside scanned documents.

We explored how to process extracted text using String operations and regular expressions.

We also learned how to process multiple PDF files using For Each File in Folder.

Finally, we combined PDF extraction, Data Tables, and Excel activities to build a practical Student Information Extraction Automation.

Now you know how UiPath can read PDF documents and use the extracted information in larger automation workflows.

But businesses don't just work with files and documents.

Communication is another important part of everyday business operations.

Imagine automatically sending reports, receiving emails, downloading attachments, and responding to messages.

How can we automate these tasks using UiPath?

That's what we'll explore in our next episode.

We'll learn about Email Automation in UiPath and understand how to send, receive, and manage emails automatically.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
