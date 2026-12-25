# EPISODE 15 — UiPath Exception Handling Explained | Try Catch, Throw and Rethrow in UiPath

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored API Integration in UiPath. We learned how to connect with external services, send HTTP requests, retrieve information, and process JSON responses.

But here's an important question.

What happens when an automation doesn't work as expected?

Imagine that our workflow tries to open an Excel file that doesn't exist.

Or suppose a website becomes unavailable while our automation is running.

What if a user enters invalid information, or an application suddenly stops responding?

Without proper error handling, these situations can cause our automation to fail unexpectedly.

This is where Exception Handling becomes important.

In this episode, we'll understand what exceptions are, explore Try Catch, learn about Throw and Rethrow, and build practical workflows that can detect and handle errors.

Let's get started!

## Scene 2 — Understanding Exceptions in UiPath

First, let's understand what an exception actually is.

An exception is an event that occurs during program execution and interrupts the normal flow of instructions.

In simple terms, it indicates that something unexpected has happened while our automation is running.

Let's consider a few examples.

Suppose our automation tries to read a file that doesn't exist.

This can result in a File Not Found exception.

Suppose we try to perform a calculation by dividing a number by zero.

This can result in a Divide By Zero exception.

Or imagine that our automation attempts to interact with an application that is no longer available.

This could result in an application or UI automation error.

These situations can interrupt our workflow.

But instead of allowing the automation to fail without any explanation, we can use exception-handling mechanisms to respond appropriately.

UiPath provides several activities and structures that help us manage these situations.

The most important one we'll explore today is Try Catch.

## Scene 3 — Understanding the Try Catch Activity

Let's begin with the Try Catch activity.

Open UiPath Studio and create a new process.

Once the Main workflow is open, search for Try Catch in the Activities panel.

Drag it into your workflow.

The Try Catch activity provides three important sections:

Try.

Catch.

And Finally.

Let's understand each one.

The Try section contains the activities that we want to execute normally.

UiPath attempts to execute the instructions inside this section.

If an exception occurs, the workflow looks for a matching Catch section.

The Catch section contains the instructions that should execute when a particular exception is encountered.

For example, if our automation encounters a File Not Found exception, we can catch that exception and display an appropriate message.

Finally, we have the Finally section.

This section is used for cleanup operations that should execute after the Try and Catch processing, whether an exception occurred or not, subject to normal execution and termination behavior.

For example, we might use Finally to close a resource or perform cleanup.

So remember:

Try contains the operations we want to execute.

Catch handles matching exceptions.

Finally performs cleanup.

This structure helps us build more controlled automation workflows.

## Scene 4 — Practical Demonstration: Handling a File Not Found Exception

Now let's implement our first example.

Suppose our automation needs to read a text file named StudentRecords.txt.

But imagine that the file does not exist at the specified location.

Without exception handling, our workflow may stop with an error.

Let's see how Try Catch can help.

First, add a Try Catch activity to the workflow.

Inside the Try section, add a Read Text File activity.

In its FileName property, provide a sample path to a file that does not exist.

Create a String variable called fileContent to store the output.

Now move to the Catch section.

Configure it to handle the System.IO.FileNotFoundException type.

Create an exception variable so that we can access the details of the error.

Inside the Catch section, add a Message Box activity.

Enter a message such as:

The requested file could not be found. Please check the file path.

We can also include the exception message to understand the actual problem.

Finally, let's add a Log Message activity to record the error.

Now execute the workflow.

UiPath enters the Try section and attempts to read the file.

Because the file does not exist, the Read Text File activity throws an exception.

The matching Catch section handles it.

Our Message Box displays the friendly error message, and the Log Message activity records the relevant details.

The workflow can now continue after the Try Catch activity, provided the exception was handled and no further failure occurred.

Notice how we handled an error without allowing it to terminate the entire workflow unexpectedly.

## Scene 5 — Understanding Different Catch Types and the Exception Object

Now let's understand how we can handle different types of exceptions.

Not every error has the same cause.

For example, a File Not Found exception is different from a Divide By Zero exception.

UiPath allows us to configure Catch sections for specific exception types.

Let's consider a simple example.

Suppose our workflow performs a mathematical calculation.

If the denominator is zero, we may encounter a Divide By Zero exception.

We can configure a Catch section to handle System.DivideByZeroException.

Similarly, we can handle other specific exceptions where appropriate.

Inside a Catch section, we can also access the Exception object.

This object contains information about the error.

One useful property is Message.

It provides a description of the exception.

Another useful property is the exception's full details, which can be inspected through its string representation.

For example, we can use:

exception.Message

to retrieve the error message, assuming our Catch variable is named exception.

We can also log the exception details to help troubleshoot the workflow.

An important best practice is to catch specific exceptions whenever possible rather than catching every possible error without understanding it.

This makes our error-handling logic easier to maintain.

## Scene 6 — Understanding Throw and Rethrow

Now let's explore two important activities: Throw and Rethrow.

First, let's understand Throw.

The Throw activity allows us to deliberately generate an exception when a particular condition is not satisfied.

Imagine that we're processing student marks.

Valid marks should be between 0 and 100.

If the marks are outside this range, we want our automation to raise an error.

Inside a workflow, we can use an If activity to validate the marks.

If the value is less than zero or greater than 100, use a Throw activity to generate an appropriate exception.

For example, we can throw a custom exception with the message:

Invalid marks. The value must be between 0 and 100.

This helps us enforce business rules rather than allowing invalid information to continue through the workflow.

Now let's understand Rethrow.

Rethrow is used inside a Catch section when we want to propagate the exception again instead of treating it as fully handled.

For example, imagine that a workflow catches an exception, records its details, and then determines that the error must be handled by a higher-level workflow.

We can use Rethrow to pass the original exception further up the execution hierarchy.

One important difference:

Throw creates or raises an exception.

Rethrow propagates the exception that is already being handled in the current Catch context.

Rethrow is particularly useful when we want to log an error locally but still allow the calling workflow or framework to handle the failure.

## Scene 7 — Understanding Business and System Exceptions

Now let's connect exception handling to real-world RPA projects.

In automation development, we commonly distinguish between Business Exceptions and System Exceptions.

A Business Exception occurs when a transaction violates a business rule.

For example, imagine processing an invoice.

If the invoice is missing a mandatory invoice number, it may be considered invalid.

The automation can identify this problem and classify the transaction as a Business Rule Exception.

A System Exception occurs when a technical problem prevents the automation from completing its task.

For example, a website might become unavailable, a file might be inaccessible, or an application might stop responding.

These errors may require technical investigation or a retry, depending on the situation.

This distinction is particularly important when working with REFramework, which we explored in Episode 13.

REFramework uses structured exception handling to manage transaction failures.

However, not every Business Exception or System Exception should be handled in exactly the same way.

The response depends on the business requirement and the nature of the failure.

## Scene 8 — Building a Practical Exception-Handling Workflow

Now let's combine what we've learned and build a practical Student Marks Validation Automation.

Our objective is to accept student marks, validate the input, and handle invalid values appropriately.

First, create a new Sequence in UiPath Studio.

Create an Int32 variable called studentMarks.

For this demonstration, assign it a sample value of 85.

Next, add a Try Catch activity.

Inside the Try section, add an If activity.

The condition should check whether studentMarks is less than zero or greater than 100.

If the condition is true, use Throw to generate a custom exception with the message:

Invalid student marks. Marks must be between 0 and 100.

If the condition is false, display a Message Box containing:

Student marks are valid.

Now configure the Catch section to handle the appropriate custom exception type.

Inside Catch, add a Log Message activity.

Log the exception message so that we can identify why the validation failed.

Finally, add a suitable cleanup or final logging activity inside the Finally section.

Let's test the workflow with different values.

First, use 85.

The condition is false, so the workflow displays that the marks are valid.

Now change the value to 120.

The condition becomes true, and the Throw activity generates our custom exception.

The Catch section handles the exception and logs the message.

Finally, let's test with a value of minus 10.

Again, the validation fails, and the automation handles the exception.

This demonstrates how we can combine If, Throw, Try Catch, and Log Message to build a more reliable automation.

## Scene 9 — Logging and Best Practices

Before we finish, let's understand a few important best practices.

First, use meaningful error messages.

Instead of simply displaying that something went wrong, explain what failed and where possible, what action should be taken.

Second, use specific Catch sections.

Handle known exceptions appropriately and avoid hiding unexpected failures.

Third, use Log Message to record useful information about the automation.

This helps developers troubleshoot problems after execution.

Fourth, use Finally for cleanup operations such as releasing resources or closing applications when appropriate.

Fifth, don't automatically retry every exception.

A temporary network failure might be recoverable, but invalid business data usually requires correction rather than repeated execution.

Finally, remember that catching an exception does not automatically mean the original operation succeeded.

If a transaction fails, the automation should record that failure accurately and follow the appropriate recovery or reporting process.

## Scene 10 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding exceptions and why they occur during automation execution.

We explored the Try Catch activity and learned about its Try, Catch, and Finally sections.

We handled a File Not Found exception using a specific Catch section.

We explored the Exception object and learned how to retrieve error messages.

We understood Throw and Rethrow and how they are used to generate and propagate exceptions.

We also discussed Business Exceptions and System Exceptions and connected these concepts to REFramework.

Finally, we built a Student Marks Validation Automation using exception handling.

Now you understand how to detect, handle, and log errors instead of allowing unexpected failures to go unnoticed.

But exception handling is only one part of building reliable automation.

Another important skill is identifying application elements accurately so that our workflows can interact with desktop and web applications reliably.

That's what we'll explore in our next episode.

We'll learn about UiPath Selectors and understand how to identify UI elements, work with dynamic selectors, and build more reliable user interface automation.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
