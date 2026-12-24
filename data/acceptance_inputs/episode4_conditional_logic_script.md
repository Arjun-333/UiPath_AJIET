# EPISODE 4 — UiPath Conditional Logic Explained | If, Else and Switch Activities

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET.

In our previous episode, we explored Variables and Data Types in UiPath. We learned how to store information, work with different data types, and use variables to build a simple Student Information Automation.

But so far, our workflows have mainly followed a predefined sequence of activities.

What if we want our automation to think before performing an action?

For example, imagine an automation that checks a student's examination marks. If the student scores 40 or above, it should display a pass message. Otherwise, it should display a fail message.

Or imagine an employee attendance system that checks whether an employee is present, absent, or on leave, and performs a different action for each situation.

How can we build workflows that make these kinds of decisions automatically?

The answer is conditional logic.

In this episode, we'll understand how conditional logic works in UiPath, explore the If and Switch activities, and build practical workflows using both.

By the end of this tutorial, you'll know how to make your automations respond intelligently to different inputs.

## Scene 2 — Understanding Conditional Logic

Let's first understand what conditional logic actually means.

Conditional logic is the ability of a program or automation to make decisions based on whether a particular condition is satisfied.

Think about a simple everyday situation.

Suppose you're checking whether you can enter a movie theatre.

If you have a valid ticket, you can enter.

Otherwise, you cannot enter.

This decision follows a simple structure:

First, a condition is checked.

If the condition is true, one action is performed.

If the condition is false, a different action is performed.

UiPath uses conditional activities to implement this type of decision-making in automation workflows.

These activities allow us to control which part of a workflow executes based on the information received.

Two important activities we'll focus on today are the If activity and the Switch activity.

Let's start with the If activity.

## Scene 3 — Understanding the If Activity

The If activity is used when we need to evaluate a condition that has two possible outcomes: true or false.

It contains three important sections.

The first is the Condition field, where we specify the expression that needs to be evaluated.

The second is the Then section, which executes when the condition evaluates to true.

And the third is the Else section, which executes when the condition evaluates to false.

Let's understand this with our student examination example.

Suppose we have a variable called studentMarks.

Its data type is Int32, and its value is 75.

We want our automation to check whether the student has scored at least 40 marks.

So, our condition will be:

studentMarks greater than or equal to 40.

If the result is true, the automation should display that the student has passed.

If the result is false, it should display that the student has failed.

Notice something important here.

The condition itself doesn't display anything. It only evaluates to true or false.

The activities placed inside the Then and Else sections determine what happens next.

This separation between checking a condition and performing an action is fundamental to building decision-based workflows.

## Scene 4 — Building Our First If Workflow

Now let's implement this in UiPath Studio.

Open UiPath Studio and create a new process.

Once the Main workflow is open, we'll start by creating a variable.

Open the Variables panel and create a variable named studentMarks.

Set its variable type to Int32.

For this demonstration, we'll assign it the value 75.

To do that, search for the Assign activity in the Activities panel and drag it into the workflow.

In the To field, select studentMarks.

In the Value field, enter 75.

Now our variable contains the student's marks.

Next, search for the If activity and drag it below the Assign activity.

In the Condition field, enter:

studentMarks greater than or equal to 40.

Now let's configure the Then section.

Inside Then, add a Message Box activity.

Set its text to:

Congratulations! You have passed.

Next, configure the Else section.

Add another Message Box activity and enter:

Sorry, you have failed.

Our first decision-based workflow is ready.

Let's run it.

Since studentMarks contains 75, the condition evaluates to true.

Therefore, the Then section executes, and we see the message saying that the student has passed.

Now let's go back to our Assign activity and change the value from 75 to 30.

Run the workflow again.

This time, the condition evaluates to false because 30 is less than 40.

So, instead of executing Then, the workflow executes Else.

And we see the message saying that the student has failed.

Notice how changing just one input value changes the execution path of our workflow.

This is the basic principle behind conditional automation.

## Scene 5 — Using Comparison and Logical Operators

Before moving to the Switch activity, let's understand a few operators that are commonly used when creating conditions.

The greater-than operator checks whether one value is larger than another.

The less-than operator checks whether one value is smaller than another.

The greater-than-or-equal-to operator checks whether a value is greater than or equal to another value.

The less-than-or-equal-to operator performs the opposite comparison.

We also have the equality operator, which checks whether two values are equal, and the not-equal operator, which checks whether two values are different.

For example:

studentMarks equals 40.

This checks whether the student's marks are exactly 40.

Now, what if we want to check more than one condition at the same time?

That's where logical operators become useful.

The AND operator requires both conditions to be true.

For example, we might check whether studentMarks is greater than or equal to 40 AND less than or equal to 100.

The OR operator requires at least one condition to be true.

The NOT operator reverses a Boolean condition.

These operators help us build more detailed decision-making workflows.

For example, we can use them to validate marks, check eligibility, or determine whether an employee qualifies for a particular benefit.

## Scene 6 — Understanding the Switch Activity

Now let's explore the second important conditional activity: Switch.

The If activity is useful when we need to choose between two main execution paths.

But what if we have several possible outcomes?

Imagine a student grading system.

Based on the student's grade, we want to display different messages.

For example:

Grade A should display Excellent performance.

Grade B should display Good performance.

Grade C should display Average performance.

And Grade D should display Needs improvement.

We could create several If activities to check each grade.

However, as the number of possible outcomes increases, the workflow can become difficult to understand and maintain.

The Switch activity provides a cleaner way to handle multiple possible values.

It evaluates an expression and directs execution to the matching case.

Each case represents a possible value.

If none of the cases match, the Default section can handle the remaining situation.

For example, if our workflow receives the grade E, and we haven't configured a case for E, the Default section will execute.

This makes Switch particularly useful when working with categories, menu selections, status values, and other situations involving multiple predefined options.

## Scene 7 — Building a Switch Workflow

Let's build our own example in UiPath Studio.

Create a new workflow or continue with the existing process.

First, open the Variables panel.

Create a variable called studentGrade.

Set its data type to String.

For this demonstration, assign it the value A using an Assign activity.

Now search for the Switch activity in the Activities panel and drag it into your workflow.

Set the expression to studentGrade.

Since we're working with text values, configure the Switch activity's type argument as String.

Next, we'll configure the different cases.

Create a case for A.

Inside this case, add a Message Box activity and enter:

Excellent performance!

Now create a case for B.

Its Message Box should display:

Good performance!

For case C, display:

Average performance.

And for case D, display:

Needs improvement.

Finally, configure the Default section with a Message Box containing:

Invalid grade entered.

Our Switch workflow is now ready.

Let's execute it with studentGrade set to A.

The Switch activity evaluates the expression and finds the matching A case.

As a result, the workflow displays:

Excellent performance!

Now let's change the variable value to C and run the workflow again.

This time, the C case executes and displays:

Average performance.

Finally, let's try an invalid value, such as E.

Since there is no matching case for E, the Default section executes and displays:

Invalid grade entered.

And that's how we can use Switch to handle multiple possible outcomes without creating a long chain of separate If activities.

## Scene 8 — If vs Switch and Practical Applications

Now that we've explored both activities, let's understand when to use each one.

Use the If activity when your workflow needs to evaluate a condition and choose between two execution paths.

For example, checking whether a payment is successful, whether a student has passed, or whether a document is approved.

Use the Switch activity when you need to select an action based on one expression that can have several possible values.

For example, handling different payment methods, processing different order statuses, or displaying messages based on a selected category.

One important point to remember is that Switch is not a complete replacement for If.

If is more flexible for evaluating complex Boolean conditions.

Switch is particularly convenient when comparing one expression against multiple possible values.

Choosing the appropriate activity helps keep your workflows organized, readable, and easier to maintain.

## Scene 9 — Recap and Conclusion

Let's quickly recap what we've learned in this episode.

We started by understanding conditional logic and how it allows automation workflows to make decisions.

We explored the If activity and learned how its Condition, Then, and Else sections control workflow execution.

We built a student pass-or-fail workflow and tested it using different marks.

We also explored comparison operators such as greater than, less than, equal to, and not equal to.

Then, we learned about logical operators like AND, OR, and NOT.

Finally, we explored the Switch activity and built a student grading workflow with multiple cases and a Default section.

Now our automation workflows can do more than simply execute activities in a fixed order. They can evaluate information and choose what to do next.

But what happens when we want an automation to repeat the same set of activities multiple times?

For example, what if we want to process hundreds of student records or read every row in an Excel spreadsheet?

That's what we'll explore in our next episode.

We'll learn about Loops in UiPath, including For Each and While activities, and understand how to automate repetitive tasks efficiently.

Thank you for watching UiPath Tutorials for Beginners by UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!
