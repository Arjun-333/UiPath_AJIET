# EPISODE 10 — UiPath Email Automation Explained | Send, Receive and Manage Emails

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored PDF Automation in UiPath. We learned how to extract text from PDF documents, process information, and automate document handling.

But in real-world business environments, another activity happens almost every day: sending and receiving emails.

Imagine working in an organization where employees receive hundreds of emails every day.

Some emails contain important business information. Others contain invoices, reports, or documents as attachments.

Manually opening every email, checking its contents, downloading attachments, and sending responses can become repetitive and time-consuming.

What if we could automate these tasks?

For example, imagine an automation that retrieves unread emails, checks their subject, downloads their attachments, and sends an automatic response.

That's exactly what we'll learn in this episode.

We'll explore Email Automation in UiPath, understand how to send and receive emails, work with attachments, and build a practical Email Processing Automation.

Let's get started!

## Scene 2 — Understanding Email Automation

First, let's understand what Email Automation means.

Email Automation is the process of using software to perform email-related tasks automatically.

These tasks can include sending emails, retrieving messages, filtering emails, downloading attachments, and processing incoming information.

UiPath provides different activities and integrations that allow us to automate these operations.

For example, imagine a company receiving customer support requests through email.

An automation could retrieve incoming messages, identify emails containing a particular subject, download attached documents, and notify the appropriate department.

This reduces manual work and helps businesses process information more efficiently.

Before we begin, it's important to understand that email automation requires a connection to an email service.

Depending on the setup, we can work with services such as Microsoft Outlook and Gmail.

UiPath supports different approaches, including dedicated email activities, connected integrations, and mail protocols.

The exact activities available depend on the installed packages and the account configuration.

For this tutorial, we'll demonstrate the workflow using the email activities available in our UiPath Studio environment.

## Scene 3 — Connecting UiPath to an Email Account

Let's start by understanding how UiPath connects to an email account.

Open UiPath Studio and create a new process.

Once the Main workflow is open, go to the Activities panel.

Search for email-related activities.

Depending on the integration we're using, we may find activities for Outlook, Microsoft 365, Gmail, or other supported email services.

For this demonstration, we'll use a supported Microsoft Outlook or Microsoft 365 connection.

If the required package is not available, open Manage Packages and install the appropriate UiPath email activities package.

Next, configure the connection.

Some integrations use an interactive sign-in or OAuth authentication process.

This allows the automation to access the email account through an authorized connection.

In other configurations, connection details may be managed through Integration Service or a configured mail connection.

One important thing to remember is that we should never hardcode email passwords directly into automation workflows.

Credentials should be managed securely using supported authentication mechanisms and, where appropriate, secure credential storage.

Once the connection is configured successfully, our automation can interact with the authorized mailbox.

Now let's explore what we can do with this connection.

## Scene 4 — Sending Emails Automatically

Let's begin with one of the most common email operations: sending an email.

Imagine that we want our automation to send a notification to a team member whenever a report is generated.

Instead of opening an email application and typing the message manually, we can use UiPath to send it automatically.

Inside UiPath Studio, search for the Send Email activity supported by your configured email integration.

Drag it into your workflow.

Now let's understand some of the important fields.

The first is the recipient address.

This specifies who should receive the email.

Next is the subject.

For our demonstration, let's enter:

Daily Automation Report.

Now let's configure the email body.

We can enter a simple message such as:

Hello,

The daily automation report has been generated successfully.

Please find the report attached.

Regards,

Automation Team.

We can also configure the email to include attachments, depending on the activity and integration being used.

Once the required fields are configured, let's run the workflow.

UiPath connects to the configured email account and sends the message.

Now let's open the recipient's inbox.

We can see the email with the subject Daily Automation Report.

This demonstrates how UiPath can send emails automatically without requiring someone to manually compose every message.

## Scene 5 — Retrieving and Reading Emails

Now let's move on to receiving emails.

Suppose we want our automation to retrieve incoming messages from a mailbox.

For this, we need an email retrieval activity supported by our configured integration.

Search for an activity such as Get Email Messages or the equivalent retrieval activity available in your package.

Add it to your workflow.

Configure the mailbox or folder from which we want to retrieve messages.

For example, we can select the Inbox.

We can also configure options such as the maximum number of messages to retrieve and other supported filters.

Next, create a variable to store the retrieved email messages.

The activity will return a collection of email messages.

Now, how do we process these messages individually?

We can use a For Each activity to iterate through the retrieved collection.

Inside the loop, we can access information such as the sender, subject, received date, and message body.

Let's add a Message Box activity inside the loop.

For this demonstration, display the email subject.

Run the workflow.

UiPath retrieves the messages from the configured mailbox.

The For Each loop processes them one by one.

For every message, the Message Box displays its subject.

This allows us to inspect incoming emails automatically.

We can also use the same approach to process email bodies, identify important information, and trigger further automation activities.

## Scene 6 — Filtering Emails Based on Conditions

Now imagine that our mailbox contains hundreds of emails.

We don't want to process every message.

We only want to process emails related to a particular topic.

For example, suppose we're interested in emails containing the word Invoice in their subject.

How can we achieve this?

We can combine email retrieval with conditional logic.

First, retrieve the email messages from the Inbox.

Next, use a For Each activity to process the messages one by one.

Inside the loop, add an If activity.

In the Condition field, check whether the current email's subject contains the word Invoice.

For example, we can use a Contains expression on the subject property.

If the condition evaluates to true, the automation can process that email.

Otherwise, it can skip the message and continue with the next one.

Let's understand this with an example.

Suppose our mailbox contains three emails:

Monthly Report.

Invoice - January.

Meeting Schedule.

The automation checks each subject.

Monthly Report does not contain Invoice, so it is skipped.

Invoice - January matches our condition, so the automation processes it.

Meeting Schedule is also skipped.

This is how we can use conditional logic to identify and process only relevant emails.

We can extend this approach to filter emails based on sender addresses, subject keywords, or other available message properties.

## Scene 7 — Downloading Email Attachments

Now let's explore another important feature: downloading email attachments.

Imagine receiving an email containing an invoice as a PDF attachment.

Instead of manually opening the email and downloading the document, we can automate the process.

First, retrieve the email messages.

Use a For Each activity to process each message.

Inside the loop, access the attachments associated with the current email.

Depending on the email activity package, we can use its attachment collection or a dedicated attachment-saving activity.

Specify the destination folder where the attachments should be stored.

For example, let's create a folder called DownloadedAttachments.

Now configure the workflow to save the attachments into this folder.

We can also combine this with conditional logic.

For example, if an email contains an attachment with a PDF extension, we can save it into a folder called PDFs.

If it contains an Excel attachment, we can save it into an Excel folder.

Let's run the workflow.

UiPath retrieves the email, identifies its attachments, and saves them into the configured destination folder.

When we open DownloadedAttachments, we can see the files downloaded automatically.

This is particularly useful in business processes involving invoices, reports, applications, and other documents received through email.

## Scene 8 — Building a Practical Email Processing Automation

Now let's combine what we've learned and build a practical Email Processing Automation.

Our objective is to retrieve emails, identify invoice-related messages, download their PDF attachments, and send a notification.

First, configure the authorized email connection.

Next, retrieve messages from the Inbox using the supported email retrieval activity.

Store the retrieved messages in a collection variable.

Now add a For Each activity to process each email.

Inside the loop, add an If activity.

The condition should check whether the email subject contains the word Invoice.

If the condition is false, the automation continues to the next email.

If it is true, the automation checks whether the email contains attachments.

For messages containing attachments, save the PDF files into a folder called InvoiceDocuments.

We can use the attachment information to identify the file extension and determine which files should be downloaded.

After saving the attachments, we can send a notification email to the accounts team.

For example, the notification could contain:

A new invoice email has been received.

The attachment has been saved successfully.

Please review the document in the InvoiceDocuments folder.

Now let's run the workflow using a test mailbox containing a few sample emails.

The automation retrieves the messages.

It identifies the email containing Invoice in its subject.

It downloads the corresponding PDF attachment.

Finally, it sends the notification.

And just like that, we've created a basic email processing workflow using UiPath.

This example combines several concepts we've already learned throughout our tutorial series:

Email Activities.

For Each.

If.

File and Folder Automation.

And Sending Emails.

This is how individual UiPath activities can work together to automate a complete business process.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding Email Automation and its importance in real-world business processes.

We explored how UiPath connects to supported email services using authorized authentication.

We learned how to send emails automatically.

We explored retrieving and reading incoming email messages.

We used For Each and If activities to filter emails based on their subjects.

We also learned how to download email attachments and save them into folders.

Finally, we combined all these activities to build a practical Email Processing Automation.

Now you know how UiPath can automate common email operations and reduce repetitive communication tasks.

But what if we want our automation to interact with websites?

For example, imagine opening a website, logging into an application, searching for information, filling out forms, and extracting data automatically.

How can we automate these browser-based activities?

That's what we'll explore in our next episode.

We'll learn about Web Automation in UiPath and understand how to interact with websites and automate browser operations.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
