# EPISODE 5 — UiPath Loops Explained | For Each and While Activities

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Conditional Logic in UiPath. We learned how to use If, Else, and Switch activities to make our automation workflows take decisions based on different conditions.

But imagine a situation where we need to perform the same task repeatedly.

For example, suppose we have a list of 100 student names, and we want our automation to display a welcome message for every student.

Should we manually add 100 Message Box activities to our workflow?

Definitely not!

This is where loops become useful.

Loops allow an automation to execute a set of activities repeatedly, either for every item in a collection or while a particular condition remains true.

In this episode, we'll explore two important looping activities in UiPath: For Each and While.

We'll understand how they work and build practical examples using both.

## Scene 2 — What Are Loops?

Let's first understand what a loop actually means.

A loop is a programming structure that allows a set of instructions to execute multiple times.

Instead of writing the same instructions repeatedly, we can place them inside a loop and let the automation handle the repetition.

Let's take a simple example.

Imagine that we want to display the numbers from 1 to 5.

Without a loop, we would need to create five separate activities, each displaying a different number.

But with a loop, we can write the logic once and let the workflow repeat it automatically.

Loops are especially useful in RPA when processing multiple files, reading Excel records, handling lists of names, or performing repetitive operations.

In UiPath, we'll focus on two commonly used looping activities.

The first is For Each, which is used to process items in a collection.

The second is While, which repeats activities as long as a specified condition is true.

Let's explore them one by one.

## Scene 3 — Understanding the For Each Activity

Let's start with the For Each activity.

For Each is used when we want to iterate through a collection of items.

A collection is simply a group of values.

For example, a list of student names, a collection of files, or a set of records retrieved from an Excel spreadsheet.

The For Each activity takes one item from the collection at a time and executes the activities inside its body.

Once the current item is processed, it moves to the next item.

This continues until all items in the collection have been processed.

An important concept here is the CurrentItem variable.

CurrentItem represents the item currently being processed by the loop.

For example, if our collection contains Alex, Rahul, and Priya, CurrentItem will first contain Alex.

In the next iteration, it will contain Rahul.

And finally, it will contain Priya.

Once all the items have been processed, the loop finishes automatically.

This makes For Each extremely useful when working with collections of data.

## Scene 4 — Building Our First For Each Workflow

Now let's implement this in UiPath Studio.

Open UiPath Studio and create a new process.

Once the Main workflow is open, search for the For Each activity in the Activities panel and drag it into the workflow.

For this demonstration, we'll use a simple collection of student names.

In the Values or collection field, enter the following expression:

{"Alex", "Rahul", "Priya", "Sneha"}

Since these are text values, set the TypeArgument to String.

Now, let's understand the CurrentItem variable.

The For Each activity provides a variable representing the current item in each iteration.

We'll use this variable to display the name being processed.

Inside the Body section of the For Each activity, drag a Message Box activity.

In its text field, enter an expression that combines a welcome message with the current item.

For example:

"Welcome, " + item + "!"

Here, item represents the current item variable. Use the actual variable name shown in your For Each activity.

Our workflow is ready.

Let's run it.

The first iteration processes Alex and displays:

Welcome, Alex!

After that, the loop moves to Rahul and displays:

Welcome, Rahul!

Next comes Priya, followed by Sneha.

Notice that we added only one Message Box activity inside the loop, but it executed once for every item in the collection.

That's the power of the For Each activity.

## Scene 5 — Understanding the While Activity

Now let's explore the second looping activity: While.

Unlike For Each, which iterates through the items in a collection, While repeats activities based on a condition.

The While activity first evaluates a Boolean condition.

If the condition is true, the activities inside its Body section execute.

After the body finishes, the condition is checked again.

This process continues as long as the condition remains true.

Once the condition becomes false, the loop stops.

Let's understand this with a simple example.

Suppose we want our automation to display the numbers from 1 to 5.

We'll create a variable called counter and initialize it to 1.

Our While condition will be:

counter <= 5

As long as counter is less than or equal to 5, the loop will continue.

Inside the loop, we'll display the current value and then increase counter by 1.

When counter reaches 6, the condition becomes false, and the loop stops.

This is how While allows us to repeat activities based on a condition rather than a fixed collection.

## Scene 6 — Building Our First While Workflow

Let's implement this in UiPath Studio.

Open a new Sequence or continue with your existing workflow.

First, create a variable named counter.

Set its data type to Int32.

Now add an Assign activity and initialize counter with the value 1.

Next, search for the While activity and drag it below the Assign activity.

In its Condition field, enter:

counter <= 5

Now let's add the activities inside the While body.

First, add a Message Box activity.

Set its text to:

"Current number: " + counter.ToString()

This displays the current value of counter.

Next, add an Assign activity below the Message Box.

In the To field, select counter.

In the Value field, enter:

counter + 1

This increases the counter by one after every iteration.

Our workflow is now ready.

Let's execute it.

Initially, counter is 1.

The condition 1 less than or equal to 5 is true, so the loop begins.

The Message Box displays Current number: 1.

Then counter increases to 2.

The same process repeats for 2, 3, 4, and 5.

After displaying 5, the Assign activity increases counter to 6.

Now the condition 6 less than or equal to 5 is false.

Therefore, the While loop stops.

And that's how we can use While to repeat activities until a condition is no longer satisfied.

## Scene 7 — For Each vs While

Now that we've explored both activities, let's understand when to use each one.

For Each is ideal when we already have a collection of items that we want to process.

For example, processing every student name in a list, reading every file in a folder, or handling records from an Excel spreadsheet.

While is useful when we want to repeat activities until a particular condition becomes false.

For example, repeating a process while a counter is below a specified value or continuing an operation while a particular condition is satisfied.

There is one important difference to remember.

For Each automatically moves through the items in a collection.

While depends on a condition that we must manage.

This brings us to an important programming concept: avoiding infinite loops.

An infinite loop occurs when the condition of a loop never becomes false.

For example, if our counter is initialized to 1 and our condition is counter less than or equal to 5, but we forget to increase the counter inside the loop, the condition will remain true forever.

The workflow will keep repeating without stopping.

So, whenever you use While, make sure the activities inside the loop can eventually make its condition false.

Understanding this will help you build safer and more reliable automation workflows.

## Scene 8 — Practical Applications and Recap

Let's look at some real-world situations where loops are commonly used in RPA.

Imagine processing multiple invoices.

A For Each loop can iterate through a collection of invoice files and process them one by one.

Imagine reading student records from an Excel spreadsheet.

A loop can process each row and perform the required operations.

Imagine checking whether a particular condition has been satisfied before continuing a process.

A While loop can repeat the required activities until that condition changes.

Loops are essential because they reduce repetitive workflow design and make automation easier to scale.

Let's quickly recap what we've learned.

We started by understanding what loops are and why they are useful in automation.

We explored the For Each activity and learned how to process every item in a collection using CurrentItem.

We built a workflow that displayed welcome messages for multiple students.

Then, we explored the While activity and learned how to repeat activities based on a Boolean condition.

We built a counter-based workflow that displayed numbers from 1 to 5.

Finally, we compared For Each and While and understood why we must avoid infinite loops.

Now you know how to make your automation workflows repeat tasks without manually duplicating activities.

But what if the information we're processing is stored in rows and columns?

How can we read, filter, and manipulate that structured information?

That's exactly what we'll explore in our next episode.

We'll learn about Data Tables in UiPath and understand how to work with structured data and process multiple records efficiently.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
