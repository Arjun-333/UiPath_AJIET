# EPISODE 3 — Variables and Data Types in UiPath | Store and Manage Data in Automation

**Channel:** UiPath Community AJIET
**Playlist:** UiPath Tutorials for Beginners
**Episode:** 3
**Target duration:** 6–8 minutes

---

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET!

In our previous episode, we explored UiPath Activities and Sequences, and built our first interactive automation using Input Dialog and Message Box.

But here's an important question.

When an automation collects information from a user, where does that information actually go?

How can we store it, reuse it, and even perform calculations with it?

That's where Variables and Data Types come in.

In today's episode, we'll understand these concepts and build a simple Student Information Automation using UiPath.

Let's get started!

## Scene 2 — What Are Variables?

Let's begin with the basics.

A variable is simply a named storage location that holds information while a workflow is running.

Think of it like a labeled container.

For example, imagine we ask a student to enter their name.

Instead of losing that information after the input activity finishes, we can store it in a variable called `studentName`.

We can then reuse that value in other activities, display it in a message, or combine it with other information.

In UiPath, every variable has three important properties:

Its name, its data type, and its scope.

The name identifies the variable.

The data type determines what kind of information it can store.

And the scope determines where that variable can be accessed within the workflow.

So, variables help us store and manage information throughout an automation.

## Scene 3 — Creating Variables in UiPath

Now, let's see how to create a variable in UiPath Studio.

Open your workflow and locate the Variables panel.

Click Create Variable.

Give your variable a meaningful name, such as `studentName`.

Next, select its data type.

For a student's name, we'll choose String because it stores text.

You can also configure the variable's scope to determine which part of the workflow can access it.

And that's it!

We've created our first variable.

Remember to use meaningful variable names. They make workflows easier to understand, maintain, and debug.

## Scene 4 — Understanding Data Types

Now, let's understand Data Types.

A data type tells UiPath what kind of value a variable is expected to hold.

Let's look at four commonly used types.

First, String.

String is used to store text, such as a student's name or department.

Second, Int32.

Int32 is used to store whole numbers, such as age or the number of students.

Third, Double.

Double is used for decimal values, such as marks, percentages, or prices.

And finally, Boolean.

Boolean stores only two possible values: True or False.

For example, whether a student has passed an examination.

Choosing the correct data type is important because it determines how information can be used in your workflow.

## Scene 5 — Assign Activity and Working with Values

Creating variables is only the beginning.

We also need a way to give them values and update those values.

That's where the Assign activity comes in.

The Assign activity allows us to assign a value or expression to a variable.

For example, we can assign the text "Alex" to `studentName`.

We can assign the number 21 to `studentAge`.

And we can update a variable whenever our workflow requires it.

But remember, the value we assign must be compatible with the variable's data type.

For example, assigning text directly to an integer variable will cause a type mismatch.

If we receive a number as text from an Input Dialog, we need to convert it into an integer before performing numerical operations.

Understanding this distinction helps us avoid common automation errors.

## Scene 6 — Build a Student Information Automation

Now, let's put everything together!

We'll create a simple Student Information Automation.

First, create a new Process in UiPath Studio.

We'll use two Input Dialog activities to collect information from the user.

The first Input Dialog asks for the student's name.

Store the result in a String variable called `studentName`.

The second Input Dialog asks for the student's marks.

Since the Input Dialog returns text, store the initial result in a String variable called `marksInput`.

Now, let's convert that text into a number.

Create an Int32 variable called `studentMarks`.

Use an Assign activity and enter:

`studentMarks = CInt(marksInput)`

Next, create a Boolean variable called `hasPassed`.

Use another Assign activity:

`hasPassed = studentMarks >= 40`

This checks whether the student's marks are at least 40.

If the condition is true, the student has passed. Otherwise, the result is false.

Finally, add a Message Box to display the student's information.

Use the student's name, marks, and result to build a personalized message.

For example, if we enter:

Name: Alex

Marks: 75

The Message Box displays:

Student Name: Alex

Marks: 75

Result: Passed

And there we go!

We've collected information, stored it in variables, converted a value into an integer, performed a comparison, and displayed the result.

That's the power of variables and data types in automation!

## Scene 7 — Quick Recap and Outro

Let's quickly recap what we've learned today.

Variables allow us to store and reuse information in our workflows.

We explored how to create variables and configure their names, data types, and scope.

We learned about String, Int32, Double, and Boolean.

We also explored the Assign activity and saw how to convert input values and perform simple operations.

Finally, we built a Student Information Automation using these concepts.

These fundamentals will help us create more powerful and intelligent workflows.

In our next episode, we'll explore Conditional Logic in UiPath, including If, Else, and Switch activities.

If you found this tutorial helpful, don't forget to like, share, and subscribe to UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!

---

## End Screen

**Episode 4 — Conditional Logic in UiPath | If, Else and Switch**

UiPath Community AJIET

Learn. Automate. Innovate.
