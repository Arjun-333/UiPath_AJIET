# EPISODE 2 — UiPath Activities Explained | Build Your First Real Automation

**Channel:** UiPath Community AJIET
**Playlist:** UiPath Tutorials for Beginners
**Estimated duration:** 6–8 minutes

## Scene 1 — Introduction

Welcome back to UiPath Tutorials for Beginners by UiPath Community AJIET!

In our previous episode, we explored UiPath and Robotic Process Automation, and got familiar with the UiPath Studio interface.

Now, it's time to take our first step toward building an actual automation.

In this episode, we'll understand UiPath Activities, learn about Sequences, and build our first interactive automation from scratch.

Let's get started!

## Scene 2 — What Are Activities?

So, what exactly are Activities in UiPath?

Think of Activities as the individual building blocks of an automation.

Every action that your automation performs is represented by an activity.

For example, displaying a message, asking a user for input, reading a file, interacting with a website, or working with Excel.

UiPath provides a wide range of ready-to-use activities that make automation easier.

You can find them in the Activities panel.

Simply search for an activity, drag it into your workflow, and configure its properties.

By combining different activities, we can build complete automation workflows.

## Scene 3 — Understanding Sequences

Before building our automation, let's understand one important concept: Sequences.

A Sequence is a type of workflow in UiPath where activities execute one after another, in a defined order.

For example, imagine an automation that asks for your name and then displays a personalized welcome message.

First, it collects your name.

Next, it processes that input.

Finally, it displays a welcome message.

Each activity performs one task, and together they form a complete workflow.

That's the basic idea behind a Sequence.

## Scene 4 — Build Your First Interactive Automation

Now, let's build our first interactive automation.

Open UiPath Studio and create a new Process.

We'll use two activities: Input Dialog and Message Box.

First, search for Input Dialog in the Activities panel and drag it into your Sequence.

Give it a title: Welcome.

For the label, enter: Enter your name.

Now, configure its Result property and create a variable called `userName` to store the input.

Next, drag a Message Box activity below the Input Dialog.

In its Text property, enter the following expression:

`"Hello, " + userName + "! Welcome to UiPath automation."`

That's it!

We've connected two activities to create a simple interactive automation.

## Scene 5 — Run Your Workflow

Now comes the exciting part: let's run our automation!

Click the Run button in UiPath Studio.

The Input Dialog appears and asks us to enter our name.

Let's enter Alex.

Click OK.

And there we go!

Our Message Box displays:

Hello, Alex! Welcome to UiPath automation.

Just like that, we've built our first interactive automation using UiPath!

## Scene 6 — Quick Recap

Let's quickly recap what we've learned.

Activities are the building blocks of UiPath automation.

We explored the Activities panel and learned how to search for and configure activities.

We understood Sequences and how activities execute in order.

And finally, we built our first interactive automation using Input Dialog, Message Box, and variables.

These are some of the fundamental concepts you'll use when building more advanced automation workflows.

## Scene 7 — Outro

And that's a wrap for Episode 2!

In our next episode, we'll explore Variables and Data Types in UiPath, and understand how to store and work with information in our automation workflows.

If you found this tutorial helpful, don't forget to like, share, and subscribe to UiPath Community AJIET.

Keep learning, keep automating, and we'll see you in the next episode!

## End Screen

**Episode 3 — Variables and Data Types in UiPath**

UiPath Community AJIET

Learn. Automate. Innovate.
