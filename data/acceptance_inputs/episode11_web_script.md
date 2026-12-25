# EPISODE 11 — UiPath Web Automation Explained | Automate Browsers, Forms and Web Data

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Email Automation in UiPath. We learned how to send emails, retrieve incoming messages, filter emails, and download attachments automatically.

But in real-world business environments, many operations happen through websites and web applications.

Imagine an employee who needs to visit a website every morning, log in, search for information, fill out forms, and download reports.

Performing these steps manually every day can be repetitive and time-consuming.

What if we could automate these browser operations?

That's where Web Automation comes in.

In this episode, we'll learn how to interact with websites using UiPath, automate browser actions, fill out forms, and extract information from web pages.

We'll also build a practical Web Data Extraction Automation.

Let's get started!

## Scene 2 — Understanding Web Automation

First, let's understand what Web Automation actually means.

Web Automation is the process of using software to interact with websites and perform browser-based tasks automatically.

These tasks can include opening websites, navigating between pages, clicking buttons, entering information into forms, selecting options, and extracting data.

For example, imagine visiting an online shopping website and collecting the names and prices of different products.

Instead of manually opening each product page and copying the information, we can use UiPath to automate the process.

Similarly, businesses use web automation for data entry, report collection, application processing, and interacting with web-based systems.

UiPath provides several activities that allow us to interact with browser elements.

Some important activities include Use Application/Browser, Click, Type Into, Get Text, and Extract Table Data.

Let's explore how they work.

## Scene 3 — Getting Started with Browser Automation

Open UiPath Studio and create a new process.

Before starting, make sure the required browser extension and browser integration are configured for your environment.

Now open the Activities panel and search for Use Application/Browser.

Drag the activity into your workflow.

This activity allows us to indicate a browser window or specify a website that our automation needs to interact with.

For this demonstration, let's use a safe public practice website.

Enter the website URL in the activity's configuration.

Depending on the available options, we can configure the browser to open a new page or attach to an existing browser window.

When the workflow runs, UiPath opens or connects to the selected browser.

Inside the Use Application/Browser activity, we can place other web automation activities.

This creates a scope for all the browser interactions we want to perform.

For example, we can navigate to a page, enter information, click buttons, and retrieve text within the same browser workflow.

## Scene 4 — Interacting with Web Elements

Now let's understand how UiPath interacts with individual elements on a website.

Imagine that we have opened a website containing a search box and a Search button.

We want our automation to enter a keyword and click Search.

First, search for the Type Into activity and drag it into the browser scope.

Indicate the search box on the website.

In the Text field, enter a sample keyword.

For example:

UiPath Automation.

Now search for the Click activity.

Indicate the Search button on the website.

When the workflow runs, UiPath enters the keyword into the search box and clicks the button.

The website then displays the corresponding results.

This demonstrates two fundamental web automation operations: entering information and clicking elements.

We can use similar activities to interact with login fields, dropdowns, buttons, checkboxes, and other web elements.

The exact activity properties can vary depending on the installed UI Automation package and Studio version.

## Scene 5 — Automating a Web Form

Let's build another example.

Imagine that we need to fill out a simple registration form on a practice website.

The form contains fields for:

Name.

Email Address.

Phone Number.

And Department.

Instead of entering this information manually, we can automate the entire process.

First, use Type Into to enter the name.

Next, indicate the email field and enter a sample email address.

Repeat the process for the phone number.

Now, suppose the Department field is a dropdown.

We can use the Select Item activity when the dropdown is supported, or use the appropriate UI interaction for that control.

Select Computer Science.

Finally, use the Click activity to select the Submit button.

Let's run the workflow.

UiPath opens the website, fills in the form fields, selects the department, and submits the information.

We should see the website's confirmation message if the submission succeeds.

This is a simple example of how UiPath can automate repetitive data-entry operations on websites.

Always use a practice form or an authorized test environment when demonstrating form submissions.

## Scene 6 — Extracting Information from Websites

So far, we've learned how to enter information into websites.

But what if we want to retrieve information from a web page?

For this, UiPath provides activities such as Get Text and structured data extraction tools.

Let's understand the difference.

The Get Text activity is useful when we want to retrieve text from a particular element.

For example, imagine a website displaying the name of a product.

We can indicate the product name and use Get Text to retrieve its text.

The extracted value can be stored in a String variable.

Now imagine that a website contains a table with multiple rows and columns.

For example, a table containing product names, prices, and categories.

Instead of extracting each cell individually, we can use the Extract Table Data activity or the Data Scraping wizard available in the relevant UiPath version.

Indicate the table on the website and configure the extraction.

UiPath can identify the structured information and return it as a Data Table.

We can then process the extracted information using activities such as For Each Row in Data Table.

This makes it easier to work with lists, tables, and repeated information on web pages.

## Scene 7 — Building a Practical Web Data Extraction Automation

Now let's combine what we've learned and build a practical Web Data Extraction Automation.

Our objective is to visit a sample website, extract a list of information, and save the results into an Excel spreadsheet.

First, create a new UiPath process.

Add the Use Application/Browser activity and configure it to open an authorized practice website containing a structured list or table.

Next, use the Extract Table Data activity to indicate the table containing the information we want.

For this demonstration, let's assume the table contains three columns:

Product Name.

Category.

Price.

Configure the extraction and store the result in a Data Table variable called extractedData.

Once the extraction is complete, we can inspect the Data Table.

Now open an Excel workbook using the Use Excel File activity.

Add a Write Range activity and provide extractedData as its input.

Select the destination worksheet and starting cell.

Let's run the workflow.

UiPath opens the website, identifies the table, extracts its information, and stores the results in the Data Table.

It then writes the extracted information into Excel.

When we open the workbook, we can see the product information arranged into rows and columns.

And just like that, we've built a simple web data extraction workflow.

This example combines browser automation, structured data extraction, Data Tables, and Excel Automation.

## Scene 8 — Best Practices and Common Challenges

Before we finish, let's understand a few important points when working with web automation.

First, websites can change their layout and structure.

If the element our automation is trying to interact with changes, the workflow may fail.

This is why reliable element identification is important.

Second, websites may take time to load.

If our automation tries to click a button before the page is ready, the operation may fail.

Use appropriate waiting mechanisms, such as Check App State or Wait for Element, where supported.

Third, dynamic web pages may display different content depending on the user or the data being loaded.

Our automation should be designed to handle these situations.

Fourth, avoid relying only on fixed delays whenever possible.

Use conditions and element-based waits so that the workflow can respond to the actual state of the website.

Finally, always automate websites only when you have permission to access and interact with them.

Respect authentication requirements, website terms, and data privacy.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding Web Automation and why it is useful in real-world business processes.

We explored the Use Application/Browser activity and learned how to open and interact with websites.

We used Click and Type Into to perform browser interactions.

We learned how to automate web forms and submit information.

We explored Get Text and structured table extraction to retrieve information from web pages.

Finally, we combined browser automation, Data Tables, and Excel activities to build a practical Web Data Extraction Automation.

Now you know how UiPath can interact with websites and automate common browser-based tasks.

But what happens when we want to run our automations outside UiPath Studio, schedule them, and monitor their execution centrally?

How can organizations manage multiple automation processes and robots?

That's what we'll explore in our next episode.

We'll learn about UiPath Orchestrator and Robots, understand how to publish and deploy automation projects, schedule jobs, and monitor their execution.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
